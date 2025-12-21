import { MAP_WIDTH, MAP_HEIGHT, TILE_SIZE } from '../../constants';
import { TileType, Entity, Decoration, DecorationType, WeatherType, ShrineType, PropType } from '../../types';

export const generateSnowMap = (weather: WeatherType) => {
    const map: TileType[][] = [];
    const seeds: number[][] = [];
    const trees: Entity[] = []; // Obstacles (Crystals, Pillars, Trees)
    const puddles: { x: number, y: number, w: number, h: number }[] = []; // Not used much in ice world but kept for compat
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

            // --- Terrain Logic: Fractured Ice ---
            // < -0.4 : Deep Water
            // -0.4 to 0.0 : Thin Ice (Ice Tile, Slippery)
            // 0.0 to 0.7 : Snow (Normal friction)
            // > 0.7 : Mountain (Wall)

            if (n < -0.4) row.push(TileType.WATER);
            else if (n < 0.0) row.push(TileType.ICE);
            else if (n > 0.75) row.push(TileType.MOUNTAIN);
            else row.push(TileType.SNOW);

            const tile = row[x];

            // --- Ground Decoration Logic ---
            // BOSS ALTAR LOGIC (One per map, far from center)
            const distFromCenter = Math.sqrt(Math.pow(x - MAP_WIDTH / 2, 2) + Math.pow(y - MAP_HEIGHT / 2, 2));
            if (!altarSpawned && distFromCenter > 20 && (tile === TileType.SNOW || tile === TileType.ICE) && Math.random() > 0.996) {
                detailRow.push({
                    type: DecorationType.BOSS_ALTAR,
                    x: TILE_SIZE / 2,
                    y: TILE_SIZE / 2,
                    scale: 1.0,
                    active: true
                });
                altarSpawned = true;
            }
            else if ((tile === TileType.SNOW || tile === TileType.ICE) && Math.random() > 0.90) {
                // Snow details: Pebbles, Small Ice chunks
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

    // Force Altar if not spawned (Fallback)
    if (!altarSpawned) {
        // Try to place at (15,15) if available
        const fallbackX = 15;
        const fallbackY = 15;
        if (groundDetails[fallbackY] && groundDetails[fallbackY][fallbackX]) {
            groundDetails[fallbackY][fallbackX] = {
                type: DecorationType.BOSS_ALTAR,
                x: TILE_SIZE / 2,
                y: TILE_SIZE / 2,
                scale: 1.0,
                active: true
            };
            // Ensure tile is walkable
            map[fallbackY][fallbackX] = TileType.SNOW;
        }
    }

    // --- Object Generation Pass ---
    for (let y = 0; y < MAP_HEIGHT; y++) {
        for (let x = 0; x < MAP_WIDTH; x++) {
            const tile = map[y][x];
            const hasAltar = groundDetails[y][x].type === DecorationType.BOSS_ALTAR;
            if (hasAltar) continue;

            const px = x * TILE_SIZE + TILE_SIZE / 2;
            const py = y * TILE_SIZE + TILE_SIZE / 2;

            // 1. Obstacles (Trees array)
            // Snow Tile: Dead Trees or Ruin Pillars
            // Ice Tile: Ice Crystals
            if (Math.random() > 0.95) { // 5% chance per tile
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
                    if (Math.random() > 0.6) { // Less crystals on ice to allow sliding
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

            // 2. Props & Shrines
            if ((tile === TileType.SNOW || tile === TileType.ICE) && Math.random() > 0.985) {
                const hasObs = trees.some(t => Math.hypot(t.pos.x - px, t.pos.y - py) < 40);
                if (!hasObs) {
                    const r = Math.random();
                    if (r < 0.10) {
                        let sType = ShrineType.COOLDOWN; // Ice map favors cooldowns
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
                        // Chests (No barrels in ice map naturally? maybe frozen barrels)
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


    // --- LEVEL UP ALTARS (6 evenly distributed) ---
    const centerX = MAP_WIDTH / 2;
    const centerY = MAP_HEIGHT / 2;
    const altarRadius = Math.min(MAP_WIDTH, MAP_HEIGHT) * 0.35;

    for (let i = 0; i < 6; i++) {
        const angle = (i * 60) * (Math.PI / 180);
        const ax = Math.floor(centerX + Math.cos(angle) * altarRadius);
        const ay = Math.floor(centerY + Math.sin(angle) * altarRadius);
        const safeAx = Math.max(5, Math.min(MAP_WIDTH - 5, ax));
        const safeAy = Math.max(5, Math.min(MAP_HEIGHT - 5, ay));

        props.push({
            id: `LEVEL_ALTAR_${i}`,
            type: 'prop',
            subtype: DecorationType.LEVEL_ALTAR,
            pos: { x: safeAx * TILE_SIZE + TILE_SIZE / 2, y: safeAy * TILE_SIZE + TILE_SIZE / 2 },
            velocity: { x: 0, y: 0 },
            radius: 50,
            color: '#06b6d4',
            hp: 9999, maxHp: 9999,
            propType: PropType.ALTAR,
            propActive: true
        });

        // Clear ground for Altar (Snow Map uses Ice/Snow/Stone)
        for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
                if (map[safeAy + dy]?.[safeAx + dx]) {
                    map[safeAy + dy][safeAx + dx] = TileType.STONE_FLOOR;
                    if (groundDetails[safeAy + dy][safeAx + dx]) groundDetails[safeAy + dy][safeAx + dx] = { type: DecorationType.PEBBLE, x: -1, y: -1, scale: 0 };
                }
            }
        }
        // Remove trees/crystals
        const altarPos = { x: safeAx * TILE_SIZE, y: safeAy * TILE_SIZE };
        for (let k = trees.length - 1; k >= 0; k--) {
            if (Math.hypot(trees[k].pos.x - altarPos.x, trees[k].pos.y - altarPos.y) < 100) {
                trees.splice(k, 1);
            }
        }
    }

    // Clear Start Area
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

    // Boats & Docks Logic
    const landTiles = [TileType.SNOW]; // Only dock on snow
    for (let y = 1; y < MAP_HEIGHT - 1; y++) {
        for (let x = 1; x < MAP_WIDTH - 1; x++) {
            if (map[y][x] === TileType.WATER) {
                const neighbors = [
                    { nx: x, ny: y - 1 }, { nx: x, ny: y + 1 }, { nx: x - 1, ny: y }, { nx: x + 1, ny: y }
                ];
                for (const n of neighbors) {
                    if (landTiles.includes(map[n.ny][n.nx])) {
                        if (Math.random() < 0.02) { // 2% chance for boat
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

    // Fallback boat
    if (boats.length === 0) {
        boats.push({
            id: `boat_fallback`, type: 'boat',
            pos: { x: (cx + 5) * TILE_SIZE, y: cy * TILE_SIZE },
            velocity: { x: 0, y: 0 }, radius: 30, color: '#8b4513', hp: 999, maxHp: 999, rotation: 0
        });
    }

    return { map, seeds, trees, puddles, groundDetails, boats, shrines, props };
};