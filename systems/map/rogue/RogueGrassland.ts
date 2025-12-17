
import { TILE_SIZE, MAP_WIDTH, MAP_HEIGHT } from '../../../constants';
import { TileType, Entity, Decoration, DecorationType, WeatherType, ShrineType, PropType } from '../../../types';

export const generateRogueGrassland = (weather: WeatherType) => {
    const map: TileType[][] = [];
    const seeds: number[][] = []; 
    const trees: Entity[] = [];
    const puddles: {x: number, y: number, w: number, h: number}[] = [];
    const groundDetails: Decoration[][] = [];
    const shrines: Entity[] = [];
    const props: Entity[] = [];
    const boats: Entity[] = [];

    const noise = (nx: number, ny: number) => {
        return Math.sin(nx * 0.1) * Math.cos(ny * 0.1) + Math.sin(nx * 0.3 + ny * 0.2) * 0.5;
    };

    let altarSpawned = false;

    for (let y = 0; y < MAP_HEIGHT; y++) {
      const row: TileType[] = [];
      const seedRow: number[] = [];
      const detailRow: Decoration[] = [];

      for (let x = 0; x < MAP_WIDTH; x++) {
          const n = noise(x, y);
          seedRow.push(Math.random());
          
          if (n < -0.6) row.push(TileType.WATER); 
          else if (n < -0.3) row.push(TileType.WATER); 
          else if (n < -0.15) row.push(TileType.SAND); 
          else if (n > 0.85) row.push(TileType.MOUNTAIN); 
          else row.push(TileType.GRASS);

          const tile = row[x];
          
          // BOSS ALTAR LOGIC (One per map, far from center)
          const distFromCenter = Math.sqrt(Math.pow(x - MAP_WIDTH/2, 2) + Math.pow(y - MAP_HEIGHT/2, 2));
          if (!altarSpawned && distFromCenter > 20 && tile === TileType.GRASS && Math.random() > 0.995) {
               detailRow.push({
                   type: DecorationType.BOSS_ALTAR,
                   x: TILE_SIZE/2,
                   y: TILE_SIZE/2,
                   scale: 1.0,
                   active: true
               });
               altarSpawned = true;
          }
          else if ((tile === TileType.GRASS || tile === TileType.SAND) && Math.random() > 0.85) {
               let type = DecorationType.GRASS_TUFT;
               if (tile === TileType.GRASS) {
                   const r = Math.random();
                   if (r > 0.9) type = DecorationType.FLOWER_RED;
                   else if (r > 0.8) type = DecorationType.FLOWER_YELLOW;
                   else if (r > 0.6) type = DecorationType.PEBBLE;
                   else type = DecorationType.GRASS_TUFT;
               } else if (tile === TileType.SAND) {
                   type = Math.random() > 0.5 ? DecorationType.PEBBLE : DecorationType.ROCK;
               }
               detailRow.push({
                   type,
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
        const fallbackX = 15;
        const fallbackY = 15;
        if (groundDetails[fallbackY] && groundDetails[fallbackY][fallbackX]) {
             groundDetails[fallbackY][fallbackX] = {
                   type: DecorationType.BOSS_ALTAR,
                   x: TILE_SIZE/2,
                   y: TILE_SIZE/2,
                   scale: 1.0,
                   active: true
             };
             map[fallbackY][fallbackX] = TileType.GRASS;
        }
    }

    // Object Generation
    for (let y = 0; y < MAP_HEIGHT; y++) {
        for (let x = 0; x < MAP_WIDTH; x++) {
            const tile = map[y][x];
            const hasAltar = groundDetails[y][x].type === DecorationType.BOSS_ALTAR;
            
            if (hasAltar) continue;

            // Tree Logic
            if (tile === TileType.GRASS) {
                const treeNoise = Math.sin(x * 0.5) * Math.cos(y * 0.5);
                if (treeNoise > 0.65 && Math.random() > 0.4) {
                     trees.push({
                        id: `tree-${x}-${y}`,
                        type: 'tree',
                        pos: { x: x * TILE_SIZE + TILE_SIZE/2, y: y * TILE_SIZE + TILE_SIZE/2 },
                        velocity: { x: 0, y: 0 },
                        radius: 20, 
                        color: '', 
                        hp: 999, maxHp: 999,
                        scale: 0.8 + Math.random() * 0.4
                    });
                }
            }
            // Puddle Logic
            if (weather === WeatherType.RAIN && tile === TileType.GRASS && Math.random() > 0.98) {
                puddles.push({
                    x: x * TILE_SIZE + Math.random() * TILE_SIZE,
                    y: y * TILE_SIZE + Math.random() * TILE_SIZE,
                    w: 20 + Math.random() * 25,
                    h: 15 + Math.random() * 15
                });
            }
            
            // Shrine & Prop Logic (Rogue Only)
            if ((tile === TileType.GRASS || tile === TileType.SAND) && Math.random() > 0.985) {
                const px = x * TILE_SIZE + TILE_SIZE/2;
                const py = y * TILE_SIZE + TILE_SIZE/2;
                const hasTree = trees.some(t => Math.hypot(t.pos.x - px, t.pos.y - py) < 40);
                
                if (!hasTree) {
                    const r = Math.random();
                    if (r < 0.10) {
                        let sType = ShrineType.GAMBLE;
                        let color = '#a855f7';
                        if (Math.random() < 0.33) { sType = ShrineType.BLOOD; color = '#ef4444'; }
                        else if (Math.random() < 0.66) { sType = ShrineType.HEAL; color = '#22c55e'; }

                        shrines.push({
                            id: `shrine-${x}-${y}`,
                            type: 'shrine',
                            shrineType: sType,
                            pos: { x: px, y: py },
                            velocity: {x:0,y:0},
                            radius: 25,
                            color: color,
                            hp: 1, maxHp: 1,
                            shrineUsed: false
                        });
                    } 
                    else if (r < 0.25) {
                        props.push({
                            id: `barrel-${x}-${y}`,
                            type: 'prop',
                            propType: PropType.BARREL,
                            pos: { x: px, y: py },
                            velocity: {x:0, y:0},
                            radius: 18,
                            color: '#ef4444',
                            hp: 1, maxHp: 1,
                            propActive: true
                        });
                    }
                    else if (r < 0.30) {
                        props.push({
                            id: `chest-${x}-${y}`,
                            type: 'prop',
                            propType: PropType.CHEST,
                            pos: { x: px, y: py },
                            velocity: {x:0, y:0},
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

    // Clear Center for spawn
    const cx = Math.floor(MAP_WIDTH / 2);
    const cy = Math.floor(MAP_HEIGHT / 2);
    for(let y = cy - 4; y <= cy + 4; y++) {
        for(let x = cx - 4; x <= cx + 4; x++) {
            map[y][x] = TileType.GRASS;
            const idx = trees.findIndex(t => Math.floor(t.pos.x/TILE_SIZE) === x && Math.floor(t.pos.y/TILE_SIZE) === y);
            if(idx !== -1) trees.splice(idx, 1);
            const sIdx = shrines.findIndex(t => Math.floor(t.pos.x/TILE_SIZE) === x && Math.floor(t.pos.y/TILE_SIZE) === y);
            if(sIdx !== -1) shrines.splice(sIdx, 1);
            const pIdx = props.findIndex(t => Math.floor(t.pos.x/TILE_SIZE) === x && Math.floor(t.pos.y/TILE_SIZE) === y);
            if(pIdx !== -1) props.splice(pIdx, 1);
            if (groundDetails[y] && groundDetails[y][x]) groundDetails[y][x] = { type: DecorationType.PEBBLE, x: -1, y: -1, scale: 0 };
        }
    }

    // Boats (Rogue specific generation)
    const landTiles = [TileType.GRASS, TileType.SAND];
    for (let y = 1; y < MAP_HEIGHT - 1; y++) {
        for (let x = 1; x < MAP_WIDTH - 1; x++) {
            if (map[y][x] === TileType.WATER) {
                const neighbors = [
                    { nx: x, ny: y - 1 }, { nx: x, ny: y + 1 }, { nx: x - 1, ny: y }, { nx: x + 1, ny: y }
                ];
                for (const n of neighbors) {
                    const neighborTile = map[n.ny][n.nx];
                    if (landTiles.includes(neighborTile)) {
                        if (Math.random() < 0.015) {
                            boats.push({
                                id: `boat_${x}_${y}`, type: 'boat',
                                pos: { x: x * TILE_SIZE + TILE_SIZE/2, y: y * TILE_SIZE + TILE_SIZE/2 },
                                velocity: {x:0, y:0}, radius: 30, color: '#8b4513', hp: 999, maxHp: 999,
                                rotation: Math.random() * Math.PI * 2
                            });
                            groundDetails[n.ny][n.nx] = { type: DecorationType.DOCK, x: TILE_SIZE/2, y: TILE_SIZE/2, scale: 1.0 };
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
            pos: { x: (cx+5) * TILE_SIZE, y: cy * TILE_SIZE },
            velocity: {x:0, y:0}, radius: 30, color: '#8b4513', hp: 999, maxHp: 999, rotation: 0
        });
    }

    return { map, seeds, trees, puddles, groundDetails, boats, shrines, props };
};
