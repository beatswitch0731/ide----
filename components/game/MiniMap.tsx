
import React, { useEffect, useRef } from 'react';
import { TileType, Entity, MapType, WeatherType, PropType, DecorationType } from '../../types';
import { TILE_SIZE, MAP_PALETTES } from '../../constants';

interface MiniMapProps {
    isVisible: boolean;
    map: TileType[][];
    playerPos: { x: number; y: number };
    bossEntities: Entity[];
    decorations: Entity[];
    props: Entity[]; // [NEW] Added props to render altars
    items: Entity[]; // [NEW] Added items
    mapType: MapType;
    weather: WeatherType;
    onClose: () => void;
}

const MiniMap: React.FC<MiniMapProps> = ({ isVisible, map, playerPos, bossEntities, decorations, props, items, mapType, weather, onClose }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        if (!isVisible || !canvasRef.current || !map || map.length === 0) return;

        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Disable smoothing for pixel-art look
        ctx.imageSmoothingEnabled = false;

        const mapWidth = map[0].length;
        const mapHeight = map.length;

        // [NEW] Scale factor: 3 pixels per tile for better icon visibility
        const SCALE = 3;
        const width = mapWidth * SCALE;
        const height = mapHeight * SCALE;

        // Resize canvas to scaled dimensions
        if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
        }

        // 1. Draw Terrain (Scaled)
        // Clear canvas first
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, width, height);

        // Get Palette
        const palette = MAP_PALETTES[mapType]?.[weather] || MAP_PALETTES[MapType.GRASSLAND]?.[WeatherType.SUNNY];

        // Draw Terrain (Scaled fillRect)
        for (let y = 0; y < mapHeight; y++) {
            for (let x = 0; x < mapWidth; x++) {
                const tile = map[y][x];
                let colorHex = palette.DIRT;

                // Simple mapping based on palette keys
                switch (tile) {
                    case TileType.GRASS: colorHex = palette.GRASS; break;
                    case TileType.WATER: colorHex = palette.WATER; break;
                    case TileType.SAND: colorHex = palette.DIRT_LIGHT || '#fbbf24'; break;
                    case TileType.MOUNTAIN: colorHex = palette.MOUNTAIN; break;
                    case TileType.SNOW: colorHex = palette.GRASS_LIGHT; break;
                    case TileType.ICE: colorHex = palette.WATER_DEEP; break;
                    case TileType.DIRT_PATH: colorHex = palette.DIRT_LIGHT || '#a16207'; break;
                    case TileType.STONE_FLOOR: colorHex = '#94a3b8'; break;
                    case TileType.WOOD_FLOOR: colorHex = '#78350f'; break;
                    default: colorHex = palette.DIRT; break;
                }

                ctx.fillStyle = colorHex;
                ctx.fillRect(x * SCALE, y * SCALE, SCALE, SCALE);
            }
        }

        // Draw Trees (Scaled)
        ctx.fillStyle = palette.TREE_DARK || '#14532d';
        decorations.forEach(d => {
            if (d.type === 'tree') {
                const tx = Math.floor(d.pos.x / TILE_SIZE);
                const ty = Math.floor(d.pos.y / TILE_SIZE);
                if (tx >= 0 && tx < mapWidth && ty >= 0 && ty < mapHeight) {
                    ctx.fillRect(tx * SCALE, ty * SCALE, SCALE, SCALE);
                }
            }
        });

        // [NEW] Draw Monster Camps (Lantern Poles marking camps)
        props.forEach(p => {
            if (p.subtype === DecorationType.CAMPFIRE_SAFE) {
                const ax = (p.pos.x / TILE_SIZE) * SCALE;
                const ay = (p.pos.y / TILE_SIZE) * SCALE;

                // Campfire Icon (Bright Orange)
                ctx.shadowColor = '#f97316';
                ctx.shadowBlur = 8;
                ctx.fillStyle = '#f97316';
                ctx.beginPath();
                ctx.arc(ax, ay, 4, 0, Math.PI * 2);
                ctx.fill();
                ctx.shadowBlur = 0;
            }
        });

        // [NEW] Draw Items (Loot)
        if (items) {
            items.forEach(i => {
                const ix = (i.pos.x / TILE_SIZE) * SCALE;
                const iy = (i.pos.y / TILE_SIZE) * SCALE;

                let color = '#facc15'; // Default XP (Yellow)
                let size = 2;

                // Manual check string to avoid import issues if enum is tricky in this file context
                if (i.itemType === 'HEALTH_POTION') color = '#22c55e'; // Green
                else if (i.itemType === 'BUFF_RED') { color = '#ef4444'; size = 4; } // Red Star
                else if (i.itemType === 'BUFF_BLUE') { color = '#3b82f6'; size = 4; } // Blue Star
                else if (i.itemType === 'BUFF_SPEED') { color = '#f59e0b'; size = 4; } // Gold Star
                else if (i.itemType === 'XP_CRYSTAL') {
                    // Check if it's a "Resource Patch" crystal (usually larger value)
                    if ((i as any).value > 20) size = 3;
                }

                ctx.fillStyle = color;
                ctx.beginPath();
                if (size > 3) {
                    // Draw Diamond for Buffs
                    ctx.moveTo(ix, iy - size);
                    ctx.lineTo(ix + size, iy);
                    ctx.lineTo(ix, iy + size);
                    ctx.lineTo(ix - size, iy);
                } else {
                    ctx.arc(ix, iy, size, 0, Math.PI * 2);
                }
                ctx.fill();
            });
        }

        // 2. Draw Vector Overlays (Bosses & Player) - Using SCALE

        // Draw Bosses
        bossEntities.forEach(boss => {
            const bx = (boss.pos.x / TILE_SIZE) * SCALE;
            const by = (boss.pos.y / TILE_SIZE) * SCALE;

            // Draw Skull / Cross
            ctx.shadowColor = 'black';
            ctx.shadowBlur = 4;

            // Icon Background (LARGER)
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.arc(bx, by, 12, 0, Math.PI * 2);
            ctx.fill();

            // Icon Detail (White X)
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(bx - 6, by - 6);
            ctx.lineTo(bx + 6, by + 6);
            ctx.moveTo(bx + 6, by - 6);
            ctx.lineTo(bx - 6, by + 6);
            ctx.stroke();

            ctx.shadowBlur = 0;
        });

        // Draw Player (LARGER)
        const px = (playerPos.x / TILE_SIZE) * SCALE;
        const py = (playerPos.y / TILE_SIZE) * SCALE;

        // Pulse Effect
        const time = Date.now() / 500;
        const playerRadius = 18 + Math.sin(time) * 5;

        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.arc(px, py, 15, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'white';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(px, py, playerRadius, 0, Math.PI * 2);
        ctx.stroke();

        // Draw Level Altars (Enhanced - Larger Pulsing Diamond Icons)
        if (props && props.length > 0) {
            const time = Date.now() * 0.003; // For animation
            const pulse = Math.sin(time) * 0.5 + 1.5; // Pulsing scale 1.0 - 2.0

            props.forEach(p => {
                if (p.subtype === DecorationType.LEVEL_ALTAR) {
                    const ax = (p.pos.x / TILE_SIZE) * SCALE;
                    const ay = (p.pos.y / TILE_SIZE) * SCALE;

                    // Outer Glow Ring (Pulsing) - MUCH LARGER
                    ctx.strokeStyle = 'rgba(34, 211, 238, 0.8)';
                    ctx.lineWidth = 4;
                    ctx.beginPath();
                    ctx.arc(ax, ay, 20 * pulse, 0, Math.PI * 2);
                    ctx.stroke();

                    // Diamond Icon (MUCH LARGER)
                    ctx.shadowColor = '#22d3ee';
                    ctx.shadowBlur = 20;
                    ctx.fillStyle = '#22d3ee'; // Bright Cyan
                    ctx.beginPath();
                    ctx.moveTo(ax, ay - 15);      // Top
                    ctx.lineTo(ax + 12, ay);      // Right
                    ctx.lineTo(ax, ay + 15);      // Bottom
                    ctx.lineTo(ax - 12, ay);      // Left
                    ctx.closePath();
                    ctx.fill();

                    // Inner Highlight
                    ctx.fillStyle = '#ffffff';
                    ctx.beginPath();
                    ctx.moveTo(ax, ay - 8);
                    ctx.lineTo(ax + 6, ay);
                    ctx.lineTo(ax, ay + 8);
                    ctx.lineTo(ax - 6, ay);
                    ctx.closePath();
                    ctx.fill();

                    // Label "升" (Level Up character) - LARGER
                    ctx.font = 'bold 14px sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillStyle = '#22d3ee';
                    ctx.shadowColor = '#000';
                    ctx.shadowBlur = 5;
                    ctx.fillText('升', ax, ay + 30);

                    ctx.shadowBlur = 0;
                }

                // [NEW] Boss Altars - Skull Icon (MUCH LARGER)
                if (p.subtype === DecorationType.BOSS_ALTAR ||
                    p.subtype === DecorationType.TOXIC_REACTOR ||
                    p.subtype === DecorationType.SHOGUN_SHRINE ||
                    p.subtype === DecorationType.HELLFIRE_TOTEM ||
                    p.subtype === DecorationType.GLACIAL_CORE) {
                    const ax = (p.pos.x / TILE_SIZE) * SCALE;
                    const ay = (p.pos.y / TILE_SIZE) * SCALE;

                    // Outer Glow Ring (Pulsing - Red) - MUCH LARGER
                    ctx.strokeStyle = 'rgba(239, 68, 68, 0.8)';
                    ctx.lineWidth = 4;
                    ctx.beginPath();
                    ctx.arc(ax, ay, 20 * pulse, 0, Math.PI * 2);
                    ctx.stroke();

                    // Skull Icon (MUCH LARGER)
                    ctx.shadowColor = '#ef4444';
                    ctx.shadowBlur = 20;

                    // Skull Head (Circle)
                    ctx.fillStyle = '#fafafa';
                    ctx.beginPath();
                    ctx.arc(ax, ay - 4, 12, 0, Math.PI * 2);
                    ctx.fill();

                    // Jaw (Smaller Circle)
                    ctx.beginPath();
                    ctx.arc(ax, ay + 7, 8, 0, Math.PI);
                    ctx.fill();

                    // Eye Sockets
                    ctx.fillStyle = '#ef4444';
                    ctx.beginPath();
                    ctx.arc(ax - 5, ay - 4, 3, 0, Math.PI * 2);
                    ctx.arc(ax + 5, ay - 4, 3, 0, Math.PI * 2);
                    ctx.fill();

                    // Nose (Triangle)
                    ctx.fillStyle = '#000';
                    ctx.beginPath();
                    ctx.moveTo(ax, ay + 2);
                    ctx.lineTo(ax - 2, ay + 5);
                    ctx.lineTo(ax + 2, ay + 5);
                    ctx.closePath();
                    ctx.fill();

                    ctx.shadowBlur = 0;
                }
            });
        }

    }, [isVisible, map, playerPos, bossEntities, decorations, props, mapType, weather]); // Re-run when these change

    if (!isVisible) return null;

    // Use resize observer or fixed size? Fixed size 600px is good.
    // image-rendering: pixelated is key here.
    return (
        <div
            className="fixed inset-0 bg-black/80 flex items-center justify-center z-[1000] backdrop-blur-sm"
            onClick={onClose}
        >
            <div
                className="relative bg-slate-900 border border-slate-700 shadow-2xl flex flex-col items-center p-1"
                onClick={e => e.stopPropagation()}
            >
                <div className="w-full flex justify-between items-center px-2 py-1 bg-slate-800 mb-1">
                    <span className="text-slate-200 text-xs font-bold tracking-widest font-mono">SATELLITE UPLINK</span>
                    <button onClick={onClose} className="text-slate-400 hover:text-white text-xs">ESC</button>
                </div>

                <canvas
                    ref={canvasRef}
                    className="cursor-crosshair bg-black"
                    style={{
                        width: '600px',
                        height: '600px',
                        imageRendering: 'pixelated'
                    }}
                />

                <div className="w-full grid grid-cols-4 gap-4 mt-2 bg-slate-800 p-4">
                    {/* Player */}
                    <div className="flex items-center gap-3">
                        <div className="w-6 h-6 rounded-full bg-emerald-500 border-2 border-white shadow-lg shadow-emerald-500/50"></div>
                        <span className="text-slate-200 font-bold text-sm">玩家</span>
                    </div>
                    {/* Boss (Active) */}
                    <div className="flex items-center gap-3">
                        <div className="w-6 h-6 rounded-full bg-red-600 border-2 border-white shadow-lg shadow-red-500/50 flex items-center justify-center">
                            <span className="text-white font-bold text-xs">×</span>
                        </div>
                        <span className="text-slate-200 font-bold text-sm">BOSS</span>
                    </div>
                    {/* Boss Altar (Skull) */}
                    <div className="flex items-center gap-3">
                        <div className="w-6 h-6 rounded-lg bg-stone-200 border-2 border-red-500 shadow-lg shadow-red-500/50 flex items-center justify-center">
                            <span className="text-lg leading-none">💀</span>
                        </div>
                        <span className="text-slate-200 font-bold text-sm">BOSS祭坛</span>
                    </div>
                    {/* Level Altar (Diamond) */}
                    <div className="flex items-center gap-3">
                        <div className="w-5 h-5 bg-cyan-400 rotate-45 border-2 border-white shadow-lg shadow-cyan-400/50"></div>
                        <span className="text-slate-200 font-bold text-sm">升级祭坛</span>
                    </div>
                    {/* [NEW] Legend Items */}
                    <div className="flex items-center gap-3">
                        <div className="w-5 h-5 rounded-full bg-orange-500 border-2 border-white shadow-lg shadow-orange-500/50 flex items-center justify-center">
                            <span className="text-xs text-white">🔥</span>
                        </div>
                        <span className="text-slate-200 font-bold text-sm">怪物营地</span>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="w-4 h-4 bg-yellow-400 border border-white shadow-lg shadow-yellow-400/50"></div>
                        <span className="text-slate-200 font-bold text-sm">宝藏</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MiniMap;
