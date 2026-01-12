
import { MAP_WIDTH, MAP_HEIGHT, TILE_SIZE } from '../../../constants';
import { TileType, Entity, Decoration, DecorationType, PropType } from '../../../types';

export const generateTrainingGrid = () => {
    const map: TileType[][] = [];
    const seeds: number[][] = [];
    const trees: Entity[] = [];
    const puddles: { x: number, y: number, w: number, h: number }[] = [];
    const groundDetails: Decoration[][] = [];
    const shrines: Entity[] = [];
    const props: Entity[] = [];
    const boats: Entity[] = [];
    const waterRegions: { minX: number, minY: number, maxX: number, maxY: number }[] = [];

    for (let y = 0; y < MAP_HEIGHT; y++) {
        const row: TileType[] = [];
        const seedRow: number[] = [];
        const detailRow: Decoration[] = [];

        for (let x = 0; x < MAP_WIDTH; x++) {
            // 1. Flat Grass
            row.push(TileType.GRASS);
            seedRow.push(Math.random());

            // 2. Grid Pattern (Every 5 tiles)
            if (x % 5 === 0 && y % 5 === 0) {
                detailRow.push({
                    type: DecorationType.PEBBLE,
                    x: TILE_SIZE / 2,
                    y: TILE_SIZE / 2,
                    scale: 0.5
                });
            } else {
                detailRow.push({ type: DecorationType.PEBBLE, x: -1, y: -1, scale: 0 });
            }
        }
        map.push(row);
        seeds.push(seedRow);
        groundDetails.push(detailRow);
    }

    return { map, seeds, trees, puddles, groundDetails, boats, shrines, props, waterRegions };
};
