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
    sortMageVfxBodiesByDepth,
    type MageVfxVector,
} from './MageVfxMotion';

const BRANCH_ENTITIES = getMageVfxDefinition('VFX_XUANSHI_BRANCH_ENTITIES');

/**
 * The branch sheet is an entity atlas, not a sixteen-frame animation.
 * Every slot has one semantic role and is positioned, rotated and sorted by
 * gameplay code. Keep this mapping in one place so callers cannot accidentally
 * play the whole atlas as a movie.
 */
export const MAGE_BRANCH_ENTITY_FRAMES = {
    NINE_SEAL_RING: 0,
    TALISMAN_STORM_DART: 1,
    THUNDER_CONTACT_STAMP: 2,
    STUN_SEAL_TAG: 3,
    REWRITE_CAPTURE_SHELL: 4,
    REWRITTEN_PROJECTILE: 5,
    GRAVITY_CORNER_SEAL: 6,
    GRAVITY_DEBRIS: 7,
    VOID_GATE_LEFT_PILLAR: 8,
    VOID_GATE_RIGHT_PILLAR: 9,
    QIMEN_MARKER: 10,
    VOID_GATE_PROJECTILE: 11,
    THUNDER_TALISMAN: 12,
    VULNERABILITY_MARK: 13,
    SOUL_KNOT: 14,
    CHAOS_ARMOR_PLATE: 15,
} as const;

export type MageBranchEntityFrame =
    (typeof MAGE_BRANCH_ENTITY_FRAMES)[keyof typeof MAGE_BRANCH_ENTITY_FRAMES];

interface MageBranchEntitySize {
    width: number;
    height: number;
}

/**
 * Fixed world sizes preserve the authored grain and line weight. A gameplay
 * radius may change the positions of these bodies, never their texture size.
 */
const BRANCH_ENTITY_SIZES: Readonly<Record<MageBranchEntityFrame, MageBranchEntitySize>> = {
    [MAGE_BRANCH_ENTITY_FRAMES.NINE_SEAL_RING]: { width: 112, height: 112 },
    [MAGE_BRANCH_ENTITY_FRAMES.TALISMAN_STORM_DART]: { width: 74, height: 54 },
    [MAGE_BRANCH_ENTITY_FRAMES.THUNDER_CONTACT_STAMP]: { width: 72, height: 72 },
    [MAGE_BRANCH_ENTITY_FRAMES.STUN_SEAL_TAG]: { width: 48, height: 76 },
    [MAGE_BRANCH_ENTITY_FRAMES.REWRITE_CAPTURE_SHELL]: { width: 82, height: 76 },
    [MAGE_BRANCH_ENTITY_FRAMES.REWRITTEN_PROJECTILE]: { width: 76, height: 54 },
    [MAGE_BRANCH_ENTITY_FRAMES.GRAVITY_CORNER_SEAL]: { width: 76, height: 84 },
    [MAGE_BRANCH_ENTITY_FRAMES.GRAVITY_DEBRIS]: { width: 58, height: 54 },
    [MAGE_BRANCH_ENTITY_FRAMES.VOID_GATE_LEFT_PILLAR]: { width: 72, height: 86 },
    [MAGE_BRANCH_ENTITY_FRAMES.VOID_GATE_RIGHT_PILLAR]: { width: 72, height: 86 },
    [MAGE_BRANCH_ENTITY_FRAMES.QIMEN_MARKER]: { width: 76, height: 52 },
    [MAGE_BRANCH_ENTITY_FRAMES.VOID_GATE_PROJECTILE]: { width: 82, height: 58 },
    [MAGE_BRANCH_ENTITY_FRAMES.THUNDER_TALISMAN]: { width: 46, height: 88 },
    [MAGE_BRANCH_ENTITY_FRAMES.VULNERABILITY_MARK]: { width: 72, height: 72 },
    [MAGE_BRANCH_ENTITY_FRAMES.SOUL_KNOT]: { width: 52, height: 52 },
    [MAGE_BRANCH_ENTITY_FRAMES.CHAOS_ARMOR_PLATE]: { width: 54, height: 68 },
};

export interface MageBranchEntityBody {
    id: number | string;
    frame: MageBranchEntityFrame;
    position: MageVfxVector;
    depth: number;
    rotation?: number;
    opacity?: number;
    scale?: number;
}

interface MageBranchEntityResources {
    image: HTMLCanvasElement | HTMLImageElement;
    definition: MageVfxAssetDefinition;
}

const getBranchEntityResources = (): MageBranchEntityResources | null => {
    const image = AssetManager.get(BRANCH_ENTITIES.assetId);
    if (!image) return null;
    return {
        image,
        definition: getMageVfxDefinitionForSource(
            BRANCH_ENTITIES.assetId,
            AssetManager.getResolvedSource(BRANCH_ENTITIES.assetId),
        ),
    };
};

export const hasMageBranchEntityAtlas = (): boolean =>
    AssetManager.get(BRANCH_ENTITIES.assetId) !== null;

const drawBranchEntityWithResources = (
    ctx: CanvasRenderingContext2D,
    resources: MageBranchEntityResources,
    body: MageBranchEntityBody,
): void => {
    const size = BRANCH_ENTITY_SIZES[body.frame];
    ctx.save();
    ctx.translate(
        Math.round(body.position.x),
        Math.round(body.position.y),
    );
    if (body.rotation) ctx.rotate(body.rotation);
    if (body.scale !== undefined) ctx.scale(body.scale, body.scale);
    ctx.globalAlpha *= clampMageVfxUnit(body.opacity ?? 1);
    ctx.globalCompositeOperation = 'source-over';
    drawMageVfxFrame(
        ctx,
        resources.image,
        resources.definition,
        body.frame,
        size.width,
        size.height,
    );
    ctx.restore();
};

/** Draw one fixed-grain body in world coordinates. */
export const renderMageBranchEntity = (
    ctx: CanvasRenderingContext2D,
    body: MageBranchEntityBody,
): boolean => {
    const resources = getBranchEntityResources();
    if (!resources) return false;
    drawBranchEntityWithResources(ctx, resources, body);
    return true;
};

/** Draw independent bodies in stable 2.5D depth order. */
export const renderMageBranchEntityBodies = (
    ctx: CanvasRenderingContext2D,
    bodies: readonly MageBranchEntityBody[],
): boolean => {
    const resources = getBranchEntityResources();
    if (!resources) return false;
    for (const body of sortMageVfxBodiesByDepth(bodies)) {
        drawBranchEntityWithResources(ctx, resources, body);
    }
    return true;
};

export interface MageNineSealRingOptions {
    center: MageVfxVector;
    time: number;
    opacity?: number;
    rotationOffset?: number;
}

export const renderMageNineSealRing = (
    ctx: CanvasRenderingContext2D,
    options: MageNineSealRingOptions,
): boolean => renderMageBranchEntity(ctx, {
    id: 'nine-seal-ring',
    frame: MAGE_BRANCH_ENTITY_FRAMES.NINE_SEAL_RING,
    position: options.center,
    depth: options.center.y,
    // A slow, code-owned turn keeps the seal readable instead of behaving as
    // an animation loop or a high-speed glowing wheel.
    rotation: (options.rotationOffset || 0) + options.time * 0.004,
    opacity: options.opacity,
});

export interface MageRewrittenProjectileOptions {
    position: MageVfxVector;
    velocity: MageVfxVector;
    opacity?: number;
}

export const renderMageRewrittenProjectile = (
    ctx: CanvasRenderingContext2D,
    projectile: Entity | MageRewrittenProjectileOptions,
): boolean => {
    const isEntity = 'pos' in projectile;
    const position = isEntity ? projectile.pos : projectile.position;
    const velocity = projectile.velocity;
    const opacity = isEntity ? projectile.alpha : projectile.opacity;
    const rotation = Math.abs(velocity.x) + Math.abs(velocity.y) > 0.001
        ? Math.atan2(velocity.y, velocity.x)
        : 0;
    return renderMageBranchEntity(ctx, {
        id: 'rewritten-projectile',
        frame: MAGE_BRANCH_ENTITY_FRAMES.REWRITTEN_PROJECTILE,
        position,
        depth: position.y,
        rotation,
        opacity,
    });
};

export interface MageRewriteCaptureShellOptions {
    id: number | string;
    position: MageVfxVector;
    ageTicks: number;
    durationTicks?: number;
}

/**
 * A short state-driven capture envelope shown when an enemy projectile changes
 * ownership. Frame 4 is a static paper shell; code owns its expansion, turn and
 * fade, so the branch atlas is never interpreted as an animation strip.
 */
export const renderMageRewriteCaptureShell = (
    ctx: CanvasRenderingContext2D,
    options: MageRewriteCaptureShellOptions,
): boolean => {
    const durationTicks = Math.max(1, options.durationTicks || 10);
    const progress = clampMageVfxUnit(options.ageTicks / durationTicks);
    if (progress >= 1) return false;
    const direction = String(options.id).length % 2 === 0 ? 1 : -1;
    return renderMageBranchEntity(ctx, {
        id: 'rewrite-capture-' + options.id,
        frame: MAGE_BRANCH_ENTITY_FRAMES.REWRITE_CAPTURE_SHELL,
        position: options.position,
        depth: options.position.y - 0.5,
        rotation: direction * progress * 0.38,
        scale: 0.66 + progress * 0.72,
        opacity: Math.pow(1 - progress, 1.25) * 0.92,
    });
};

const renderVelocityAlignedBranchProjectile = (
    ctx: CanvasRenderingContext2D,
    projectile: Entity,
    frame: MageBranchEntityFrame,
    fallbackId: string,
): boolean => {
    const speed = Math.hypot(projectile.velocity.x, projectile.velocity.y);
    return renderMageBranchEntity(ctx, {
        id: projectile.id || fallbackId,
        frame,
        position: projectile.pos,
        depth: projectile.pos.y,
        rotation: speed > 0.001
            ? Math.atan2(projectile.velocity.y, projectile.velocity.x)
            : projectile.rotation || 0,
        opacity: projectile.alpha,
    });
};

/**
 * Wind-doctrine echo talisman. The atlas contributes only its paper body;
 * launch delay, steering, collision and lifetime all remain entity state.
 */
export const renderMageTalismanStormDart = (
    ctx: CanvasRenderingContext2D,
    projectile: Entity,
): boolean => renderVelocityAlignedBranchProjectile(
    ctx,
    projectile,
    MAGE_BRANCH_ENTITY_FRAMES.TALISMAN_STORM_DART,
    'talisman-storm-dart',
);

/** Code-driven servant talisman emitted through the S3 void gate. */
export const renderMageVoidGateProjectile = (
    ctx: CanvasRenderingContext2D,
    projectile: Entity,
): boolean => renderVelocityAlignedBranchProjectile(
    ctx,
    projectile,
    MAGE_BRANCH_ENTITY_FRAMES.VOID_GATE_PROJECTILE,
    'void-gate-projectile',
);

export interface MageVoidGateOptions {
    center: MageVfxVector;
    time: number;
    openProgress?: number;
    opacity?: number;
}

export const renderMageVoidGate = (
    ctx: CanvasRenderingContext2D,
    options: MageVoidGateOptions,
): boolean => {
    const openProgress = clampMageVfxUnit(options.openProgress ?? 1);
    const sideOffset = 34 + openProgress * 34;
    const lift = (1 - openProgress) * 34;
    const settle = Math.sin(options.time * 0.025) * 1.5;
    const opacity = (options.opacity ?? 1) * clampMageVfxUnit(openProgress * 2.4);
    return renderMageBranchEntityBodies(ctx, [
        {
            id: 'void-gate-left',
            frame: MAGE_BRANCH_ENTITY_FRAMES.VOID_GATE_LEFT_PILLAR,
            position: {
                x: options.center.x - sideOffset,
                y: options.center.y - lift + settle,
            },
            depth: options.center.y - 1,
            opacity,
        },
        {
            id: 'void-gate-right',
            frame: MAGE_BRANCH_ENTITY_FRAMES.VOID_GATE_RIGHT_PILLAR,
            position: {
                x: options.center.x + sideOffset,
                y: options.center.y - lift - settle,
            },
            depth: options.center.y + 1,
            opacity,
        },
    ]);
};

export interface MageQimenMarkersOptions {
    origin: MageVfxVector;
    destination: MageVfxVector;
    time: number;
    opacity?: number;
    pathProgress?: number;
}

export const renderMageQimenMarkers = (
    ctx: CanvasRenderingContext2D,
    options: MageQimenMarkersOptions,
): boolean => {
    const deltaX = options.destination.x - options.origin.x;
    const deltaY = options.destination.y - options.origin.y;
    const distance = Math.hypot(deltaX, deltaY);
    const pathAngle = Math.atan2(deltaY, deltaX);
    const breathe = 0.78 + Math.sin(options.time * 0.04) * 0.12;
    const opacity = (options.opacity ?? 1) * breathe;
    const reveal = clampMageVfxUnit(options.pathProgress ?? 1);
    const fragmentCount = Math.max(1, Math.min(7, Math.floor(distance / 92)));
    const bodies: MageBranchEntityBody[] = [
        {
            id: 'qimen-origin',
            frame: MAGE_BRANCH_ENTITY_FRAMES.QIMEN_MARKER,
            position: options.origin,
            depth: options.origin.y,
            rotation: pathAngle,
            opacity,
        },
        {
            id: 'qimen-destination',
            frame: MAGE_BRANCH_ENTITY_FRAMES.QIMEN_MARKER,
            position: options.destination,
            depth: options.destination.y,
            rotation: pathAngle + Math.PI,
            opacity,
        },
    ];

    // A short series of fixed-size paper traces records the spatial path.
    // Distance changes their count and placement, never their authored size.
    for (let index = 1; index <= fragmentCount; index += 1) {
        const fraction = index / (fragmentCount + 1);
        const fragmentReveal = clampMageVfxUnit(
            (reveal - fraction * 0.62) / 0.38,
        );
        if (fragmentReveal <= 0) continue;
        const side = index % 2 === 0 ? -1 : 1;
        const perpendicularOffset = side * Math.min(7, distance * 0.018);
        bodies.push({
            id: 'qimen-trace-' + index,
            frame: MAGE_BRANCH_ENTITY_FRAMES.QIMEN_MARKER,
            position: {
                x: options.origin.x + deltaX * fraction
                    - Math.sin(pathAngle) * perpendicularOffset,
                y: options.origin.y + deltaY * fraction
                    + Math.cos(pathAngle) * perpendicularOffset,
            },
            depth: options.origin.y + deltaY * fraction,
            rotation: pathAngle + (side < 0 ? Math.PI : 0),
            opacity: opacity * fragmentReveal * (0.74 + index * 0.025),
        });
    }

    return renderMageBranchEntityBodies(ctx, bodies);
};

export interface MageThunderTalismanFallOptions {
    ground: MageVfxVector;
    elapsedMs: number;
    startAltitude?: number;
    initialFallSpeed?: number;
    gravity?: number;
    planarVelocity?: MageVfxVector;
    planarAcceleration?: MageVfxVector;
}

export interface MageThunderTalismanFallSample {
    position: MageVfxVector;
    altitude: number;
    zVelocity: number;
    landed: boolean;
}

/**
 * Stateless ballistic sampler for deterministic replays. The sprite contains
 * no baked travel; callers may instead pass an Entity's own z/velocity state.
 */
export const sampleMageThunderTalismanFall = (
    options: MageThunderTalismanFallOptions,
): MageThunderTalismanFallSample => {
    const elapsedSeconds = Math.max(0, options.elapsedMs) / 1000;
    const startAltitude = Math.max(0, options.startAltitude ?? 210);
    const initialFallSpeed = Math.max(0, options.initialFallSpeed ?? 90);
    const gravity = Math.max(0, options.gravity ?? 1900);
    const planarVelocity = options.planarVelocity || { x: 0, y: 0 };
    const planarAcceleration = options.planarAcceleration || { x: 0, y: 0 };
    const travelledDown = initialFallSpeed * elapsedSeconds
        + gravity * elapsedSeconds * elapsedSeconds * 0.5;
    const altitude = Math.max(0, startAltitude - travelledDown);
    return {
        position: {
            x: options.ground.x
                + planarVelocity.x * elapsedSeconds
                + planarAcceleration.x * elapsedSeconds * elapsedSeconds * 0.5,
            y: options.ground.y
                + planarVelocity.y * elapsedSeconds
                + planarAcceleration.y * elapsedSeconds * elapsedSeconds * 0.5,
        },
        altitude,
        zVelocity: -(initialFallSpeed + gravity * elapsedSeconds),
        landed: altitude <= 0,
    };
};

export interface MageThunderTalismanRenderOptions {
    position: MageVfxVector;
    altitude?: number;
    planarVelocity?: MageVfxVector;
    opacity?: number;
}

export const renderMageThunderTalisman = (
    ctx: CanvasRenderingContext2D,
    options: MageThunderTalismanRenderOptions,
): boolean => {
    const planarVelocity = options.planarVelocity || { x: 0, y: 0 };
    const lean = Math.max(-0.28, Math.min(0.28, planarVelocity.x / 460));
    return renderMageBranchEntity(ctx, {
        id: 'tiangang-thunder-talisman',
        frame: MAGE_BRANCH_ENTITY_FRAMES.THUNDER_TALISMAN,
        position: {
            x: options.position.x,
            y: options.position.y - Math.max(0, options.altitude || 0),
        },
        // Depth remains anchored to the landing point while altitude controls
        // screen projection, so nearby ground bodies do not reorder randomly.
        depth: options.position.y,
        rotation: lean,
        opacity: options.opacity,
    });
};

export interface MageVulnerabilityMarkOptions {
    position: MageVfxVector;
    time: number;
    opacity?: number;
}

export const renderMageVulnerabilityMark = (
    ctx: CanvasRenderingContext2D,
    options: MageVulnerabilityMarkOptions,
): boolean => renderMageBranchEntity(ctx, {
    id: 'tiangang-vulnerability-mark',
    frame: MAGE_BRANCH_ENTITY_FRAMES.VULNERABILITY_MARK,
    position: options.position,
    depth: options.position.y,
    rotation: Math.sin(options.time * 0.015) * 0.025,
    opacity: (options.opacity ?? 1) * (0.72 + Math.sin(options.time * 0.035) * 0.12),
});
