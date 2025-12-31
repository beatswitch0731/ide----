/**
 * Tile Renderer - 地形渲染模块
 * 
 * 职责: 渲染各种地形（草地、雪地、水面、沼泽等）及其细节
 */

import { TILE_SIZE } from '@/constants';
import { TileType, WeatherType, Decoration, DecorationType, MapType } from '@/types';
import { drawMountain as _drawMountain, drawCliff as _drawCliff } from './MountainRenderer';
import { drawBossAltar as _drawBossAltar, renderReceptionAltar as _renderReceptionAltar, renderAscensionAltar as _renderAscensionAltar } from '../props/AltarRenderer';
import { drawStoneFloor } from '../props/BuildingRenderer';
import { drawDock } from '../props/DockRenderer';

export const drawTileDetail = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    tile: TileType,
    seed: number,
    decoration: Decoration | undefined,
    palette: any,
    time: number,
    puddles: { x: number, y: number, w: number, h: number }[],
    weather: WeatherType,
    renderBase: boolean = true,
    neighbors?: { n: boolean, s: boolean, e: boolean, w: boolean, ne: boolean, nw: boolean, se: boolean, sw: boolean },
    assets?: { tree1: HTMLImageElement, bush1: HTMLImageElement, greenBush?: HTMLImageElement },
    renderDecor: boolean = true,
    northMountainSeed?: number
) => {
    ctx.save();
    const px = x * TILE_SIZE; const py = y * TILE_SIZE;
    const cx = px + TILE_SIZE / 2;
    const cy = py + TILE_SIZE / 2;

    if (renderBase || renderDecor) {
        if (tile === TileType.WATER && renderBase) {
            // ============================================
            // SEAMLESS EAST SEA STYLE WATER (Fixed v4.0)
            // Uses WORLD coordinates for seamless waves
            // ============================================
            const t = time * 0.02;

            // 1. Deep Sea Gradient (Base) - Weather Responsive
            const gradient = ctx.createLinearGradient(px, py, px + TILE_SIZE, py);
            if (weather === WeatherType.NEON_NIGHT || weather === WeatherType.BLOOD_MOON) {
                gradient.addColorStop(0, '#0c4a6e');
                gradient.addColorStop(1, '#082f49');
            } else {
                gradient.addColorStop(0, '#0ea5e9');
                gradient.addColorStop(1, '#0284c7');
            }
            ctx.fillStyle = gradient;
            ctx.fillRect(px, py, TILE_SIZE + 1, TILE_SIZE + 1);

            // 2. Caustics / Wave Pattern (Subtle Underlay) - WORLD COORDS
            ctx.globalCompositeOperation = 'overlay';
            ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
            // Use world Y coordinate for horizontal stripes that span all tiles
            for (let worldY = 0; worldY < TILE_SIZE * 100; worldY += 40) {
                const stripeWorldY = (worldY + t * 20) % (TILE_SIZE * 100);
                // Only draw if this stripe passes through this tile
                if (stripeWorldY >= py && stripeWorldY < py + TILE_SIZE + 20) {
                    ctx.fillRect(px, stripeWorldY, TILE_SIZE + 1, 18);
                }
            }
            ctx.globalCompositeOperation = 'source-over';

            // 3. Rolling Waves (Sine Lines) - WORLD COORDS, NO CLIP
            // Wave lines are calculated in WORLD space, drawn across all tiles seamlessly
            const waveSpacing = 40; // pixels between wave lines (world coords)
            const numWaves = 6;

            ctx.lineWidth = 2;
            ctx.lineCap = 'round';

            for (let i = 0; i < numWaves; i++) {
                // World X position of this wave (scrolling horizontally with time)
                const waveBaseX = (i * waveSpacing + t * 15) % (waveSpacing * numWaves);

                // Calculate if this wave passes through THIS tile
                // The wave is a vertical sine-wiggling line
                for (let offsetX = waveBaseX - waveSpacing * numWaves; offsetX < TILE_SIZE * 100; offsetX += waveSpacing * numWaves) {
                    const waveWorldX = offsetX;

                    // Check if any part of this wave line is within this tile's X range
                    // Wave wiggles +-10px, so check with margin
                    if (waveWorldX + 15 >= px && waveWorldX - 15 < px + TILE_SIZE) {
                        ctx.beginPath();
                        // Draw vertical wave line segment that passes through this tile
                        for (let wy = py; wy <= py + TILE_SIZE; wy += 6) {
                            const worldY = wy; // Already in world coords
                            const wiggle = Math.sin(worldY * 0.08 + t + i * 0.5) * 8;
                            const drawX = waveWorldX + wiggle;

                            if (wy === py) ctx.moveTo(drawX, wy);
                            else ctx.lineTo(drawX, wy);
                        }
                        const alpha = 0.12 - (i / numWaves) * 0.08;
                        ctx.strokeStyle = `rgba(255, 255, 255, ${Math.max(0.02, alpha)})`;
                        ctx.stroke();
                    }
                }
            }

            // 4. Shoreline Foam (Auto-tiling) - Wavy edge, not just rectangles
            if (neighbors) {
                const foamW = 5 + Math.abs(Math.sin(t * 0.5)) * 3;
                ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';

                if (!neighbors.n) {
                    ctx.beginPath();
                    ctx.moveTo(px, py);
                    for (let fx = 0; fx <= TILE_SIZE; fx += 4) {
                        const fy = Math.sin((px + fx) * 0.15 + t * 2) * 2 + Math.sin((px + fx) * 0.08 + t) * 1.5;
                        ctx.lineTo(px + fx, py + foamW + fy);
                    }
                    ctx.lineTo(px + TILE_SIZE, py);
                    ctx.closePath();
                    ctx.fill();
                }
                if (!neighbors.s) {
                    ctx.beginPath();
                    ctx.moveTo(px, py + TILE_SIZE);
                    for (let fx = 0; fx <= TILE_SIZE; fx += 4) {
                        const fy = Math.sin((px + fx) * 0.15 + t * 2) * 2;
                        ctx.lineTo(px + fx, py + TILE_SIZE - foamW + fy);
                    }
                    ctx.lineTo(px + TILE_SIZE, py + TILE_SIZE);
                    ctx.closePath();
                    ctx.fill();
                }
                if (!neighbors.w) {
                    ctx.beginPath();
                    ctx.moveTo(px, py);
                    for (let fy = 0; fy <= TILE_SIZE; fy += 4) {
                        const fx = Math.sin((py + fy) * 0.15 + t * 2) * 2;
                        ctx.lineTo(px + foamW + fx, py + fy);
                    }
                    ctx.lineTo(px, py + TILE_SIZE);
                    ctx.closePath();
                    ctx.fill();
                }
                if (!neighbors.e) {
                    ctx.beginPath();
                    ctx.moveTo(px + TILE_SIZE, py);
                    for (let fy = 0; fy <= TILE_SIZE; fy += 4) {
                        const fx = Math.sin((py + fy) * 0.15 + t * 2) * 2;
                        ctx.lineTo(px + TILE_SIZE - foamW + fx, py + fy);
                    }
                    ctx.lineTo(px + TILE_SIZE, py + TILE_SIZE);
                    ctx.closePath();
                    ctx.fill();
                }
            }

            // 5. Sparkles (Sun Reflection) - Occasional glints
            if (weather === WeatherType.SUNNY) {
                const sparkleChance = (seed * 1000 + Math.floor(t * 0.5) * 100) % 100;
                if (sparkleChance > 88) {
                    const life = (t * 2 + seed * 10) % Math.PI;
                    const alpha = Math.sin(life);
                    if (alpha > 0) {
                        ctx.fillStyle = '#ffffff';
                        ctx.globalAlpha = alpha * 0.7;
                        const sx = px + 5 + (sparkleChance % (TILE_SIZE - 10));
                        const sy = py + 5 + (Math.floor(sparkleChance / 10) % (TILE_SIZE - 10));
                        ctx.fillRect(sx - 2, sy, 4, 1);
                        ctx.fillRect(sx, sy - 2, 1, 4);
                        ctx.globalAlpha = 1.0;
                    }
                }
            }

            // 6. Night Reflection (Moon)
            if (weather === WeatherType.NEON_NIGHT || weather === WeatherType.BLOOD_MOON) {
                ctx.globalCompositeOperation = 'screen';
                const moonColor = weather === WeatherType.BLOOD_MOON ? 'rgba(239, 68, 68, 0.04)' : 'rgba(100, 116, 139, 0.04)';
                ctx.fillStyle = moonColor;
                ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
                ctx.globalCompositeOperation = 'source-over';
            }
        } else if (tile === TileType.SWAMP && renderBase) {
            // ============================================
            // MURKY SWAMP WATER (Performance Optimized)
            // Simple but effective toxic swamp look
            // ============================================

            // 1. Solid Dark Murky Base (No gradient for performance)
            ctx.fillStyle = '#1a2615'; // Dark swamp green
            ctx.fillRect(px, py, TILE_SIZE + 1, TILE_SIZE + 1);

            // 2. Static texture variation (seed-based, no animation)
            const variation = (seed * 100) % 3;
            if (variation === 0) {
                ctx.fillStyle = 'rgba(40, 60, 30, 0.3)';
                ctx.fillRect(px + 5, py + 5, 20, 10);
            } else if (variation === 1) {
                ctx.fillStyle = 'rgba(30, 50, 25, 0.3)';
                ctx.fillRect(px + 15, py + 20, 15, 8);
            }

            // 3. Simple animated bubble (only 1 per tile, conditional)
            const t = time * 0.005;
            const bubbleChance = (seed * 1000) % 100;
            if (bubbleChance < 10) { // Only 10% of tiles get bubbles
                const bubblePhase = (t + seed * 5) % (Math.PI * 2);
                const bubbleAlpha = Math.sin(bubblePhase) * 0.5;
                if (bubbleAlpha > 0.1) {
                    const bx = px + 10 + (seed * 17 % 28);
                    const by = py + 10 + (seed * 23 % 28);
                    ctx.globalAlpha = bubbleAlpha;
                    ctx.fillStyle = '#7cb342';
                    ctx.beginPath();
                    ctx.arc(bx, by, 3, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.globalAlpha = 1;
                }
            }

        } else if (tile === TileType.MOUNTAIN && renderBase) {
            // Base ground for mountain (Grass underneath)
            ctx.fillStyle = palette.GRASS_DARK || '#14532d';
            ctx.fillRect(px, py, TILE_SIZE + 1, TILE_SIZE + 1); // Fill gaps
            _drawMountain(ctx, px, py, seed, palette, neighbors);
        } else if (tile === TileType.GRASS || tile === TileType.SNOW || tile === TileType.SAND) {
            let baseColor = (tile === TileType.GRASS) ? (palette.GRASS_BASE || '#166534') : (tile === TileType.SNOW ? (palette.SNOW_BASE || '#f1f5f9') : (palette.SAND_BASE || '#d6d3d1'));

            // Simple rectangular fill (no circle blending to avoid fish-scale artifacts)
            if (renderBase) {
                ctx.fillStyle = baseColor;
                ctx.fillRect(px, py, TILE_SIZE + 1, TILE_SIZE + 1);

                // Draw Cliff from North Mountain if present (Overdraws ground)
                if (northMountainSeed !== undefined) {
                    _drawCliff(ctx, px, py, northMountainSeed);
                }
            }

            // Texture/Details
            if (tile === TileType.GRASS && renderBase) {
                // Pixel Noise (Subtle)
                ctx.fillStyle = 'rgba(0,0,0,0.05)';
                const density = Math.floor((seed * 100) % 3);
                for (let i = 0; i < density; i++) {
                    const lx = ((seed * 13 + i * 7) % 1) * 20 - 10;
                    const ly = ((seed * 23 + i * 5) % 1) * 20 - 10;
                    ctx.fillRect(cx + lx, cy + ly, 2, 2);
                }

                // Wind Waves removed based on feedback

            }

            if (puddles && renderBase) {
                puddles.forEach(p => {
                    const pdx = p.x - px; const pdy = p.y - py;
                    if (pdx > -p.w && pdx < TILE_SIZE && pdy > -p.h && pdy < TILE_SIZE) {
                        ctx.fillStyle = 'rgba(56, 189, 248, 0.4)';
                        ctx.beginPath(); ctx.ellipse(Math.max(0, Math.min(TILE_SIZE, pdx + p.w / 2)) + px, Math.max(0, Math.min(TILE_SIZE, pdy + p.h / 2)) + py, p.w / 2, p.h / 2, 0, 0, Math.PI * 2); ctx.fill();
                    }
                });
            }

            if (decoration && decoration.type && renderDecor) {
                const dx = px + decoration.x; const dy = py + decoration.y;
                if (decoration.type === DecorationType.BOSS_ALTAR) {
                    _drawBossAltar(ctx, dx, dy, time, !!decoration.active, false);
                } else if (decoration.type === DecorationType.RECEPTION_ALTAR) {
                    _renderReceptionAltar({ ctx, time, camera: { x: 0, y: 0 }, zoom: 1 }, { ...decoration, subtype: 'RECEPTION_ALTAR', pos: { x: dx, y: dy }, velocity: { x: 0, y: 0 }, radius: 40, color: '', hp: 1, maxHp: 1, propActive: true } as any);
                } else if (decoration.type === DecorationType.ASCENSION_ALTAR) {
                    _renderAscensionAltar({ ctx, time, camera: { x: 0, y: 0 }, zoom: 1 }, { ...decoration, subtype: 'ASCENSION_ALTAR', pos: { x: dx, y: dy }, velocity: { x: 0, y: 0 }, radius: 40, color: '', hp: 1, maxHp: 1, propActive: true } as any);
                } else if (decoration.type === DecorationType.DOCK) {
                    drawDock(ctx, dx, dy);
                } else if (decoration.type === DecorationType.GRASS_TUFT) {
                    // ==========================================
                    // CINEMATIC GRASS v2.0 (User Request)
                    // Dual-color blades + wind animation
                    // ==========================================
                    const sway = Math.sin(time * 0.003 + x * 0.5 + y * 0.3) * 3; // Wind
                    const scale = decoration.scale || 1;

                    // Ground shadow
                    ctx.fillStyle = 'rgba(0,0,0,0.15)';
                    ctx.beginPath(); ctx.ellipse(dx, dy + 2, 4 * scale, 1.5 * scale, 0, 0, Math.PI * 2); ctx.fill();

                    // Draw 3 blades with dual-color shading
                    const blades = [
                        { ox: -2, h: 10, sOff: 0 },
                        { ox: 0, h: 12, sOff: 0.5 },
                        { ox: 2.5, h: 9, sOff: 1 }
                    ];
                    blades.forEach(b => {
                        const bSway = sway + Math.sin(time * 0.005 + b.sOff) * 1.5;
                        // Shadow blade (dark green)
                        ctx.fillStyle = '#1e4620';
                        ctx.beginPath();
                        ctx.moveTo(dx + b.ox, dy);
                        ctx.quadraticCurveTo(dx + b.ox - 1 + bSway, dy - b.h * 0.5, dx + b.ox + bSway, dy - b.h * scale);
                        ctx.lineTo(dx + b.ox + 1.5, dy);
                        ctx.fill();
                        // Highlight blade (lime green, offset)
                        ctx.fillStyle = '#65a30d';
                        ctx.beginPath();
                        ctx.moveTo(dx + b.ox + 0.5, dy);
                        ctx.quadraticCurveTo(dx + b.ox + bSway, dy - b.h * 0.6, dx + b.ox + 0.5 + bSway, dy - b.h * scale * 0.9);
                        ctx.lineTo(dx + b.ox + 1, dy);
                        ctx.fill();
                    });
                } else if (decoration.type === DecorationType.BERRY_BUSH || decoration.type === DecorationType.ROSE_BUSH) {
                    // ==========================================
                    // SPRITE BUSH (Using Brush2a.png)
                    // ==========================================
                    if (assets && assets.bush1 && assets.bush1.complete && assets.bush1.naturalWidth > 0) {
                        const bushSeed = seed + x * 13 + y * 29;
                        const scale = (decoration.scale || 1) * (0.85 + (bushSeed % 30) * 0.01);
                        const flip = (bushSeed % 2 === 0) ? 1 : -1;
                        // Slower wind (0.5 -> 0.25), simple sway
                        const wind = Math.sin(time * 0.05 + px * 0.01) * 0.1;

                        ctx.save();
                        ctx.translate(dx, dy);
                        ctx.scale(flip * scale, scale);
                        // Skew instead of Rotate for less "arc" movement
                        ctx.transform(1, 0, wind * flip, 1, 0, 0);

                        // Shadow (draw before skew or separate? Draw relative to bush)
                        ctx.fillStyle = 'rgba(0,0,0,0.2)';
                        ctx.beginPath(); ctx.ellipse(0, 5, 12, 5, 0, 0, Math.PI * 2); ctx.fill();

                        // Image (Brush2a.png) - Increased size to 1.5x (48 -> 72)
                        const size = 72;
                        ctx.drawImage(assets.bush1, -size / 2, -size + 15, size, size);

                        // Rose decorations (add details on top of sprite)
                        if (decoration.type === DecorationType.ROSE_BUSH) {
                            ctx.fillStyle = '#e11d48';
                            ctx.shadowColor = '#881337'; ctx.shadowBlur = 4;
                            if (bushSeed % 3 !== 0) { ctx.beginPath(); ctx.arc(-10, -20, 3, 0, Math.PI * 2); ctx.fill(); }
                            ctx.beginPath(); ctx.arc(8, -15, 3.5, 0, Math.PI * 2); ctx.fill();
                            ctx.shadowBlur = 0;
                        }

                        ctx.restore();
                    } else {
                        // Fallback (Simple Green Circle)
                        ctx.fillStyle = '#166534';
                        ctx.beginPath(); ctx.arc(dx, dy - 5, 10, 0, Math.PI * 2); ctx.fill();
                    }
                } else if (decoration.type === DecorationType.GREEN_BUSH) {
                    // ==========================================
                    // NEW: CUSTOM GREEN BUSH (Using 树丛.png)
                    // ==========================================
                    if (assets && assets.greenBush && assets.greenBush.complete && assets.greenBush.naturalWidth > 0) {
                        const bushSeed = seed + x * 13 + y * 29;
                        const scale = (decoration.scale || 1) * (1.0 + (bushSeed % 30) * 0.01);
                        const flip = (bushSeed % 2 === 0) ? 1 : -1;
                        const wind = Math.sin(time * 0.05 + px * 0.01) * 0.08;

                        ctx.save();
                        ctx.translate(dx, dy);
                        ctx.scale(flip * scale, scale);
                        ctx.transform(1, 0, wind * flip, 1, 0, 0);

                        // Shadow
                        ctx.fillStyle = 'rgba(0,0,0,0.2)';
                        ctx.beginPath(); ctx.ellipse(0, 5, 14, 6, 0, 0, Math.PI * 2); ctx.fill();

                        // Image - Increased size (52 -> 78)
                        const size = 78;
                        // Use crisp edges for the new bush as well
                        ctx.imageSmoothingEnabled = false;
                        ctx.drawImage(assets.greenBush, -size / 2, -size + 18, size, size);

                        ctx.restore();
                    } else {
                        // Fallback
                        ctx.fillStyle = '#15803d';
                        ctx.beginPath(); ctx.arc(dx, dy - 5, 12, 0, Math.PI * 2); ctx.fill();
                    }
                } else if (decoration.type === DecorationType.ROCK) {
                    // ==========================================
                    // ROCK with Faceted Lighting
                    // ==========================================
                    const scale = decoration.scale || 1;
                    // Shadow
                    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(dx, dy + 3, 8 * scale, 3 * scale, 0, 0, Math.PI * 2); ctx.fill();
                    // Main body (dark)
                    ctx.fillStyle = '#57534e';
                    ctx.beginPath();
                    ctx.moveTo(dx - 6 * scale, dy);
                    ctx.lineTo(dx - 4 * scale, dy - 5 * scale);
                    ctx.lineTo(dx + 2 * scale, dy - 6 * scale);
                    ctx.lineTo(dx + 7 * scale, dy - 2 * scale);
                    ctx.lineTo(dx + 5 * scale, dy + 2 * scale);
                    ctx.closePath(); ctx.fill();
                    // Highlight facet
                    ctx.fillStyle = '#a8a29e';
                    ctx.beginPath();
                    ctx.moveTo(dx - 4 * scale, dy - 5 * scale);
                    ctx.lineTo(dx + 2 * scale, dy - 6 * scale);
                    ctx.lineTo(dx, dy - 2 * scale);
                    ctx.closePath(); ctx.fill();
                } else if (decoration.type === DecorationType.FLOWER_RED || decoration.type === DecorationType.FLOWER_YELLOW) {
                    // Flower with shadow
                    const scale = decoration.scale || 1;
                    ctx.fillStyle = 'rgba(0,0,0,0.2)';
                    ctx.beginPath(); ctx.ellipse(dx, dy + 2, 4 * scale, 2 * scale, 0, 0, Math.PI * 2); ctx.fill();
                    // Stem
                    ctx.fillStyle = '#166534';
                    ctx.fillRect(dx - 1, dy - 4, 2, 6);
                    // Flower head
                    ctx.fillStyle = decoration.type === DecorationType.FLOWER_RED ? '#ef4444' : '#facc15';
                    ctx.beginPath(); ctx.arc(dx, dy - 5, 4 * scale, 0, Math.PI * 2); ctx.fill();
                    // Center
                    ctx.fillStyle = decoration.type === DecorationType.FLOWER_RED ? '#fcd34d' : '#fef3c7';
                    ctx.beginPath(); ctx.arc(dx, dy - 5, 1.5 * scale, 0, Math.PI * 2); ctx.fill();
                } else if (decoration.type === DecorationType.PEBBLE) {
                    // Small pebble
                    ctx.fillStyle = 'rgba(0,0,0,0.15)';
                    ctx.beginPath(); ctx.ellipse(dx, dy + 1, 4 * (decoration.scale ?? 1), 2 * (decoration.scale ?? 1), 0, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = '#78716c';
                    ctx.beginPath(); ctx.arc(dx, dy, 3 * (decoration.scale ?? 1), 0, Math.PI * 2); ctx.fill();
                }
            }
            if (weather === WeatherType.RAIN && renderBase) { for (const p of puddles) { if (p.x >= px && p.x < px + TILE_SIZE && p.y >= py && p.y < py + TILE_SIZE) { ctx.fillStyle = palette.WATER; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.w / 2, p.h / 2, 0, 0, Math.PI * 2); ctx.fill(); } } }
        } else if (tile === TileType.ICE && renderBase) {
            ctx.fillStyle = '#bae6fd';
            ctx.fillRect(px, py, TILE_SIZE + 1, TILE_SIZE + 1);
            if (seed > 0.4) {
                ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1;
                ctx.beginPath(); ctx.moveTo(px + 5, py + 5); ctx.lineTo(px + 15, py + 15); ctx.stroke();
            }
        }
        else if (tile === TileType.DIRT_PATH && renderBase) {
            ctx.fillStyle = '#57534e';
            ctx.fillRect(px, py, TILE_SIZE + 1, TILE_SIZE + 1);
            if (Math.random() > 0.8) { ctx.fillStyle = '#78716c'; ctx.fillRect(px + Math.random() * 40, py + Math.random() * 40, 4, 4); }
        }
        else if (tile === TileType.STONE_FLOOR && renderBase) {
            drawStoneFloor(ctx, x, y, seed);
        }
        else if (tile === TileType.WOOD_FLOOR && renderBase) {
            ctx.fillStyle = '#451a03';
            ctx.fillRect(px, py, TILE_SIZE + 1, TILE_SIZE + 1);
            ctx.fillStyle = '#78350f';
            ctx.fillRect(px + 4, py, 10, TILE_SIZE);
            ctx.fillRect(px + 18, py, 10, TILE_SIZE);
            ctx.fillRect(px + 32, py, 10, TILE_SIZE);
            ctx.fillStyle = '#171717';
            ctx.fillRect(px + 8, py + 4, 2, 2); ctx.fillRect(px + 8, py + 40, 2, 2);
        }
    } else if (false) {
        if (tile === TileType.GRASS || tile === TileType.SNOW || tile === TileType.SAND) {
            if (decoration && decoration.type) {
                const dx = px + decoration.x; const dy = py + decoration.y;
                if (decoration.type === DecorationType.BOSS_ALTAR) {
                    _drawBossAltar(ctx, dx, dy, time, !!decoration.active, false);
                }
                else if (decoration.type === DecorationType.DOCK) {
                    drawDock(ctx, dx, dy);
                }
                else if (decoration.type === DecorationType.GRASS_TUFT) {
                    ctx.fillStyle = palette.GRASS_SHADOW; ctx.fillRect(dx, dy, 4, 3); ctx.fillStyle = palette.GRASS_LIGHT; ctx.fillRect(dx + 1, dy - 2, 2, 4);
                }
                else if (decoration.type === DecorationType.FLOWER_RED || decoration.type === DecorationType.FLOWER_YELLOW) { ctx.fillStyle = palette.GRASS_LIGHT; ctx.fillRect(dx, dy, 2, 4); ctx.fillStyle = decoration.type === DecorationType.FLOWER_RED ? '#ef4444' : '#facc15'; ctx.beginPath(); ctx.arc(dx + 1, dy, 2.5 * decoration.scale, 0, Math.PI * 2); ctx.fill(); }
                else if (decoration.type === DecorationType.PEBBLE) { ctx.fillStyle = palette.PEBBLE || '#78716c'; ctx.beginPath(); ctx.arc(dx, dy, 3 * decoration.scale, 0, Math.PI * 2); ctx.fill(); }
                else if (decoration.type === DecorationType.ROCK) { ctx.fillStyle = palette.PEBBLE || '#78716c'; ctx.beginPath(); ctx.arc(dx, dy, 6 * decoration.scale, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = palette.DIRT_LIGHT; ctx.beginPath(); ctx.arc(dx - 2, dy - 2, 3 * decoration.scale, 0, Math.PI * 2); ctx.fill(); }
            }
        }
    }
    ctx.restore();
};
