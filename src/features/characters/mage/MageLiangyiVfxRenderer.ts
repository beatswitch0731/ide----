import { AssetManager } from '@/services/AssetManager';
import type { Entity } from '@/types';
import { calculateRangeMultiplier } from '@/src/features/combat/DamageLogic';
import {
    getMageVfxDefinition,
    getMageVfxDefinitionForSource,
    type MageVfxAssetDefinition,
} from './MageVfxManifest';
import { drawMageVfxFrame } from './MageVfxPhasePlayer';
import {
    clampMageVfxUnit,
    easeMageVfxOutCubic,
} from './MageVfxMotion';
import { prefersReducedMageVfxMotion } from './MageVfxAccessibility';

const GAME_TICKS_PER_SECOND = 60;
const DEFAULT_LIANGYI_TICKS = 150;
const OPEN_END = 0.16;
const YIN_END = 0.76;
const REPEL_END = 0.92;
const S2_LAYER_KIT = getMageVfxDefinition('VFX_XUANSHI_S2_LAYER_KIT');

interface LiangyiLifeState {
    progress: number;
    elapsedSeconds: number;
}

interface LoadedLiangyiKit {
    image: HTMLCanvasElement | HTMLImageElement;
    definition: MageVfxAssetDefinition;
    modular: boolean;
}

const getLiangyiLifeState = (field: Entity): LiangyiLifeState => {
    const inferredTicks = (field.duration || 0) <= 60
        ? 60
        : DEFAULT_LIANGYI_TICKS;
    const totalTicks = Math.max(1, field.maxDuration || inferredTicks);
    const remainingTicks = Math.max(0, Math.min(totalTicks, field.duration ?? totalTicks));
    const progress = clampMageVfxUnit(1 - remainingTicks / totalTicks);
    return {
        progress,
        elapsedSeconds: progress * totalTicks / GAME_TICKS_PER_SECOND,
    };
};

const getLiangyiKit = (): LoadedLiangyiKit | null => {
    const image = AssetManager.get(S2_LAYER_KIT.assetId);
    if (!image) return null;
    const resolvedSource = AssetManager.getResolvedSource(S2_LAYER_KIT.assetId);
    return {
        image,
        definition: getMageVfxDefinitionForSource(
            S2_LAYER_KIT.assetId,
            resolvedSource,
        ),
        modular: resolvedSource?.includes('/xuanshi-v10/') ?? false,
    };
};

const getLiangyiCastOrigin = (field: Entity): { x: number; y: number } | null => {
    const params = (field.params || {}) as {
        mageCastOrigin?: { x?: number; y?: number };
    };
    const origin = params.mageCastOrigin;
    return Number.isFinite(origin?.x) && Number.isFinite(origin?.y)
        ? { x: origin!.x!, y: origin!.y! }
        : null;
};

const getLiangyiEnvelope = (progress: number): number => {
    const opening = easeMageVfxOutCubic(clampMageVfxUnit(progress / OPEN_END));
    if (progress < REPEL_END) return opening;
    return opening * Math.pow(
        1 - clampMageVfxUnit((progress - REPEL_END) / (1 - REPEL_END)),
        0.72,
    );
};

const drawKitFrame = (
    ctx: CanvasRenderingContext2D,
    kit: LoadedLiangyiKit,
    frame: number,
    size: number,
    opacity: number,
    y = 0,
    scale = 1,
): void => {
    if (opacity <= 0.01) return;
    ctx.save();
    ctx.translate(0, Math.round(y));
    ctx.scale(scale, scale);
    ctx.globalAlpha = opacity;
    ctx.globalCompositeOperation = kit.definition.blend;
    drawMageVfxFrame(ctx, kit.image, kit.definition, frame, size, size);
    ctx.restore();
};

const selectGatherFrame = (
    life: LiangyiLifeState,
    reducedMotion: boolean,
): number => {
    if (life.progress < OPEN_END) return 4;
    if (life.progress >= YIN_END) return 7;
    if (reducedMotion) return 5;
    const cycle = Math.floor(life.elapsedSeconds * 5.2) % 4;
    return [4, 5, 6, 5][cycle];
};

const selectReleaseFrame = (progress: number): number => 12 + Math.min(
    3,
    Math.floor(clampMageVfxUnit((progress - YIN_END) / (1 - YIN_END)) * 4),
);

/** The preview uses the same production paper and ground materials as the
 * resolved field. The only procedural part is the thin targeting tether. */
export const renderMageLiangyiTargetPreview = (
    ctx: CanvasRenderingContext2D,
    player: Entity,
    _time: number,
): boolean => {
    const isAiming = player.skillState?.skillId === 'x2'
        && player.skillState.state === 'AIMING';
    const target = player.skillState?.targetPos || player.s2TargetPos;
    const kit = getLiangyiKit();
    if (!isAiming || !target || !kit) return false;

    const radius = 150 * calculateRangeMultiplier(player);
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 0.2;
    ctx.strokeStyle = '#88734b';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 10]);
    ctx.beginPath();
    ctx.moveTo(Math.round(player.pos.x), Math.round(player.pos.y - 8));
    ctx.lineTo(Math.round(target.x), Math.round(target.y));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.translate(Math.round(target.x), Math.round(target.y));
    // Preview is a quiet placement promise, not a looping copy of the final
    // field. The low ground frame keeps the exact footprint readable without
    // introducing fake activity before release.
    drawKitFrame(ctx, kit, 1, radius * 1.56, 0.27);
    ctx.restore();
    return true;
};

/**
 * S2 production renderer. Every key frame is authored around one stable
 * isometric footprint; code selects the phase but never reconstructs the core
 * effect from unrelated pieces.
 */
export const renderMageLiangyiPhysicalField = (
    ctx: CanvasRenderingContext2D,
    field: Entity,
    _time: number,
): void => {
    const kit = getLiangyiKit();
    if (!kit) return;
    const life = getLiangyiLifeState(field);
    const radius = Math.max(1, field.radius || 150);
    const reducedMotion = prefersReducedMageVfxMotion();
    const opacity = getLiangyiEnvelope(life.progress);
    const opening = easeMageVfxOutCubic(clampMageVfxUnit(life.progress / OPEN_END));
    const groundFrame = Math.min(3, Math.floor(opening * 4));
    const paperFrame = selectGatherFrame(life, reducedMotion);
    const releaseProgress = clampMageVfxUnit((life.progress - YIN_END) / (1 - YIN_END));
    const settleScale = life.progress >= YIN_END
        ? 1 + Math.sin(releaseProgress * Math.PI) * (reducedMotion ? 0.015 : 0.055)
        : 1;
    // The authored atlas is 384 px per frame and is intentionally drawn at or
    // below its source density. Range upgrades affect gameplay reach, while
    // the detailed paper construction caps before it turns into a blurred
    // foreground prop.
    const visualRadius = Math.min(radius, 188);
    const baseSize = Math.min(336, Math.round(visualRadius * 1.74));
    const sharedBuildScale = 0.82 + opening * 0.18;
    const mainFrame = life.progress < OPEN_END
        ? groundFrame
        : life.progress < YIN_END
            ? paperFrame
            : selectReleaseFrame(life.progress);

    ctx.save();
    ctx.translate(Math.round(field.pos.x), Math.round(field.pos.y));

    // The first beat makes a remote placement legible: a generated ink-paper
    // breath travels from the caster into the exact field pivot, then disappears.
    const castOrigin = getLiangyiCastOrigin(field);
    if (castOrigin && life.progress < OPEN_END) {
        const arrival = easeMageVfxOutCubic(clampMageVfxUnit(life.progress / OPEN_END));
        const localX = (castOrigin.x - field.pos.x) * (1 - arrival);
        const localY = (castOrigin.y - field.pos.y) * (1 - arrival);
        const sourceEnvelope = Math.sin(clampMageVfxUnit(arrival * 1.35) * Math.PI);
        ctx.save();
        ctx.translate(
            Math.round(castOrigin.x - field.pos.x),
            Math.round(castOrigin.y - field.pos.y + 4),
        );
        drawKitFrame(
            ctx,
            kit,
            arrival < 0.52 ? 0 : 1,
            Math.min(124, baseSize * 0.38),
            sourceEnvelope * 0.46,
            0,
            0.82 + arrival * 0.18,
        );
        ctx.restore();
        ctx.save();
        ctx.translate(Math.round(localX), Math.round(localY));
        drawKitFrame(
            ctx,
            kit,
            0,
            Math.min(86, baseSize * 0.27),
            (1 - arrival) * 0.52,
        );
        ctx.restore();
    }

    if (kit.modular) {
        // V10 is authored as four compatible physical layers instead of one
        // baked crater. Their shared footprint lets the ground stay quiet
        // while paper and ink answer gameplay phases independently.
        drawKitFrame(
            ctx,
            kit,
            groundFrame,
            baseSize,
            opacity * (life.progress >= YIN_END ? 0.38 : 0.66),
            0,
            sharedBuildScale,
        );

        if (life.progress >= OPEN_END && life.progress < REPEL_END) {
            const flowCycle = reducedMotion
                ? 1
                : Math.floor(life.elapsedSeconds * 4.2) % 4;
            drawKitFrame(
                ctx,
                kit,
                8 + flowCycle,
                baseSize * 0.96,
                opacity * (0.42 + Math.sin(life.elapsedSeconds * 4.8) * 0.06),
                0,
                settleScale,
            );
        }

        if (life.progress < YIN_END) {
            drawKitFrame(
                ctx,
                kit,
                paperFrame,
                baseSize * 0.86,
                opacity * 0.96,
                0,
                settleScale,
            );
        } else {
            drawKitFrame(
                ctx,
                kit,
                selectReleaseFrame(life.progress),
                baseSize * 1.04,
                opacity,
                0,
                settleScale,
            );
        }
    } else {
        // Older fallback sheets contain a complete construction in every
        // cell, so they must remain mutually exclusive rather than stack.
        drawKitFrame(
            ctx,
            kit,
            mainFrame,
            baseSize * (life.progress >= YIN_END ? 1.08 : 1.05),
            opacity,
            0,
            sharedBuildScale * settleScale,
        );
    }

    ctx.restore();
};
