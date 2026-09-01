import { TILE_SIZE } from '@/constants';
import { Entity, Vector2 } from '@/types';

export const sampleMapElevation = (
    elevationMap: number[][],
    position: Vector2,
): number => {
    if (!elevationMap.length) return 0;
    const tileX = Math.floor(position.x / TILE_SIZE);
    const tileY = Math.floor(position.y / TILE_SIZE);
    return elevationMap[tileY]?.[tileX] ?? 0;
};

export const updateVisualElevation = (
    entity: Entity,
    elevationMap: number[][],
    timeScale: number,
): void => {
    const target = sampleMapElevation(elevationMap, entity.pos);
    const current = entity.visualElevation ?? 0;
    const smoothing = Math.min(1, 0.22 * Math.max(0.25, timeScale));
    entity.visualElevation = current + (target - current) * smoothing;
};
