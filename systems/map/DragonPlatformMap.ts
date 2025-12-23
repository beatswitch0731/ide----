import { TILE_SIZE, MAP_WIDTH, MAP_HEIGHT } from '../../constants';
import { TileType, Entity, Decoration, DecorationType, WeatherType } from '../../types';

export const generateDragonPlatform = () => {
    // 1. Initialize Empty Map (Mountain everywhere)
    const map: TileType[][] = Array(MAP_HEIGHT).fill(null).map(() => Array(MAP_WIDTH).fill(TileType.MOUNTAIN));
    const seeds: number[][] = Array(MAP_HEIGHT).fill(null).map(() => Array(MAP_WIDTH).fill(0).map(() => Math.random()));
    const groundDetails: Decoration[][] = Array(MAP_HEIGHT).fill(null).map(() =>
        Array(MAP_WIDTH).fill(null).map(() => ({ type: DecorationType.PEBBLE, x: -1, y: -1, scale: 0 }))
    );

    const cx = 42;
    const cy = 42;

    // Physics Parameters for Octagonal Platform
    // Tuning these to match the visual asset (Scaled up 1.6x)
    const WIDTH_limit = 24; // Scaled 15 -> 24
    const DIAG_limit = 34;  // Scaled 21 -> 34 (+10 offset approx maintained)

    // 2. Carve out Octagonal platform (Walkable)
    for (let y = 0; y < MAP_HEIGHT; y++) {
        for (let x = 0; x < MAP_WIDTH; x++) {
            const dx = Math.abs(x - cx);
            const dy = Math.abs(y - cy);

            // Check Octagon boundaries
            const insideBox = dx <= WIDTH_limit && dy <= WIDTH_limit;
            const insideDiag = (dx + dy) <= DIAG_limit;

            if (insideBox && insideDiag) {
                map[y][x] = TileType.GRASS; // Walkable
            }
        }
    }

    // 2.1 Add Dragon Pillars (Collidable)
    // Pillars are located roughly at the corners of the octagon
    // Corners are where dx=WIDTH and dy=(DIAG-WIDTH) or vice versa
    // We explicitly place MOUNTAIN tiles (obstacles) at these 8 approx locations
    // We explicitly place MOUNTAIN tiles (obstacles) at these 8 approx locations

    // Correct logic: The vertices of the octagon defined by box W and diag D are:
    // Intersection of x=W and x+y=D => y = D-W.
    // So vertices are at (+-W, +-(D-W)) and (+-(D-W), +-W).
    // D=21, W=15 => Corner = (15, 6).
    const cornerShort = DIAG_limit - WIDTH_limit; // 6
    const cornerLong = WIDTH_limit; // 15

    const pillarOffsets = [
        [cornerLong, cornerShort], [cornerLong, -cornerShort],
        [-cornerLong, cornerShort], [-cornerLong, -cornerShort],
        [cornerShort, cornerLong], [-cornerShort, cornerLong],
        [cornerShort, -cornerLong], [-cornerShort, -cornerLong]
    ];

    pillarOffsets.forEach(([offX, offY]) => {
        // Radius of pillar (approx 1-2 tiles)
        // We make a 3x3 block obstacle for robustness
        const px = cx + offX;
        const py = cy + offY;

        for (let i = -1; i <= 1; i++) {
            for (let j = -1; j <= 1; j++) {
                if (map[py + j] && map[py + j][px + i] !== undefined) {
                    map[py + j][px + i] = TileType.MOUNTAIN;
                }
            }
        }
    });

    // 3. Empty arrays for this starting area
    const trees: Entity[] = [];
    const puddles: { x: number, y: number, w: number, h: number }[] = [];
    const shrines: Entity[] = [];
    const props: Entity[] = [];
    const boats: Entity[] = [];
    const waterRegions: { minX: number, minY: number, maxX: number, maxY: number }[] = [];

    return { map, seeds, trees, puddles, groundDetails, shrines, props, boats, waterRegions };
};
