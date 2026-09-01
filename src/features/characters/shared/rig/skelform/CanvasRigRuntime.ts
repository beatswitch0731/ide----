import {
    CanvasRigAsset,
    CanvasRigPose,
    compileCanvasRigIR,
    resolveRigAttachment,
    sampleCanvasRigPose
} from './SkelFormAdapter';

export interface CanvasRigSample {
    readonly asset: CanvasRigAsset;
    readonly pose: CanvasRigPose;
}

export interface CanvasRigResource {
    readonly asset: CanvasRigAsset;
    readonly atlasImages: ReadonlyMap<number, HTMLImageElement>;
}

interface CanvasRigResourceState {
    status: 'loading' | 'ready' | 'error';
    resource?: CanvasRigResource;
    errors: string[];
}

const resources = new Map<string, CanvasRigResourceState>();

const resolveAssetUrl = (rigUrl: string, filename: string): string => {
    const absoluteRigUrl = new URL(rigUrl, window.location.href);
    return new URL(filename, absoluteRigUrl).href;
};

const loadImage = (source: string): Promise<HTMLImageElement> =>
    new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error(`atlas failed to load: ${source}`));
        image.src = source;
    });

const beginLoad = (rigUrl: string): CanvasRigResourceState => {
    const state: CanvasRigResourceState = {
        status: 'loading',
        errors: []
    };
    resources.set(rigUrl, state);

    void (async () => {
        const response = await fetch(rigUrl);
        if (!response.ok) throw new Error(`rig request failed: HTTP ${response.status}`);
        const input: unknown = await response.json();
        const compiled = compileCanvasRigIR(input);
        if (!compiled.asset) throw new Error(compiled.errors.join('; '));

        const atlasEntries = await Promise.all(compiled.asset.ir.atlases.map(async atlas => [
            atlas.id,
            await loadImage(resolveAssetUrl(rigUrl, atlas.file))
        ] as const));
        state.resource = {
            asset: compiled.asset,
            atlasImages: new Map(atlasEntries)
        };
        state.status = 'ready';
    })().catch((error: unknown) => {
        const message = error instanceof Error ? error.message : String(error);
        state.errors.push(message);
        state.status = 'error';
        console.error(`[CanvasRigRuntime] ${rigUrl}: ${message}`);
    });

    return state;
};

export const preloadCanvasRig = (rigUrl: string): void => {
    if (!resources.has(rigUrl)) beginLoad(rigUrl);
};

export const getCanvasRigResourceState = (rigUrl: string): CanvasRigResourceState =>
    resources.get(rigUrl) ?? beginLoad(rigUrl);

export const sampleCanvasRigUrl = (
    rigUrl: string,
    clipName: string,
    phase: number
): CanvasRigSample | undefined => {
    const state = getCanvasRigResourceState(rigUrl);
    if (state.status !== 'ready' || !state.resource) return undefined;
    const pose = sampleCanvasRigPose(state.resource.asset, clipName, phase);
    return pose ? { asset: state.resource.asset, pose } : undefined;
};

/**
 * Draw imported rigid SkelForm regions. Returns false while loading, on error,
 * or when the current motion-only rig intentionally has no atlas slots.
 */
export const drawCanvasRigRegions = (
    ctx: CanvasRenderingContext2D,
    rigUrl: string,
    sample: CanvasRigSample,
    activeSkinIds: readonly string[],
    mirrorX: boolean
): boolean => {
    const state = getCanvasRigResourceState(rigUrl);
    if (state.status !== 'ready' || !state.resource) return false;
    const { asset, atlasImages } = state.resource;
    if (asset.sortedSlots.length === 0) return false;

    const coordinate = asset.ir.coordinateSpace;
    let drawn = false;
    ctx.save();
    ctx.scale(
        mirrorX ? -coordinate.runtimeScale : coordinate.runtimeScale,
        coordinate.runtimeScale
    );
    ctx.translate(-coordinate.originX, -coordinate.groundY);

    for (const slot of asset.sortedSlots) {
        if (slot.hidden) continue;
        const bone = sample.pose.get(slot.boneId);
        if (!bone || bone.hidden) continue;
        const attachment = resolveRigAttachment(asset, activeSkinIds, slot.attachmentKey);
        if (!attachment) continue;
        const image = atlasImages.get(attachment.atlasId);
        if (!image || !image.complete || image.naturalWidth === 0) continue;

        ctx.save();
        ctx.translate(bone.x, bone.y);
        ctx.rotate(bone.rotation);
        ctx.scale(bone.scaleX, bone.scaleY);
        ctx.translate(slot.pivot.x, slot.pivot.y);
        ctx.rotate(slot.pivot.rotation);
        ctx.scale(slot.pivot.scaleX, slot.pivot.scaleY);
        ctx.drawImage(
            image,
            attachment.x,
            attachment.y,
            attachment.width,
            attachment.height,
            -attachment.width / 2,
            -attachment.height / 2,
            attachment.width,
            attachment.height
        );
        ctx.restore();
        drawn = true;
    }
    ctx.restore();
    return drawn;
};

export const getCanvasRigLoadErrors = (rigUrl: string): readonly string[] =>
    resources.get(rigUrl)?.errors ?? [];

