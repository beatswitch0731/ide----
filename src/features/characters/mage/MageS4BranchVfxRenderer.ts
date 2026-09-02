import { AssetManager } from '@/services/AssetManager';
import type { Entity } from '@/types';
import { calculateRangeMultiplier } from '@/src/features/combat/DamageLogic';
import { MAGE_COMBAT_TUNING } from './MageCombatTuning';
import {
    hasMageBranchEntityAtlas,
    renderMageThunderTalisman,
    renderMageVulnerabilityMark,
} from './MageBranchVfxRenderer';
import { getMageVfxDefinition } from './MageVfxManifest';
import {
    drawMageVfxFrame,
    resolveMageVfxNormalizedFrame,
} from './MageVfxPhasePlayer';
import {
    clampMageVfxUnit,
    drawMageVfxMotionBodies,
    easeMageVfxOutCubic,
    getMageVfxDirectionFrame,
    sortMageVfxBodiesByDepth,
    type MageVfxMotionBody,
} from './MageVfxMotion';
import { prefersReducedMageVfxMotion } from './MageVfxAccessibility';

const S4_CORE = getMageVfxDefinition('VFX_XUANSHI_S4_CORE');
const S4_ALTAR_INNER_RAIL = getMageVfxDefinition('VFX_XUANSHI_S4_ALTAR_INNER_RAIL');
const S4_TALISMAN_8D = getMageVfxDefinition('VFX_XUANSHI_S4_TALISMAN_8D');
const S4_RITUAL_MOTES = getMageVfxDefinition('VFX_XUANSHI_S4_RITUAL_MOTES');
const S4_IMPACT = getMageVfxDefinition('VFX_XUANSHI_S4_IMPACT');

const TICKS_PER_SECOND = 60;
const DEFAULT_DOMAIN_TICKS = 360;
const DEFAULT_DOMAIN_OPEN_TICKS = 30;
const DEFAULT_DOMAIN_CLOSE_TICKS = 30;
const TAU = Math.PI * 2;

/**
 * Ground-pass S4 telegraph. The altar is one static paper structure; the eight
 * surrounding talismans are independent bodies whose positions, depth and
 * facing come entirely from code. No preview projectile and no baked orbit are
 * involved.
 */
export const renderMageWanfuTargetPreview = (
    ctx: CanvasRenderingContext2D,
    player: Entity,
    _time: number,
): boolean => {
    const isAiming = player.skillState?.skillId === 'x4'
        && player.skillState.state === 'AIMING';
    const target = player.skillState?.targetPos || player.s4TargetPos;
    if (!isAiming || !target) return false;

    const coreImage = AssetManager.get(S4_CORE.assetId);
    const talismanImage = AssetManager.get(S4_TALISMAN_8D.assetId);
    if (!coreImage || !talismanImage) return false;

    const fieldRadius = MAGE_COMBAT_TUNING.ultimate.fieldRadiusPx
        * calculateRangeMultiplier(player);
    const radiusX = fieldRadius * 0.73;
    // Aiming promises an exact ritual footprint. Motion begins only after the
    // cast is committed, so the preview cannot drift away from its seats.
    const angularOffset = -Math.PI / 2;
    const bodies: MageVfxMotionBody[] = [];
    for (let index = 0; index < 8; index += 1) {
        const angle = angularOffset + index / 8 * TAU;
        const tangent = {
            x: -Math.sin(angle) * radiusX,
            y: Math.cos(angle) * (radiusX / 2),
        };
        bodies.push({
            id: 'wanfu-preview-' + index,
            position: {
                x: Math.cos(angle) * radiusX,
                y: Math.sin(angle) * (radiusX / 2),
            },
            velocity: tangent,
            acceleration: {
                x: -Math.cos(angle) * radiusX,
                y: -Math.sin(angle) * (radiusX / 2),
            },
            radius: 18,
            depth: Math.sin(angle) * (radiusX / 2),
            frame: getMageVfxDirectionFrame(S4_TALISMAN_8D, tangent),
            scale: 0.54,
            opacity: 0.34,
        });
    }

    const sortedBodies = sortMageVfxBodiesByDepth(bodies);
    const backBodies = sortedBodies.filter((body) => body.depth < 0);
    const frontBodies = sortedBodies.filter((body) => body.depth >= 0);
    const previousSmoothing = ctx.imageSmoothingEnabled;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 0.26;
    ctx.strokeStyle = '#6F5638';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([7, 9]);
    ctx.beginPath();
    ctx.moveTo(player.pos.x, player.pos.y - 8);
    ctx.lineTo(target.x, target.y);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.translate(Math.round(target.x), Math.round(target.y));
    try {
        ctx.globalAlpha = 0.42;
        ctx.strokeStyle = '#6F5638';
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 8]);
        ctx.beginPath();
        ctx.ellipse(0, 0, fieldRadius, fieldRadius / 2, 0, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.globalAlpha = 1;
        drawMageVfxMotionBodies(ctx, talismanImage, S4_TALISMAN_8D, backBodies);

        ctx.globalAlpha = 0.3;
        drawMageVfxFrame(
            ctx,
            coreImage,
            S4_CORE,
            0,
            S4_CORE.worldBounds.width,
            S4_CORE.worldBounds.height,
        );

        ctx.globalAlpha = 1;
        drawMageVfxMotionBodies(ctx, talismanImage, S4_TALISMAN_8D, frontBodies);

        const previewMarks = Math.max(0, player.mageS4PreviewMarks || 0);
        const previewTargets = Math.max(0, player.mageS4PreviewTargets || 0);
        const readout = previewMarks > 0
            ? `共鸣 ${previewMarks} 印 · ${previewTargets} 敌`
            : '无符印 · 基础雷敕';
        ctx.save();
        ctx.globalCompositeOperation = 'source-over';
        ctx.font = '600 13px "Noto Serif SC", "Microsoft YaHei", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const readoutWidth = Math.ceil(ctx.measureText(readout).width) + 18;
        const readoutY = -fieldRadius * 0.5 - 21;
        ctx.globalAlpha = 0.78;
        ctx.fillStyle = '#15212a';
        ctx.fillRect(-readoutWidth / 2, readoutY - 11, readoutWidth, 22);
        ctx.globalAlpha = 0.96;
        ctx.fillStyle = previewMarks > 0 ? '#F1D58A' : '#C3BBA8';
        ctx.fillText(readout, 0, readoutY + 0.5);
        ctx.restore();
    } finally {
        ctx.restore();
        ctx.imageSmoothingEnabled = previousSmoothing;
    }
    return true;
};

interface MageS4BranchParams {
    mageS4Branch?: 'TAIJI_DOMAIN' | 'TIANGANG_ARRAY' | 'TIANGANG_TALISMAN';
    mageVfxPhase?: 'open' | 'active' | 'close' | 'falling' | 'impact';
    openTicks?: number;
    activeTicks?: number;
    closeTicks?: number;
    gravity?: number;
    startAltitude?: number;
    landedAtTick?: number;
    pulseTicks?: number;
    autoTargetTicks?: number;
    autoTargetAngle?: number;
    autoSeatAngle?: number;
    autoTargetId?: string;
}

interface TaijiDomainLife {
    elapsedTicks: number;
    elapsedSeconds: number;
    phase: 'open' | 'active' | 'close';
    phaseProgress: number;
    opacity: number;
    radialProgress: number;
}

const getS4BranchParams = (entity: Entity): MageS4BranchParams =>
    (entity.params || {}) as MageS4BranchParams;

const hashText = (value: string): number => {
    let hash = 2166136261;
    for (let index = 0; index < value.length; index += 1) {
        hash ^= value.charCodeAt(index);
        hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
};

const seededUnit = (seed: number, index: number, salt: number): number => {
    let value = (
        seed
        + Math.imul(index + 1, 0x9e3779b1)
        + Math.imul(salt + 1, 0x85ebca6b)
    ) >>> 0;
    value ^= value >>> 16;
    value = Math.imul(value, 0x7feb352d);
    value ^= value >>> 15;
    value = Math.imul(value, 0x846ca68b);
    value ^= value >>> 16;
    return (value >>> 0) / 0xffffffff;
};

export interface MageTiangangDropPlan {
    ground: { x: number; y: number };
    startGroundPosition: { x: number; y: number };
    planarVelocity: { x: number; y: number };
    startAltitude: number;
    initialFallSpeed: number;
    gravity: number;
}

/**
 * Stable low-discrepancy drop plan. Randomness is sampled from the spawner id
 * and ordinal once, then stored as physical state on the spawned entity.
 */
export const sampleMageTiangangDropPlan = (
    center: { x: number; y: number },
    spawnerId: string,
    index: number,
): MageTiangangDropPlan => {
    const seed = hashText(spawnerId);
    const unitX = seededUnit(seed, index, 70);
    const unitY = seededUnit(seed, index, 71);
    const unitAltitude = seededUnit(seed, index, 72);
    const unitVelocityX = seededUnit(seed, index, 73);
    const unitVelocityY = seededUnit(seed, index, 74);
    const ground = {
        x: center.x + (unitX - 0.5) * 1600,
        y: center.y + (unitY - 0.5) * 1000,
    };
    const startAltitude = 800 + unitAltitude * 200;
    const initialFallSpeed = 22 + seededUnit(seed, index, 75) * 8;
    const gravity = 0.8;
    const planarVelocity = {
        x: (unitVelocityX - 0.5) * 2,
        y: (unitVelocityY - 0.5) * 1.2,
    };
    const flightTicks = (
        -initialFallSpeed
        + Math.sqrt(initialFallSpeed * initialFallSpeed + 2 * gravity * startAltitude)
    ) / gravity;

    return {
        ground,
        startGroundPosition: {
            x: ground.x - planarVelocity.x * flightTicks,
            y: ground.y - planarVelocity.y * flightTicks,
        },
        planarVelocity,
        startAltitude,
        initialFallSpeed,
        gravity,
    };
};

const getTaijiDomainLife = (field: Entity): TaijiDomainLife => {
    const params = getS4BranchParams(field);
    const totalTicks = Math.max(1, field.maxDuration || DEFAULT_DOMAIN_TICKS);
    const openTicks = Math.max(1, Math.min(
        totalTicks,
        params.openTicks || DEFAULT_DOMAIN_OPEN_TICKS,
    ));
    const closeTicks = Math.max(1, Math.min(
        totalTicks - openTicks,
        params.closeTicks || DEFAULT_DOMAIN_CLOSE_TICKS,
    ));
    const activeTicks = Math.max(
        0,
        Math.min(
            totalTicks - openTicks - closeTicks,
            params.activeTicks ?? totalTicks - openTicks - closeTicks,
        ),
    );
    const remainingTicks = Math.max(
        0,
        Math.min(totalTicks, field.duration ?? totalTicks),
    );
    const elapsedTicks = totalTicks - remainingTicks;

    if (elapsedTicks < openTicks) {
        const phaseProgress = clampMageVfxUnit(elapsedTicks / openTicks);
        const radialProgress = easeMageVfxOutCubic(phaseProgress);
        return {
            elapsedTicks,
            elapsedSeconds: elapsedTicks / TICKS_PER_SECOND,
            phase: 'open',
            phaseProgress,
            opacity: radialProgress,
            radialProgress,
        };
    }

    if (elapsedTicks < openTicks + activeTicks) {
        const phaseProgress = activeTicks <= 0
            ? 1
            : clampMageVfxUnit((elapsedTicks - openTicks) / activeTicks);
        return {
            elapsedTicks,
            elapsedSeconds: elapsedTicks / TICKS_PER_SECOND,
            phase: 'active',
            phaseProgress,
            opacity: 1,
            radialProgress: 1,
        };
    }

    const phaseProgress = clampMageVfxUnit(
        (elapsedTicks - openTicks - activeTicks) / closeTicks,
    );
    return {
        elapsedTicks,
        elapsedSeconds: elapsedTicks / TICKS_PER_SECOND,
        phase: 'close',
        phaseProgress,
        opacity: 1 - phaseProgress,
        radialProgress: 1 - phaseProgress * phaseProgress,
    };
};

const buildTaijiFlowBodies = (
    radius: number,
    life: TaijiDomainLife,
    pulse: number,
    params: MageS4BranchParams,
    reducedMotion: boolean,
): MageVfxMotionBody[] => {
    const bodies: MageVfxMotionBody[] = [];
    const targetAngle = params.autoTargetAngle;
    const targeting = (params.autoTargetTicks || 0) > 0
        && Number.isFinite(targetAngle);
    if (!targeting) return bodies;

    // Auto-target feedback is one ordered command stream from the selected
    // gate toward the acquired enemy. The previous twelve ambient scraps had
    // no directional meaning and read as cheap debris in still frames.
    const commandAngle = targetAngle!;
    const seatAngle = Number.isFinite(params.autoSeatAngle)
        ? params.autoSeatAngle!
        : commandAngle;
    const seat = {
        x: Math.cos(seatAngle) * Math.min(radius * 0.56, 140),
        y: Math.sin(seatAngle) * Math.min(radius * 0.28, 70),
    };
    const destination = {
        x: Math.cos(commandAngle) * radius,
        y: Math.sin(commandAngle) * radius * 0.5,
    };
    const travel = reducedMotion ? 0.5 : (life.elapsedSeconds * 2.6) % 1;
    for (let index = 0; index < 5; index += 1) {
        const sequence = clampMageVfxUnit((index + travel) / 5);
        const eased = easeMageVfxOutCubic(sequence);
        const position = {
            x: seat.x + (destination.x - seat.x) * eased,
            y: seat.y + (destination.y - seat.y) * eased,
        };
        const tangent = {
            x: destination.x - seat.x,
            y: destination.y - seat.y,
        };
        bodies.push({
            id: 'taiji-command-stream-' + index,
            position,
            velocity: tangent,
            acceleration: { x: 0, y: 0 },
            radius: 7,
            depth: position.y,
            frame: index % 6,
            scale: 0.86 + pulse * 0.12 - index * 0.035,
            opacity: life.opacity * (0.62 + pulse * 0.28) * (1 - sequence * 0.24),
            rotation: Math.atan2(tangent.y, tangent.x) - Math.PI / 2,
        });
    }

    return bodies;
};

/**
 * “两仪·微尘界” reuses the S4 altar's painted centre, branch compass entities
 * and S4 paper motes. Cyan/purple S2 sheets and procedural neon fallbacks are
 * deliberately excluded so the upgrade remains one physical art layer.
 */
export const renderMageTaijiDomainPhysical = (
    ctx: CanvasRenderingContext2D,
    field: Entity,
): boolean => {
    const coreImage = AssetManager.get(S4_CORE.assetId);
    const innerRailImage = AssetManager.get(S4_ALTAR_INNER_RAIL.assetId);
    const moteImage = AssetManager.get(S4_RITUAL_MOTES.assetId);
    if (!coreImage || !innerRailImage) return false;

    const life = getTaijiDomainLife(field);
    const params = getS4BranchParams(field);
    const radius = Math.max(1, field.radius || 250);
    const reducedMotion = prefersReducedMageVfxMotion();
    const pulseRemaining = clampMageVfxUnit((params.pulseTicks || 0) / 12);
    const pulseProgress = 1 - pulseRemaining;
    const pulse = params.pulseTicks
        ? Math.sin(pulseProgress * Math.PI)
        : 0;
    const flowBodies = buildTaijiFlowBodies(
        radius,
        life,
        pulse,
        params,
        reducedMotion,
    );
    const backFlow = flowBodies.filter((body) => body.depth < 0);
    const frontFlow = flowBodies.filter((body) => body.depth >= 0);
    const previousSmoothing = ctx.imageSmoothingEnabled;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalCompositeOperation = 'source-over';
    ctx.translate(Math.round(field.pos.x), Math.round(field.pos.y));
    try {
        // This is not a second altar: it is an eight-pose mechanical inlay
        // derived from the existing S4 altar's blue cloud channel and bronze
        // seats. Advancing authored poses keeps the 2.5D perspective intact.
        const railAngle = life.elapsedSeconds * 1.08;
        const railFrame = reducedMotion
            ? 0
            : Math.floor((railAngle % TAU) / TAU * 8) % 8;
        const railScale = (0.94 + life.radialProgress * 0.06)
            * (1 + pulse * 0.025);
        ctx.globalAlpha = life.opacity * (0.78 + pulse * 0.14);
        ctx.globalCompositeOperation = S4_ALTAR_INNER_RAIL.blend;
        drawMageVfxFrame(
            ctx,
            innerRailImage,
            S4_ALTAR_INNER_RAIL,
            railFrame,
            S4_ALTAR_INNER_RAIL.worldBounds.width * railScale,
            S4_ALTAR_INNER_RAIL.worldBounds.height * railScale,
        );
        ctx.globalAlpha = 1;

        if (moteImage) {
            drawMageVfxMotionBodies(ctx, moteImage, S4_RITUAL_MOTES, backFlow);
        }
        // Crop only the physical centre dais from the existing S4 source. The
        // source and destination aspect ratio remains identical.
        const sourceWidth = coreImage.width;
        const sourceHeight = coreImage.height;
        const cropX = sourceWidth * (184 / 512);
        const cropY = sourceHeight * (198 / 512);
        const cropWidth = sourceWidth * (144 / 512);
        const cropHeight = sourceHeight * (88 / 512);
        const daisWidth = radius * 0.62
            * (0.92 + life.radialProgress * 0.08)
            * (1 + pulse * 0.035);
        const daisHeight = daisWidth * (88 / 144);
        ctx.globalAlpha = life.opacity * (0.62 + pulse * 0.12);
        ctx.globalCompositeOperation = 'source-over';
        ctx.drawImage(
            coreImage,
            cropX,
            cropY,
            cropWidth,
            cropHeight,
            -daisWidth / 2,
            -daisHeight / 2,
            daisWidth,
            daisHeight,
        );

        ctx.globalAlpha = 1;
        if (moteImage) {
            drawMageVfxMotionBodies(ctx, moteImage, S4_RITUAL_MOTES, frontFlow);
        }
    } finally {
        ctx.restore();
        ctx.imageSmoothingEnabled = previousSmoothing;
    }
    return true;
};

const renderMageTiangangImpact = (
    ctx: CanvasRenderingContext2D,
    projectile: Entity,
): boolean => {
    const image = AssetManager.get(S4_IMPACT.assetId);
    if (!image) return false;

    const totalTicks = Math.max(1, projectile.maxDuration || 45);
    const remainingTicks = Math.max(
        0,
        Math.min(totalTicks, projectile.duration ?? totalTicks),
    );
    const progress = clampMageVfxUnit(1 - remainingTicks / totalTicks);
    const frame = resolveMageVfxNormalizedFrame(S4_IMPACT, progress, 'burst').frame;

    ctx.save();
    ctx.translate(Math.round(projectile.pos.x), Math.round(projectile.pos.y));
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1 - progress * 0.44;
    drawMageVfxFrame(ctx, image, S4_IMPACT, frame, 168, 168);
    ctx.restore();
    return true;
};

/**
 * Code-driven Tiangang talisman. `pos` is its ground-plane position, `z` is
 * altitude, and the short deformation clip appears only after physical contact.
 */
export const renderMageTiangangTalismanPhysical = (
    ctx: CanvasRenderingContext2D,
    projectile: Entity,
): boolean => {
    // Treat the talisman + contact deformation as one atomic V4 bundle so a
    // partially loaded branch never loses its landing feedback.
    if (!hasMageBranchEntityAtlas() || !AssetManager.get(S4_IMPACT.assetId)) return false;

    const params = getS4BranchParams(projectile);
    const landed = params.mageVfxPhase === 'impact'
        || (projectile as Entity & { isStuck?: boolean }).isStuck === true;
    const previousSmoothing = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    try {
        const altitude = Math.max(0, projectile.z || 0);
        const descentProgress = 1 - clampMageVfxUnit(
            altitude / Math.max(1, params.startAltitude || 900),
        );
        ctx.save();
        ctx.translate(Math.round(projectile.pos.x), Math.round(projectile.pos.y));
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 0.08 + descentProgress * 0.2;
        ctx.fillStyle = '#211A17';
        ctx.beginPath();
        ctx.ellipse(0, 4, 12 + descentProgress * 10, 4 + descentProgress * 3, 0, 0, TAU);
        ctx.fill();
        ctx.restore();

        if (landed) renderMageTiangangImpact(ctx, projectile);
        renderMageThunderTalisman(ctx, {
            position: projectile.pos,
            altitude,
            planarVelocity: projectile.velocity,
            opacity: landed
                ? clampMageVfxUnit((projectile.duration || 0) / Math.max(1, projectile.maxDuration || 45))
                : 1,
        });
    } finally {
        ctx.imageSmoothingEnabled = previousSmoothing;
    }
    return true;
};

/** Draw the authored paper vulnerability seal above any affected enemy. */
export const renderMageVulnerabilityDebuff = (
    ctx: CanvasRenderingContext2D,
    enemy: Entity,
    time: number,
): boolean => {
    const remainingTicks = enemy.mageVulnerableTimer || 0;
    if (enemy.type !== 'enemy' || remainingTicks <= 0 || enemy.deathTimer) return false;
    const fade = clampMageVfxUnit(remainingTicks / 24);
    const height = Math.max(58, enemy.radius * 2 + 18);
    return renderMageVulnerabilityMark(ctx, {
        position: {
            x: enemy.pos.x,
            y: enemy.pos.y - height,
        },
        time,
        opacity: fade,
    });
};
