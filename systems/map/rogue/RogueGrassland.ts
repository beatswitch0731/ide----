import { TILE_SIZE, MAP_WIDTH, MAP_HEIGHT } from '../../../constants';
import { TileType, Entity, Decoration, DecorationType, WeatherType, ShrineType, PropType, BossType, TreeType, BuildingType, BossTriggerState, MapType } from '../../../types';
import { getBossForMap } from '../../../data/bosses/bossData';

export const generateRogueGrassland = (weather: WeatherType) => {
    const map: TileType[][] = [];
    const seeds: number[][] = [];
    const trees: Entity[] = []; // Unified decoration array
    const puddles: { x: number, y: number, w: number, h: number }[] = [];
    const groundDetails: Decoration[][] = [];
    const shrines: Entity[] = [];
    const props: Entity[] = [];
    const boats: Entity[] = [];

    // --- NOISE GENERATORS ---
    const baseNoise = (nx: number, ny: number) => {
        return Math.sin(nx * 0.05) * Math.cos(ny * 0.05) + Math.sin(nx * 0.15 + ny * 0.1) * 0.5;
    };

    // Altitude Noise (Highlands / Cliffs)
    const altitudeNoise = (nx: number, ny: number) => {
        return Math.sin(nx * 0.08 + 100) * Math.cos(ny * 0.08 + 100);
    };

    // Forest Density Noise
    const forestNoise = (nx: number, ny: number) => {
        return Math.cos(nx * 0.1) * Math.sin(ny * 0.1) + Math.sin(nx * 0.3) * 0.3;
    };

    let altarSpawned = false;
    let guardianStatueSpawned = false;
    let fishermanHutSpawned = false;

    for (let y = 0; y < MAP_HEIGHT; y++) {
        const row: TileType[] = [];
        const seedRow: number[] = [];
        const detailRow: Decoration[] = [];

        for (let x = 0; x < MAP_WIDTH; x++) {
            const nBase = baseNoise(x, y);
            const nAlt = altitudeNoise(x, y);
            const nForest = forestNoise(x, y);

            seedRow.push(Math.random());

            // --- BIOME SELECTION ---
            let tile = TileType.GRASS;

            // FIXED: Reduced water threshold to prevent massive water coverage
            if (nBase < -0.65) tile = TileType.WATER;  // Was -0.4, now -0.65 (much less water)
            else if (nBase < -0.55) tile = TileType.SAND; // Shoreline (was -0.25, now -0.55)
            else {
                // Land Types
                if (nAlt > 0.6) tile = TileType.MOUNTAIN; // Highlands
                else if (nAlt > 0.4 && Math.random() > 0.5) tile = TileType.MOUNTAIN; // Dithered Edge
                else tile = TileType.GRASS;
            }

            row.push(tile);

            // --- DECORATION PLACEMENT ---
            const distFromCenter = Math.sqrt(Math.pow(x - MAP_WIDTH / 2, 2) + Math.pow(y - MAP_HEIGHT / 2, 2));
            const isCenterSafeZone = distFromCenter < 10;

            // 1. BOSS TRIGGER - REMOVED: Now using E-key trigger system in bossManager.ts
            // Old CORRUPTED_HEART decoration removed

            // 2. GUARDIAN STATUE (Highlands)
            if (!guardianStatueSpawned && tile === TileType.MOUNTAIN && Math.random() > 0.99) {
                shrines.push({
                    id: `guardian_${x}_${y}`, type: 'shrine',
                    shrineType: ShrineType.HEAL, // Using HEAL type logic for ease
                    pos: { x: x * TILE_SIZE + TILE_SIZE / 2, y: y * TILE_SIZE + TILE_SIZE / 2 },
                    velocity: { x: 0, y: 0 }, radius: 40, color: '#9ca3af', hp: 1, maxHp: 1,
                    shrineUsed: false
                });
                guardianStatueSpawned = true;
                detailRow.push({ type: DecorationType.PEBBLE, x: -1, y: -1, scale: 0 });
            }
            // 3. FISHERMAN HUT (Shoreline)
            else if (!fishermanHutSpawned && tile === TileType.SAND && Math.random() > 0.995) {
                trees.push({
                    id: `hut_${x}_${y}`, type: 'tree',
                    subtype: DecorationType.BUILDING,
                    buildingType: BuildingType.FISHERMAN_HUT,
                    pos: { x: x * TILE_SIZE + TILE_SIZE / 2, y: y * TILE_SIZE + TILE_SIZE / 2 },
                    velocity: { x: 0, y: 0 }, radius: 60, color: '#ca8a04', hp: 1000, maxHp: 1000
                });
                fishermanHutSpawned = true;
                detailRow.push({ type: DecorationType.PEBBLE, x: -1, y: -1, scale: 0 });
            }
            // 4. TREES & GRASS (REDUCED DENSITY)
            else if (tile === TileType.GRASS) {
                if (nForest > 0.6) { // Deep Forest
                    if (Math.random() > 0.75) { // Reduced from 0.6 (make it sparser)
                        trees.push({
                            id: `tree_${x}_${y}`, type: 'tree',
                            treeType: TreeType.PINE,
                            pos: { x: x * TILE_SIZE + TILE_SIZE / 2, y: y * TILE_SIZE + TILE_SIZE / 2 },
                            velocity: { x: 0, y: 0 }, radius: 30, color: '#064e3b', hp: 50, maxHp: 50
                        });
                        detailRow.push({ type: DecorationType.PEBBLE, x: -1, y: -1, scale: 0 });
                    } else {
                        detailRow.push({ type: DecorationType.GRASS_TUFT, x: Math.random() * 40, y: Math.random() * 40, scale: 1 });
                    }
                }
                else { // Meadow
                    if (Math.random() > 0.995) { // Reduced from 0.985 (much sparser)
                        trees.push({
                            id: `tree_${x}_${y}`, type: 'tree',
                            treeType: TreeType.OAK,
                            pos: { x: x * TILE_SIZE + TILE_SIZE / 2, y: y * TILE_SIZE + TILE_SIZE / 2 },
                            velocity: { x: 0, y: 0 }, radius: 30, color: '#166534', hp: 50, maxHp: 50
                        });
                    }
                    // New decoration distribution with reduced grass and obstacles
                    const r = Math.random();
                    let dType = DecorationType.PEBBLE; // Default: empty equivalent
                    if (r < 0.15) dType = DecorationType.GRASS_TUFT;       // 15% grass
                    else if (r < 0.20) dType = DecorationType.FLOWER_RED;  // 5% red flower
                    else if (r < 0.25) dType = DecorationType.FLOWER_YELLOW; // 5% yellow flower
                    else if (r < 0.26) dType = DecorationType.BERRY_BUSH;  // 1% berry bush (Rare)
                    else if (r < 0.27) dType = DecorationType.ROSE_BUSH;   // 1% rose bush (Rare)
                    else if (r < 0.30) dType = DecorationType.ROCK;        // 3% rock
                    // else (70%): PEBBLE (open space)

                    detailRow.push({ type: dType, x: Math.random() * 40, y: Math.random() * 40, scale: 0.8 + Math.random() * 0.4 });
                }
            }
            // 5. SHORELINE DECOR
            else if (tile === TileType.SAND) {
                if (Math.random() > 0.98) detailRow.push({ type: DecorationType.ROCK, x: 20, y: 20, scale: 1 }); // Less rocks
                else if (Math.random() > 0.9) detailRow.push({ type: DecorationType.PEBBLE, x: Math.random() * 40, y: Math.random() * 40, scale: 0.5 });
                else detailRow.push({ type: DecorationType.PEBBLE, x: -1, y: -1, scale: 0 });
            }
            // 6. MOUNTAIN DECOR
            else if (tile === TileType.MOUNTAIN) {
                detailRow.push({ type: DecorationType.PEBBLE, x: -1, y: -1, scale: 0 });
            }
            else {
                detailRow.push({ type: DecorationType.PEBBLE, x: -1, y: -1, scale: 0 });
            }
        }
        map.push(row);
        seeds.push(seedRow);
        groundDetails.push(detailRow);
    }


    // --- BOSS TEMPLE SPAWN ---
    // Place temple near center but slightly offset
    const altarX = Math.floor(MAP_WIDTH / 2);
    const altarY = Math.floor(MAP_HEIGHT / 2) - 5;

    // Determine Boss Type for this run
    const bossType = getBossForMap(MapType.GRASSLAND);
    let templeType = DecorationType.BOSS_ALTAR;
    let templeRadius = 60;

    if (bossType === BossType.TOXIC_TITAN) {
        templeType = DecorationType.TOXIC_REACTOR;
        templeRadius = 70;
    } else if (bossType === BossType.SHOGUN) {
        templeType = DecorationType.SHOGUN_SHRINE;
        templeRadius = 70;
    } else if (bossType === BossType.DEVIL_BOY) {
        templeType = DecorationType.HELLFIRE_TOTEM;
        templeRadius = 70;
    }

    props.push({
        id: 'BOSS_TEMPLE_MAIN',
        type: 'prop',
        subtype: templeType,
        pos: { x: altarX * TILE_SIZE + TILE_SIZE / 2, y: altarY * TILE_SIZE + TILE_SIZE / 2 },
        velocity: { x: 0, y: 0 },
        radius: templeRadius,
        color: '#ef4444',
        hp: 1000,
        maxHp: 1000,
        propType: PropType.ALTAR,
        propActive: true,
        bossTriggerState: BossTriggerState.IDLE
    });

    // --- LEVEL UP ALTARS (6 evenly distributed) ---
    // Hexagon pattern around center
    const centerX = MAP_WIDTH / 2;
    const centerY = MAP_HEIGHT / 2;
    const altarRadius = Math.min(MAP_WIDTH, MAP_HEIGHT) * 0.35; // 35% of map size

    for (let i = 0; i < 6; i++) {
        const angle = (i * 60) * (Math.PI / 180);
        const ax = Math.floor(centerX + Math.cos(angle) * altarRadius);
        const ay = Math.floor(centerY + Math.sin(angle) * altarRadius);

        // Ensure valid bounds
        const safeAx = Math.max(5, Math.min(MAP_WIDTH - 5, ax));
        const safeAy = Math.max(5, Math.min(MAP_HEIGHT - 5, ay));

        props.push({
            id: `LEVEL_ALTAR_${i}`,
            type: 'prop',
            subtype: DecorationType.LEVEL_ALTAR,
            pos: { x: safeAx * TILE_SIZE + TILE_SIZE / 2, y: safeAy * TILE_SIZE + TILE_SIZE / 2 },
            velocity: { x: 0, y: 0 },
            radius: 50,
            color: '#06b6d4', // Cyan
            hp: 9999,
            maxHp: 9999,
            propType: PropType.ALTAR,
            propActive: true
        });

        // Clear ground for Altar
        for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
                if (map[safeAy + dy]?.[safeAx + dx]) {
                    map[safeAy + dy][safeAx + dx] = TileType.STONE_FLOOR;
                    // Remove existing decorations/trees there
                    const gDecor = groundDetails[safeAy + dy][safeAx + dx];
                    if (gDecor) { gDecor.type = DecorationType.PEBBLE; gDecor.scale = 0; }
                }
            }
        }
        // Remove trees in vicinity
        const altarPos = { x: safeAx * TILE_SIZE, y: safeAy * TILE_SIZE };
        for (let k = trees.length - 1; k >= 0; k--) {
            if (Math.hypot(trees[k].pos.x - altarPos.x, trees[k].pos.y - altarPos.y) < 100) {
                trees.splice(k, 1);
            }
        }
    }
    // Ensure ground below is valid
    if (map[altarY] && map[altarY][altarX]) {
        map[altarY][altarX] = TileType.STONE_FLOOR;
        // Add 3x3 stone floor area
        for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
                if (map[altarY + dy]?.[altarX + dx]) map[altarY + dy][altarX + dx] = TileType.STONE_FLOOR;
            }
        }
    }

    // Force Heart Fallback - REMOVED: Boss now triggers via E-key system

    // Clear Center (Spawn Point)
    const cx = Math.floor(MAP_WIDTH / 2);
    const cy = Math.floor(MAP_HEIGHT / 2);
    for (let y = cy - 4; y <= cy + 4; y++) {
        for (let x = cx - 4; x <= cx + 4; x++) {
            if (y >= 0 && y < MAP_HEIGHT && x >= 0 && x < MAP_WIDTH) {
                map[y][x] = TileType.GRASS;
                groundDetails[y][x] = { type: DecorationType.PEBBLE, x: -1, y: -1, scale: 0 };
            }
        }
    }

    // Generate Rogue Boats
    // INCREASED: More boats to solve river crossing issues
    const landTiles = [TileType.GRASS, TileType.SAND];
    let boatAttempts = 0;
    while (boats.length < 15 && boatAttempts < 200) { // Was 3/50, now 15/200
        boatAttempts++;
        const bx = Math.floor(Math.random() * (MAP_WIDTH - 2)) + 1;
        const by = Math.floor(Math.random() * (MAP_HEIGHT - 2)) + 1;
        if (map[by][bx] === TileType.WATER) {
            // Check adjacency to land
            let nearLand = false;
            for (let dy = -1; dy <= 1; dy++) {
                for (let dx = -1; dx <= 1; dx++) {
                    if (landTiles.includes(map[by + dy]?.[bx + dx])) nearLand = true;
                }
            }
            if (nearLand) {
                boats.push({
                    id: `boat_${bx}_${by}`, type: 'boat',
                    pos: { x: bx * TILE_SIZE + 24, y: by * TILE_SIZE + 24 },
                    velocity: { x: 0, y: 0 }, radius: 30, color: '#a16207', hp: 100, maxHp: 100
                });
            }
        }
    }

    // --- PERFORMANCE: Pre-calculate water regions (BFS once, not every frame) ---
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

    return { map, seeds, trees, puddles, groundDetails, shrines, props, boats, waterRegions };
};
