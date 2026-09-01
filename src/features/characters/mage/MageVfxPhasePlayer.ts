import type {
    MageVfxAssetDefinition,
    MageVfxPhaseDefinition,
} from './MageVfxManifest';

export interface MageVfxFrameSelection {
    frame: number;
    phase: MageVfxPhaseDefinition;
    phaseElapsedMs: number;
    phaseProgress: number;
}

const phaseClipDuration = (phase: MageVfxPhaseDefinition): number =>
    Math.max(
        1,
        phase.frameDurationsMs.reduce((sum, duration) => sum + Math.max(1, duration), 0),
    );

const normalizedPhaseId = (phaseId?: string): string | undefined =>
    phaseId?.trim().toLowerCase();

const findPhase = (
    definition: MageVfxAssetDefinition,
    requestedPhaseId?: string,
): MageVfxPhaseDefinition | undefined => {
    const requested = normalizedPhaseId(requestedPhaseId);
    if (!requested) return undefined;
    return definition.phases.find((phase) => phase.id.toLowerCase() === requested);
};

const selectFrameInsidePhase = (
    phase: MageVfxPhaseDefinition,
    rawElapsedMs: number,
): number => {
    if (phase.frames.length === 0) return 0;
    if (phase.playback === 'hold') return phase.frames[phase.frames.length - 1];

    const clipDuration = phaseClipDuration(phase);
    const elapsedMs = phase.playback === 'loop'
        ? ((rawElapsedMs % clipDuration) + clipDuration) % clipDuration
        : Math.min(Math.max(0, rawElapsedMs), clipDuration - Number.EPSILON);

    let cursor = 0;
    for (let index = 0; index < phase.frames.length; index += 1) {
        cursor += Math.max(1, phase.frameDurationsMs[index] ?? 1);
        if (elapsedMs < cursor) return phase.frames[index];
    }
    return phase.frames[phase.frames.length - 1];
};

export const getMageVfxTimelineDuration = (
    definition: MageVfxAssetDefinition,
): number => definition.phases.reduce(
    (sum, phase) => sum + Math.max(0, phase.durationMs),
    0,
);

export const resolveMageVfxPhaseFrame = (
    definition: MageVfxAssetDefinition,
    phaseId: string,
    phaseElapsedMs: number,
): MageVfxFrameSelection => {
    const phase = findPhase(definition, phaseId) ?? definition.phases[0];
    const safeElapsedMs = Math.max(0, phaseElapsedMs);
    return {
        frame: selectFrameInsidePhase(phase, safeElapsedMs),
        phase,
        phaseElapsedMs: safeElapsedMs,
        phaseProgress: Math.min(1, safeElapsedMs / Math.max(1, phase.durationMs)),
    };
};

export const resolveMageVfxFrame = (
    definition: MageVfxAssetDefinition,
    elapsedMs: number,
    requestedPhaseId?: string,
): MageVfxFrameSelection => {
    const safeElapsedMs = Math.max(0, elapsedMs);
    const forcedPhase = findPhase(definition, requestedPhaseId);

    let phaseStartMs = 0;
    let phase = forcedPhase;
    if (phase) {
        for (const candidate of definition.phases) {
            if (candidate === phase) break;
            phaseStartMs += candidate.durationMs;
        }
    } else {
        phase = definition.phases[definition.phases.length - 1];
        for (const candidate of definition.phases) {
            const phaseEndMs = phaseStartMs + candidate.durationMs;
            if (safeElapsedMs < phaseEndMs) {
                phase = candidate;
                break;
            }
            phaseStartMs = phaseEndMs;
        }
    }

    const phaseElapsedMs = Math.max(0, safeElapsedMs - phaseStartMs);
    return {
        frame: selectFrameInsidePhase(phase, phaseElapsedMs),
        phase,
        phaseElapsedMs,
        phaseProgress: Math.min(1, phaseElapsedMs / Math.max(1, phase.durationMs)),
    };
};

export const resolveMageVfxNormalizedFrame = (
    definition: MageVfxAssetDefinition,
    normalizedProgress: number,
    requestedPhaseId?: string,
): MageVfxFrameSelection => {
    const safeProgress = Math.max(0, Math.min(0.999999, normalizedProgress));
    if (requestedPhaseId) {
        const phase = findPhase(definition, requestedPhaseId) ?? definition.phases[0];
        return resolveMageVfxPhaseFrame(
            definition,
            phase.id,
            safeProgress * phase.durationMs,
        );
    }
    return resolveMageVfxFrame(
        definition,
        safeProgress * getMageVfxTimelineDuration(definition),
    );
};

export const drawMageVfxFrame = (
    ctx: CanvasRenderingContext2D,
    image: HTMLCanvasElement | HTMLImageElement,
    definition: MageVfxAssetDefinition,
    frame: number,
    width: number = definition.worldBounds.width,
    height: number = definition.worldBounds.height,
): void => {
    const grid = definition.grid;
    const sourceWidth = image.width / grid.cols;
    const sourceHeight = image.height / grid.rows;
    const safeFrame = Math.max(0, Math.min(grid.frames - 1, Math.floor(frame)));
    const cellX = (safeFrame % grid.cols) * sourceWidth;
    const cellY = Math.floor(safeFrame / grid.cols) * sourceHeight;
    const geometry = definition.frameGeometry?.[safeFrame];
    const trimX = geometry?.x || 0;
    const trimY = geometry?.y || 0;
    const sourceX = cellX + trimX;
    const sourceY = cellY + trimY;
    const trimmedWidth = Math.max(1, Math.min(
        sourceWidth - trimX,
        geometry?.width || sourceWidth,
    ));
    const trimmedHeight = Math.max(1, Math.min(
        sourceHeight - trimY,
        geometry?.height || sourceHeight,
    ));
    const pivot = geometry?.pivot || definition.pivot;
    // `width`/`height` become a visible-body containment box whenever alpha
    // geometry is available. One uniform scale preserves the authored grain;
    // the original-cell pivot preserves the physical gameplay anchor.
    const uniformScale = geometry
        ? Math.min(width / trimmedWidth, height / trimmedHeight)
        : 0;
    const destinationX = geometry
        ? Math.round((trimX - sourceWidth * pivot.x) * uniformScale)
        : Math.round(-width * pivot.x);
    const destinationY = geometry
        ? Math.round((trimY - sourceHeight * pivot.y) * uniformScale)
        : Math.round(-height * pivot.y);
    const destinationWidth = geometry
        ? Math.max(1, Math.round(trimmedWidth * uniformScale))
        : width;
    const destinationHeight = geometry
        ? Math.max(1, Math.round(trimmedHeight * uniformScale))
        : height;
    const previousSmoothing = ctx.imageSmoothingEnabled;

    ctx.imageSmoothingEnabled = definition.smoothing;
    try {
        ctx.drawImage(
            image,
            sourceX,
            sourceY,
            trimmedWidth,
            trimmedHeight,
            destinationX,
            destinationY,
            destinationWidth,
            destinationHeight,
        );
    } finally {
        ctx.imageSmoothingEnabled = previousSmoothing;
    }
};
