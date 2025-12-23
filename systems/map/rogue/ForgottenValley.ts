/**
 * Starfall Basin Map Generator (陨星谷地)
 * 
 * Design Philosophy: "Canvas Basin" (画布盆地)
 * A complete, rectangular world wrapped in mountains, instead of a floating path.
 * 
 * Layers:
 * 1. Canvas: Fill with GRASS.
 * 2. Frame: Distance Field + Noise -> MOUNTAIN boundaries.
 * 3. Water: Diagonal River + Central Lake with Noise edges.
 * 4. Corruption: Flood fill / SDF from Boss area (Bottom-Right).
 * 5. Details: Trees, Decor, Boss Altar, Docks.
 */

import { MAP_WIDTH, MAP_HEIGHT, TILE_SIZE } from '../../../constants';
import {
    TileType, Entity, Decoration, DecorationType, WeatherType, PropType,
    BossTriggerState, TreeType, ItemType, InteractionType // Added InteractionType
} from '../../../types';

// Extended Interface
export interface MapData {
    map: TileType[][];
    seeds: number[][];
    trees: Entity[];
    puddles: { x: number, y: number, w: number, h: number }[];
    groundDetails: Decoration[][];
    boats: Entity[];
    shrines: Entity[];
    props: Entity[];
    waterRegions: { minX: number, minY: number, maxX: number, maxY: number }[];
    playerSpawn?: { x: number, y: number }; // Added Spawn Point
    enemies: Entity[]; // Added enemies
    items: Entity[]; // Added items
}

// Simple Pseudo-Random Noise
const noise = (x: number, y: number, seed: number = 0) => {
    return Math.sin(x * 0.1 + seed) * Math.cos(y * 0.1 + seed) +
        Math.sin(x * 0.3 + seed * 2) * 0.5;
};

export const generateForgottenValley = (weather: WeatherType): MapData => {
    // --- INIT ---
    const map: TileType[][] = [];
    const seeds: number[][] = [];
    let trees: Entity[] = []; // Changed to let for filtering
    const puddles: { x: number, y: number, w: number, h: number }[] = [];
    const groundDetails: Decoration[][] = [];
    const shrines: Entity[] = [];
    let props: Entity[] = []; // Changed to let for filtering
    const boats: Entity[] = [];
    const waterRegions: { minX: number, minY: number, maxX: number, maxY: number }[] = [];
    const enemies: Entity[] = []; // Initialize enemies
    const items: Entity[] = []; // Initialize items

    // Layer 1: Canvas (Fill Grass)
    for (let y = 0; y < MAP_HEIGHT; y++) {
        const row: TileType[] = [];
        const seedRow: number[] = [];
        const detailRow: Decoration[] = []; // Initialize logic handles filling nulls or objects
        for (let x = 0; x < MAP_WIDTH; x++) {
            row.push(TileType.GRASS);
            seedRow.push(Math.random());
            detailRow.push(null as any); // Placeholder
        }
        map.push(row);
        seeds.push(seedRow);
        groundDetails.push(detailRow);
    }

    // Helper: Set Tile Safely
    const setTile = (x: number, y: number, type: TileType) => {
        if (x >= 0 && x < MAP_WIDTH && y >= 0 && y < MAP_HEIGHT) map[y][x] = type;
    };

    // Layer 2: The Frame (Mountains)
    // Concept: Basin. Distance from center + Noise > Threshold = Mountain
    const centerX = MAP_WIDTH / 2;
    const centerY = MAP_HEIGHT / 2;

    for (let y = 0; y < MAP_HEIGHT; y++) {
        for (let x = 0; x < MAP_WIDTH; x++) {
            const dx = (x - centerX) / (MAP_WIDTH * 0.45);
            const dy = (y - centerY) / (MAP_HEIGHT * 0.45);
            const dist = Math.pow(dx * dx * dx * dx + dy * dy * dy * dy, 0.25);

            const n = noise(x, y, 123) * 0.1;

            if (dist + n > 0.95) {
                setTile(x, y, TileType.MOUNTAIN);
            }
        }
    }

    // Layer 3: Water Pulse (River & Lake)
    const startX = 20, startY = 20;
    const endX = 180, endY = 180;
    const lakeCX = 100, lakeCY = 100;
    const lakeRadius = 25;

    // Used to track river path for docks
    const riverPathPoints: { x: number, y: number }[] = [];

    for (let y = 0; y < MAP_HEIGHT; y++) {
        for (let x = 0; x < MAP_WIDTH; x++) {
            if (map[y][x] === TileType.MOUNTAIN) continue;

            // 1. Lake
            const dxL = x - lakeCX;
            const dyL = y - lakeCY;
            const distL = Math.sqrt(dxL * dxL + dyL * dyL);
            const lakeNoise = noise(x, y, 456) * 5;

            if (distL + lakeNoise < lakeRadius) {
                setTile(x, y, TileType.WATER);
                continue;
            }

            // 2. River
            const vx = x - startX;
            const vy = y - startY;
            const ux = endX - startX;
            const uy = endY - startY;
            const lenSq = ux * ux + uy * uy;
            const t = Math.max(0, Math.min(1, (vx * ux + vy * uy) / lenSq));

            const closeX = startX + t * ux;
            const closeY = startY + t * uy;

            const distR = Math.hypot(x - closeX, y - closeY);
            const riverW = 4 + Math.sin(t * 10) * 2 + noise(x, y, 789) * 2;

            if (distR < riverW) {
                setTile(x, y, TileType.WATER);
                // Collect center line points roughly
                if (distR < 1 && x % 5 === 0 && y % 5 === 0) riverPathPoints.push({ x, y });
            }
        }
    }

    // Layer 3.5: Islands
    const islands = [
        { x: 85, y: 100, r: 3 },
        { x: 115, y: 100, r: 3 },
        { x: 100, y: 85, r: 3 },
        { x: 100, y: 115, r: 3 }
    ];
    islands.forEach(isl => {
        for (let dy = -isl.r; dy <= isl.r; dy++) {
            for (let dx = -isl.r; dx <= isl.r; dx++) {
                if (dx * dx + dy * dy <= isl.r * isl.r) {
                    setTile(isl.x + dx, isl.y + dy, TileType.GRASS);
                }
            }
        }
    });

    // Layer 4: Corruption
    const bossX = 170, bossY = 170;
    for (let y = 0; y < MAP_HEIGHT; y++) {
        for (let x = 0; x < MAP_WIDTH; x++) {
            if (map[y][x] === TileType.MOUNTAIN) continue;

            const distB = Math.hypot(x - bossX, y - bossY);
            const corruptNoise = noise(x, y, 999) * 10;

            if (distB + corruptNoise < 40) {
                if (map[y][x] === TileType.GRASS) {
                    map[y][x] = TileType.DIRT;
                }
            }
        }
    }

    // Clear Boss Arena & Force Dirt
    for (let dy = -10; dy <= 10; dy++) {
        for (let dx = -10; dx <= 10; dx++) {
            if (dx * dx + dy * dy < 100) setTile(bossX + dx, bossY + dy, TileType.DIRT);
        }
    }

    // Layer 4.5: Helper to find Coast for Docks
    // direction: 'left', 'right', 'up', 'down' relative to water
    const findCoast = (nearX: number, nearY: number, radius: number): { x: number, y: number, dir: 'up' | 'down' | 'left' | 'right' } | null => {
        for (let dy = -radius; dy <= radius; dy++) {
            for (let dx = -radius; dx <= radius; dx++) {
                const tx = nearX + dx;
                const ty = nearY + dy;
                if (tx > 0 && tx < MAP_WIDTH - 1 && ty > 0 && ty < MAP_HEIGHT - 1) {
                    if (map[ty][tx] === TileType.GRASS) {
                        // Check neighbors for water
                        if (map[ty][tx + 1] === TileType.WATER) return { x: tx, y: ty, dir: 'right' };
                        if (map[ty][tx - 1] === TileType.WATER) return { x: tx, y: ty, dir: 'left' };
                        if (map[ty + 1][tx] === TileType.WATER) return { x: tx, y: ty, dir: 'down' };
                        if (map[ty - 1][tx] === TileType.WATER) return { x: tx, y: ty, dir: 'up' };
                    }
                }
            }
        }
        return null;
    };

    // Layer 4.6: Generate Docks (Smart)
    // Upstream Dock
    const upRiver = riverPathPoints.filter(p => p.x < 50 && p.y < 50);
    if (upRiver.length > 0) {
        const target = upRiver[Math.floor(upRiver.length / 2)];
        const coast = findCoast(target.x, target.y, 10);
        if (coast) {
            const dockPos = { x: coast.x * TILE_SIZE, y: coast.y * TILE_SIZE };
            props.push({
                id: 'dock_start', type: 'prop', subtype: DecorationType.DOCK,
                pos: dockPos, velocity: { x: 0, y: 0 }, radius: 40, color: '#8b4513', hp: 9999, maxHp: 9999, propType: PropType.ALTAR, propActive: false
            });
            // Place boat based on dir
            let bx = 0, by = 0, brot = 0;
            const offset = 40;
            if (coast.dir === 'right') { bx = dockPos.x + offset; by = dockPos.y; brot = 0; } // Right
            if (coast.dir === 'left') { bx = dockPos.x - offset; by = dockPos.y; brot = Math.PI; } // Left
            if (coast.dir === 'down') { bx = dockPos.x; by = dockPos.y + offset; brot = Math.PI / 2; } // Down
            if (coast.dir === 'up') { bx = dockPos.x; by = dockPos.y - offset; brot = -Math.PI / 2; } // Up

            boats.push({
                id: 'boat_start', type: 'boat', pos: { x: bx, y: by }, velocity: { x: 0, y: 0 }, radius: 30, color: '#8b4513', hp: 999, maxHp: 999, rotation: brot
            });
        }
    }

    // Lake Dock (Middle East)
    const lakeCoast = findCoast(Math.floor(lakeCX + lakeRadius), Math.floor(lakeCY), 10);
    if (lakeCoast) {
        const dockPos = { x: lakeCoast.x * TILE_SIZE, y: lakeCoast.y * TILE_SIZE };
        props.push({
            id: 'dock_lake', type: 'prop', subtype: DecorationType.DOCK,
            pos: dockPos, velocity: { x: 0, y: 0 }, radius: 40, color: '#8b4513', hp: 9999, maxHp: 9999, propType: PropType.ALTAR, propActive: false
        });
        let bx = 0, by = 0, brot = 0;
        const offset = 40;
        if (lakeCoast.dir === 'right') { bx = dockPos.x + offset; by = dockPos.y; brot = 0; }
        if (lakeCoast.dir === 'left') { bx = dockPos.x - offset; by = dockPos.y; brot = Math.PI; }
        if (lakeCoast.dir === 'down') { bx = dockPos.x; by = dockPos.y + offset; brot = Math.PI / 2; }
        if (lakeCoast.dir === 'up') { bx = dockPos.x; by = dockPos.y - offset; brot = -Math.PI / 2; }

        boats.push({
            id: 'boat_lake', type: 'boat', pos: { x: bx, y: by }, velocity: { x: 0, y: 0 }, radius: 30, color: '#8b4513', hp: 999, maxHp: 999, rotation: brot
        });
    }

    // Layer 5: Entities & DETAILS (Pebbles, Flowers, Bushes)
    for (let y = 1; y < MAP_HEIGHT - 1; y++) {
        for (let x = 1; x < MAP_WIDTH - 1; x++) {
            // Mountains
            if (map[y][x] === TileType.MOUNTAIN) {
                // ... same tree logic ...
                let hasGround = false;
                for (let ny = y - 2; ny <= y + 2; ny++) {
                    for (let nx = x - 2; nx <= x + 2; nx++) {
                        if (map[ny]?.[nx] !== TileType.MOUNTAIN) hasGround = true;
                    }
                }
                if (hasGround && Math.random() < 0.4) {
                    trees.push({
                        id: `tree-${x}-${y}`, type: 'tree', treeType: TreeType.PINE,
                        pos: { x: x * TILE_SIZE + TILE_SIZE / 2, y: y * TILE_SIZE + TILE_SIZE / 2 },
                        velocity: { x: 0, y: 0 }, radius: 20, color: '#1e293b', hp: 999, maxHp: 999, scale: 1.0 + Math.random() * 0.5
                    });
                }
            }
            // Grass - RICH DETAILS
            else if (map[y][x] === TileType.GRASS) {
                const rnd = Math.random();
                // 1. Trees (Low density)
                if (rnd < 0.02) {
                    trees.push({
                        id: `tree-g-${x}-${y}`, type: 'tree', treeType: TreeType.OAK,
                        pos: { x: x * TILE_SIZE + TILE_SIZE / 2, y: y * TILE_SIZE + TILE_SIZE / 2 },
                        velocity: { x: 0, y: 0 }, radius: 20, color: '#10b981', hp: 500, maxHp: 500, scale: 0.8 + Math.random() * 0.4
                    });
                }
                // 2. Flowers & Pebbles (Higher density)
                else if (rnd < 0.06) {
                    groundDetails[y][x] = { type: DecorationType.FLOWER_RED, x: Math.random() * TILE_SIZE, y: Math.random() * TILE_SIZE, scale: 0.6 };
                }
                else if (rnd < 0.10) {
                    groundDetails[y][x] = { type: DecorationType.FLOWER_YELLOW, x: Math.random() * TILE_SIZE, y: Math.random() * TILE_SIZE, scale: 0.6 };
                }
                else if (rnd < 0.15) {
                    groundDetails[y][x] = { type: DecorationType.PEBBLE, x: Math.random() * TILE_SIZE, y: Math.random() * TILE_SIZE, scale: 0.5 };
                }
                else if (rnd < 0.18) {
                    groundDetails[y][x] = { type: DecorationType.BERRY_BUSH, x: Math.random() * TILE_SIZE, y: Math.random() * TILE_SIZE, scale: 0.8 };
                }
                else if (rnd < 0.22) {
                    groundDetails[y][x] = { type: DecorationType.GRASS_TUFT, x: Math.random() * TILE_SIZE, y: Math.random() * TILE_SIZE, scale: 0.7 };
                }
            }
            // Dirt
            else if (map[y][x] === TileType.DIRT) {
                if (Math.random() < 0.05) {
                    trees.push({
                        id: `dead-${x}-${y}`, type: 'tree', treeType: TreeType.OAK,
                        pos: { x: x * TILE_SIZE + TILE_SIZE / 2, y: y * TILE_SIZE + TILE_SIZE / 2 },
                        velocity: { x: 0, y: 0 }, radius: 15, color: '#475569', hp: 300, maxHp: 300, scale: 0.7
                    });
                }
                if (Math.random() < 0.15) {
                    groundDetails[y][x] = { type: DecorationType.PEBBLE, x: Math.random() * TILE_SIZE, y: Math.random() * TILE_SIZE, scale: 0.5 };
                }
            }
        }
    }

    // Boss Altar
    props.push({
        id: 'BOSS_ALTAR', type: 'prop', subtype: DecorationType.BOSS_ALTAR,
        pos: { x: bossX * TILE_SIZE, y: bossY * TILE_SIZE },
        velocity: { x: 0, y: 0 }, radius: 60, color: '#ef4444', hp: 2000, maxHp: 2000,
        propType: PropType.ALTAR, propActive: true, bossTriggerState: BossTriggerState.IDLE
    });

    // Spawn Point Logic (Smart Search)
    let playerSpawn = { x: 30 * TILE_SIZE, y: 30 * TILE_SIZE };
    let foundSpawn = false;
    // Search top-left quadrant for a large flat area (radius 5 check)
    const startRegion = { minX: 10, maxX: 60, minY: 10, maxY: 60 };

    for (let r = 0; r < 50; r++) {
        // Spiral search from 25,25
        const cx = 25, cy = 25;
        for (let ang = 0; ang < Math.PI * 2; ang += 0.2) {
            const tx = Math.floor(cx + Math.cos(ang) * r);
            const ty = Math.floor(cy + Math.sin(ang) * r);

            if (tx > 5 && tx < MAP_WIDTH - 5 && ty > 5 && ty < MAP_HEIGHT - 5) {
                // Check 6x6 area for flatness (No Mountain, No Water)
                let interactionsBad = false;
                for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
                    const tile = map[ty + dy]?.[tx + dx];
                    if (tile === TileType.MOUNTAIN || tile === TileType.WATER) interactionsBad = true;
                }

                if (!interactionsBad) {
                    playerSpawn = { x: tx * TILE_SIZE + TILE_SIZE / 2, y: ty * TILE_SIZE + TILE_SIZE / 2 };
                    foundSpawn = true;

                    // BUILD THE SPAWN PLATFORM (Grand Altar)
                    // "五棵树这么大" -> Radius ~3 tiles (Diameter 7 tiles ~ 200px)
                    // FORCE CLEAR RADIUS 20 (User Request: "Left top empty ground nearby mountains and trees all become grass")
                    for (let dy = -20; dy <= 20; dy++) {
                        for (let dx = -20; dx <= 20; dx++) {
                            const nx = tx + dx;
                            const ny = ty + dy;
                            if (nx > 1 && nx < MAP_WIDTH - 1 && ny > 1 && ny < MAP_HEIGHT - 1) {
                                const dist = Math.hypot(dx, dy);
                                if (dist <= 20) {
                                    // Force Grass
                                    if (map[ny][nx] === TileType.MOUNTAIN || map[ny][nx] === TileType.WATER) {
                                        map[ny][nx] = TileType.GRASS;
                                    }
                                    // Clear visuals
                                    seeds[ny][nx] = 0;
                                    groundDetails[ny][nx] = null as any;
                                }
                            }
                        }
                    }
                    // Filter out any trees or props in the cleared zone
                    trees = trees.filter(t => Math.hypot(t.pos.x - (tx * TILE_SIZE), t.pos.y - (ty * TILE_SIZE)) > 20 * TILE_SIZE);
                    props = props.filter(p => Math.hypot(p.pos.x - (tx * TILE_SIZE), p.pos.y - (ty * TILE_SIZE)) > 20 * TILE_SIZE);


                    // Re-Build Platform visually (Radius 4)
                    for (let dy = -4; dy <= 4; dy++) {
                        for (let dx = -4; dx <= 4; dx++) {
                            // Circle shape
                            if (dx * dx + dy * dy <= 16) {
                                setTile(tx + dx, ty + dy, TileType.STONE_FLOOR);
                                groundDetails[ty + dy][tx + dx] = null as any;
                            }
                        }
                    }

                    // Add Pillars/Lanterns at corners
                    const corners = [{ dx: -3, dy: -3 }, { dx: 3, dy: -3 }, { dx: -3, dy: 3 }, { dx: 3, dy: 3 }];
                    corners.forEach(c => {
                        props.push({
                            id: `spawn_pillar_${c.dx}_${c.dy}`, type: 'prop', subtype: DecorationType.LANTERN_POLE,
                            pos: { x: (tx + c.dx) * TILE_SIZE + TILE_SIZE / 2, y: (ty + c.dy) * TILE_SIZE + TILE_SIZE / 2 },
                            velocity: { x: 0, y: 0 }, radius: 20, color: '#f59e0b', hp: 999, maxHp: 999
                        });
                    });

                    break;
                }
            }
        }
        if (foundSpawn) break;
    }

    // GAMEPLAY ENRICHMENT: Monster Camps & Loot
    // 1. Monster Camps (20 Clusters) - Increased Density
    // 1. Monster Camps (20 Clusters) - Interactive Rogue Camps
    const camps: { x: number, y: number }[] = [];
    const MIN_CAMP_DIST = 1200; // Screen width approx

    for (let i = 0; i < 20; i++) {
        let attempts = 0;
        let valid = false;
        let cx = 0, cy = 0;

        while (attempts < 50 && !valid) {
            attempts++;
            cx = Math.floor(10 + Math.random() * (MAP_WIDTH - 20));
            cy = Math.floor(10 + Math.random() * (MAP_HEIGHT - 20));

            // 1. Far from Spawn
            if (Math.hypot(cx * TILE_SIZE - playerSpawn.x, cy * TILE_SIZE - playerSpawn.y) < 20 * TILE_SIZE) continue;

            // 2. Space from other camps
            let tooClose = false;
            for (const c of camps) {
                if (Math.hypot(cx * TILE_SIZE - c.x, cy * TILE_SIZE - c.y) < MIN_CAMP_DIST) {
                    tooClose = true;
                    break;
                }
            }
            if (tooClose) continue;

            // 3. Valid Terrain
            if (map[cy][cx] === TileType.GRASS || map[cy][cx] === TileType.SNOW) {
                valid = true;
            }
        }

        if (!valid) continue;

        camps.push({ x: cx * TILE_SIZE, y: cy * TILE_SIZE });
        const campId = `monster_camp_${i}`;

        // Place Campfire (LOCKED)
        // Use CAMPFIRE_SAFE subtype for interactive logic
        props.push({
            id: `camp_${i}`,
            type: 'prop',
            subtype: DecorationType.CAMPFIRE_SAFE,
            propActive: true,
            pos: { x: cx * TILE_SIZE + TILE_SIZE / 2, y: cy * TILE_SIZE + TILE_SIZE / 2 },
            velocity: { x: 0, y: 0 },
            radius: 20,
            color: '#f97316',
            hp: 500,
            maxHp: 500,
            campId: campId,
            locked: true,
            campState: 'LOCKED',
            interactionType: (InteractionType as any).PRESS, // Cast to avoid strict enum issues if any
            interactionCost: 0
        } as any);
    }

    // [MODIFIED] Guards are now spawned dynamically by CampManager event logic
    // No initial guards spawned here.


    // 2. Resource Patches (Berry Bushes + XP)
    for (let i = 0; i < 15; i++) {
        const cx = Math.floor(10 + Math.random() * (MAP_WIDTH - 20));
        const cy = Math.floor(10 + Math.random() * (MAP_HEIGHT - 20));
        if (map[cy][cx] !== TileType.GRASS) continue;

        // Cluster of 5 bushes
        for (let j = 0; j < 5; j++) {
            const bx = cx + (Math.random() - 0.5) * 4;
            const by = cy + (Math.random() - 0.5) * 4;
            if (map[Math.floor(by)]?.[Math.floor(bx)] === TileType.GRASS) {
                groundDetails[Math.floor(by)][Math.floor(bx)] = {
                    type: DecorationType.BERRY_BUSH,
                    x: Math.random() * TILE_SIZE, y: Math.random() * TILE_SIZE, scale: 0.8
                };
            }
        }
        // One XP Crystal in middle
        // One XP Crystal in middle
        items.push({
            id: `resource_xp_${i}`, type: 'item', itemType: ItemType.XP_CRYSTAL,
            pos: { x: cx * TILE_SIZE, y: cy * TILE_SIZE },
            velocity: { x: 0, y: 0 }, radius: 15, value: 20, life: 9999
        } as any);
    }

    // Restore Level Altars (NSEW)
    const directions = [
        { name: 'NORTH', x: Math.floor(MAP_WIDTH / 2), y: 30 },
        { name: 'SOUTH', x: Math.floor(MAP_WIDTH / 2), y: MAP_HEIGHT - 30 },
        { name: 'WEST', x: 30, y: Math.floor(MAP_HEIGHT / 2) },
        { name: 'EAST', x: MAP_WIDTH - 30, y: Math.floor(MAP_HEIGHT / 2) }
    ];

    directions.forEach(dir => {
        // Spiral search for safe spot near target
        let placed = false;
        for (let r = 0; r < 30; r += 2) {
            for (let ang = 0; ang < Math.PI * 2; ang += 0.5) {
                const tx = Math.floor(dir.x + Math.cos(ang) * r);
                const ty = Math.floor(dir.y + Math.sin(ang) * r);

                if (tx > 5 && tx < MAP_WIDTH - 5 && ty > 5 && ty < MAP_HEIGHT - 5) {
                    // Check safety (Radius 2)
                    let safe = true;
                    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
                        const t = map[ty + dy]?.[tx + dx];
                        if (t === TileType.MOUNTAIN || t === TileType.WATER) safe = false;
                    }

                    if (safe) {
                        // Clear immediate area
                        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
                            setTile(tx + dx, ty + dy, TileType.STONE_FLOOR);
                            groundDetails[ty + dy][tx + dx] = null as any;
                        }

                        props.push({
                            id: `LEVEL_ALTAR_${dir.name}`, type: 'prop', subtype: DecorationType.LEVEL_ALTAR,
                            pos: { x: tx * TILE_SIZE + TILE_SIZE / 2, y: ty * TILE_SIZE + TILE_SIZE / 2 },
                            velocity: { x: 0, y: 0 }, radius: 30, color: '#3b82f6', hp: 999, maxHp: 999,
                            propType: PropType.ALTAR, propActive: true
                        });
                        placed = true;
                        break;
                    }
                }
            }
            if (placed) break;
        }
    });

    // Precalc Water Regions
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
                    visitedWater.add(key);
                    minWX = Math.min(minWX, cx); maxWX = Math.max(maxWX, cx);
                    minWY = Math.min(minWY, cy); maxWY = Math.max(maxWY, cy);
                    [[cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]].forEach(([nx, ny]) => {
                        if (nx >= 0 && nx < MAP_WIDTH && ny >= 0 && ny < MAP_HEIGHT && map[ny][nx] === TileType.WATER && !visitedWater.has(`${nx},${ny}`)) {
                            queue.push([nx, ny]);
                        }
                    });
                }
                waterRegions.push({
                    minX: minWX * TILE_SIZE - TILE_SIZE, minY: minWY * TILE_SIZE - TILE_SIZE,
                    maxX: (maxWX + 1) * TILE_SIZE + TILE_SIZE, maxY: (maxWY + 1) * TILE_SIZE + TILE_SIZE
                });
            }
        }
    }

    return {
        map, seeds, trees, puddles, groundDetails,
        props, boats, waterRegions, playerSpawn,
        shrines, enemies, items // Return new gameplay elements
    };
};
