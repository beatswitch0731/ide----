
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
    mapType: MapType;
    weather: WeatherType;
    onClose: () => void;
}

const MiniMap: React.FC<MiniMapProps> = ({ isVisible, map, playerPos, bossEntities, decorations, props, mapType, weather, onClose }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        if (!isVisible || !canvasRef.current || !map || map.length === 0) return;

        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Disable smoothing for pixel-art look
        ctx.imageSmoothingEnabled = false;

        const width = map[0].length;
        const height = map.length;

        // Resize canvas to match map dimensions (1 tile = 1 pixel)
        if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
        }

        // 1. Prepare Image Data (Terrain)
        const imgData = ctx.createImageData(width, height);
        const data = imgData.data;

        // Get Palette
        const palette = MAP_PALETTES[mapType]?.[weather] || MAP_PALETTES[MapType.GRASSLAND]?.[WeatherType.SUNNY];

        const hexToRgb = (hex: string) => {
            // Handle shorthand #fff
            if (!hex) return [0, 0, 0];
            if (hex.length === 4) {
                const r = parseInt(hex[1] + hex[1], 16);
                const g = parseInt(hex[2] + hex[2], 16);
                const b = parseInt(hex[3] + hex[3], 16);
                return [r, g, b];
            }
            const bigint = parseInt(hex.replace('#', ''), 16);
            return [(bigint >> 16) & 255, (bigint >> 8) & 255, bigint & 255];
        };

        const colors: Record<string, number[]> = {};
        const getColor = (hex: string) => {
            if (!colors[hex]) colors[hex] = hexToRgb(hex);
            return colors[hex];
        };

        // Draw Terrain Pixels
        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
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

                const [r, g, b] = getColor(colorHex);
                const idx = (y * width + x) * 4;
                data[idx] = r;
                data[idx + 1] = g;
                data[idx + 2] = b;
                data[idx + 3] = 255;
            }
        }

        // Draw Trees Pixels
        const treeColor = getColor(palette.TREE_DARK || '#14532d');
        decorations.forEach(d => {
            if (d.type === 'tree') {
                const tx = Math.floor(d.pos.x / TILE_SIZE);
                const ty = Math.floor(d.pos.y / TILE_SIZE);
                if (tx >= 0 && tx < width && ty >= 0 && ty < height) {
                    const idx = (ty * width + tx) * 4;
                    data[idx] = treeColor[0];
                    data[idx + 1] = treeColor[1];
                    data[idx + 2] = treeColor[2];
                    data[idx + 3] = 255;
                }
            }
        });

        // Push pixels
        ctx.putImageData(imgData, 0, 0);

        // 2. Draw Vector Overlays (Bosses & Player)

        // Draw Bosses
        bossEntities.forEach(boss => {
            const bx = boss.pos.x / TILE_SIZE;
            const by = boss.pos.y / TILE_SIZE;

            // Draw Skull / Cross
            ctx.shadowColor = 'black';
            ctx.shadowBlur = 4;

            // Icon Background
            ctx.fillStyle = '#ef4444';
            ctx.beginPath();
            ctx.arc(bx, by, 3, 0, Math.PI * 2);
            ctx.fill();

            // Icon Detail (White X)
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(bx - 1.5, by - 1.5);
            ctx.lineTo(bx + 1.5, by + 1.5);
            ctx.moveTo(bx + 1.5, by - 1.5);
            ctx.lineTo(bx - 1.5, by + 1.5);
            ctx.stroke();

            ctx.shadowBlur = 0;
        });

        // Draw Player
        const px = playerPos.x / TILE_SIZE;
        const py = playerPos.y / TILE_SIZE;

        // Pulse Effect
        const time = Date.now() / 500;
        const radius = 2 + Math.sin(time) * 0.5;

        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.arc(px, py, 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'white';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.stroke();

        // Draw Level Altars (Enhanced - Larger Pulsing Diamond Icons)
        if (props && props.length > 0) {
            const time = Date.now() * 0.003; // For animation
            const pulse = Math.sin(time) * 0.5 + 1.5; // Pulsing scale 1.0 - 2.0

            props.forEach(p => {
                if (p.subtype === DecorationType.LEVEL_ALTAR) {
                    const ax = p.pos.x / TILE_SIZE;
                    const ay = p.pos.y / TILE_SIZE;

                    // Outer Glow Ring (Pulsing)
                    ctx.strokeStyle = 'rgba(34, 211, 238, 0.4)';
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.arc(ax, ay, 5 * pulse, 0, Math.PI * 2);
                    ctx.stroke();

                    // Diamond Icon (Larger)
                    ctx.shadowColor = '#22d3ee';
                    ctx.shadowBlur = 10;
                    ctx.fillStyle = '#22d3ee'; // Bright Cyan
                    ctx.beginPath();
                    ctx.moveTo(ax, ay - 4);      // Top
                    ctx.lineTo(ax + 3, ay);      // Right
                    ctx.lineTo(ax, ay + 4);      // Bottom
                    ctx.lineTo(ax - 3, ay);      // Left
                    ctx.closePath();
                    ctx.fill();

                    // Inner Highlight
                    ctx.fillStyle = '#ffffff';
                    ctx.beginPath();
                    ctx.moveTo(ax, ay - 2);
                    ctx.lineTo(ax + 1.5, ay);
                    ctx.lineTo(ax, ay + 2);
                    ctx.lineTo(ax - 1.5, ay);
                    ctx.closePath();
                    ctx.fill();

                    // Label "祭" (Altar character)
                    ctx.font = 'bold 4px sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillStyle = '#ffffff';
                    ctx.shadowColor = '#000';
                    ctx.shadowBlur = 2;
                    ctx.fillText('祭', ax, ay + 8);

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

                <div className="w-full grid grid-cols-2 gap-4 mt-1 bg-slate-800 p-2">
                    <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-emerald-500 border border-white"></div>
                        <span className="text-xs text-slate-300 font-mono">OPERATOR</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-red-500 border border-white flex items-center justify-center">
                            <span className="text-[8px] text-white font-bold leading-none">×</span>
                        </div>
                        <span className="text-xs text-slate-300 font-mono">THREAT DETECTED</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MiniMap;
