import { AssetManager } from '@/services/AssetManager';
import type { Entity } from '@/types';
import {
    MAGE_BRANCH_ENTITY_FRAMES,
    renderMageBranchEntity,
} from './MageBranchVfxRenderer';
import {
    getMageVfxDefinition,
    getMageVfxDefinitionForSource,
    type MageVfxAssetDefinition,
} from './MageVfxManifest';
import { drawMageVfxFrame, resolveMageVfxNormalizedFrame } from './MageVfxPhasePlayer';
import { clampMageVfxUnit, easeMageVfxOutCubic } from './MageVfxMotion';
import { prefersReducedMageVfxMotion } from './MageVfxAccessibility';

const S1_EDICT = getMageVfxDefinition('VFX_XUANSHI_S1_EDICT');

export type MageTalismanMarkDepthPass = 'behind' | 'front' | 'all';

interface LoadedSoulEdict {
    image: HTMLCanvasElement | HTMLImageElement;
    definition: MageVfxAssetDefinition;
}

interface SoulEdictParams {
    mageVfxPhase?: string;
    impactPhase?: string;
    eventType?: string;
    detonate?: boolean;
    mageBranchEvent?: string;
    showStunSeal?: boolean;
    incomingDirection?: { x: number; y: number };
    markStack?: number;
}

const getSoulEdictAsset = (): LoadedSoulEdict | null => {
    const image = AssetManager.get(S1_EDICT.assetId);
    if (!image) return null;
    return {
        image,
        definition: getMageVfxDefinitionForSource(
            S1_EDICT.assetId,
            AssetManager.getResolvedSource(S1_EDICT.assetId),
        ),
    };
};

const entityLifeProgress = (entity: Entity): number => {
    const maxDuration = Math.max(1, entity.maxDuration || entity.duration || 1);
    return clampMageVfxUnit(1 - (entity.duration || 0) / maxDuration);
};

const getImpactPhase = (projectile: Entity): 'stamp' | 'detonate' => {
    const params = (projectile.params || {}) as SoulEdictParams;
    const phase = (params.mageVfxPhase || params.impactPhase || '').toLowerCase();
    if (phase === 'detonate' || phase === 'explosion' || phase === 'burst') return 'detonate';
    if (phase === 'stamp' || phase === 'contact' || phase === 'mark') return 'stamp';
    const eventType = (params.eventType || '').toLowerCase();
    return params.detonate === true
        || projectile.teslaDetonation === true
        || eventType.includes('detonat')
        || eventType.includes('explosion')
        || eventType.includes('burst')
        ? 'detonate'
        : 'stamp';
};

const getV6ImpactFrame = (
    phase: 'stamp' | 'detonate',
    progress: number,
    reducedMotion: boolean,
): number => {
    if (phase === 'stamp') {
        if (reducedMotion) return progress < 0.45 ? 1 : 3;
        return Math.min(3, Math.floor(progress * 4));
    }
    if (reducedMotion) return progress < 0.62 ? 10 : 15;
    return 8 + Math.min(7, Math.floor(progress * 8));
};

/** Persistent S1 state: one compact authored seal sits on the enemy foot plane
 * while the exact count lives in a small head badge. This keeps the character
 * silhouette readable even at the nine-mark cap. Only the newly applied mark
 * receives contact motion; existing state stays still. */
export const renderMageTalismanStackMarks = (
    ctx: CanvasRenderingContext2D,
    enemy: Entity,
    _time: number,
    pass: MageTalismanMarkDepthPass = 'all',
): boolean => {
    const stackCount = Math.min(9, Math.max(0, Math.floor(enemy.talismanStacks || 0)));
    const asset = getSoulEdictAsset();
    if (enemy.type !== 'enemy' || stackCount <= 0 || enemy.deathTimer || !asset) return false;

    const frame = asset.definition.grid.frames >= 16
        ? 4 + Math.min(3, Math.floor((stackCount - 1) * 4 / 9))
        : resolveMageVfxNormalizedFrame(asset.definition, Math.min(0.99, stackCount / 9), 'stamp').frame;
    const size = Math.max(42, Math.min(54, enemy.radius * 1.08));
    const changedAgeMs = Math.max(0, Date.now() - (enemy.talismanStackChangedAt || 0));
    const newestProgress = changedAgeMs < 180 ? changedAgeMs / 180 : 1;
    const newestEnvelope = changedAgeMs < 180
        ? Math.sin(newestProgress * Math.PI)
        : 0;
    const contactScale = 1 + newestEnvelope * 0.12;
    const contactLift = newestEnvelope * 4;

    ctx.save();
    ctx.translate(
        Math.round(enemy.pos.x),
        Math.round(enemy.pos.y + 7 - contactLift),
    );
    if (pass !== 'all') {
        ctx.beginPath();
        if (pass === 'behind') ctx.rect(-size, -size, size * 2, size);
        else ctx.rect(-size, 0, size * 2, size);
        ctx.clip();
    }
    ctx.scale(contactScale, contactScale);
    ctx.globalAlpha = (pass === 'behind' ? 0.38 : 0.66)
        + newestEnvelope * (pass === 'behind' ? 0.05 : 0.12);
    ctx.globalCompositeOperation = asset.definition.blend;
    drawMageVfxFrame(ctx, asset.image, asset.definition, frame, size, size);
    ctx.restore();

    if (pass === 'front' || pass === 'all') {
        const headY = enemy.pos.y - Math.max(44, enemy.radius * 1.5);
        ctx.save();
        ctx.translate(Math.round(enemy.pos.x), Math.round(headY - newestEnvelope * 3));
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#182d35';
        ctx.globalAlpha = 0.86;
        ctx.beginPath();
        ctx.ellipse(0, 0, 10, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = stackCount >= 9 ? '#bd6741' : '#88734b';
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.fillStyle = '#d2c6a3';
        ctx.globalAlpha = 0.94;
        ctx.font = 'bold 10px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(stackCount), 0, 0.5);
        ctx.restore();
    }
    return true;
};

/** S1 contact and detonation are authored frames. Runtime owns only phase
 * selection, easing and the optional branch-status tag. */
export const renderMageSoulEdictImpact = (
    ctx: CanvasRenderingContext2D,
    projectile: Entity,
): void => {
    const asset = getSoulEdictAsset();
    if (!asset) return;
    const progress = entityLifeProgress(projectile);
    const phase = getImpactPhase(projectile);
    const reducedMotion = prefersReducedMageVfxMotion();
    const frame = asset.definition.grid.frames >= 16
        ? getV6ImpactFrame(phase, progress, reducedMotion)
        : resolveMageVfxNormalizedFrame(asset.definition, progress, phase).frame;
    const baseSize = phase === 'stamp'
        ? Math.max(62, Math.min(72, (projectile.radius || 72) * 0.94))
        : Math.max(78, Math.min(90, (projectile.radius || 72) * 1.18));
    const eased = easeMageVfxOutCubic(progress);
    const scale = phase === 'stamp'
        ? 0.94 + eased * 0.06
        : 0.97 + Math.sin(progress * Math.PI) * (reducedMotion ? 0.015 : 0.055);
    const fadeStart = phase === 'stamp' ? 0.68 : 0.8;
    const opacity = progress > fadeStart
        ? Math.pow(1 - clampMageVfxUnit((progress - fadeStart) / (1 - fadeStart)), 0.7)
        : phase === 'stamp' ? 0.88 : 0.94;

    const params = (projectile.params || {}) as SoulEdictParams;
    const incoming = params.incomingDirection;
    const incomingLength = incoming ? Math.hypot(incoming.x, incoming.y) : 0;
    const direction = incomingLength > 0.001
        ? { x: incoming!.x / incomingLength, y: incoming!.y / incomingLength }
        : { x: 0, y: 1 };
    const directionalSettle = phase === 'stamp'
        ? 1 - easeMageVfxOutCubic(clampMageVfxUnit(progress / 0.38))
        : 0;

    ctx.save();
    ctx.translate(
        Math.round(projectile.pos.x - direction.x * 11 * directionalSettle),
        Math.round(projectile.pos.y + (phase === 'stamp' ? 8 : 7)
            - direction.y * 7 * directionalSettle),
    );
    ctx.scale(scale, scale);
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = asset.definition.blend;
    drawMageVfxFrame(ctx, asset.image, asset.definition, frame, baseSize, baseSize);
    ctx.restore();

    const isNineSeal = params.mageBranchEvent === 'nine_seal'
        || params.eventType === 'nine_seal';
    if (isNineSeal && params.showStunSeal !== false) {
        renderMageBranchEntity(ctx, {
            id: 'nine-seal-stun-tag-' + projectile.id,
            frame: MAGE_BRANCH_ENTITY_FRAMES.STUN_SEAL_TAG,
            position: {
                x: projectile.pos.x,
                y: projectile.pos.y - 62 - Math.sin(progress * Math.PI) * 7,
            },
            depth: projectile.pos.y + 1,
            rotation: 0,
            opacity: Math.sin(Math.PI * progress) * 0.82,
            scale: 0.76,
        });
    }
};
