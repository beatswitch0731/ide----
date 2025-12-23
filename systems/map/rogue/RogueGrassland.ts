/**
 * Rogue Grassland Map Generator
 * 翠绿草原地图生成器
 */

import { MAP_WIDTH, MAP_HEIGHT, TILE_SIZE } from '../../../constants';
import { TileType, Entity, Decoration, DecorationType, WeatherType, ShrineType, PropType, BossTriggerState, TreeType } from '../../../types';

export const generateRogueGrassland = (weather: WeatherType) => {
    const map: TileType[][] = [];
    const seeds: number[][] = [];
    const trees: Entity[] = [];
    const puddles: { x: number, y: number, w: number, h: number }[] = [];
    const groundDetails: Decoration[][] = [];
    const shrines: Entity[] = [];
    const props: Entity[] = [];
    const boats: Entity[] = [];

    const noise = (nx: number, ny: number) => {
        return Math.sin(nx * 0.1) * Math.cos(ny * 0.1) + Math.sin(nx * 0.25 + ny * 0.2) * 0.5;
    };

    // Generate base terrain
    for (let y = 0; y < MAP_HEIGHT; y++) {
        const row: TileType[] = [];
        const seedRow: number[] = [];
        const detailRow: Decoration[] = [];

        for (let x = 0; x < MAP_WIDTH; x++) {
            const n = noise(x, y);
            seedRow.push(Math.random());

            if (n < -0.5) row.push(TileType.WATER);
            else if (n < -0.3) row.push(TileType.SAND);
            else if (n > 0.8) row.push(TileType.MOUNTAIN);
            else row.push(TileType.GRASS);

            const tile = row[x];

            // Ground decorations
            if (tile === TileType.GRASS && Math.random() > 0.85) {
                const roll = Math.random();
                let decorType = DecorationType.GRASS_TUFT;
                if (roll > 0.8) decorType = DecorationType.FLOWER_RED;
                else if (roll > 0.6) decorType = DecorationType.FLOWER_YELLOW;
                else if (roll > 0.4) decorType = DecorationType.PEBBLE;

                detailRow.push({
                    type: decorType,
                    x: Math.random() * (TILE_SIZE - 8) + 4,
                    y: Math.random() * (TILE_SIZE - 8) + 4,
                    scale: 0.8 + Math.random() * 0.4
                });
            } else {
                detailRow.push({ type: DecorationType.PEBBLE, x: -1, y: -1, scale: 0 });
            }
        }
        map.push(row);
        seeds.push(seedRow);
        groundDetails.push(detailRow);
    }

    // --- BOSS ALTAR SPAWN ---
    const altarX = Math.floor(MAP_WIDTH / 2);
    const altarY = Math.floor(MAP_HEIGHT / 2) - 5;

    props.push({
        id: 'BOSS_ALTAR_GRASSLAND',
        type: 'prop',
        subtype: DecorationType.BOSS_ALTAR,
        pos: { x: altarX * TILE_SIZE + TILE_SIZE / 2, y: altarY * TILE_SIZE + TILE_SIZE / 2 },
        velocity: { x: 0, y: 0 },
        radius: 70,
        color: '#22c55e',
        hp: 1000,
        maxHp: 1000,
        propType: PropType.ALTAR,
        propActive: true,
        bossTriggerState: BossTriggerState.IDLE
    });

    // Clear ground around altar
    for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
            if (map[altarY + dy]?.[altarX + dx]) {
                map[altarY + dy][altarX + dx] = TileType.GRASS;
                if (groundDetails[altarY + dy]) {
                    groundDetails[altarY + dy][altarX + dx] = { type: DecorationType.PEBBLE, x: -1, y: -1, scale: 0 };
                }
            }
        }
    }

    // --- TREES AND OBSTACLES ---
    for (let y = 0; y < MAP_HEIGHT; y++) {
        for (let x = 0; x < MAP_WIDTH; x++) {
            const tile = map[y][x];
            const px = x * TILE_SIZE + TILE_SIZE / 2;
            const py = y * TILE_SIZE + TILE_SIZE / 2;

            // Skip altar area
            if (Math.abs(x - altarX) <= 2 && Math.abs(y - altarY) <= 2) continue;

            if (tile === TileType.GRASS && Math.random() > 0.96) {
                const roll = Math.random();
                let treeType = TreeType.OAK;
                if (roll > 0.7) treeType = TreeType.PINE;
                else if (roll > 0.4) treeType = TreeType.WILLOW;

                trees.push({
                    id: `tree-${x}-${y}`,
                    type: 'tree',
                    treeType: treeType,
                    pos: { x: px, y: py },
                    velocity: { x: 0, y: 0 },
                    radius: 22,
                    color: '#16a34a',
                    hp: 999, maxHp: 999,
                    scale: 0.9 + Math.random() * 0.3
                });
            }

            // Shrines and props
            if (tile === TileType.GRASS && Math.random() > 0.99) {
                const hasObs = trees.some(t => Math.hypot(t.pos.x - px, t.pos.y - py) < 40);
                if (!hasObs) {
                    const r = Math.random();
                    if (r < 0.15) {
                        let sType = ShrineType.COOLDOWN;
                        let color = '#38bdf8';
                        if (Math.random() < 0.4) { sType = ShrineType.HEAL; color = '#22c55e'; }

                        shrines.push({
                            id: `shrine-${x}-${y}`,
                            type: 'shrine',
                            shrineType: sType,
                            pos: { x: px, y: py },
                            velocity: { x: 0, y: 0 },
                            radius: 25,
                            color: color,
                            hp: 1, maxHp: 1,
                            shrineUsed: false
                        });
                    }
                    else if (r < 0.30) {
                        props.push({
                            id: `chest-${x}-${y}`,
                            type: 'prop',
                            propType: PropType.CHEST,
                            pos: { x: px, y: py },
                            velocity: { x: 0, y: 0 },
                            radius: 20,
                            color: '#facc15',
                            hp: 1, maxHp: 1,
                            propActive: true
                        });
                    }
                }
            }
        }
    }

    // Clear player spawn area
    const cx = Math.floor(MAP_WIDTH / 2);
    const cy = Math.floor(MAP_HEIGHT / 2);
    for (let y = cy - 4; y <= cy + 4; y++) {
        for (let x = cx - 4; x <= cx + 4; x++) {
            if (map[y]?.[x]) {
                map[y][x] = TileType.GRASS;
                const idx = trees.findIndex(t => Math.floor(t.pos.x / TILE_SIZE) === x && Math.floor(t.pos.y / TILE_SIZE) === y);
                if (idx !== -1) trees.splice(idx, 1);
                const sIdx = shrines.findIndex(t => Math.floor(t.pos.x / TILE_SIZE) === x && Math.floor(t.pos.y / TILE_SIZE) === y);
                if (sIdx !== -1) shrines.splice(sIdx, 1);
                if (groundDetails[y]?.[x]) groundDetails[y][x] = { type: DecorationType.PEBBLE, x: -1, y: -1, scale: 0 };
            }
        }
    }

    // --- BOATS near water ---
    const landTiles = [TileType.GRASS, TileType.SAND];
    for (let y = 1; y < MAP_HEIGHT - 1; y++) {
        for (let x = 1; x < MAP_WIDTH - 1; x++) {
            if (map[y][x] === TileType.WATER) {
                const neighbors = [
                    { nx: x, ny: y - 1 }, { nx: x, ny: y + 1 }, { nx: x - 1, ny: y }, { nx: x + 1, ny: y }
                ];
                for (const n of neighbors) {
                    if (map[n.ny]?.[n.nx] && landTiles.includes(map[n.ny][n.nx])) {
                        if (Math.random() < 0.02) {
                            boats.push({
                                id: `boat_${x}_${y}`, type: 'boat',
                                pos: { x: x * TILE_SIZE + TILE_SIZE / 2, y: y * TILE_SIZE + TILE_SIZE / 2 },
                                velocity: { x: 0, y: 0 }, radius: 30, color: '#8b4513', hp: 999, maxHp: 999,
                                rotation: Math.random() * Math.PI * 2
                            });
                            if (groundDetails[n.ny]?.[n.nx]) {
                                groundDetails[n.ny][n.nx] = { type: DecorationType.DOCK, x: TILE_SIZE / 2, y: TILE_SIZE / 2, scale: 1.0 };
                            }
                            break;
                        }
                    }
                }
            }
        }
    }

    // Fallback boat
    if (boats.length === 0) {
        boats.push({
            id: `boat_fallback`, type: 'boat',
            pos: { x: (cx + 5) * TILE_SIZE, y: cy * TILE_SIZE },
            velocity: { x: 0, y: 0 }, radius: 30, color: '#8b4513', hp: 999, maxHp: 999, rotation: 0
        });
    }

    // --- Pre-calculate water regions ---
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
