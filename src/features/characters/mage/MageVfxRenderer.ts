import { AssetManager } from '@/services/AssetManager';
import { Entity } from '@/types';
import {
    getMageVfxDefinition,
    getMageVfxDefinitionForSource,
    type MageVfxAssetDefinition,
} from './MageVfxManifest';
import {
    drawMageVfxFrame,
    resolveMageVfxFrame,
    resolveMageVfxNormalizedFrame,
    resolveMageVfxPhaseFrame,
} from './MageVfxPhasePlayer';
import {
    clampMageVfxUnit,
    drawMageVfxMotionBodies,
    easeMageVfxOutCubic,
    getMageVfxDirectionFrame,
    type MageVfxMotionBody,
    type MageVfxVector,
    sampleMageVfxEllipse,
    sortMageVfxBodiesByDepth,
} from './MageVfxMotion';
import { renderMageBeidouPhysicalArray } from './MageBeidouVfxRenderer';
import { renderMageLiangyiPhysicalField } from './MageLiangyiVfxRenderer';
import {
    getMageUltimateRitualIgnitionAtMs,
    MAGE_COMBAT_TUNING,
} from './MageCombatTuning';
import {
    MAGE_BRANCH_ENTITY_FRAMES,
    renderMageBranchEntity,
    renderMageNineSealRing,
    renderMageQimenMarkers,
    renderMageRewriteCaptureShell,
    renderMageRewrittenProjectile,
    renderMageTalismanStormDart,
    renderMageVoidGateProjectile,
} from './MageBranchVfxRenderer';
import { prefersReducedMageVfxMotion } from './MageVfxAccessibility';

const BASIC_TALISMAN = getMageVfxDefinition('VFX_XUANSHI_BASIC_TALISMAN');
const BASIC_IMPACT = getMageVfxDefinition('VFX_XUANSHI_BASIC_IMPACT');
const S4_CORE = getMageVfxDefinition('VFX_XUANSHI_S4_CORE');
const S4_TALISMAN_8D = getMageVfxDefinition('VFX_XUANSHI_S4_TALISMAN_8D');
const S4_TALISMAN_FAMILY_12 = getMageVfxDefinition('VFX_XUANSHI_S4_TALISMAN_FAMILY_12');
const S4_PAPER_BURN_FRONT = getMageVfxDefinition('VFX_XUANSHI_S4_PAPER_BURN_FRONT');
const S4_LAMP_OIL_PLANE = getMageVfxDefinition('VFX_XUANSHI_S4_LAMP_OIL_PLANE');
const S4_LAMP_FLAME_BODY = getMageVfxDefinition('VFX_XUANSHI_S4_LAMP_FLAME_BODY');
const S4_INCENSE = getMageVfxDefinition('VFX_XUANSHI_S4_INCENSE');
const S4_RITUAL_MOTES = getMageVfxDefinition('VFX_XUANSHI_S4_RITUAL_MOTES');
const S4_IMPACT = getMageVfxDefinition('VFX_XUANSHI_S4_IMPACT');
const S4_LEGACY = getMageVfxDefinition(
    S4_CORE.fallbackAssetId || 'VFX_XUANSHI_S4_WANFU',
);

const entityLifeProgress = (entity: Entity): number => {
    const maxDuration = Math.max(1, entity.maxDuration || entity.duration || 1);
    return Math.max(0, Math.min(0.999999, 1 - (entity.duration || 0) / maxDuration));
};

interface MageProjectileVfxParams {
    sourcePos?: { x: number; y: number };
    originPos?: { x: number; y: number };
    targetPos?: { x: number; y: number };
    mageVfxPhase?: string;
    impactPhase?: string;
    eventType?: string;
    detonate?: boolean;
    mageBranchEvent?: string;
    showNineSealRing?: boolean;
    showStunSeal?: boolean;
    mageImpactCompact?: boolean;
    mageImpactVariant?: number;
    incomingDirection?: { x: number; y: number };
    markStack?: number;
}

const getProjectileVfxParams = (projectile: Entity): MageProjectileVfxParams =>
    (projectile.params || {}) as MageProjectileVfxParams;

const getTalismanTravelDirection = (projectile: Entity): { x: number; y: number } => {
    if (Math.hypot(projectile.velocity.x, projectile.velocity.y) > 0.001) {
        return projectile.velocity;
    }

    const params = getProjectileVfxParams(projectile);
    const sourcePos = params.sourcePos || params.originPos || projectile.homePos;
    if (projectile.targetPos && sourcePos) {
        return {
            x: projectile.targetPos.x - sourcePos.x,
            y: projectile.targetPos.y - sourcePos.y,
        };
    }
    if (projectile.targetPos) {
        return {
            x: projectile.targetPos.x - projectile.pos.x,
            y: projectile.targetPos.y - projectile.pos.y,
        };
    }
    return { x: 1, y: 0 };
};

const stableUnitFromId = (id: string): number => {
    let hash = 2166136261;
    for (let index = 0; index < id.length; index += 1) {
        hash ^= id.charCodeAt(index);
        hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0) / 0xffffffff;
};

/**
 * The generated eight-view sheet contains two true edge-on reference poses
 * (S/N). They are useful for authored orbit yaw, but not for a frequently fired
 * screen-plane projectile: at 48 px those 15–16 source pixels collapse to a
 * four-pixel needle and erase the paper/sigil silhouette. Keep the adjacent
 * face view while selecting its left/right yaw from the actual x component.
 */
const getReadableBasicTalismanFrame = (
    definition: MageVfxAssetDefinition,
    direction: MageVfxVector,
): number => {
    const frame = getMageVfxDirectionFrame(definition, direction);
    if (frame === 2) return direction.x < 0 ? 3 : 1;
    if (frame === 6) return direction.x < 0 ? 5 : 7;
    return frame;
};

export const renderMageSpiritTalisman = (
    ctx: CanvasRenderingContext2D,
    projectile: Entity,
    time: number,
): void => {
    // A storm echo remains visually absent during its explicit 40–80 ms
    // launch delay. Its body appears only when the entity begins moving.
    if (projectile.mageTalismanStormEcho
        && (projectile.mageLaunchDelayTicks || 0) > 0) {
        return;
    }

    const isRewritten = projectile.mageRewritten
        || projectile.mageRewriteState === 'REWRITTEN_FRIENDLY';
    if (isRewritten) {
        const rewriteAgeTicks = Math.max(
            0,
            time - (projectile.mageRewriteTime ?? time),
        );
        if (rewriteAgeTicks < 10) {
            renderMageRewriteCaptureShell(ctx, {
                id: projectile.id,
                position: projectile.pos,
                ageTicks: rewriteAgeTicks,
                durationTicks: 10,
            });
        }
        if (renderMageRewrittenProjectile(ctx, projectile)) return;
    }
    if (projectile.mageTalismanStormEcho
        && renderMageTalismanStormDart(ctx, projectile)) {
        return;
    }
    if (projectile.projectileType === 'VOID_SPIRIT_SWORD'
        && renderMageVoidGateProjectile(ctx, projectile)) {
        return;
    }

    const image = AssetManager.get(BASIC_TALISMAN.assetId);
    if (!image) return;
    const runtimeDefinition = getMageVfxDefinitionForSource(
        BASIC_TALISMAN.assetId,
        AssetManager.getResolvedSource(BASIC_TALISMAN.assetId),
    );
    const travelDirection = getTalismanTravelDirection(projectile);
    const frame = getReadableBasicTalismanFrame(
        runtimeDefinition,
        travelDirection,
    );
    const seed = stableUnitFromId(projectile.id);
    const bodyScale = 0.94 + seed * 0.08;
    const flutter = Math.sin(time * 0.075 + seed * Math.PI * 2);
    const altitude = 9 + seed * 3 + flutter * 1.8;

    // Keep the flying paper in the world rather than on top of the screen:
    // the body travels above a small, velocity-compressed ground shadow.
    ctx.save();
    ctx.translate(
        Math.round(projectile.pos.x - projectile.velocity.x * 0.2),
        Math.round(projectile.pos.y + 5),
    );
    ctx.fillStyle = '#182d35';
    ctx.globalAlpha = 0.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9 + seed * 2, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    // The authored atlas owns the eight observation angles. Runtime only
    // selects the velocity-tangent frame; it must not rotate or sidestep the
    // complete paper body, which makes the low-resolution silhouette wobble.
    ctx.translate(
        Math.round(projectile.pos.x),
        Math.round(projectile.pos.y - altitude),
    );
    ctx.rotate(flutter * 0.026);
    ctx.scale(1, 0.97 + flutter * 0.025);
    ctx.globalAlpha = 0.96;
    ctx.globalCompositeOperation = runtimeDefinition.blend;
    drawMageVfxFrame(
        ctx,
        image,
        runtimeDefinition,
        frame,
        runtimeDefinition.worldBounds.width * bodyScale,
        runtimeDefinition.worldBounds.height * bodyScale,
    );
    ctx.restore();
};

export type MageTalismanMarkDepthPass = 'behind' | 'front' | 'all';

/** Persistent BODY_ATTACHED marks for S1/S4 resonance. The projectile is the
 * physical paper; after contact it becomes a restrained nine-notch cinnabar
 * register around the target instead of leaving multiple full paper textures
 * stacked over the body. */
export const renderMageTalismanStackMarks = (
    ctx: CanvasRenderingContext2D,
    enemy: Entity,
    _time: number,
    pass: MageTalismanMarkDepthPass = 'all',
): boolean => {
    const stackCount = Math.min(9, Math.max(0, Math.floor(enemy.talismanStacks || 0)));
    if (enemy.type !== 'enemy' || stackCount <= 0 || enemy.deathTimer) return false;

    const radiusX = Math.max(34, enemy.radius + 20);
    const radiusY = radiusX * 0.34;
    const centerY = enemy.pos.y - Math.max(18, enemy.radius * 0.48);
    const drawBehind = pass === 'behind' || pass === 'all';
    const drawFront = pass === 'front' || pass === 'all';

    const drawRingHalf = (front: boolean): void => {
        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = '#263d45';
        ctx.lineWidth = 3;
        ctx.globalAlpha = front ? 0.58 : 0.34;
        ctx.beginPath();
        ctx.ellipse(
            enemy.pos.x,
            centerY,
            radiusX,
            radiusY,
            0,
            front ? 0 : Math.PI,
            front ? Math.PI : Math.PI * 2,
        );
        ctx.stroke();
        ctx.strokeStyle = '#88734b';
        ctx.lineWidth = 1;
        ctx.globalAlpha = front ? 0.56 : 0.28;
        ctx.stroke();
        ctx.restore();
    };

    if (drawBehind) drawRingHalf(false);
    if (drawFront) drawRingHalf(true);

    for (let index = 0; index < 9; index += 1) {
        const angle = -Math.PI / 2 + index / 9 * Math.PI * 2;
        const front = Math.sin(angle) >= 0;
        if ((front && !drawFront) || (!front && !drawBehind)) continue;
        const active = index < stackCount;
        const x = enemy.pos.x + Math.cos(angle) * radiusX;
        const y = centerY + Math.sin(angle) * radiusY;
        ctx.save();
        ctx.translate(Math.round(x), Math.round(y));
        ctx.rotate(Math.atan2(Math.cos(angle) * radiusY, -Math.sin(angle) * radiusX));
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#142228';
        ctx.globalAlpha = active ? (front ? 0.86 : 0.56) : 0.18;
        ctx.fillRect(-4, -3, 8, 8);
        ctx.fillStyle = active ? '#7d3029' : '#33474b';
        ctx.fillRect(-4, -5, 8, 7);
        ctx.strokeStyle = active ? '#b69a61' : '#465b5f';
        ctx.lineWidth = 1;
        ctx.strokeRect(-4, -5, 8, 7);
        if (active) {
            ctx.fillStyle = '#d2c6a3';
            ctx.globalAlpha = front ? 0.9 : 0.58;
            ctx.fillRect(-1, -3, 2, 3);
        }
        ctx.restore();
    }

    if (pass === 'front' || pass === 'all') {
        // The counter makes "hold to inscribe, release to detonate" readable
        // while the nine fixed notches reveal the cap and accumulated state.
        ctx.save();
        ctx.translate(
            Math.round(enemy.pos.x),
            Math.round(enemy.pos.y - Math.max(48, enemy.radius * 1.65)),
        );
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = '#182d35';
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.ellipse(0, 0, 12, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = stackCount >= 9 ? '#bd6741' : '#88734b';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#d2c6a3';
        ctx.font = 'bold 11px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(stackCount), 0, 0.5);
        ctx.restore();
    }
    return true;
};

export const renderMageTalismanImpact = (
    ctx: CanvasRenderingContext2D,
    projectile: Entity,
): void => {
    const params = getProjectileVfxParams(projectile);
    if (params.eventType === 'talisman_storm_contact') {
        const progress = entityLifeProgress(projectile);
        const envelope = Math.sin(Math.PI * clampMageVfxUnit(progress));
        if (renderMageBranchEntity(ctx, {
            id: 'talisman-storm-contact-' + projectile.id,
            frame: MAGE_BRANCH_ENTITY_FRAMES.THUNDER_CONTACT_STAMP,
            position: { x: projectile.pos.x, y: projectile.pos.y - 10 },
            depth: projectile.pos.y,
            rotation: (projectile.id.length % 5 - 2) * 0.035,
            opacity: Math.min(1, envelope * 1.45),
        })) {
            return;
        }
    }

    const image = AssetManager.get(BASIC_IMPACT.assetId);
    if (!image) return;
    const runtimeDefinition = getMageVfxDefinitionForSource(
        BASIC_IMPACT.assetId,
        AssetManager.getResolvedSource(BASIC_IMPACT.assetId),
    );
    const frame = resolveMageVfxNormalizedFrame(
        runtimeDefinition,
        entityLifeProgress(projectile),
        'impact',
    ).frame;
    const compact = params.mageImpactCompact === true;
    const variant = params.mageImpactVariant || 0;
    const impactSize = compact ? 36 : 48;
    const xOffset = compact ? (variant % 2 === 0 ? -4 : 4) : 0;
    const incoming = params.incomingDirection;
    const incomingLength = incoming ? Math.hypot(incoming.x, incoming.y) : 0;
    const direction = incomingLength > 0.001
        ? { x: incoming!.x / incomingLength, y: incoming!.y / incomingLength }
        : { x: 0, y: 1 };
    const progress = entityLifeProgress(projectile);
    const settle = 1 - easeMageVfxOutCubic(clampMageVfxUnit(progress / 0.36));
    ctx.save();
    ctx.translate(
        Math.round(projectile.pos.x + xOffset - direction.x * 8 * settle),
        Math.round(projectile.pos.y + 7 - direction.y * 5 * settle),
    );
    ctx.globalAlpha = compact ? 0.42 : 0.68;
    ctx.globalCompositeOperation = runtimeDefinition.blend;
    drawMageVfxFrame(ctx, image, runtimeDefinition, frame, impactSize, impactSize);
    ctx.restore();
};

type MageSoulEdictImpactPhase = 'stamp' | 'detonate';

const getMageSoulEdictImpactPhase = (projectile: Entity): MageSoulEdictImpactPhase => {
    const params = getProjectileVfxParams(projectile);
    const explicitPhase = (params.mageVfxPhase || params.impactPhase || '').toLowerCase();
    if (explicitPhase === 'detonate' || explicitPhase === 'explosion' || explicitPhase === 'burst') {
        return 'detonate';
    }
    if (explicitPhase === 'stamp' || explicitPhase === 'contact' || explicitPhase === 'mark') {
        return 'stamp';
    }

    const eventType = (params.eventType || '').toLowerCase();
    const projectileType = (projectile.projectileType || '').toLowerCase();
    const explicitDetonation = params.detonate === true
        || projectile.teslaDetonation === true
        || eventType.includes('detonat')
        || eventType.includes('explosion')
        || eventType.includes('burst')
        || projectileType === 'mage_soul_edict_impact'
        || projectileType.includes('detonation')
        || projectileType.includes('explosion');

    return explicitDetonation ? 'detonate' : 'stamp';
};

export const renderMageSoulEdictImpact = (
    ctx: CanvasRenderingContext2D,
    projectile: Entity,
): void => {
    const progress = entityLifeProgress(projectile);
    const phase = getMageSoulEdictImpactPhase(projectile);
    const isDetonation = phase === 'detonate';
    const reducedMotion = prefersReducedMageVfxMotion();
    const talismanImage = AssetManager.get(BASIC_TALISMAN.assetId);
    const talismanDefinition = getMageVfxDefinitionForSource(
        BASIC_TALISMAN.assetId,
        AssetManager.getResolvedSource(BASIC_TALISMAN.assetId),
    );
    const contactProgress = isDetonation
        ? 1
        : clampMageVfxUnit((progress - 0.3) / 0.42);
    const releaseProgress = isDetonation
        ? easeMageVfxOutCubic(clampMageVfxUnit(progress / 0.72))
        : 0;
    const fallProgress = isDetonation
        ? 1
        : easeMageVfxOutCubic(clampMageVfxUnit(progress / 0.62));
    const ground = {
        x: Math.round(projectile.pos.x),
        y: Math.round(projectile.pos.y - 8),
    };
    const altitude = isDetonation
        ? 14 + Math.sin(progress * Math.PI) * (reducedMotion ? 9 : 34)
        : (1 - fallProgress) * (reducedMotion ? 26 : 82);
    const paperOpacity = isDetonation
        ? Math.pow(1 - clampMageVfxUnit((progress - 0.68) / 0.32), 0.7)
        : 1;

    // Contact shadow and ink pressure stay on the ground plane. Their muted
    // material colors keep S1 in the same layer as the map and S4 altar.
    ctx.save();
    ctx.translate(ground.x, ground.y);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(16, 24, 25, 0.34)';
    ctx.globalAlpha = (0.26 + fallProgress * 0.5) * paperOpacity;
    ctx.beginPath();
    ctx.ellipse(0, 3, 13 + fallProgress * 10, 4 + fallProgress * 3, 0, 0, Math.PI * 2);
    ctx.fill();

    if (contactProgress > 0) {
        const settle = Math.sin(Math.min(1, contactProgress) * Math.PI);
        ctx.strokeStyle = '#263d45';
        ctx.lineWidth = 3;
        ctx.globalAlpha = (0.28 + settle * 0.16) * paperOpacity;
        ctx.beginPath();
        ctx.ellipse(
            0,
            1,
            24 + contactProgress * 28,
            10 + contactProgress * 12,
            0,
            0,
            Math.PI * 2,
        );
        ctx.stroke();
        ctx.strokeStyle = '#88734b';
        ctx.lineWidth = 1.5;
        ctx.globalAlpha = 0.36 * (1 - releaseProgress * 0.4) * paperOpacity;
        ctx.beginPath();
        ctx.ellipse(
            0,
            1,
            18 + contactProgress * 18,
            7 + contactProgress * 8,
            0,
            0,
            Math.PI * 2,
        );
        ctx.stroke();
    }
    ctx.restore();

    if (contactProgress > 0.08) {
        renderMageBranchEntity(ctx, {
            id: 'soul-edict-contact-' + projectile.id,
            frame: MAGE_BRANCH_ENTITY_FRAMES.THUNDER_CONTACT_STAMP,
            position: { x: ground.x, y: ground.y - 2 },
            depth: ground.y,
            rotation: Math.sin(progress * Math.PI) * 0.035,
            opacity: paperOpacity * (0.62 + contactProgress * 0.26),
            scale: 0.58 + contactProgress * 0.22,
        });
    }

    if (talismanImage && paperOpacity > 0.01) {
        const paperY = ground.y - altitude - 20;
        const facing = isDetonation
            ? { x: 0, y: -1 }
            : { x: 0, y: 1 };
        ctx.save();
        ctx.translate(ground.x, Math.round(paperY));
        if (!reducedMotion) {
            ctx.rotate(
                Math.sin(progress * Math.PI * (isDetonation ? 2.2 : 1.1))
                * (isDetonation ? 0.075 : 0.045),
            );
        }
        ctx.globalAlpha = paperOpacity;
        ctx.globalCompositeOperation = talismanDefinition.blend;
        drawMageVfxFrame(
            ctx,
            talismanImage,
            talismanDefinition,
            getMageVfxDirectionFrame(talismanDefinition, facing),
            62,
            62,
        );
        ctx.restore();
    }

    if (isDetonation && progress > 0.18 && progress < 0.9) {
        const fragmentEnvelope = Math.sin(
            clampMageVfxUnit((progress - 0.18) / 0.72) * Math.PI,
        );
        for (let index = 0; index < 3; index += 1) {
            const angle = index / 3 * Math.PI * 2 - Math.PI / 2;
            const travel = releaseProgress * (32 + index * 5);
            renderMageBranchEntity(ctx, {
                id: 'soul-edict-fragment-' + projectile.id + '-' + index,
                frame: MAGE_BRANCH_ENTITY_FRAMES.GRAVITY_DEBRIS,
                position: {
                    x: ground.x + Math.cos(angle) * travel,
                    y: ground.y + Math.sin(angle) * travel * 0.45
                        - Math.sin(progress * Math.PI) * (12 + index * 3),
                },
                depth: ground.y + Math.sin(angle) * travel * 0.45,
                rotation: angle + progress * (index % 2 === 0 ? 2.1 : -1.8),
                opacity: fragmentEnvelope * 0.54,
                scale: 0.28 + index * 0.035,
            });
        }
    }

    const params = getProjectileVfxParams(projectile);
    const isNineSeal = params.mageBranchEvent === 'nine_seal'
        || params.eventType === 'nine_seal';
    if (!isNineSeal) return;

    const elapsedMs = progress
        * Math.max(1, projectile.maxDuration || projectile.duration || 1)
        * (1000 / 60);
    const envelope = Math.sin(Math.PI * clampMageVfxUnit(progress));
    if (params.showNineSealRing !== false) {
        renderMageNineSealRing(ctx, {
            center: { x: projectile.pos.x, y: projectile.pos.y - 14 },
            time: elapsedMs,
            opacity: 0.94 * envelope,
            rotationOffset: -0.16,
        });
    }
    if (params.showStunSeal !== false) {
        renderMageBranchEntity(ctx, {
            id: 'nine-seal-stun-tag-' + projectile.id,
            frame: MAGE_BRANCH_ENTITY_FRAMES.STUN_SEAL_TAG,
            position: {
                x: projectile.pos.x,
                y: projectile.pos.y - 66 - Math.sin(progress * Math.PI) * 8,
            },
            depth: projectile.pos.y + 1,
            rotation: Math.sin(progress * Math.PI * 2) * 0.035,
            opacity: Math.min(1, envelope * 1.35),
        });
    }
};

export const renderMageLiangyiField = (
    ctx: CanvasRenderingContext2D,
    field: Entity,
    time: number,
): void => {
    renderMageLiangyiPhysicalField(ctx, field, time);
};

export const renderMageBeidouSealArray = (
    ctx: CanvasRenderingContext2D,
    field: Entity,
): void => {
    renderMageBeidouPhysicalArray(ctx, field);
};

export const renderMageQimenTrace = (
    ctx: CanvasRenderingContext2D,
    trace: Entity,
): void => {
    const params = getProjectileVfxParams(trace);
    const halfLength = Math.max(40, trace.radius || 80);
    const angle = trace.rotation || 0;
    const source = trace.sourcePos || params.sourcePos || params.originPos || {
        x: trace.pos.x - Math.cos(angle) * halfLength,
        y: trace.pos.y - Math.sin(angle) * halfLength,
    };
    const destination = trace.targetPos || params.targetPos || {
        x: trace.pos.x + Math.cos(angle) * halfLength,
        y: trace.pos.y + Math.sin(angle) * halfLength,
    };
    const progress = entityLifeProgress(trace);
    const elapsedMs = progress
        * Math.max(1, trace.maxDuration || trace.duration || 1)
        * (1000 / 60);
    renderMageQimenMarkers(ctx, {
        origin: source,
        destination,
        time: elapsedMs,
        pathProgress: clampMageVfxUnit(progress * 3.4),
        opacity: Math.pow(1 - progress, 0.48),
    });
};

type WanfuPhase = 'rising' | 'active' | 'burning' | 'ending';

const WANFU_TALISMAN_COUNT = 12;
const WANFU_ORBIT_RADIUS_RATIO = 0.73;

type WanfuRitualRegister = 'seven-register' | 'five-auxiliary';

interface WanfuRitualSeatOrder {
    seatIndex: number;
    sequenceOrdinal: number;
    variantFrame: number;
    register: WanfuRitualRegister;
}

// Authored against the twelve actual bowl mouths in the 512px core donor,
// then converted to its 620px world size. Each physical paper starts at one
// of these seats before the circular draft captures it.
const WANFU_RITUAL_SEATS: readonly MageVfxVector[] = [
    { x: 0, y: -129.5 },
    { x: 85.4, y: -122.9 },
    { x: 168.9, y: -98.7 },
    { x: 219.8, y: -40.6 },
    { x: 196.8, y: 20 },
    { x: 107.2, y: 60 },
    { x: 0, y: 69.6 },
    { x: -107.2, y: 60.5 },
    { x: -196.2, y: 20 },
    { x: -218.6, y: -40.6 },
    { x: -169.5, y: -98.7 },
    { x: -85.4, y: -122.9 },
];

// This is the authored project ritual order, not a loop over geometry. The
// first seven faces are the principal register: rear-centre command followed
// by three mirrored answers. The remaining four side answers form the
// auxiliary register and the front-centre paper closes the rite. The geometry
// and the timing now describe the same visual sentence.
const WANFU_RITUAL_ORDER: readonly WanfuRitualSeatOrder[] = [
    { seatIndex: 0, sequenceOrdinal: 0, variantFrame: 0, register: 'seven-register' },
    { seatIndex: 11, sequenceOrdinal: 1, variantFrame: 1, register: 'seven-register' },
    { seatIndex: 1, sequenceOrdinal: 2, variantFrame: 2, register: 'seven-register' },
    { seatIndex: 10, sequenceOrdinal: 3, variantFrame: 3, register: 'seven-register' },
    { seatIndex: 2, sequenceOrdinal: 4, variantFrame: 4, register: 'seven-register' },
    { seatIndex: 9, sequenceOrdinal: 5, variantFrame: 5, register: 'seven-register' },
    { seatIndex: 3, sequenceOrdinal: 6, variantFrame: 6, register: 'seven-register' },
    { seatIndex: 8, sequenceOrdinal: 7, variantFrame: 7, register: 'five-auxiliary' },
    { seatIndex: 4, sequenceOrdinal: 8, variantFrame: 8, register: 'five-auxiliary' },
    { seatIndex: 7, sequenceOrdinal: 9, variantFrame: 9, register: 'five-auxiliary' },
    { seatIndex: 5, sequenceOrdinal: 10, variantFrame: 10, register: 'five-auxiliary' },
    { seatIndex: 6, sequenceOrdinal: 11, variantFrame: 11, register: 'five-auxiliary' },
];

const WANFU_RITUAL_TIMING = MAGE_COMBAT_TUNING.ultimate.ritualTimingMs;

const getWanfuIgnitionAtMs = (sequenceOrdinal: number): number =>
    getMageUltimateRitualIgnitionAtMs(sequenceOrdinal);

interface WanfuTalismanBody extends MageVfxMotionBody {
    ritualOrdinal: number;
    sequenceOrdinal: number;
    variantFrame: number;
    faceOpacity: number;
    faceScaleX: number;
    burnElapsedMs: number;
    burnProgress: number;
    ignitionProgress: number;
    liftProgress: number;
    captureProgress: number;
}

const getWanfuPhaseDurationSeconds = (phaseId: WanfuPhase): number =>
    (S4_CORE.phases.find((phase) => phase.id === phaseId)?.durationMs || 0) / 1000;

const getWanfuRotation = (
    phase: WanfuPhase,
    phaseElapsedSeconds: number,
): { angle: number; angularSpeed: number } => {
    const risingDuration = getWanfuPhaseDurationSeconds('rising');
    const activeDuration = getWanfuPhaseDurationSeconds('active');
    const burningDuration = getWanfuPhaseDurationSeconds('burning');
    const endingDuration = getWanfuPhaseDurationSeconds('ending');
    const speeds = {
        opening: Math.PI * 0.22,
        rising: Math.PI * 0.72,
        active: Math.PI * 1.35,
        burning: Math.PI * 1.75,
        ending: Math.PI * 0.3,
    };
    const integrate = (duration: number, startSpeed: number, endSpeed: number): number =>
        duration * (startSpeed + endSpeed) * 0.5;
    const sample = (
        elapsed: number,
        duration: number,
        startSpeed: number,
        endSpeed: number,
    ): { angle: number; angularSpeed: number } => {
        const time = Math.max(0, Math.min(duration, elapsed));
        const acceleration = duration > 0 ? (endSpeed - startSpeed) / duration : 0;
        return {
            angle: startSpeed * time + acceleration * time * time * 0.5,
            angularSpeed: startSpeed + acceleration * time,
        };
    };

    const risingAngle = integrate(risingDuration, speeds.opening, speeds.rising);
    const activeAngle = integrate(activeDuration, speeds.rising, speeds.active);
    const burningAngle = integrate(burningDuration, speeds.active, speeds.burning);

    if (phase === 'rising') {
        return sample(phaseElapsedSeconds, risingDuration, speeds.opening, speeds.rising);
    }
    if (phase === 'active') {
        const segment = sample(phaseElapsedSeconds, activeDuration, speeds.rising, speeds.active);
        return { angle: risingAngle + segment.angle, angularSpeed: segment.angularSpeed };
    }
    if (phase === 'burning') {
        const segment = sample(phaseElapsedSeconds, burningDuration, speeds.active, speeds.burning);
        return {
            angle: risingAngle + activeAngle + segment.angle,
            angularSpeed: segment.angularSpeed,
        };
    }
    const segment = sample(phaseElapsedSeconds, endingDuration, speeds.burning, speeds.ending);
    return {
        angle: risingAngle + activeAngle + burningAngle + segment.angle,
        angularSpeed: segment.angularSpeed,
    };
};

const buildWanfuTalismanBodies = (
    phase: WanfuPhase,
    phaseElapsedMs: number,
    elapsedMs: number,
    fieldRadius: number,
    reducedMotion: boolean,
): WanfuTalismanBody[] => {
    const phaseElapsedSeconds = phaseElapsedMs / 1000;
    const phaseProgress = clampMageVfxUnit(
        phaseElapsedSeconds / Math.max(0.001, getWanfuPhaseDurationSeconds(phase)),
    );
    const rotation = reducedMotion
        ? { angle: 0, angularSpeed: 0 }
        : getWanfuRotation(phase, phaseElapsedSeconds);
    const bodies: WanfuTalismanBody[] = [];
    const outerOrbitRadiusX = Math.max(1, fieldRadius) * WANFU_ORBIT_RADIUS_RATIO;
    for (const ritual of WANFU_RITUAL_ORDER) {
        const slot = ritual.seatIndex;
        const isPrincipalRegister = ritual.register === 'seven-register';
        const registerOrdinal = isPrincipalRegister
            ? ritual.sequenceOrdinal
            : ritual.sequenceOrdinal - 7;
        const registerCount = isPrincipalRegister ? 7 : 5;
        const registerDirection = isPrincipalRegister ? 1 : -1;
        const registerSpeedRatio = isPrincipalRegister ? 1 : 0.72;
        const registerAngle = rotation.angle
            * registerDirection
            * registerSpeedRatio;
        const angularSpeed = rotation.angularSpeed
            * registerDirection
            * registerSpeedRatio;
        // The rite resolves into two legible registers after leaving the fire:
        // seven principal papers on the outer clockwise course, five auxiliary
        // papers on a tighter counter-course. A twelve-fold symmetric ring
        // looked unchanged even while its coordinates rotated.
        const slotAngle = -Math.PI / 2
            + (registerOrdinal / registerCount) * Math.PI * 2
            + (isPrincipalRegister ? 0 : Math.PI / 5);
        const orbitRadiusX = outerOrbitRadiusX
            * (isPrincipalRegister ? 1 : 0.58);
        const orbitRadiusY = orbitRadiusX / 2;
        const lampIgnitionAtMs = getWanfuIgnitionAtMs(
            ritual.sequenceOrdinal,
        );
        const ignitionProgress = clampMageVfxUnit(
            (elapsedMs - lampIgnitionAtMs)
            / WANFU_RITUAL_TIMING.flameGrowth,
        );
        const liftStartMs = lampIgnitionAtMs
            + WANFU_RITUAL_TIMING.liftDelay;
        const liftLinearProgress = clampMageVfxUnit(
            (elapsedMs - liftStartMs)
            / WANFU_RITUAL_TIMING.liftDuration,
        );
        const liftProgress = easeMageVfxOutCubic(liftLinearProgress);
        // More than half of the lift remains vertically locked to the bowl.
        // Only after the paper foot has visibly crossed the flame may the
        // circular draft take it sideways.
        const captureLinearProgress = clampMageVfxUnit(
            (liftLinearProgress - 0.55) / 0.45,
        );
        const captureProgress = captureLinearProgress
            * captureLinearProgress
            * (3 - 2 * captureLinearProgress);
        const burnStartMs = lampIgnitionAtMs
            + WANFU_RITUAL_TIMING.paperSingeDelay;
        const burnElapsedMs = Math.max(0, elapsedMs - burnStartMs);
        const burnProgress = clampMageVfxUnit(
            burnElapsedMs
            / WANFU_RITUAL_TIMING.burnDuration,
        );
        const angle = slotAngle + registerAngle;

        let radialScale = 1;
        if (phase === 'burning') {
            radialScale += Math.sin(phaseProgress * Math.PI) * 0.07;
        }
        if (burnProgress > 0) {
            const contract = Math.min(1, burnProgress * 2);
            const release = Math.max(0, (burnProgress - 0.5) * 2);
            radialScale += -0.1 * contract + 0.06 * release;
        }

        const orbit = sampleMageVfxEllipse({
            angle,
            radiusX: orbitRadiusX,
            radiusY: orbitRadiusY,
            radialScale,
            angularVelocity: angularSpeed,
        });
        const travelDirection = captureProgress < 0.12
            ? { x: 0, y: -1 }
            : orbit.tangent;
        const acceleration = {
            x: -orbit.position.x * angularSpeed * angularSpeed,
            y: -orbit.position.y * angularSpeed * angularSpeed,
        };
        const seat = WANFU_RITUAL_SEATS[slot];
        // This is the one shared physical anchor used by paper, oil and fire.
        const paperContact = { x: seat.x, y: seat.y - 1 };
        const hoverLift = (reducedMotion ? 20 : 22) + burnProgress * 18;
        const verticalLiftProgress = easeMageVfxOutCubic(
            clampMageVfxUnit(liftLinearProgress / 0.62),
        );
        const verticalLift = (reducedMotion ? 24 : 38) * verticalLiftProgress;
        const riseArc = reducedMotion
            ? 0
            : Math.sin(captureLinearProgress * Math.PI) * 8;
        const orbitPosition = {
            x: orbit.position.x,
            y: orbit.position.y - hoverLift - riseArc,
        };
        const liftedPosition = {
            x: paperContact.x,
            y: paperContact.y - verticalLift,
        };
        const position = {
            x: liftedPosition.x
                + (orbitPosition.x - liftedPosition.x) * captureProgress,
            y: liftedPosition.y
                + (orbitPosition.y - liftedPosition.y) * captureProgress,
        };
        const altarReveal = clampMageVfxUnit(elapsedMs / 280);
        const opacity = altarReveal
            * clampMageVfxUnit((1 - burnProgress) / 0.1)
            * (isPrincipalRegister ? 1 : 0.72);

        const normalizedDepth = clampMageVfxUnit(
            (orbit.depth / orbitRadiusY + 1) / 2,
        );
        const perspectiveScale = 0.86 + normalizedDepth * 0.2;
        const phaseScale = 0.94
            + captureProgress * 0.05
            + (phase === 'burning' ? Math.sin(phaseProgress * Math.PI) * 0.03 : 0);
        const facing = Math.sin(angle);
        // Retain perspective compression without letting a ritual paper
        // collapse into a one-pixel spark. The face must remain readable while
        // the sheet burns and travels around the altar.
        const orbitFaceOpacity = 0.55 + Math.abs(facing) * 0.4;
        const orbitFaceScaleX = 0.68 + Math.abs(facing) * 0.32;
        const faceOpacity = 0.96
            + (orbitFaceOpacity - 0.96) * captureProgress;
        const faceScaleX = 1
            + (orbitFaceScaleX - 1) * captureProgress;

        bodies.push({
            id: ritual.sequenceOrdinal,
            position,
            velocity: {
                x: orbit.velocity.x * captureProgress,
                y: orbit.velocity.y * captureProgress
                    - (1 - captureProgress) * 28 * liftLinearProgress,
            },
            acceleration,
            radius: 13 * perspectiveScale,
            // Occlusion follows the paper's ground-plane seat/orbit, never its
            // visual altitude. A lifted rear paper therefore stays behind the
            // altar instead of jumping layers as it rises.
            depth: paperContact.y
                + (orbit.depth - paperContact.y) * captureProgress,
            frame: getMageVfxDirectionFrame(
                S4_TALISMAN_8D,
                travelDirection,
            ),
            scale: perspectiveScale * phaseScale
                * (isPrincipalRegister ? 1 : 0.78),
            scaleX: 1,
            scaleY: 1 - burnProgress * 0.09,
            opacity,
            rotation: reducedMotion
                ? 0
                : Math.sin(
                    registerAngle + registerOrdinal / registerCount * Math.PI * 2,
                ) * 0.018 * captureProgress
                    + Math.sin(
                        burnElapsedMs * 0.018 + ritual.sequenceOrdinal * 1.37,
                    ) * 0.024 * burnProgress,
            ritualOrdinal: slot,
            sequenceOrdinal: ritual.sequenceOrdinal,
            variantFrame: ritual.variantFrame,
            faceOpacity,
            faceScaleX,
            burnElapsedMs,
            burnProgress,
            ignitionProgress,
            liftProgress,
            captureProgress,
        });
    }

    return sortMageVfxBodiesByDepth(bodies);
};

const drawWanfuTalismanBodies = (
    ctx: CanvasRenderingContext2D,
    baseImage: HTMLCanvasElement | HTMLImageElement,
    faceImage: HTMLCanvasElement | HTMLImageElement | undefined,
    burnFrontImage: HTMLCanvasElement | HTMLImageElement | undefined,
    bodies: readonly WanfuTalismanBody[],
): void => {
    const faceWidth = S4_TALISMAN_FAMILY_12.worldBounds.width;
    const faceHeight = S4_TALISMAN_FAMILY_12.worldBounds.height;
    const faceTop = -faceHeight * S4_TALISMAN_FAMILY_12.pivot.y;
    const faceBottom = faceHeight * (1 - S4_TALISMAN_FAMILY_12.pivot.y);

    for (const body of sortMageVfxBodiesByDepth(bodies)) {
        if (body.opacity <= 0 || body.scale <= 0) continue;

        ctx.save();
        ctx.translate(Math.round(body.position.x), Math.round(body.position.y));
        if (body.rotation) ctx.rotate(body.rotation);
        ctx.scale(
            (body.scaleX ?? 1) * body.scale,
            (body.scaleY ?? 1) * body.scale,
        );
        ctx.globalAlpha *= clampMageVfxUnit(body.opacity);

        // Contact heat first stains the paper foot, then an irregular flame
        // front visibly climbs the sheet. Consumption starts early enough to
        // read as burning, but remains gradual so the authored seal survives
        // through the active orbit instead of blinking out as one sprite.
        const paperConsumeProgress = Math.pow(
            // The old 20% hold left the fire parked under the paper for more
            // than a second. Let the authored fire begin eating upward almost
            // immediately, while the six-second duration still preserves the
            // seal long enough to read during the orbit.
            clampMageVfxUnit((body.burnProgress - 0.08) / 0.86),
            0.94,
        );
        const burnLine = faceBottom - paperConsumeProgress * faceHeight;
        const burnHalfWidth = faceWidth * 0.58;
        const burnEdgeAmplitude = 0.8 + paperConsumeProgress * 2.6;
        const burnEdgePhase = body.burnElapsedMs * 0.017
            + body.sequenceOrdinal * 1.31;
        ctx.save();
        if (paperConsumeProgress > 0) {
            ctx.beginPath();
            ctx.moveTo(-burnHalfWidth, faceTop - 2);
            ctx.lineTo(burnHalfWidth, faceTop - 2);
            for (let segment = 6; segment >= 0; segment -= 1) {
                const segmentUnit = segment / 6;
                const edgeX = -burnHalfWidth + segmentUnit * burnHalfWidth * 2;
                const edgeY = burnLine
                    + Math.sin(burnEdgePhase + segment * 1.43) * burnEdgeAmplitude
                    + Math.sin(burnEdgePhase * 0.47 + segment * 2.17) * 0.8;
                ctx.lineTo(edgeX, edgeY);
            }
            ctx.closePath();
            ctx.clip();
        }

        ctx.globalCompositeOperation = S4_TALISMAN_8D.blend;
        drawMageVfxFrame(
            ctx,
            baseImage,
            S4_TALISMAN_8D,
            body.frame,
            S4_TALISMAN_8D.worldBounds.width,
            S4_TALISMAN_8D.worldBounds.height,
        );

        if (faceImage && body.faceOpacity > 0.01) {
            ctx.save();
            ctx.scale(body.faceScaleX, 1);
            ctx.globalAlpha *= body.faceOpacity;
            ctx.globalCompositeOperation = S4_TALISMAN_FAMILY_12.blend;
            drawMageVfxFrame(
                ctx,
                faceImage,
                S4_TALISMAN_FAMILY_12,
                body.variantFrame,
            );
            ctx.restore();
        }

        const scorchProgress = clampMageVfxUnit(
            (body.burnProgress - 0.025) / 0.42,
        );
        if (scorchProgress > 0 && paperConsumeProgress < 0.995) {
            // Two opaque paper-stain bands make the heat front belong to the
            // sheet. They remain source-over so the cinnabar face is browned,
            // not replaced by a neon/additive stripe.
            ctx.save();
            ctx.globalCompositeOperation = 'source-over';
            ctx.globalAlpha *= scorchProgress * 0.54;
            ctx.fillStyle = '#4a271d';
            ctx.fillRect(-faceWidth * 0.47, burnLine - 6, faceWidth * 0.94, 7);
            ctx.globalAlpha *= 0.78;
            ctx.fillStyle = '#9f4b28';
            ctx.fillRect(-faceWidth * 0.49, burnLine - 2, faceWidth * 0.98, 3);
            ctx.restore();
        }
        ctx.restore();

        if (burnFrontImage
            && body.burnProgress > 0.015
            && body.burnProgress < 0.985) {
            // The authored six-frame paper edge lives inside the same local
            // transform and clipping model as the face. It therefore follows
            // every yaw, flutter and burn line instead of becoming a separate
            // orange screen-space strip.
            const ignitionFrame = Math.min(
                3,
                Math.floor(body.burnElapsedMs / 85),
            );
            const sustainedFrames = [3, 4, 3, 4, 2] as const;
            const sustainedFrame = sustainedFrames[
                (Math.floor(Math.max(0, body.burnElapsedMs - 315) / 115)
                    + body.sequenceOrdinal) % sustainedFrames.length
            ];
            const burnFrontFrame = body.burnProgress > 0.9
                ? 5
                : body.burnElapsedMs < 315
                    ? ignitionFrame
                    : sustainedFrame;
            const edgeEnvelope = clampMageVfxUnit(body.burnElapsedMs / 180)
                * clampMageVfxUnit((0.995 - body.burnProgress) / 0.08);
            const paperEdgeSurvival = clampMageVfxUnit(
                (1 - paperConsumeProgress) / 0.08,
            );
            ctx.save();
            ctx.globalCompositeOperation = 'source-over';
            ctx.translate(0, burnLine - 2);
            const edgeFlicker = Math.sin(
                body.burnElapsedMs * 0.031 + body.sequenceOrdinal * 1.7,
            );
            const burnFrontDrawWidth = faceWidth * 1.22;
            const burnFrontDrawHeight = S4_PAPER_BURN_FRONT.worldBounds.height
                * 1.45;
            // The source pivot is centred in its atlas cell. Lift that centre
            // so the painted flame base, rather than its middle, is welded to
            // the jagged consumption boundary and visibly crawls up the paper.
            ctx.translate(0, -burnFrontDrawHeight * 0.36);
            ctx.scale(0.98 + edgeFlicker * 0.06, 1 + edgeFlicker * 0.12);
            ctx.globalAlpha *= (0.76 + edgeEnvelope * 0.22)
                * paperEdgeSurvival;
            drawMageVfxFrame(
                ctx,
                burnFrontImage,
                S4_PAPER_BURN_FRONT,
                burnFrontFrame,
                burnFrontDrawWidth,
                burnFrontDrawHeight,
            );
            if (edgeEnvelope > 0.08 && body.burnProgress < 0.92) {
                // A second authored crown supplies the missing upward lick.
                // It is deliberately narrower than the chewing edge, and the
                // strict two-sprite cap keeps the full twelve-paper rite at a
                // predictable maximum of 24 flame quads.
                const crownFrame = sustainedFrames[
                    (Math.floor(body.burnElapsedMs / 83)
                        + body.sequenceOrdinal * 2 + 2)
                    % sustainedFrames.length
                ];
                ctx.save();
                ctx.translate(edgeFlicker * 2.2, -burnFrontDrawHeight * 0.2);
                ctx.scale(0.72, 1.48 + edgeFlicker * 0.08);
                ctx.globalAlpha *= 0.58 + edgeEnvelope * 0.16;
                drawMageVfxFrame(
                    ctx,
                    burnFrontImage,
                    S4_PAPER_BURN_FRONT,
                    crownFrame,
                    burnFrontDrawWidth,
                    burnFrontDrawHeight,
                );
                ctx.restore();
            }
            ctx.restore();
        }

        const ashEmission = clampMageVfxUnit(
            (body.burnProgress - 0.16) / 0.52,
        ) * clampMageVfxUnit((0.995 - body.burnProgress) / 0.1);
        if (ashEmission > 0.01) {
            // Two deterministic fragments per talisman keep the emitter budget
            // fixed at 24 quads while showing ember lift and cold ash fall.
            for (let fragment = 0; fragment < 2; fragment += 1) {
                const age = (
                    body.burnElapsedMs / (fragment === 0 ? 430 : 610)
                    + body.sequenceOrdinal * 0.173
                    + fragment * 0.47
                ) % 1;
                const drift = Math.sin(
                    age * Math.PI * 2 + body.sequenceOrdinal * 0.91,
                ) * (4 + fragment * 2);
                const fragmentY = fragment === 0
                    ? burnLine - age * 18
                    : burnLine + age * 10;
                ctx.save();
                ctx.globalCompositeOperation = 'source-over';
                ctx.globalAlpha *= Math.sin(age * Math.PI) * ashEmission * 0.78;
                ctx.fillStyle = fragment === 0 ? '#dc6b2f' : '#4a382f';
                ctx.translate(drift, fragmentY);
                ctx.rotate(age * Math.PI * (fragment === 0 ? 0.8 : -0.55));
                ctx.fillRect(-1, -1, fragment === 0 ? 2 : 3, 2);
                ctx.restore();
            }
        }
        ctx.restore();
    }
};

export type MageWanfuRenderPass = 'ground' | 'foreground' | 'all';

// Authored against the twelve actual bowl mouths in the 512px core donor,
// then converted to its 620px world size. A generic ellipse placed the side
// and near bowls tens of pixels away from their openings.
const WANFU_INCENSE_MOUTHS = WANFU_RITUAL_SEATS;

const buildWanfuRitualMoteBodies = (
    phase: WanfuPhase,
    phaseProgress: number,
    elapsedMs: number,
    fieldRadius: number,
): MageVfxMotionBody[] => {
    const seconds = elapsedMs / 1000;
    const emission = phase === 'burning'
        ? easeMageVfxOutCubic(phaseProgress)
        : phase === 'ending'
            ? 1
            : 0;
    const closing = phase === 'ending'
        ? Math.pow(1 - clampMageVfxUnit(phaseProgress), 1.2)
        : 1;
    const count = Math.ceil(18 * emission);
    const bodies: MageVfxMotionBody[] = [];

    for (let slot = 0; slot < count; slot += 1) {
        const seed = ((slot * 37) % 101) / 101;
        const lifeSeconds = 1.35 + seed * 1.5;
        const age = (seconds / lifeSeconds + seed * 1.73) % 1;
        const direction = slot % 2 === 0 ? 1 : -1;
        const angularSpeed = (0.34 + seed * 0.42)
            * direction
            * (phase === 'burning' ? 1.8 : 1);
        const angle = seed * Math.PI * 2 + seconds * angularSpeed;
        const radius = 28 + age * Math.max(60, fieldRadius * 0.42);
        const ellipseY = Math.sin(angle) * radius * 0.46;
        const lift = age * (36 + seed * 54);
        const sidewaysDrag = Math.sin(age * Math.PI * 2 + seed * 8) * 8;
        const opacity = Math.sin(age * Math.PI) * emission * closing
            * (phase === 'burning' ? 0.9 : 0.62);
        const flutter = Math.sin(seconds * (5.8 + seed * 2.4) + slot * 1.3);

        bodies.push({
            id: `mote-${slot}`,
            position: {
                x: Math.cos(angle) * radius + sidewaysDrag,
                y: ellipseY - lift,
            },
            velocity: {
                x: -Math.sin(angle) * radius * angularSpeed,
                y: Math.cos(angle) * radius * 0.46 * angularSpeed
                    - (36 + seed * 54) / lifeSeconds,
            },
            acceleration: {
                x: -Math.cos(angle) * radius * angularSpeed * angularSpeed,
                y: -Math.sin(angle) * radius * 0.46 * angularSpeed * angularSpeed,
            },
            radius: 4 + seed * 3,
            depth: ellipseY,
            frame: slot % S4_RITUAL_MOTES.grid.frames,
            scale: 0.52 + seed * 0.5,
            scaleX: 0.76 + Math.abs(flutter) * 0.24,
            scaleY: 0.9 + Math.cos(age * Math.PI * 2) * 0.1,
            opacity,
            rotation: angle * 0.4 + flutter * 0.5,
        });
    }

    return sortMageVfxBodiesByDepth(bodies);
};

const isWanfuMotionDebugEnabled = (): boolean => {
    if (typeof window === 'undefined') return false;
    try {
        return window.localStorage.getItem('xuanshi:s4-motion-debug') === '1';
    } catch {
        return false;
    }
};

const drawWanfuDebugArrow = (
    ctx: CanvasRenderingContext2D,
    origin: MageVfxVector,
    velocity: MageVfxVector,
    length: number,
): void => {
    const magnitude = Math.max(0.001, Math.hypot(velocity.x, velocity.y));
    const direction = {
        x: velocity.x / magnitude,
        y: velocity.y / magnitude,
    };
    const tip = {
        x: origin.x + direction.x * length,
        y: origin.y + direction.y * length,
    };
    const normal = { x: -direction.y, y: direction.x };

    ctx.beginPath();
    ctx.moveTo(origin.x, origin.y);
    ctx.lineTo(tip.x, tip.y);
    ctx.moveTo(tip.x, tip.y);
    ctx.lineTo(
        tip.x - direction.x * 5 + normal.x * 3,
        tip.y - direction.y * 5 + normal.y * 3,
    );
    ctx.moveTo(tip.x, tip.y);
    ctx.lineTo(
        tip.x - direction.x * 5 - normal.x * 3,
        tip.y - direction.y * 5 - normal.y * 3,
    );
    ctx.stroke();
};

const drawWanfuMotionDebug = (
    ctx: CanvasRenderingContext2D,
    talismans: readonly MageVfxMotionBody[],
    motes: readonly MageVfxMotionBody[],
    fieldRadius: number,
    phase: WanfuPhase,
): void => {
    const radiusX = Math.max(1, fieldRadius) * WANFU_ORBIT_RADIUS_RATIO;
    const radiusY = radiusX / 2;

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 0.9;
    ctx.lineWidth = 1;
    ctx.font = '10px monospace';
    ctx.textBaseline = 'middle';

    ctx.strokeStyle = '#69d5ff';
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.ellipse(0, 0, radiusX, radiusY, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#69d5ff';
    ctx.fillRect(-2, -2, 4, 4);
    ctx.fillText(`S4 ${phase.toUpperCase()} / orbit + flow`, -radiusX, -radiusY - 16);

    ctx.strokeStyle = '#ffd66b';
    ctx.fillStyle = '#ffd66b';
    for (const body of talismans) {
        ctx.beginPath();
        ctx.arc(body.position.x, body.position.y, 3, 0, Math.PI * 2);
        ctx.stroke();
        drawWanfuDebugArrow(ctx, body.position, body.velocity, 18);
        ctx.fillText(String(body.id).padStart(2, '0'), body.position.x + 5, body.position.y - 6);
    }

    ctx.strokeStyle = '#83f0c8';
    ctx.globalAlpha = 0.62;
    for (const body of motes.filter((_, index) => index % 3 === 0)) {
        drawWanfuDebugArrow(ctx, body.position, body.velocity, 11);
    }

    if (phase === 'burning') {
        ctx.strokeStyle = '#ff6b66';
        ctx.globalAlpha = 0.9;
        for (let index = 0; index < 8; index += 1) {
            const angle = (index / 8) * Math.PI * 2;
            const origin = {
                x: Math.cos(angle) * radiusX * 0.58,
                y: Math.sin(angle) * radiusY * 0.58,
            };
            drawWanfuDebugArrow(ctx, origin, { x: -origin.x, y: -origin.y }, 22);
        }
    }

    ctx.restore();
};

const drawWanfuAltarResponse = (
    ctx: CanvasRenderingContext2D,
    talismans: readonly WanfuTalismanBody[],
    elapsedMs: number,
    array: Entity,
    nowMs: number,
    ritualMoteImage: HTMLCanvasElement | HTMLImageElement | null | undefined,
): void => {
    if (talismans.length === 0) return;
    const energy = talismans.reduce(
        (sum, body) => sum + body.ignitionProgress * (1 - body.burnProgress * 0.36),
        0,
    ) / talismans.length;
    if (energy <= 0.01) return;
    const breath = Math.sin(elapsedMs * 0.0048) * 0.5 + 0.5;

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#88734b';
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = energy * (0.18 + breath * 0.07);
    ctx.beginPath();
    ctx.ellipse(0, -8, 76 + breath * 3, 31 + breath, 0, 0, Math.PI * 2);
    ctx.stroke();

    for (const body of talismans) {
        const seat = WANFU_RITUAL_SEATS[body.ritualOrdinal];
        const response = body.ignitionProgress * (1 - body.burnProgress * 0.7);
        if (response <= 0.01) continue;
        ctx.strokeStyle = body.burnProgress > 0.15 ? '#7d3029' : '#88734b';
        ctx.lineWidth = 1 + response * 0.65;
        ctx.globalAlpha = response * 0.24;
        ctx.beginPath();
        ctx.moveTo(seat.x * 0.88, seat.y * 0.88);
        ctx.quadraticCurveTo(seat.x * 0.54, seat.y * 0.4 - 5, seat.x * 0.22, -8);
        ctx.stroke();

        ctx.fillStyle = '#7d3029';
        ctx.globalAlpha = response * (0.22 + breath * 0.07);
        ctx.beginPath();
        ctx.ellipse(seat.x, seat.y, 4.5, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    const command = (array.params || {}) as {
        mageS4CommandSeat?: number;
        mageS4CommandAtMs?: number;
        mageS4CommandTarget?: { x: number; y: number };
    };
    const commandAge = command.mageS4CommandAtMs == null
        ? Number.POSITIVE_INFINITY
        : Math.max(0, nowMs - command.mageS4CommandAtMs);
    const commandSeatIndex = Math.max(
        0,
        Math.min(WANFU_RITUAL_SEATS.length - 1, command.mageS4CommandSeat || 0),
    );
    if (ritualMoteImage && commandAge <= 420 && command.mageS4CommandTarget) {
        const commandProgress = clampMageVfxUnit(commandAge / 420);
        const commandEnvelope = Math.sin(commandProgress * Math.PI);
        const seat = WANFU_RITUAL_SEATS[commandSeatIndex];
        const targetLocal = {
            x: command.mageS4CommandTarget.x - array.pos.x,
            y: command.mageS4CommandTarget.y - array.pos.y,
        };
        const targetDistance = Math.max(1, Math.hypot(targetLocal.x, targetLocal.y));
        const commandReach = Math.min(290, targetDistance);
        const commandEnd = {
            x: targetLocal.x / targetDistance * commandReach,
            y: targetLocal.y / targetDistance * commandReach,
        };
        for (let index = 0; index < 4; index += 1) {
            const travel = clampMageVfxUnit(commandProgress * 1.28 - index * 0.11);
            const arc = Math.sin(travel * Math.PI) * 10;
            ctx.save();
            ctx.translate(
                Math.round(seat.x + (commandEnd.x - seat.x) * travel),
                Math.round(seat.y + (commandEnd.y - seat.y) * travel - arc),
            );
            ctx.globalCompositeOperation = S4_RITUAL_MOTES.blend;
            ctx.globalAlpha = commandEnvelope * (0.72 - index * 0.1);
            drawMageVfxFrame(
                ctx,
                ritualMoteImage,
                S4_RITUAL_MOTES,
                (commandSeatIndex + index) % S4_RITUAL_MOTES.grid.frames,
                18 - index * 2,
                18 - index * 2,
            );
            ctx.restore();
        }
    }
    ctx.restore();
};

const drawWanfuIncense = (
    ctx: CanvasRenderingContext2D,
    elapsedMs: number,
    phase: WanfuPhase,
    phaseProgress: number,
    pass: MageWanfuRenderPass,
): void => {
    const image = AssetManager.get(S4_INCENSE.assetId);
    if (!image) return;
    const opening = phase === 'rising'
        ? easeMageVfxOutCubic(phaseProgress)
        : 1;
    const closing = phase === 'ending'
        ? Math.pow(1 - clampMageVfxUnit(phaseProgress), 0.72)
        : 1;
    const intensity = opening * closing * (phase === 'burning' ? 1.28 : 1);
    if (intensity <= 0.01) return;

    const seconds = elapsedMs / 1000;

    for (let index = 0; index < WANFU_INCENSE_MOUTHS.length; index += 1) {
        const mouth = WANFU_INCENSE_MOUTHS[index];
        const isFront = mouth.y >= 0;
        if (pass === 'ground' && isFront) continue;
        if (pass === 'foreground' && !isFront) continue;

        const depthUnit = clampMageVfxUnit((mouth.y + 130) / 200);
        const perspective = 0.82 + depthUnit * 0.24;
        const emberPulse = 0.78 + Math.sin(seconds * 6.4 + index * 1.91) * 0.14;
        const emberAlpha = clampMageVfxUnit(intensity * emberPulse);
        const frame = resolveMageVfxPhaseFrame(
            S4_INCENSE,
            'smolder',
            elapsedMs + index * 137,
        ).frame;

        ctx.save();
        ctx.translate(Math.round(mouth.x), Math.round(mouth.y - 2));
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = emberAlpha;
        drawMageVfxFrame(
            ctx,
            image,
            S4_INCENSE,
            frame,
            S4_INCENSE.worldBounds.width * perspective,
            S4_INCENSE.worldBounds.height * perspective,
        );
        ctx.restore();
    }
};

const drawWanfuPhysicalFlame = (
    ctx: CanvasRenderingContext2D,
    height: number,
    lean: number,
    pulse: number,
    opacity: number,
): void => {
    const outerHeight = Math.max(4, height);
    const baseHalfWidth = Math.max(3, outerHeight * 0.16);
    const tipX = lean * 1.15;
    const shoulderX = lean * 0.52;

    // Three restrained paint layers share one wick contact. There is no
    // additive glow and no violet smoke fringe, so the flame belongs to the
    // brass bowl instead of reading as a pasted screen-space sprite.
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha *= opacity;
    ctx.lineJoin = 'round';

    ctx.fillStyle = '#b33b22';
    ctx.beginPath();
    ctx.moveTo(-baseHalfWidth, 0);
    ctx.quadraticCurveTo(-baseHalfWidth * 1.12, -outerHeight * 0.34, shoulderX - 5, -outerHeight * 0.6);
    ctx.quadraticCurveTo(shoulderX - 7, -outerHeight * 0.72, shoulderX - 3, -outerHeight * 0.76);
    ctx.quadraticCurveTo(tipX + 3, -outerHeight * 0.83, tipX, -outerHeight);
    ctx.quadraticCurveTo(tipX - 4, -outerHeight * 0.69, shoulderX + baseHalfWidth * 0.82, -outerHeight * 0.43);
    ctx.quadraticCurveTo(baseHalfWidth * 1.12, -outerHeight * 0.2, baseHalfWidth, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ee6a24';
    ctx.beginPath();
    ctx.moveTo(-baseHalfWidth * 0.64, -1);
    ctx.quadraticCurveTo(-baseHalfWidth * 0.5, -outerHeight * 0.3, shoulderX + 1, -outerHeight * (0.55 + pulse * 0.03));
    ctx.quadraticCurveTo(tipX * 0.62, -outerHeight * 0.73, tipX * 0.48, -outerHeight * 0.79);
    ctx.quadraticCurveTo(tipX * 0.25 + baseHalfWidth * 0.72, -outerHeight * 0.36, baseHalfWidth * 0.62, -1);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffd47b';
    ctx.globalAlpha *= 0.9;
    ctx.beginPath();
    ctx.moveTo(-baseHalfWidth * 0.3, -1);
    ctx.quadraticCurveTo(-1, -outerHeight * 0.24, lean * 0.2, -outerHeight * 0.43);
    ctx.quadraticCurveTo(lean * 0.38 + 2, -outerHeight * 0.28, baseHalfWidth * 0.34, -1);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
};

/**
 * A3.2 lamp compositor. Oil and procedural flame are independent physical layers and
 * every bowl owns its own 3/4 inner-hole clip. The fire may appear above the
 * local back rim and inside the oil aperture, but never across the metal lip.
 * This keeps side bowls readable without turning the fire into a front-most
 * billboard over the complete altar sprite.
 */
const drawWanfuLayeredLamps = (
    ctx: CanvasRenderingContext2D,
    elapsedMs: number,
    phase: WanfuPhase,
    phaseProgress: number,
    pass: MageWanfuRenderPass,
    talismans: readonly WanfuTalismanBody[],
    reducedMotion: boolean,
): boolean => {
    const oilImage = AssetManager.get(S4_LAMP_OIL_PLANE.assetId);
    const flameImage = AssetManager.get(S4_LAMP_FLAME_BODY.assetId);
    if (!oilImage) return false;

    const seconds = reducedMotion ? 0 : elapsedMs / 1000;
    const closing = phase === 'ending'
        ? Math.pow(1 - clampMageVfxUnit(phaseProgress), 0.72)
        : 1;
    // The lamp body is intentionally large enough to read beside the altar,
    // while the paper-linked multiplier makes each bowl respond to its own
    // talisman instead of looping independently.
    const ritualFlameScale = phase === 'rising'
        ? 0.62 + easeMageVfxOutCubic(phaseProgress) * 0.26
        : phase === 'active'
            ? 0.9
            : phase === 'burning'
                ? 1.08
                : 0.92 - clampMageVfxUnit(phaseProgress) * 0.46;
    for (let index = 0; index < WANFU_INCENSE_MOUTHS.length; index += 1) {
        const mouth = WANFU_INCENSE_MOUTHS[index];
        const isFront = mouth.y >= 0;
        if (pass === 'ground' && isFront) continue;
        if (pass === 'foreground' && !isFront) continue;

        const depthUnit = clampMageVfxUnit((mouth.y + 130) / 200);
        const perspective = 0.82 + depthUnit * 0.24;
        const linkedPaper = talismans.find(
            (body) => body.ritualOrdinal === index,
        );
        const flameGrowth = linkedPaper?.ignitionProgress || 0;
        const ignitionFrame = flameGrowth <= 0
            ? -1
            : Math.min(5, Math.floor(flameGrowth * 5.999));
        const steady = flameGrowth >= 0.999;
        const sharedFlamePhaseMs = reducedMotion ? 0 : elapsedMs;
        const seatPhase = index / WANFU_INCENSE_MOUTHS.length * Math.PI * 2;
        const steadyFrames = [2, 3, 4, 3] as const;
        const steadyFrame = steadyFrames[
            (Math.floor(sharedFlamePhaseMs / 95 + index * 1.7))
                % steadyFrames.length
        ];
        const flameFrame = ignitionFrame < 0
            ? -1
            : steady
                ? steadyFrame
                : Math.min(2, ignitionFrame);
        const oilFrame = ignitionFrame < 0
            ? 0
            : steady
                ? (Math.sin(sharedFlamePhaseMs * 0.0063 + seatPhase * 0.12) > 0.18 ? 5 : 4)
                : Math.min(5, ignitionFrame);

        const innerWidth = 27 * perspective;
        const innerHeight = 10 * perspective;
        const oilPulse = 0.9
            + Math.sin(sharedFlamePhaseMs * 0.0063 + seatPhase * 0.12) * 0.04;
        const captureDetach = linkedPaper
            ? clampMageVfxUnit((linkedPaper.captureProgress - 0.06) / 0.72)
            : 1;
        const contactCoupling = 1 - captureDetach
            * captureDetach
            * (3 - 2 * captureDetach);
        // The large flame belongs to the paper contact. Once the paper is
        // captured by the orbit, the same bowl visibly retracts to an ember.
        const flameStrength = flameGrowth * (0.38 + contactCoupling * 0.62);
        const linkedFlameScale = ritualFlameScale * (0.92 + flameGrowth * 0.08);

        // Ground-contact layer: a 3/4 oil ellipse clipped to the actual hole.
        ctx.save();
        ctx.translate(Math.round(mouth.x), Math.round(mouth.y - 1));
        ctx.beginPath();
        ctx.ellipse(0, 0, innerWidth / 2, innerHeight / 2, 0, 0, Math.PI * 2);
        ctx.clip();
        ctx.globalAlpha *= closing * oilPulse;
        ctx.globalCompositeOperation = S4_LAMP_OIL_PLANE.blend;
        drawMageVfxFrame(
            ctx,
            oilImage,
            S4_LAMP_OIL_PLANE,
            oilFrame,
            S4_LAMP_OIL_PLANE.worldBounds.width * perspective,
            S4_LAMP_OIL_PLANE.worldBounds.height * perspective,
        );
        ctx.restore();

        if (flameStrength <= 0.01 || closing <= 0.01) continue;

        // A coherent inward draft bends every flame toward the ritual field,
        // while independent phase, oil pulse and smoke delay prevent cloning.
        const inwardDirection = Math.abs(mouth.x) > 12
            ? -Math.sign(mouth.x)
            : (index % 2 === 0 ? -1 : 1);
        const paperBias = linkedPaper
            ? Math.max(-9, Math.min(9, (linkedPaper.position.x - mouth.x) * 0.19))
                * contactCoupling
            : 0;
        const sharedDraft = reducedMotion ? 0 : Math.sin(seconds * 2.8);
        const seatDraft = reducedMotion ? 0 : Math.sin(seconds * 1.2 + seatPhase) * 0.16;
        const windBias = inwardDirection
            * (0.82 + sharedDraft * 0.24 + seatDraft)
            * (1 - contactCoupling * 0.9);
        const flamePulse = reducedMotion
            ? 0.5
            : 0.5
                + Math.sin(seconds * 12.4 + seatPhase * 2.1) * 0.32
                + Math.sin(seconds * 20.7 + index * 0.9) * 0.1;
        const contactReach = linkedPaper
            ? Math.max(
                0,
                Math.min(
                    28,
                    -(linkedPaper.position.y - mouth.y) - 12,
                ),
            ) * contactCoupling
            : 0;
        const lipClearance = Math.max(5, 7 * perspective);

        ctx.save();
        ctx.translate(Math.round(mouth.x), Math.round(mouth.y - 1));
        ctx.beginPath();
        // Union of upper-air space and the inner oil aperture. The unselected
        // horizontal band remains the original metal rim/front lip.
        ctx.rect(-96, -96, 192, 96 - lipClearance);
        ctx.ellipse(0, 0, innerWidth / 2, innerHeight / 2, 0, 0, Math.PI * 2);
        ctx.clip();
        drawWanfuPhysicalFlame(
            ctx,
            (28 + flamePulse * 7 + contactReach * 0.55)
                * perspective
                * linkedFlameScale
                * flameStrength,
            windBias + paperBias,
            flamePulse,
            closing * (0.24 + flameStrength * 0.18),
        );
        if (flameImage && flameFrame >= 0) {
            // The authored body is the primary flame. The small procedural
            // tongue above only joins its wick to the moving paper; it no
            // longer replaces the painted fire with twelve identical wedges.
            ctx.save();
            const authoredLean = Math.max(-8, Math.min(8, windBias + paperBias));
            ctx.translate(
                Math.round(authoredLean * 0.5),
                0,
            );
            ctx.rotate(authoredLean * 0.011);
            ctx.scale(
                0.94 + flamePulse * 0.08,
                0.96 + flamePulse * 0.1,
            );
            ctx.globalAlpha *= closing
                * clampMageVfxUnit(flameStrength * 1.35)
                * (0.78 + flamePulse * 0.16);
            ctx.globalCompositeOperation = 'source-over';
            const authoredScale = linkedFlameScale
                * (0.78 + flameStrength * 0.22);
            drawMageVfxFrame(
                ctx,
                flameImage,
                S4_LAMP_FLAME_BODY,
                flameFrame,
                72 * perspective * authoredScale,
                82 * perspective * authoredScale,
            );
            ctx.restore();
        }
        ctx.restore();

        // Repaint the near half of the metal lip after the flame. The back rim
        // stays behind the fire, while this arc occludes its foot and locks the
        // wick to the baked 2.5D bowl instead of letting it float over the altar.
        ctx.save();
        ctx.translate(Math.round(mouth.x), Math.round(mouth.y));
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = '#4f452e';
        ctx.lineWidth = Math.max(3, 4.2 * perspective);
        ctx.globalAlpha = closing * 0.92;
        ctx.beginPath();
        ctx.ellipse(0, 0, innerWidth * 0.57, innerHeight * 0.62, 0, 0, Math.PI);
        ctx.stroke();
        ctx.strokeStyle = '#9a8454';
        ctx.lineWidth = Math.max(1, 1.5 * perspective);
        ctx.globalAlpha = closing * 0.82;
        ctx.beginPath();
        ctx.ellipse(0, -0.5, innerWidth * 0.52, innerHeight * 0.55, 0, 0, Math.PI);
        ctx.stroke();
        ctx.fillStyle = '#2b2a22';
        ctx.globalAlpha = closing;
        ctx.fillRect(-1, -5, 2, 5);
        ctx.restore();

    }

    return true;
};

const renderLegacyWanfuUltimate = (
    ctx: CanvasRenderingContext2D,
    array: Entity,
    elapsedMs: number,
    requestedPhase?: string,
): void => {
    const image = AssetManager.get(S4_LEGACY.assetId);
    if (!image) return;
    const runtimeDefinition = getMageVfxDefinitionForSource(
        S4_LEGACY.assetId,
        AssetManager.getResolvedSource(S4_LEGACY.assetId),
    );
    const selection = resolveMageVfxFrame(
        runtimeDefinition,
        elapsedMs,
        requestedPhase,
    );
    const phase = selection.phase.id as WanfuPhase;
    const resonating = (array.mageResonanceStacks || 0) > 0;

    ctx.save();
    ctx.translate(array.pos.x, array.pos.y - 36);
    const baseCoreAlpha = resonating ? 0.94 : 0.84;
    const coreAlpha = phase === 'rising'
        ? baseCoreAlpha * (0.2 + easeMageVfxOutCubic(selection.phaseProgress) * 0.8)
        : phase === 'ending'
            ? baseCoreAlpha * Math.pow(1 - selection.phaseProgress, 1.25)
            : baseCoreAlpha;
    ctx.globalAlpha = coreAlpha;
    ctx.globalCompositeOperation = runtimeDefinition.blend;
    drawMageVfxFrame(ctx, image, runtimeDefinition, selection.frame);
    ctx.restore();
};

export const renderMageWanfuUltimate = (
    ctx: CanvasRenderingContext2D,
    array: Entity,
    nowMs: number = Date.now(),
    pass: MageWanfuRenderPass = 'all',
): void => {
    const elapsedMs = Math.max(0, nowMs - (array.creationTime || nowMs));
    const requestedPhase = array.s4State?.toLowerCase();
    const reducedMotion = prefersReducedMageVfxMotion();
    const coreImage = AssetManager.get(S4_CORE.assetId);
    const talismanImage = AssetManager.get(S4_TALISMAN_8D.assetId);
    const talismanFaceImage = AssetManager.get(S4_TALISMAN_FAMILY_12.assetId);
    const paperBurnFrontImage = AssetManager.get(S4_PAPER_BURN_FRONT.assetId);
    const ritualMoteImage = AssetManager.get(S4_RITUAL_MOTES.assetId);
    const impactImage = AssetManager.get(S4_IMPACT.assetId);

    // The modular bundle switches atomically. A partial V4 bundle must never
    // be mixed with the V3 baked sheet, otherwise talismans are drawn twice.
    if (!coreImage || !talismanImage || !impactImage) {
        if (pass !== 'foreground') {
            renderLegacyWanfuUltimate(ctx, array, elapsedMs, requestedPhase);
        }
        return;
    }

    const selection = resolveMageVfxFrame(
        S4_CORE,
        elapsedMs,
        requestedPhase,
    );
    const phase = selection.phase.id as WanfuPhase;
    const talismanBodies = buildWanfuTalismanBodies(
        phase,
        selection.phaseElapsedMs,
        elapsedMs,
        array.radius || MAGE_COMBAT_TUNING.ultimate.fieldRadiusPx,
        reducedMotion,
    );
    const backTalismans = talismanBodies.filter((body) => body.depth < 0);
    const frontTalismans = talismanBodies.filter((body) => body.depth >= 0);
    const ritualMotes = ritualMoteImage && !reducedMotion
        ? buildWanfuRitualMoteBodies(
            phase,
            selection.phaseProgress,
            elapsedMs,
            array.radius || MAGE_COMBAT_TUNING.ultimate.fieldRadiusPx,
        )
        : [];
    const backMotes = ritualMotes.filter((body) => body.depth < 0);
    const frontMotes = ritualMotes.filter((body) => body.depth >= 0);
    const resonating = (array.mageResonanceStacks || 0) > 0;

    if (pass === 'ground' || pass === 'all') {
        ctx.save();
        // The array entity and the caster share one world-space foot origin.
        // Keeping the altar pivot on that exact point places the planted feet
        // on the central dais instead of visually below it.
        ctx.translate(array.pos.x, array.pos.y);
        drawWanfuTalismanBodies(
            ctx,
            talismanImage,
            talismanFaceImage,
            paperBurnFrontImage,
            backTalismans,
        );
        if (ritualMoteImage) {
            drawMageVfxMotionBodies(
                ctx,
                ritualMoteImage,
                S4_RITUAL_MOTES,
                backMotes,
            );
        }

        ctx.globalAlpha = resonating ? 0.94 : 0.84;
        ctx.globalCompositeOperation = S4_CORE.blend;
        drawMageVfxFrame(ctx, coreImage, S4_CORE, selection.frame);
        ctx.globalAlpha = 1;
        drawWanfuAltarResponse(
            ctx,
            talismanBodies,
            elapsedMs,
            array,
            nowMs,
            ritualMoteImage,
        );
        if (!drawWanfuLayeredLamps(
            ctx,
            elapsedMs,
            phase,
            selection.phaseProgress,
            'ground',
            talismanBodies,
            reducedMotion,
        )) {
            drawWanfuIncense(
                ctx,
                elapsedMs,
                phase,
                selection.phaseProgress,
                'ground',
            );
        }
        ctx.restore();
    }

    if (pass === 'foreground' || pass === 'all') {
        ctx.save();
        ctx.translate(array.pos.x, array.pos.y);
        drawWanfuTalismanBodies(
            ctx,
            talismanImage,
            talismanFaceImage,
            paperBurnFrontImage,
            frontTalismans,
        );
        if (ritualMoteImage) {
            drawMageVfxMotionBodies(
                ctx,
                ritualMoteImage,
                S4_RITUAL_MOTES,
                frontMotes,
            );
        }
        if (!drawWanfuLayeredLamps(
            ctx,
            elapsedMs,
            phase,
            selection.phaseProgress,
            'foreground',
            talismanBodies,
            reducedMotion,
        )) {
            drawWanfuIncense(
                ctx,
                elapsedMs,
                phase,
                selection.phaseProgress,
                'foreground',
            );
        }

        if (isWanfuMotionDebugEnabled()) {
            drawWanfuMotionDebug(
                ctx,
                talismanBodies,
                ritualMotes,
                array.radius || MAGE_COMBAT_TUNING.ultimate.fieldRadiusPx,
                phase,
            );
        }

        if (phase === 'ending' && selection.phaseProgress >= 0.3) {
            const impactElapsedMs = (selection.phaseProgress - 0.3) * 900;
            const impactFrame = resolveMageVfxPhaseFrame(
                S4_IMPACT,
                'burst',
                impactElapsedMs,
            ).frame;
            ctx.globalAlpha = 0.58 * Math.pow(1 - selection.phaseProgress, 0.45);
            ctx.globalCompositeOperation = S4_IMPACT.blend;
            drawMageVfxFrame(ctx, impactImage, S4_IMPACT, impactFrame, 300, 300);
        }
        ctx.restore();
    }
};
