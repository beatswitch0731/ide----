
import { MAP_WIDTH, MAP_HEIGHT, TILE_SIZE } from '../../../constants';
import { TileType, Entity, Decoration, DecorationType, WeatherType, ShrineType, PropType, BossTriggerState } from '../../../types';

export const generateRogueSnow = (weather: WeatherType) => {
    const map: TileType[][] = [];
    const seeds: number[][] = [];
    const trees: Entity[] = []; // Obstacles (Crystals, Pillars, Trees)
    const puddles: { x: number, y: number, w: number, h: number }[] = [];
    const groundDetails: Decoration[][] = [];
    const shrines: Entity[] = [];
    const props: Entity[] = [];
    const boats: Entity[] = [];

    const noise = (nx: number, ny: number) => {
        return Math.sin(nx * 0.12) * Math.cos(ny * 0.12) + Math.sin(nx * 0.3 + ny * 0.25) * 0.5;
    };

    let altarSpawned = false;

    for (let y = 0; y < MAP_HEIGHT; y++) {
        const row: TileType[] = [];
        const seedRow: number[] = [];
        const detailRow: Decoration[] = [];

        for (let x = 0; x < MAP_WIDTH; x++) {
            const n = noise(x, y);
            seedRow.push(Math.random());

            if (n < -0.4) row.push(TileType.WATER);
            else if (n < 0.0) row.push(TileType.ICE);
            else if (n > 0.75) row.push(TileType.MOUNTAIN);
            else row.push(TileType.SNOW);

            const tile = row[x];

            // 移除旧的祭坛逻辑 - 现在通过 props 在循环后添加
            if ((tile === TileType.SNOW || tile === TileType.ICE) && Math.random() > 0.90) {
                detailRow.push({
                    type: Math.random() > 0.6 ? DecorationType.PEBBLE : DecorationType.ROCK,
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

    // --- GLACIAL CORE TEMPLE SPAWN ---
    // Place near center but offset to avoid player spawn
    const altarX = Math.floor(MAP_WIDTH / 2);
    const altarY = Math.floor(MAP_HEIGHT / 2) - 5;

    props.push({
        id: 'BOSS_TEMPLE_GLACIAL',
        type: 'prop',
        subtype: DecorationType.GLACIAL_CORE,
        pos: { x: altarX * TILE_SIZE + TILE_SIZE / 2, y: altarY * TILE_SIZE + TILE_SIZE / 2 },
        velocity: { x: 0, y: 0 },
        radius: 70,
        color: '#0ea5e9',
        hp: 1000,
        maxHp: 1000,
        propType: PropType.ALTAR,
        propActive: true,
        bossTriggerState: BossTriggerState.IDLE
    });

    // Clear ground below altar
    if (map[altarY] && map[altarY][altarX]) {
        for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
                if (map[altarY + dy]?.[altarX + dx]) {
                    map[altarY + dy][altarX + dx] = TileType.ICE; // Ice floor for aesthetic
                    if (groundDetails[altarY + dy]) {
                        groundDetails[altarY + dy][altarX + dx] = { type: DecorationType.PEBBLE, x: -1, y: -1, scale: 0 };
                    }
                }
            }
        }
    }


    for (let y = 0; y < MAP_HEIGHT; y++) {
        for (let x = 0; x < MAP_WIDTH; x++) {
            const tile = map[y][x];
            const hasAltar = groundDetails[y][x].type === DecorationType.BOSS_ALTAR;
            if (hasAltar) continue;

            const px = x * TILE_SIZE + TILE_SIZE / 2;
            const py = y * TILE_SIZE + TILE_SIZE / 2;

            if (Math.random() > 0.95) {
                if (tile === TileType.SNOW) {
                    const roll = Math.random();
                    let obstacleType = DecorationType.DEAD_TREE;
                    if (roll > 0.7) obstacleType = DecorationType.RUIN_PILLAR;

                    trees.push({
                        id: `obs-${x}-${y}`,
                        type: 'tree',
                        subtype: obstacleType,
                        pos: { x: px, y: py },
                        velocity: { x: 0, y: 0 },
                        radius: 20,
                        color: '',
                        hp: 999, maxHp: 999,
                        scale: 0.8 + Math.random() * 0.4
                    });
                } else if (tile === TileType.ICE) {
                    if (Math.random() > 0.6) {
                        trees.push({
                            id: `crystal-${x}-${y}`,
                            type: 'tree',
                            subtype: DecorationType.ICE_CRYSTAL,
                            pos: { x: px, y: py },
                            velocity: { x: 0, y: 0 },
                            radius: 18,
                            color: '',
                            hp: 999, maxHp: 999,
                            scale: 0.7 + Math.random() * 0.5
                        });
                    }
                }
            }

            if ((tile === TileType.SNOW || tile === TileType.ICE) && Math.random() > 0.985) {
                const hasObs = trees.some(t => Math.hypot(t.pos.x - px, t.pos.y - py) < 40);
                if (!hasObs) {
                    const r = Math.random();
                    if (r < 0.10) {
                        let sType = ShrineType.COOLDOWN;
                        let color = '#38bdf8';
                        if (Math.random() < 0.3) { sType = ShrineType.HEAL; color = '#22c55e'; }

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
                    else if (r < 0.20) {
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

    const cx = Math.floor(MAP_WIDTH / 2);
    const cy = Math.floor(MAP_HEIGHT / 2);
    for (let y = cy - 4; y <= cy + 4; y++) {
        for (let x = cx - 4; x <= cx + 4; x++) {
            map[y][x] = TileType.SNOW;
            const idx = trees.findIndex(t => Math.floor(t.pos.x / TILE_SIZE) === x && Math.floor(t.pos.y / TILE_SIZE) === y);
            if (idx !== -1) trees.splice(idx, 1);
            const sIdx = shrines.findIndex(t => Math.floor(t.pos.x / TILE_SIZE) === x && Math.floor(t.pos.y / TILE_SIZE) === y);
            if (sIdx !== -1) shrines.splice(sIdx, 1);
            if (groundDetails[y] && groundDetails[y][x]) groundDetails[y][x] = { type: DecorationType.PEBBLE, x: -1, y: -1, scale: 0 };
        }
    }

    const landTiles = [TileType.SNOW];
    for (let y = 1; y < MAP_HEIGHT - 1; y++) {
        for (let x = 1; x < MAP_WIDTH - 1; x++) {
            if (map[y][x] === TileType.WATER) {
                const neighbors = [
                    { nx: x, ny: y - 1 }, { nx: x, ny: y + 1 }, { nx: x - 1, ny: y }, { nx: x + 1, ny: y }
                ];
                for (const n of neighbors) {
                    if (landTiles.includes(map[n.ny][n.nx])) {
                        if (Math.random() < 0.02) {
                            boats.push({
                                id: `boat_${x}_${y}`, type: 'boat',
                                pos: { x: x * TILE_SIZE + TILE_SIZE / 2, y: y * TILE_SIZE + TILE_SIZE / 2 },
                                velocity: { x: 0, y: 0 }, radius: 30, color: '#8b4513', hp: 999, maxHp: 999,
                                rotation: Math.random() * Math.PI * 2
                            });
                            groundDetails[n.ny][n.nx] = { type: DecorationType.DOCK, x: TILE_SIZE / 2, y: TILE_SIZE / 2, scale: 1.0 };
                            break;
                        }
                    }
                }
            }
        }
    }

    if (boats.length === 0) {
        boats.push({
            id: `boat_fallback`, type: 'boat',
            pos: { x: (cx + 5) * TILE_SIZE, y: cy * TILE_SIZE },
            velocity: { x: 0, y: 0 }, radius: 30, color: '#8b4513', hp: 999, maxHp: 999, rotation: 0
        });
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
