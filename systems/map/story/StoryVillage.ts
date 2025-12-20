
import { MAP_WIDTH, MAP_HEIGHT, TILE_SIZE } from '../../../constants';
import { TileType, Entity, Decoration, DecorationType, WeatherType, TreeType, BuildingType } from '../../../types';
import { ZONES, ROADS, BUILDINGS } from '../../../data/storyMapLayout';

export const generateStoryVillage = (weather: WeatherType) => {
    const map: TileType[][] = [];
    const seeds: number[][] = [];
    const trees: Entity[] = []; // Used for Obstacles & Buildings (Entities)
    const puddles: { x: number, y: number, w: number, h: number }[] = [];
    const groundDetails: Decoration[][] = [];
    const shrines: Entity[] = [];
    const props: Entity[] = [];
    const boats: Entity[] = [];

    // 1. Initialize Base Map (Grassland)
    for (let y = 0; y < MAP_HEIGHT; y++) {
        const row: TileType[] = [];
        const seedRow: number[] = [];
        const detailRow: Decoration[] = [];

        for (let x = 0; x < MAP_WIDTH; x++) {
            row.push(TileType.GRASS);
            seedRow.push(Math.random());
            detailRow.push({ type: DecorationType.PEBBLE, x: -1, y: -1, scale: 0 }); // Empty
        }
        map.push(row);
        seeds.push(seedRow);
        groundDetails.push(detailRow);
    }

    // 2. Apply Zones (Terrain types)
    ZONES.forEach(zone => {
        for (let y = zone.y; y < zone.y + zone.height; y++) {
            for (let x = zone.x; x < zone.x + zone.width; x++) {
                if (y < MAP_HEIGHT && x < MAP_WIDTH) {
                    map[y][x] = zone.baseTile;
                }
            }
        }
    });

    // 3. Apply Roads & Street Trees
    ROADS.forEach(road => {
        // Draw Road
        for (let y = road.y; y < road.y + road.height; y++) {
            for (let x = road.x; x < road.x + road.width; x++) {
                if (y < MAP_HEIGHT && x < MAP_WIDTH) {
                    map[y][x] = road.type;
                }
            }
        }

        // Place Street Trees (Organized Rows)
        // Determine Tree Type based on location
        let treeType = TreeType.OAK;
        if (road.y < 30) treeType = TreeType.PINE; // North = Pine
        else if (road.x > 60) treeType = TreeType.WILLOW; // East = Willow

        // Vertical Road Trees
        if (road.height > road.width) {
            for (let y = road.y; y < road.y + road.height; y += 4) { // Every 4 tiles
                // Left Side
                if (road.x - 2 >= 0) placeTree(trees, road.x - 2, y, treeType, map);
                // Right Side
                if (road.x + road.width + 1 < MAP_WIDTH) placeTree(trees, road.x + road.width + 1, y, treeType, map);
            }
        }
        // Horizontal Road Trees
        else {
            for (let x = road.x; x < road.x + road.width; x += 4) {
                // Top Side
                if (road.y - 2 >= 0) placeTree(trees, x, road.y - 2, treeType, map);
                // Bottom Side
                if (road.y + road.height + 1 < MAP_HEIGHT) placeTree(trees, x, road.y + road.height + 1, treeType, map);
            }
        }
    });

    // 4. Place Buildings (As Entity Obstacles)
    BUILDINGS.forEach(b => {
        // Calculate center position in pixels
        const pixelX = (b.x + b.width / 2) * TILE_SIZE;
        const pixelY = (b.y + b.height / 2) * TILE_SIZE;

        trees.push({
            id: `bld_${b.label}`,
            type: 'tree', // We treat buildings as 'tree' type for rendering pipeline, but subtype BUILDING
            subtype: DecorationType.BUILDING,
            buildingType: b.type,
            pos: { x: pixelX, y: pixelY },
            velocity: { x: 0, y: 0 },
            radius: (Math.min(b.width, b.height) * TILE_SIZE) / 2 * 0.8, // Slightly smaller collision radius to allow walking near walls
            width: b.width,
            height: b.height,
            color: '',
            hp: 9999, maxHp: 9999,
            scale: 1.0,
            swordArrayActive: false // Initialize state for Grand Plaza
        });

        // **NEW** Add Spirit Console to the right of Grand Plaza
        if (b.type === BuildingType.GRAND_PLAZA) {
            // Position to the right side of the plaza
            // Plaza Width is b.width tiles. Center is pixelX.
            // Right edge is pixelX + (b.width/2)*TILE_SIZE.
            // Add margin of 3 tiles.
            const consoleX = pixelX + (b.width / 2) * TILE_SIZE + 2 * TILE_SIZE;
            const consoleY = pixelY + 50; // Slightly lower than center to align with visual perspective

            trees.push({
                id: 'spirit_console',
                type: 'tree', // Using 'tree' for static obstacle pipeline
                subtype: DecorationType.SPIRIT_CONSOLE,
                pos: { x: consoleX, y: consoleY },
                velocity: { x: 0, y: 0 },
                radius: 30, // Solid collision
                color: '',
                hp: 9999, maxHp: 9999,
                scale: 1.0,
                swordArrayActive: false // Initial state: Inactive
            });
        }

        // Pave the floor under buildings to act as the "Interior/Courtyard" floor
        const startX = b.x;
        const endX = b.x + b.width;
        const startY = b.y;
        const endY = b.y + b.height;

        let floorTile = TileType.STONE_FLOOR;
        if (b.type === BuildingType.MARKET_STALL) floorTile = TileType.WOOD_FLOOR;

        for (let y = startY; y < endY; y++) {
            for (let x = startX; x < endX; x++) {
                if (y >= 0 && y < MAP_HEIGHT && x >= 0 && x < MAP_WIDTH) {
                    map[y][x] = floorTile;
                    // Clear ground details to prevent grass growing through floor
                    groundDetails[y][x] = { type: DecorationType.PEBBLE, x: -1, y: -1, scale: 0 };
                }
            }
        }

        // Clear trees under buildings
        for (let i = trees.length - 1; i >= 0; i--) {
            const t = trees[i];
            if (t.subtype === DecorationType.BUILDING || t.subtype === DecorationType.SPIRIT_CONSOLE) continue;

            // Simple box check
            const tx = t.pos.x / TILE_SIZE;
            const ty = t.pos.y / TILE_SIZE;

            if (tx >= b.x - 1 && tx <= b.x + b.width + 1 &&
                ty >= b.y - 1 && ty <= b.y + b.height + 1) {
                trees.splice(i, 1);
            }
        }
    });

    // 5. Fill empty grass with "Lawn" details (No random trees, just grass tufts)
    for (let y = 0; y < MAP_HEIGHT; y++) {
        for (let x = 0; x < MAP_WIDTH; x++) {
            if (map[y][x] === TileType.GRASS) {
                // Check if near any building or road to keep clear paths?
                // For now just add grass tufts
                if (Math.random() > 0.85) {
                    groundDetails[y][x] = {
                        type: DecorationType.GRASS_TUFT,
                        x: Math.random() * (TILE_SIZE - 8) + 4,
                        y: Math.random() * (TILE_SIZE - 8) + 4,
                        scale: 0.8 + Math.random() * 0.4
                    };
                }
            }
        }
    }

    // 6. Generate East Sea Area (Right side of map)
    const SEA_START_X = 112;
    for (let y = 0; y < MAP_HEIGHT; y++) {
        for (let x = SEA_START_X; x < MAP_WIDTH; x++) {
            map[y][x] = TileType.WATER;
            // Clear details for water
            groundDetails[y][x] = { type: DecorationType.PEBBLE, x: -1, y: -1, scale: 0 };

            // Remove trees/buildings in sea
            for (let i = trees.length - 1; i >= 0; i--) {
                const t = trees[i];

                // IMPORTANT FIX: Do NOT delete Buildings (like Grand Dock) that are intentionally placed in the sea area
                if (t.subtype === DecorationType.BUILDING) continue;

                if (Math.floor(t.pos.x / TILE_SIZE) === x && Math.floor(t.pos.y / TILE_SIZE) === y) {
                    trees.splice(i, 1);
                }
            }
        }
    }

    // --- PERFORMANCE: Pre-calculate water regions ---
    const waterRegions: { minX: number, minY: number, maxX: number, maxY: number }[] = [];
    const visitedWater = new Set<string>();
    for (let y = 0; y < MAP_HEIGHT; y++) {
        for (let x = 0; x < MAP_WIDTH; x++) {
            if (map[y][x] === TileType.WATER && !visitedWater.has(`${x},${y}`)) {
                let minWX = x, maxWX = x, minWY = y, maxWY = y;
                const queue: [number, number][] = [[x, y]];
                while (queue.length > 0) {
                    const [cx, cy] = queue.shift()!;
                    const key = `${cx},${cy}`;
                    if (visitedWater.has(key)) continue;
                    if (cx < 0 || cy < 0 || cx >= MAP_WIDTH || cy >= MAP_HEIGHT) continue;
                    if (map[cy][cx] !== TileType.WATER) continue;
                    visitedWater.add(key);
                    minWX = Math.min(minWX, cx); maxWX = Math.max(maxWX, cx);
                    minWY = Math.min(minWY, cy); maxWY = Math.max(maxWY, cy);
                    queue.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
                }
                waterRegions.push({
                    minX: minWX * TILE_SIZE,
                    minY: minWY * TILE_SIZE,
                    maxX: (maxWX + 1) * TILE_SIZE,
                    maxY: (maxWY + 1) * TILE_SIZE
                });
            }
        }
    }

    return { map, seeds, trees, puddles, groundDetails, boats, shrines, props, waterRegions };
};

const placeTree = (trees: Entity[], x: number, y: number, type: TreeType, map: TileType[][]) => {
    // Ensure coordinates are integers for array access
    const tileX = Math.floor(x);
    const tileY = Math.floor(y);

    // Bounds check
    if (tileY < 0 || tileY >= MAP_HEIGHT || tileX < 0 || tileX >= MAP_WIDTH) return;

    // Only plant trees on GRASS tiles. 
    // This prevents trees on STONE_FLOOR (plazas), DIRT_PATH (roads), WOOD_FLOOR (docks), or WATER.
    if (map[tileY][tileX] !== TileType.GRASS) return;

    // Random jitter for natural look
    const pixelX = x * TILE_SIZE + TILE_SIZE / 2 + (Math.random() - 0.5) * 10;
    const pixelY = y * TILE_SIZE + TILE_SIZE / 2 + (Math.random() - 0.5) * 10;

    trees.push({
        id: `tree_${x}_${y}`,
        type: 'tree',
        treeType: type, // Custom type
        pos: { x: pixelX, y: pixelY },
        velocity: { x: 0, y: 0 },
        radius: 20, color: '', hp: 999, maxHp: 999,
        scale: 0.9 + Math.random() * 0.3
    });
};
