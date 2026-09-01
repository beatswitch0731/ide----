import { AssetManager } from '@/services/AssetManager';
import type { Entity } from '@/types';
import {
    getMageVfxDefinition,
    getMageVfxDefinitionForSource,
    type MageVfxAssetDefinition,
} from './MageVfxManifest';
import {
    drawMageVfxFrame,
    getMageVfxTimelineDuration,
    resolveMageVfxFrame,
    resolveMageVfxNormalizedFrame,
} from './MageVfxPhasePlayer';
import {
    clampMageVfxUnit,
    drawMageVfxMotionBodies,
    easeMageVfxOutCubic,
    getMageVfxDirectionFrame,
    sortMageVfxBodiesByDepth,
    type MageVfxMotionBody,
    type MageVfxVector,
} from './MageVfxMotion';
import { renderMageVoidGate } from './MageBranchVfxRenderer';
import { prefersReducedMageVfxMotion } from './MageVfxAccessibility';

const STAR_TALISMAN = getMageVfxDefinition('VFX_XUANSHI_S3_STAR_TALISMAN_8D');
const MATERIALS = getMageVfxDefinition('VFX_XUANSHI_S3_MATERIALS');
const LEGACY_BEIDOU = getMageVfxDefinition('VFX_XUANSHI_S3_BEIDOU');

type BeidouPhase = 'open' | 'suppress' | 'close';

interface BeidouPoint {
    name: '天枢' | '天璇' | '天玑' | '天权' | '玉衡' | '开阳' | '摇光';
    x: number;
    y: number;
}

interface BeidouDropSample {
    z: number;
    zVelocity: number;
    hasImpacted: boolean;
}

interface BeidouStarSample {
    index: number;
    ground: MageVfxVector;
    impactElapsedMs: number;
    body: MageVfxMotionBody | null;
}

// Northern Dipper order: 天枢 → 天璇 → 天玑 → 天权 → 玉衡 → 开阳 → 摇光.
// These are logical ground-plane coordinates. Only their placement responds
// to field range; the talisman and particle material sizes stay fixed.
const BEIDOU_POINTS: readonly BeidouPoint[] = [
    { name: '天枢', x: 0.55, y: -0.72 },
    { name: '天璇', x: 0.67, y: 0.26 },
    { name: '天玑', x: 0.12, y: 0.50 },
    { name: '天权', x: -0.10, y: -0.12 },
    { name: '玉衡', x: -0.43, y: -0.06 },
    { name: '开阳', x: -0.70, y: 0.12 },
    { name: '摇光', x: -0.98, y: 0.36 },
] as const;

const OPEN_DURATION_MS = 800;
const STAR_SPAWN_STAGGER_MS = 75;
const DROP_GRAVITY = 5200;
const DROP_RESTITUTION = 0.18;
const DROP_SETTLE_VELOCITY = 42;
const DROP_STEP_SECONDS = 1 / 120;
const CLOSE_STAGGER_MS = 72;
const CLOSE_RECALL_DURATION_MS = 280;
const LINE_SOURCE_VISIBLE_FRACTION = 56 / 128;
const NODE_WORLD_SIZES = [34, 32, 30, 31, 32, 29, 30] as const;

const entityLifeProgress = (entity: Entity): number => {
    const maxDuration = Math.max(1, entity.maxDuration || entity.duration || 1);
    return clampMageVfxUnit(1 - (entity.duration || 0) / maxDuration);
};

const hasVoidGateBranch = (field: Entity): boolean => {
    const params = (field.params || {}) as {
        mageBranchEvent?: string;
        voidGate?: boolean;
    };
    return params.mageBranchEvent === 'void_gate' || params.voidGate === true;
};

const getGroundPoints = (radius: number): MageVfxVector[] => {
    const safeRadius = Math.max(96, radius);
    return BEIDOU_POINTS.map((point) => ({
        x: point.x * safeRadius * 0.82,
        y: point.y * safeRadius * 0.52,
    }));
};

const getDropHeight = (index: number, reducedMotion: boolean): number => (
    reducedMotion ? 24 : 132 + (index % 3) * 8
);

const getImpactElapsedMs = (index: number, reducedMotion: boolean): number => {
    const fallSeconds = Math.sqrt((2 * getDropHeight(index, reducedMotion)) / DROP_GRAVITY);
    return index * STAR_SPAWN_STAGGER_MS + fallSeconds * 1000;
};

const getRecallProgress = (index: number, phaseElapsedMs: number): number => {
    const recallDelayMs = (BEIDOU_POINTS.length - 1 - index) * CLOSE_STAGGER_MS;
    return clampMageVfxUnit(
        (phaseElapsedMs - recallDelayMs) / CLOSE_RECALL_DURATION_MS,
    );
};

/**
 * Fixed-step vertical integration keeps the seven rigid talismans deterministic
 * while retaining gravity, restitution and low-speed damping. The integration
 * is capped to the opening window because every body is at rest afterwards.
 */
const sampleDrop = (
    index: number,
    localElapsedMs: number,
    reducedMotion: boolean,
): BeidouDropSample => {
    if (localElapsedMs <= 0) {
        return {
            z: getDropHeight(index, reducedMotion),
            zVelocity: 0,
            hasImpacted: false,
        };
    }

    let remainingSeconds = Math.min(localElapsedMs, OPEN_DURATION_MS) / 1000;
    let z = getDropHeight(index, reducedMotion);
    let zVelocity = 0;
    let hasImpacted = false;

    while (remainingSeconds > 0 && (z > 0 || Math.abs(zVelocity) > 0)) {
        const step = Math.min(DROP_STEP_SECONDS, remainingSeconds);
        zVelocity -= DROP_GRAVITY * step;
        z += zVelocity * step;
        remainingSeconds -= step;

        if (z > 0) continue;
        z = 0;
        hasImpacted = true;
        if (Math.abs(zVelocity) <= DROP_SETTLE_VELOCITY) {
            zVelocity = 0;
        } else {
            zVelocity = -zVelocity * DROP_RESTITUTION;
        }
    }

    return { z, zVelocity, hasImpacted };
};

const getStarFacing = (
    points: readonly MageVfxVector[],
    index: number,
): MageVfxVector => {
    if (index < points.length - 1) {
        return {
            x: points[index + 1].x - points[index].x,
            y: points[index + 1].y - points[index].y,
        };
    }
    return {
        x: points[index].x - points[index - 1].x,
        y: points[index].y - points[index - 1].y,
    };
};

const buildStarSamples = (
    points: readonly MageVfxVector[],
    phase: BeidouPhase,
    phaseElapsedMs: number,
    definition: MageVfxAssetDefinition,
    reducedMotion: boolean,
): BeidouStarSample[] => points.map((ground, index) => {
    const impactElapsedMs = getImpactElapsedMs(index, reducedMotion);
    const facing = getStarFacing(points, index);
    let z = 0;
    let zVelocity = 0;
    let opacity = 1;
    let planarPosition = ground;

    if (phase === 'open') {
        const localElapsedMs = phaseElapsedMs - index * STAR_SPAWN_STAGGER_MS;
        if (localElapsedMs < 0) {
            return { index, ground, impactElapsedMs, body: null };
        }
        const drop = sampleDrop(index, localElapsedMs, reducedMotion);
        z = drop.z;
        zVelocity = drop.zVelocity;
        opacity = clampMageVfxUnit(localElapsedMs / 70);
    } else if (phase === 'close') {
        const recallDelayMs = (BEIDOU_POINTS.length - 1 - index) * CLOSE_STAGGER_MS;
        const recallProgress = getRecallProgress(index, phaseElapsedMs);
        if (recallProgress >= 1) {
            return { index, ground, impactElapsedMs, body: null };
        }
        const recallSeconds = Math.max(0, phaseElapsedMs - recallDelayMs) / 1000;
        zVelocity = reducedMotion ? 0 : 34 + recallSeconds * 980;
        z = reducedMotion ? 0 : 34 * recallSeconds + 0.5 * 980 * recallSeconds * recallSeconds;
        const inward = easeMageVfxOutCubic(recallProgress) * 0.08;
        planarPosition = {
            x: ground.x * (1 - inward),
            y: ground.y * (1 - inward),
        };
        opacity = Math.pow(1 - recallProgress, 1.2);
    }

    return {
        index,
        ground,
        impactElapsedMs,
        body: {
            id: BEIDOU_POINTS[index].name,
            position: {
                x: planarPosition.x,
                y: planarPosition.y - z,
            },
            velocity: { x: 0, y: -zVelocity },
            acceleration: { x: 0, y: phase === 'open' ? DROP_GRAVITY : -980 },
            radius: 22,
            depth: ground.y,
            frame: getMageVfxDirectionFrame(definition, facing),
            // Fixed body scale: field range changes constellation geometry,
            // never the paper seal's granularity.
            scale: 1,
            opacity,
        },
    };
});

const drawConnection = (
    ctx: CanvasRenderingContext2D,
    image: HTMLCanvasElement | HTMLImageElement,
    definition: MageVfxAssetDefinition,
    frame: number,
    start: MageVfxVector,
    end: MageVfxVector,
    alpha: number,
): void => {
    const deltaX = end.x - start.x;
    const deltaY = end.y - start.y;
    const distance = Math.hypot(deltaX, deltaY);
    if (distance < 3 || alpha <= 0) return;

    ctx.save();
    ctx.translate((start.x + end.x) / 2, (start.y + end.y) / 2);
    ctx.rotate(Math.atan2(deltaY, deltaX));
    ctx.globalAlpha *= clampMageVfxUnit(alpha);
    ctx.globalCompositeOperation = definition.blend;
    // V5 has alpha-trim geometry, so `distance` is already the visible line
    // length. The V4 fallback needs its original transparent-cell correction.
    const visibleFraction = definition.frameGeometry?.[frame]
        ? 1
        : LINE_SOURCE_VISIBLE_FRACTION;
    drawMageVfxFrame(
        ctx,
        image,
        definition,
        frame,
        distance / visibleFraction,
        definition.worldBounds.height,
    );
    ctx.restore();
};

const getPhaseFrames = (
    definition: MageVfxAssetDefinition,
    phaseId: string,
): readonly number[] => definition.phases.find((phase) => phase.id === phaseId)?.frames
    || definition.phases[0]?.frames
    || [0];

const drawNodeBases = (
    ctx: CanvasRenderingContext2D,
    image: HTMLCanvasElement | HTMLImageElement,
    definition: MageVfxAssetDefinition,
    points: readonly MageVfxVector[],
    phase: BeidouPhase,
    phaseElapsedMs: number,
    reducedMotion: boolean,
): void => {
    const nodeFrames = getPhaseFrames(definition, 'nodes');

    for (let index = 0; index < points.length; index += 1) {
        const impactAgeMs = phaseElapsedMs - getImpactElapsedMs(index, reducedMotion);
        let alpha = 1;
        let settleScale = 1;
        let contactPulse = 0;

        if (phase === 'open') {
            if (impactAgeMs < 0) continue;
            const settleProgress = clampMageVfxUnit(impactAgeMs / 150);
            alpha = 0.38 + settleProgress * 0.62;
            if (!reducedMotion) {
                settleScale = 0.88
                    + easeMageVfxOutCubic(settleProgress) * 0.12
                    + Math.sin(settleProgress * Math.PI) * 0.08;
                contactPulse = Math.pow(1 - clampMageVfxUnit(impactAgeMs / 180), 1.6);
            }
        } else if (phase === 'close') {
            const recallProgress = getRecallProgress(index, phaseElapsedMs);
            alpha = Math.pow(1 - recallProgress, 0.82);
            settleScale = reducedMotion ? 1 : 1 - recallProgress * 0.08;
            if (alpha <= 0.01) continue;
        }

        const frame = nodeFrames[Math.min(index, nodeFrames.length - 1)] ?? 0;
        const size = NODE_WORLD_SIZES[index] * settleScale;
        ctx.save();
        ctx.translate(Math.round(points[index].x), Math.round(points[index].y + 2));
        ctx.globalCompositeOperation = definition.blend;

        if (contactPulse > 0.01) {
            ctx.globalAlpha = 0.28 * contactPulse;
            const pulseSize = size * (1.12 + (1 - contactPulse) * 0.18);
            drawMageVfxFrame(ctx, image, definition, frame, pulseSize, pulseSize);
        }

        ctx.globalAlpha = alpha;
        drawMageVfxFrame(ctx, image, definition, frame, size, size);
        ctx.restore();
    }
};

const drawConnections = (
    ctx: CanvasRenderingContext2D,
    image: HTMLCanvasElement | HTMLImageElement,
    definition: MageVfxAssetDefinition,
    points: readonly MageVfxVector[],
    phase: BeidouPhase,
    phaseElapsedMs: number,
    reducedMotion: boolean,
): void => {
    const connectionFrame = getPhaseFrames(definition, 'connection')[0] ?? 0;
    for (let index = 1; index < points.length; index += 1) {
        let reveal = 1;
        if (phase === 'open') {
            const settledMs = Math.max(
                getImpactElapsedMs(index - 1, reducedMotion),
                getImpactElapsedMs(index, reducedMotion),
            ) + 85;
            reveal = clampMageVfxUnit((phaseElapsedMs - settledMs) / 110);
        } else if (phase === 'close') {
            const retractDelayMs = (BEIDOU_POINTS.length - 1 - index) * CLOSE_STAGGER_MS;
            reveal = 1 - clampMageVfxUnit((phaseElapsedMs - retractDelayMs) / 150);
        }
        if (reveal <= 0) continue;
        const start = points[index - 1];
        const fullEnd = points[index];
        const end = {
            x: start.x + (fullEnd.x - start.x) * reveal,
            y: start.y + (fullEnd.y - start.y) * reveal,
        };
        drawConnection(
            ctx,
            image,
            definition,
            connectionFrame,
            start,
            end,
            0.82 * reveal,
        );
    }
};

const renderLegacyBeidou = (
    ctx: CanvasRenderingContext2D,
    field: Entity,
    normalizedProgress: number,
): void => {
    const image = AssetManager.get(LEGACY_BEIDOU.assetId);
    if (!image) return;
    const definition = getMageVfxDefinitionForSource(
        LEGACY_BEIDOU.assetId,
        AssetManager.getResolvedSource(LEGACY_BEIDOU.assetId),
    );
    const frame = resolveMageVfxNormalizedFrame(
        definition,
        normalizedProgress,
    ).frame;
    const size = Math.max(definition.worldBounds.width, (field.radius || 180) * 2.6);

    ctx.save();
    ctx.translate(field.pos.x, field.pos.y);
    ctx.globalAlpha = 0.88;
    ctx.globalCompositeOperation = definition.blend;
    drawMageVfxFrame(ctx, image, definition, frame, size, size);
    ctx.restore();
};

export const renderMageBeidouPhysicalArray = (
    ctx: CanvasRenderingContext2D,
    field: Entity,
): void => {
    const normalizedProgress = entityLifeProgress(field);
    const talismanImage = AssetManager.get(STAR_TALISMAN.assetId);
    const materialsImage = AssetManager.get(MATERIALS.assetId);

    // V4 is an atomic two-asset bundle. Never mix physical V4 bodies with a
    // baked V3 constellation, because that would duplicate the seven seals.
    if (!talismanImage || !materialsImage) {
        renderLegacyBeidou(ctx, field, normalizedProgress);
        return;
    }

    const talismanDefinition = getMageVfxDefinitionForSource(
        STAR_TALISMAN.assetId,
        AssetManager.getResolvedSource(STAR_TALISMAN.assetId),
    );
    const materialsDefinition = getMageVfxDefinitionForSource(
        MATERIALS.assetId,
        AssetManager.getResolvedSource(MATERIALS.assetId),
    );
    const reducedMotion = prefersReducedMageVfxMotion();

    const timelineMs = getMageVfxTimelineDuration(LEGACY_BEIDOU);
    const selection = resolveMageVfxFrame(
        LEGACY_BEIDOU,
        normalizedProgress * timelineMs,
    );
    const phase = selection.phase.id as BeidouPhase;
    const radius = Math.max(96, field.radius || 180);
    const points = getGroundPoints(radius);
    const stars = buildStarSamples(
        points,
        phase,
        selection.phaseElapsedMs,
        talismanDefinition,
        reducedMotion,
    );
    const starBodies = stars
        .map((star) => star.body)
        .filter((body): body is MageVfxMotionBody => body !== null);

    ctx.save();
    ctx.translate(field.pos.x, field.pos.y);

    if (hasVoidGateBranch(field)) {
        const openProgress = phase === 'open'
            ? easeMageVfxOutCubic(selection.phaseProgress)
            : phase === 'close'
                ? 1 - selection.phaseProgress
                : 1;
        renderMageVoidGate(ctx, {
            center: { x: 0, y: 4 },
            time: selection.phaseElapsedMs,
            openProgress,
            opacity: phase === 'close'
                ? Math.pow(1 - selection.phaseProgress, 0.6)
                : 1,
        });
    }

    drawNodeBases(
        ctx,
        materialsImage,
        materialsDefinition,
        points,
        phase,
        selection.phaseElapsedMs,
        reducedMotion,
    );
    drawConnections(
        ctx,
        materialsImage,
        materialsDefinition,
        points,
        phase,
        selection.phaseElapsedMs,
        reducedMotion,
    );
    drawMageVfxMotionBodies(
        ctx,
        talismanImage,
        talismanDefinition,
        sortMageVfxBodiesByDepth(starBodies),
    );
    ctx.restore();
};
