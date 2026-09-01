import type { CharacterLocomotionAsset } from './CharacterLocomotionManifest';

export interface CharacterSpriteGridAsset {
    readonly image: HTMLImageElement;
    readonly asset: CharacterLocomotionAsset;
    readonly runtimeScale: number;
}

const loggedLoadErrors = new Set<string>();

export const createCharacterSpriteGridAsset = (
    asset: CharacterLocomotionAsset,
    runtimeScale: number
): CharacterSpriteGridAsset => ({
    image: new Image(),
    asset,
    runtimeScale
});

export const loadCharacterSpriteGridAsset = (
    gridAsset: CharacterSpriteGridAsset
): void => {
    if (gridAsset.image.src) return;
    gridAsset.image.addEventListener('error', () => {
        const source = gridAsset.asset.source;
        if (loggedLoadErrors.has(source)) return;
        loggedLoadErrors.add(source);
        console.error(`[CharacterSpriteGrid] Failed to load ${source}`);
    }, { once: true });
    gridAsset.image.src = gridAsset.asset.source;
};

export const isCharacterSpriteGridAssetReady = (
    gridAsset: CharacterSpriteGridAsset
): boolean =>
    gridAsset.image.complete && gridAsset.image.naturalWidth > 0;

export const drawCharacterSpriteGridFrame = (
    ctx: CanvasRenderingContext2D,
    gridAsset: CharacterSpriteGridAsset,
    frameIndex: number,
    mirrorX = false
): boolean => {
    const { image, asset, runtimeScale } = gridAsset;
    if (!isCharacterSpriteGridAssetReady(gridAsset)) return false;

    const sourceWidth = image.naturalWidth / asset.cols;
    const sourceHeight = image.naturalHeight / asset.rows;
    const normalizedFrame = (
        (frameIndex % asset.frames) + asset.frames
    ) % asset.frames;
    const sourceFrame = asset.frameOrder[normalizedFrame] ?? normalizedFrame;
    const col = sourceFrame % asset.cols;
    const row = Math.floor(sourceFrame / asset.cols);
    const drawWidth = sourceWidth * runtimeScale;
    const drawHeight = sourceHeight * runtimeScale;

    ctx.save();
    if (mirrorX) ctx.scale(-1, 1);
    ctx.drawImage(
        image,
        col * sourceWidth,
        row * sourceHeight,
        sourceWidth,
        sourceHeight,
        -drawWidth / 2,
        -drawHeight + asset.anchorY,
        drawWidth,
        drawHeight
    );
    ctx.restore();
    return true;
};
