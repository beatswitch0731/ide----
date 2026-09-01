import { TILE_SIZE } from '@/constants';
import { TileType } from '@/types';
import { STARFALL_ANCHORS } from './config';

export interface StarfallArtChunk {
    id: 'returning-slope' | 'returning-cloud-camp';
    asset: string;
    x: number;
    y: number;
    width: number;
    height: number;
    regionName: string;
}

const spawnWorld = {
    x: STARFALL_ANCHORS.spawn.x * TILE_SIZE + TILE_SIZE / 2,
    y: STARFALL_ANCHORS.spawn.y * TILE_SIZE + TILE_SIZE / 2,
};

const hubWorld = {
    x: STARFALL_ANCHORS.hub.x * TILE_SIZE + TILE_SIZE / 2,
    y: STARFALL_ANCHORS.hub.y * TILE_SIZE + TILE_SIZE / 2,
};

/**
 * These are authored macro chunks, not code-painted tiles. Their sockets are
 * deliberately overlapped by roughly one path width so the terrain reads as
 * one continuous painted scene.
 */
export const STARFALL_ART_CHUNKS: StarfallArtChunk[] = [
    {
        id: 'returning-slope',
        asset: '/assets/art/sunny-paper/maps/starfall-valley/chunks/returning-slope-foundation.png',
        x: spawnWorld.x - 500 * 0.95,
        y: spawnWorld.y - 300 * 0.95,
        width: 1536 * 0.95,
        height: 1024 * 0.95,
        regionName: '归客坡',
    },
    {
        id: 'returning-cloud-camp',
        asset: '/assets/art/sunny-paper/maps/starfall-valley/chunks/returning-cloud-camp-foundation.png',
        x: hubWorld.x - 770 * 0.85,
        y: hubWorld.y - 510 * 0.85,
        width: 1536 * 0.85,
        height: 1024 * 0.85,
        regionName: '归云营地',
    },
];

export const isInsideStarfallArtChunk = (
    tileX: number,
    tileY: number,
    padding = 0,
): boolean => {
    const x = tileX * TILE_SIZE + TILE_SIZE / 2;
    const y = tileY * TILE_SIZE + TILE_SIZE / 2;
    return STARFALL_ART_CHUNKS.some(chunk =>
        x >= chunk.x - padding &&
        x <= chunk.x + chunk.width + padding &&
        y >= chunk.y - padding &&
        y <= chunk.y + chunk.height + padding
    );
};

/**
 * Grass comes from the painted foundation texture everywhere. Inside an
 * authored chunk, every tile is visual-only data and must not paint over the
 * raster foundation. Outside the current vertical slice, roads, cliffs and
 * water still use their existing gameplay tiles until their next art chunk is
 * authored.
 */
export const shouldSkipStarfallProceduralTile = (
    tileX: number,
    tileY: number,
    tile: TileType,
): boolean =>
    tile === TileType.GRASS ||
    tile === TileType.MOUNTAIN ||
    isInsideStarfallArtChunk(tileX, tileY, TILE_SIZE);
