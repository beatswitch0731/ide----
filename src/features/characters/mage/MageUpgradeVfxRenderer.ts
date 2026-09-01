import { AssetManager } from '@/services/AssetManager';
import type { Entity } from '@/types';
import {
    getMageVfxDefinition,
    getMageVfxDefinitionForSource,
    type MageVfxAssetDefinition,
} from './MageVfxManifest';
import { drawMageVfxFrame } from './MageVfxPhasePlayer';
import {
    clampMageVfxUnit,
    sampleMageVfxEllipse,
    sortMageVfxBodiesByDepth,
    type MageVfxVector,
} from './MageVfxMotion';
import { prefersReducedMageVfxMotion } from './MageVfxAccessibility';

const UPGRADE_ENTITIES = getMageVfxDefinition('VFX_XUANSHI_UPGRADE_ENTITIES');

/**
 * Every pair is one object seen from the front and side. The atlas must never
 * be advanced as a sixteen-frame animation; motion belongs to the bodies below.
 */
export const MAGE_UPGRADE_ENTITY_FRAMES = {
    VOID_ARMOR: { front: 0, side: 1 },
    PAPER_CLONE: { front: 2, side: 3 },
    MANTRA_KNOT: { front: 4, side: 5 },
    METAL_TOKEN: { front: 6, side: 7 },
    WATER_TOKEN: { front: 8, side: 9 },
    WOOD_TOKEN: { front: 10, side: 11 },
    FIRE_TOKEN: { front: 12, side: 13 },
    EARTH_TOKEN: { front: 14, side: 15 },
} as const;

type MageUpgradeEntityKind = keyof typeof MAGE_UPGRADE_ENTITY_FRAMES;
export type MageUpgradeDepthPass = 'behind' | 'front' | 'all';

interface MageUpgradeRuntimeModifiers {
    hasVoidArmor?: boolean;
    voidArmorStacks?: number;
    hasPaperClone?: boolean;
    hasMantraChanting?: boolean;
    mageBlockVfxTimer?: number;
    mageBlockVfxSource?: 'void_armor' | 'paper_clone';
}

interface MageUpgradeRuntimeEntity extends Entity {
    mageBlockVfxTimer?: number;
    mageBlockVfxSource?: 'void_armor' | 'paper_clone';
    modifiers?: Entity['modifiers'] & MageUpgradeRuntimeModifiers;
}

interface MageUpgradeEntitySize {
    width: number;
    height: number;
}

const UPGRADE_ENTITY_SIZES: Readonly<Record<MageUpgradeEntityKind, MageUpgradeEntitySize>> = {
    VOID_ARMOR: { width: 34, height: 40 },
    PAPER_CLONE: { width: 40, height: 50 },
    MANTRA_KNOT: { width: 22, height: 28 },
    METAL_TOKEN: { width: 29, height: 35 },
    WATER_TOKEN: { width: 29, height: 31 },
    WOOD_TOKEN: { width: 28, height: 34 },
    FIRE_TOKEN: { width: 28, height: 35 },
    EARTH_TOKEN: { width: 29, height: 32 },
};

// Restore the companion-object staging seen in the local 8/31 gameplay proof:
// readable paper bodies circle the mage's head/shoulders instead of shrinking
// into a status HUD. At 60 Hz the 0.022-radian step completes one restrained
// orbit in roughly 4.8 seconds.
const UPGRADE_ORBIT_CENTER_Y = -91;
const UPGRADE_ORBIT_RADIUS_X = 52;
const UPGRADE_ORBIT_RADIUS_Y = 27;
const UPGRADE_ORBIT_SPEED = 0.022;

interface MageUpgradeEntityResources {
    image: HTMLCanvasElement | HTMLImageElement;
    definition: MageVfxAssetDefinition;
}

interface MageUpgradeEntityBody {
    id: string;
    kind: MageUpgradeEntityKind;
    position: MageVfxVector;
    tangent: MageVfxVector;
    depth: number;
    opacity: number;
    rotation: number;
    scale: number;
    stackCount?: number;
    stackCapacity?: number;
    blockSource?: 'void_armor' | 'paper_clone';
}

let upgradeEntityRecoveryPromise: Promise<unknown> | null = null;
let upgradeEntityRecoveryRetryAt = 0;
let upgradeEntityRecoveryRounds = 0;
const MAX_UPGRADE_ENTITY_RECOVERY_ROUNDS = 3;

const requestUpgradeEntityRecovery = (): void => {
    const now = Date.now();
    if (
        upgradeEntityRecoveryPromise
        || now < upgradeEntityRecoveryRetryAt
        || upgradeEntityRecoveryRounds >= MAX_UPGRADE_ENTITY_RECOVERY_ROUNDS
    ) return;

    upgradeEntityRecoveryRounds += 1;
    upgradeEntityRecoveryPromise = AssetManager
        .ensureLoaded(UPGRADE_ENTITIES.assetId)
        .then((image) => {
            if (image) {
                upgradeEntityRecoveryRounds = 0;
                upgradeEntityRecoveryRetryAt = 0;
                return;
            }
            upgradeEntityRecoveryRetryAt = Date.now() + 5000 * upgradeEntityRecoveryRounds;
        }, () => {
            upgradeEntityRecoveryRetryAt = Date.now() + 5000 * upgradeEntityRecoveryRounds;
        })
        .finally(() => {
            upgradeEntityRecoveryPromise = null;
        });
};

const getUpgradeEntityResources = (): MageUpgradeEntityResources | null => {
    const image = AssetManager.get(UPGRADE_ENTITIES.assetId);
    (globalThis as typeof globalThis & { __mageUpgradeAtlasLoaded?: boolean })
        .__mageUpgradeAtlasLoaded = Boolean(image);
    if (!image) {
        requestUpgradeEntityRecovery();
        return null;
    }
    return {
        image,
        definition: getMageVfxDefinitionForSource(
            UPGRADE_ENTITIES.assetId,
            AssetManager.getResolvedSource(UPGRADE_ENTITIES.assetId),
        ),
    };
};

export const hasMageUpgradeEntityAtlas = (): boolean =>
    AssetManager.get(UPGRADE_ENTITIES.assetId) !== null;

const normalizeBlockSource = (source: string | undefined): string =>
    (source || '').trim().toLowerCase().replace(/[-\s]+/g, '_');

const blockSourceMatches = (
    bodySource: MageUpgradeEntityBody['blockSource'],
    requestedSource: string,
): boolean => {
    if (!bodySource) return false;
    if (!requestedSource) return true;
    if (bodySource === 'void_armor') {
        return requestedSource.includes('void') || requestedSource.includes('armor');
    }
    return requestedSource.includes('paper') || requestedSource.includes('clone');
};

const applyBlockRebound = (
    body: MageUpgradeEntityBody,
    timer: number,
    source: string,
): MageUpgradeEntityBody => {
    if (timer <= 0 || !blockSourceMatches(body.blockSource, source)) return body;

    // The optional hook is expected to count down for about eighteen ticks.
    // Accepting 0..1 also makes the renderer usable with normalized timers.
    const remaining = clampMageVfxUnit(timer <= 1 ? timer : timer / 18);
    const progress = 1 - remaining;
    const impulse = Math.sin(progress * Math.PI);
    return {
        ...body,
        position: {
            x: body.position.x,
            y: body.position.y - impulse * 4,
        },
        scale: body.scale * (1 + impulse * 0.12),
        rotation: body.rotation + Math.sin(progress * Math.PI * 2) * 0.025,
    };
};

const drawStatusPips = (
    ctx: CanvasRenderingContext2D,
    count: number,
    capacity: number,
): void => {
    const safeCapacity = Math.max(1, Math.floor(capacity));
    const safeCount = Math.min(safeCapacity, Math.max(0, Math.floor(count)));
    const pipSize = 2;
    const pipGap = 1;
    const totalWidth = safeCapacity * pipSize + (safeCapacity - 1) * pipGap;
    const startX = -Math.floor(totalWidth / 2);

    for (let index = 0; index < safeCapacity; index += 1) {
        ctx.fillStyle = index < safeCount ? '#d7b96f' : 'rgba(77, 71, 60, 0.72)';
        ctx.fillRect(startX + index * (pipSize + pipGap), 12, pipSize, pipSize);
    }
};

const drawUpgradeBody = (
    ctx: CanvasRenderingContext2D,
    resources: MageUpgradeEntityResources,
    body: MageUpgradeEntityBody,
): void => {
    const frames = MAGE_UPGRADE_ENTITY_FRAMES[body.kind];
    const size = UPGRADE_ENTITY_SIZES[body.kind];
    const sideView = Math.abs(body.tangent.x) > Math.abs(body.tangent.y);
    const frame = sideView ? frames.side : frames.front;
    const horizontalFacing = sideView && body.tangent.x < 0 ? -1 : 1;
    const drawWidth = Math.max(1, Math.round(size.width * body.scale));
    const drawHeight = Math.max(1, Math.round(size.height * body.scale));

    ctx.save();
    ctx.translate(Math.round(body.position.x), Math.round(body.position.y));
    if (body.rotation) ctx.rotate(body.rotation);
    if (horizontalFacing < 0) ctx.scale(-1, 1);
    ctx.globalAlpha *= clampMageVfxUnit(body.opacity);
    ctx.globalCompositeOperation = 'source-over';
    drawMageVfxFrame(
        ctx,
        resources.image,
        resources.definition,
        frame,
        drawWidth,
        drawHeight,
    );
    if (body.stackCount !== undefined && body.stackCapacity !== undefined) {
        drawStatusPips(ctx, body.stackCount, body.stackCapacity);
    }
    ctx.restore();
};

const getMantraStacks = (player: MageUpgradeRuntimeEntity): number => {
    if (!player.modifiers?.hasMantraChanting) return 0;
    const reportedStacks = Number.isFinite(player.mantraStacks)
        ? player.mantraStacks!
        : Math.floor(Math.max(0, player.stationaryTimer || 0) / 60);
    return Math.min(5, Math.max(0, Math.floor(reportedStacks)));
};

const getVoidArmorStacks = (player: MageUpgradeRuntimeEntity): number => {
    if (!player.modifiers?.hasVoidArmor) return 0;
    return Math.min(2, Math.max(1, Math.floor(player.modifiers.voidArmorStacks || 1)));
};

const buildPlayerUpgradeBodies = (
    player: MageUpgradeRuntimeEntity,
    time: number,
): MageUpgradeEntityBody[] => {
    const bodies: MageUpgradeEntityBody[] = [];
    const armorStacks = getVoidArmorStacks(player);
    const mantraStacks = getMantraStacks(player);
    const hasPaperClone = Boolean(player.modifiers?.hasPaperClone);
    const reducedMotion = prefersReducedMageVfxMotion();
    const indicators: Array<Pick<
        MageUpgradeEntityBody,
        'id' | 'kind' | 'scale' | 'stackCount' | 'stackCapacity' | 'blockSource'
    >> = [];

    if (armorStacks > 0) {
        indicators.push({
            id: 'void-armor-status',
            kind: 'VOID_ARMOR',
            scale: 0.68,
            stackCount: armorStacks,
            stackCapacity: 2,
            blockSource: 'void_armor',
        });
    }
    if (hasPaperClone) {
        indicators.push({
            id: 'paper-clone-status',
            kind: 'PAPER_CLONE',
            // The doll is a companion body, not a sixteen-pixel buff icon.
            // 0.72 restores a 34..37 px silhouette beside the live actor.
            scale: 0.72,
            blockSource: 'paper_clone',
        });
    }
    if (mantraStacks > 0) {
        indicators.push({
            id: 'mantra-knot-status',
            kind: 'MANTRA_KNOT',
            scale: 0.78,
            stackCount: mantraStacks,
            stackCapacity: 5,
        });
    }

    indicators.forEach((indicator, index) => {
        const angle = -Math.PI / 2
            + (index / Math.max(1, indicators.length)) * Math.PI * 2
            + (reducedMotion ? 0 : time * UPGRADE_ORBIT_SPEED);
        const orbit = sampleMageVfxEllipse({
            angle,
            radiusX: UPGRADE_ORBIT_RADIUS_X,
            radiusY: UPGRADE_ORBIT_RADIUS_Y,
            angularVelocity: reducedMotion ? 0 : UPGRADE_ORBIT_SPEED,
        });
        const depthUnit = clampMageVfxUnit(
            (orbit.depth / UPGRADE_ORBIT_RADIUS_Y + 1) / 2,
        );
        bodies.push({
            ...indicator,
            position: {
                x: orbit.position.x,
                y: UPGRADE_ORBIT_CENTER_Y + orbit.position.y,
            },
            tangent: orbit.tangent,
            depth: orbit.depth,
            opacity: 0.84 + depthUnit * 0.14,
            scale: indicator.scale * (0.93 + depthUnit * 0.1),
            rotation: reducedMotion ? 0 : orbit.tangent.x * 0.045,
        });
    });

    const timer = Math.max(
        0,
        player.mageBlockVfxTimer
            ?? player.modifiers?.mageBlockVfxTimer
            ?? 0,
    );
    const source = normalizeBlockSource(
        player.mageBlockVfxSource ?? player.modifiers?.mageBlockVfxSource,
    );
    return reducedMotion
        ? bodies
        : bodies.map((body) => applyBlockRebound(body, timer, source));
};

/**
 * Draw compact upgrade-state concepts in the player's already-translated local
 * coordinate system. Persistent physical objects orbit the upper body and use
 * the actor as a real depth divider; stack count is encoded by tiny pips.
 */
export const renderMageUpgradeEntities = (
    ctx: CanvasRenderingContext2D,
    entity: Entity,
    time: number,
    pass: MageUpgradeDepthPass = 'all',
): boolean => {
    const resources = getUpgradeEntityResources();
    if (!resources) return false;
    const bodies = sortMageVfxBodiesByDepth(
        buildPlayerUpgradeBodies(entity as MageUpgradeRuntimeEntity, time),
    );
    for (const body of bodies) {
        if (pass === 'behind' && body.depth >= 0) continue;
        if (pass === 'front' && body.depth < 0) continue;
        drawUpgradeBody(ctx, resources, body);
    }
    return true;
};

const FIVE_ELEMENT_KINDS: readonly MageUpgradeEntityKind[] = [
    'METAL_TOKEN',
    'WOOD_TOKEN',
    'WATER_TOKEN',
    'FIRE_TOKEN',
    'EARTH_TOKEN',
];

/**
 * World-space replacement for the old procedural guardian. Asset absence is
 * reported to the caller so it can perform an all-or-nothing legacy fallback.
 */
export const renderMageFiveElementsToken = (
    ctx: CanvasRenderingContext2D,
    entity: Entity,
    time: number,
    phase: number,
): boolean => {
    const resources = getUpgradeEntityResources();
    if (!resources) return false;

    const safePhase = ((Math.floor(phase) % FIVE_ELEMENT_KINDS.length)
        + FIVE_ELEMENT_KINDS.length) % FIVE_ELEMENT_KINDS.length;
    const escortSide = (entity.facing || 1) < 0 ? -1 : 1;
    const escortPhase = time * 0.045 + safePhase * 0.7;
    const escortOffset = {
        x: escortSide * (32 + Math.cos(escortPhase) * 4),
        y: -43 + Math.sin(escortPhase) * 8,
    };
    drawUpgradeBody(ctx, resources, {
        id: `five-elements-${safePhase}`,
        kind: FIVE_ELEMENT_KINDS[safePhase],
        position: {
            x: entity.pos.x + escortOffset.x,
            y: entity.pos.y + escortOffset.y,
        },
        tangent: {
            x: -Math.sin(escortPhase) * escortSide,
            y: Math.cos(escortPhase),
        },
        depth: entity.pos.y + Math.sin(escortPhase) * 8,
        opacity: 0.88,
        rotation: Math.sin(escortPhase * 0.7) * 0.04,
        scale: 1,
    });
    return true;
};
