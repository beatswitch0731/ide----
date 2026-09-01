import { TILE_SIZE } from '@/constants';
import { TileType } from '@/types';
import { isInsideStarfallArtChunk } from './chunks';

const CLIFF_ASSET =
    '/assets/art/sunny-paper/maps/starfall-valley/terrain/cliff-edge/processed/clean.png';

let cliffImage: HTMLImageElement | null = null;

const getCliffImage = (): HTMLImageElement | null => {
    if (typeof Image === 'undefined') return null;
    if (cliffImage) return cliffImage;
    cliffImage = new Image();
    cliffImage.src = CLIFF_ASSET;
    return cliffImage;
};

export const renderStarfallCliffEdges = (
    ctx: CanvasRenderingContext2D,
    map: TileType[][],
    startCol: number,
    endCol: number,
    startRow: number,
    endRow: number,
): void => {
    const image = getCliffImage();
    if (!image || !image.complete || image.naturalWidth === 0) return;

    const minY = Math.max(0, startRow - 2);
    const maxY = Math.min(map.length - 2, endRow + 2);
    const visibleMinX = Math.max(0, startCol - 2);
    const visibleMaxX = Math.min((map[0]?.length ?? 1) - 1, endCol + 2);
    const mapMaxX = (map[0]?.length ?? 1) - 1;

    // Crop to the authored alpha subject rather than drawing the large square
    // processor canvas. Segments overlap by one grass tuft width.
    const sx = 38;
    const sy = 422;
    const sw = 948;
    const sh = 170;

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    for (let y = minY; y <= maxY; y++) {
        let runStart = -1;
        // Scan the complete row so segment anchors stay stable while the
        // camera moves. The old viewport-local run changed width and stretched
        // the art differently every frame.
        for (let x = 0; x <= mapMaxX + 1; x++) {
            const isBoundary =
                x <= mapMaxX &&
                map[y][x] === TileType.MOUNTAIN &&
                map[y + 1]?.[x] !== TileType.MOUNTAIN &&
                !isInsideStarfallArtChunk(x, y, TILE_SIZE * 1.5);

            if (isBoundary && runStart < 0) {
                runStart = x;
                continue;
            }
            if (isBoundary || runStart < 0) continue;

            const runEnd = x - 1;
            if (runEnd < visibleMinX || runStart > visibleMaxX) {
                runStart = -1;
                continue;
            }

            const runLeft = runStart * TILE_SIZE - 27;
            const runRight = (runEnd + 1) * TILE_SIZE + 27;
            const edgeY = (y + 1) * TILE_SIZE;
            const height = 58;
            const panelWidth = 690;
            const panelStep = 632;

            // Long, overlapping authored panels read as one escarpment. This
            // replaces the previous one-full-asset-per-short-tile-run stamps.
            for (
                let panelLeft = runLeft, panelIndex = 0;
                panelLeft < runRight;
                panelLeft += panelStep, panelIndex++
            ) {
                const width = Math.min(panelWidth, runRight - panelLeft + 58);
                if (
                    panelLeft + width < visibleMinX * TILE_SIZE - 100 ||
                    panelLeft > (visibleMaxX + 1) * TILE_SIZE + 100
                ) {
                    continue;
                }
                const centerX = panelLeft + width / 2;
                const flip = ((runStart * 17 + y * 31 + panelIndex) & 1) === 1;

                ctx.save();
                ctx.translate(centerX, edgeY - 7);
                if (flip) ctx.scale(-1, 1);
                ctx.drawImage(image, sx, sy, sw, sh, -width / 2, -10, width, height);
                ctx.restore();
            }
            runStart = -1;
        }
    }
    ctx.restore();
};
