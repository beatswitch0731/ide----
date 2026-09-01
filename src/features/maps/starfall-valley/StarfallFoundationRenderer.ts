import { Vector2 } from '@/types';
import { STARFALL_ART_CHUNKS } from './chunks';

interface LoadedChunk {
    image: HTMLImageElement;
    ready: boolean;
}

const loadedChunks = new Map<string, LoadedChunk>();
const featheredChunks = new Map<string, HTMLCanvasElement>();
const GRASS_FOUNDATION_ASSET =
    '/assets/art/sunny-paper/maps/starfall-valley/chunks/grass-foundation-seamless.png';

const getChunkImage = (asset: string): LoadedChunk | null => {
    if (typeof Image === 'undefined') return null;
    const existing = loadedChunks.get(asset);
    if (existing) return existing;

    const state: LoadedChunk = { image: new Image(), ready: false };
    state.image.onload = () => {
        state.ready = true;
    };
    state.image.src = asset;
    loadedChunks.set(asset, state);
    return state;
};

const buildFeatheredChunk = (
    image: HTMLImageElement,
    asset: string,
): HTMLCanvasElement | null => {
    if (typeof document === 'undefined' || image.naturalWidth === 0) return null;
    const existing = featheredChunks.get(asset);
    if (existing) return existing;

    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const chunkCtx = canvas.getContext('2d');
    if (!chunkCtx) return null;
    chunkCtx.drawImage(image, 0, 0);
    chunkCtx.globalCompositeOperation = 'destination-in';

    const featherX = Math.max(90, canvas.width * 0.085);
    const featherY = Math.max(70, canvas.height * 0.11);
    const applyMask = (gradient: CanvasGradient) => {
        chunkCtx.fillStyle = gradient;
        chunkCtx.fillRect(0, 0, canvas.width, canvas.height);
    };

    const left = chunkCtx.createLinearGradient(0, 0, featherX, 0);
    left.addColorStop(0, 'rgba(255,255,255,0)');
    left.addColorStop(1, 'rgba(255,255,255,1)');
    applyMask(left);

    const right = chunkCtx.createLinearGradient(canvas.width, 0, canvas.width - featherX, 0);
    right.addColorStop(0, 'rgba(255,255,255,0)');
    right.addColorStop(1, 'rgba(255,255,255,1)');
    applyMask(right);

    const top = chunkCtx.createLinearGradient(0, 0, 0, featherY);
    top.addColorStop(0, 'rgba(255,255,255,0)');
    top.addColorStop(1, 'rgba(255,255,255,1)');
    applyMask(top);

    const bottom = chunkCtx.createLinearGradient(0, canvas.height, 0, canvas.height - featherY);
    bottom.addColorStop(0, 'rgba(255,255,255,0)');
    bottom.addColorStop(1, 'rgba(255,255,255,1)');
    applyMask(bottom);

    chunkCtx.globalCompositeOperation = 'source-over';
    featheredChunks.set(asset, canvas);
    return canvas;
};

export const renderStarfallFoundation = (
    ctx: CanvasRenderingContext2D,
    camera: Vector2,
    viewWidth: number,
    viewHeight: number,
): void => {
    const grassState = getChunkImage(GRASS_FOUNDATION_ASSET);
    if (grassState?.ready) {
        const pattern = ctx.createPattern(grassState.image, 'repeat');
        if (pattern) {
            ctx.save();
            ctx.fillStyle = pattern;
            ctx.fillRect(
                camera.x - 180,
                camera.y - 180,
                viewWidth + 360,
                viewHeight + 360,
            );
            ctx.restore();
        }
    }

    const minX = camera.x - 120;
    const minY = camera.y - 120;
    const maxX = camera.x + viewWidth + 120;
    const maxY = camera.y + viewHeight + 120;

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    for (const chunk of STARFALL_ART_CHUNKS) {
        if (
            chunk.x + chunk.width < minX ||
            chunk.x > maxX ||
            chunk.y + chunk.height < minY ||
            chunk.y > maxY
        ) {
            continue;
        }
        const state = getChunkImage(chunk.asset);
        if (!state?.ready) continue;
        const feathered = buildFeatheredChunk(state.image, chunk.asset);
        if (!feathered) continue;
        ctx.drawImage(feathered, chunk.x, chunk.y, chunk.width, chunk.height);
    }
    ctx.restore();
};
