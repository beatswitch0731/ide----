/**
 * Map Render System - 地图渲染系统
 * 
 * 从 renderSystem.ts 提取的地图相关渲染函数
 * 包含：地形渲染、山脉、悬崖、海洋、树木等
 */

import { TILE_SIZE } from '../../constants';
import {
    Entity, TileType, WeatherType, Decoration, DecorationType,
    MapType, TreeType, Vector2
} from '../../types';

// =====================================================================
// HELPERS
// =====================================================================

/** Helper for drawing rectangles */
export const r = (ctx: CanvasRenderingContext2D, c: string, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
};

/** Isometric Arc - Transforms a circle into a ground-plane ellipse (Y squash 0.5) */
export const isoArc = (ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, startAngle: number = 0, endAngle: number = Math.PI * 2) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.5); // 2.5D Perspective
    ctx.beginPath();
    ctx.arc(0, 0, radius, startAngle, endAngle);
    ctx.restore();
};

export const isoStroke = (ctx: CanvasRenderingContext2D) => {
    ctx.save();
    ctx.scale(1, 0.5);
    ctx.stroke();
    ctx.restore();
};

// =====================================================================
// TREE CACHE & RENDERING
// =====================================================================

const treeCache: Map<string, HTMLCanvasElement> = new Map();

/**
 * Procedural Tree Generation v2.0 (High Fidelity 2.5D)
 */
export const getCachedTree = (palette: any, mapType: MapType, treeType: TreeType = TreeType.OAK): HTMLCanvasElement => {
    const key = `${palette.TREE_LIGHT}-${palette.TREE_DARK}-${palette.TREE_TRUNK}-${mapType}-${treeType}-v4`;
    if (treeCache.has(key)) return treeCache.get(key)!;

    const canvas = document.createElement('canvas');
    const size = 200;
    canvas.width = size; canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const cx = size / 2;
    const cy = size - 30;

    // Palette Selection
    let trunkColor = palette.TREE_TRUNK || '#365314';
    let leafColor = palette.TREE_LIGHT || '#65a30d';
    let leafShadow = palette.TREE_DARK || '#1e293b';
    let leafHighlight = '#a3e635';

    if (treeType === TreeType.GINKGO) {
        trunkColor = '#57534e';
        leafColor = '#fbbf24';
        leafShadow = '#b45309';
        leafHighlight = '#fcd34d';
    }

    // --- Helper: Draw Natural Trunk ---
    const drawNaturalTrunk = (w: number, h: number) => {
        ctx.fillStyle = trunkColor;
        ctx.beginPath();
        const rootSpread = w * 1.5;
        ctx.moveTo(cx - w * 0.4, cy - h);
        ctx.quadraticCurveTo(cx - w * 0.5, cy - h * 0.5, cx - rootSpread, cy + 10);
        ctx.lineTo(cx + rootSpread, cy + 10);
        ctx.quadraticCurveTo(cx + w * 0.5, cy - h * 0.5, cx + w * 0.4, cy - h);
        ctx.closePath(); ctx.fill();

        ctx.strokeStyle = 'rgba(0,0,0,0.2)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(cx - w * 0.3, cy - h * 0.8); ctx.lineTo(cx - w * 0.4, cy + 5); ctx.stroke();
    };

    // --- Helper: Draw Volumetric Foliage Clump ---
    const drawFoliageClump = (x: number, y: number, r: number, color: string, shadow: string, highlight: string) => {
        ctx.save(); ctx.translate(x, y);

        ctx.fillStyle = shadow;
        ctx.beginPath(); ctx.arc(5, 5, r, 0, Math.PI * 2); ctx.fill();

        const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.2, 0, 0, r);
        grad.addColorStop(0, highlight);
        grad.addColorStop(0.4, color);
        grad.addColorStop(1, shadow);
        ctx.fillStyle = grad;

        ctx.beginPath();
        const segments = 8; ctx.moveTo(r, 0);
        for (let i = 0; i <= segments; i++) {
            const angle = (i / segments) * Math.PI * 2;
            const wobble = Math.sin(angle * 5) * (r * 0.05);
            ctx.lineTo(Math.cos(angle) * (r + wobble), Math.sin(angle) * (r + wobble));
        }
        ctx.fill();

        ctx.fillStyle = highlight;
        for (let i = 0; i < 6; i++) {
            const angle = Math.random() * Math.PI * 2;
            const dist = Math.random() * r * 0.7;
            ctx.beginPath(); ctx.arc(Math.cos(angle) * dist, Math.sin(angle) * dist, Math.random() * 2 + 1, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
    };

    // --- RENDER SHADOW ---
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 5, 24, 8, 0, 0, Math.PI * 2); ctx.fill();

    if (treeType === TreeType.PINE) {
        drawNaturalTrunk(10, 80);
        const layers = 6;
        const baseW = 50; const topW = 10; const startY = cy - 20; const endY = cy - 110;
        for (let i = 0; i < layers; i++) {
            const progress = i / layers;
            const layerY = startY - (startY - endY) * progress;
            const layerW = baseW - (baseW - topW) * progress;
            ctx.fillStyle = '#064e3b';
            ctx.beginPath(); ctx.moveTo(cx, layerY - 15); ctx.lineTo(cx + layerW, layerY + 10);
            for (let j = 0; j < 5; j++) ctx.lineTo(cx + layerW - j * (layerW * 0.4), layerY + 15 + (j % 2) * 5);
            ctx.lineTo(cx, layerY + 20); ctx.lineTo(cx - layerW, layerY + 10); ctx.closePath(); ctx.fill();
            ctx.fillStyle = mapType === MapType.ICE_WORLD ? '#f1f5f9' : '#065f46';
            ctx.beginPath(); ctx.moveTo(cx, layerY - 20); ctx.lineTo(cx + layerW - 5, layerY + 5);
            ctx.lineTo(cx + layerW / 2, layerY + 12); ctx.lineTo(cx, layerY + 15);
            ctx.lineTo(cx - layerW / 2, layerY + 12); ctx.lineTo(cx - layerW + 5, layerY + 5); ctx.closePath(); ctx.fill();
        }
    }
    else if (treeType === TreeType.WILLOW) {
        drawNaturalTrunk(10, 50);
        ctx.strokeStyle = leafColor; ctx.lineWidth = 2;
        for (let i = 0; i < 30; i++) {
            ctx.beginPath(); ctx.moveTo(cx + (Math.random() - 0.5) * 20, cy - 50);
            ctx.bezierCurveTo(cx + (Math.random() - 0.5) * 60, cy - 30, cx + (Math.random() - 0.5) * 60, cy + 20, cx + (Math.random() - 0.5) * 10, cy + 30);
            ctx.stroke();
        }
    }
    else {
        // OAK & GINKGO
        drawNaturalTrunk(16, 50);
        const clumps = [
            { x: -40, y: -70, r: 35 }, { x: 40, y: -70, r: 35 }, { x: 0, y: -95, r: 40 },
            { x: -25, y: -50, r: 35 }, { x: 25, y: -50, r: 35 }, { x: 0, y: -65, r: 45 }
        ];
        clumps.forEach(c => drawFoliageClump(cx + c.x, cy + c.y, c.r, leafColor, leafShadow, leafHighlight));

        if (mapType === MapType.ICE_WORLD && treeType !== TreeType.GINKGO) {
            ctx.fillStyle = '#f8fafc';
            clumps.forEach(c => { ctx.beginPath(); ctx.arc(cx + c.x, cy + c.y - c.r * 0.7, c.r * 0.5, Math.PI, 0); ctx.fill(); });
        }
    }

    treeCache.set(key, canvas);
    return canvas;
};

/** Draw Dead Tree (Spooky/Frozen) */
export const drawDeadTree = (ctx: CanvasRenderingContext2D, t: Entity) => {
    ctx.save();
    ctx.translate(t.pos.x, t.pos.y);
    const scale = t.scale || 1.0;
    ctx.scale(scale, scale);

    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath(); ctx.ellipse(0, 5, 12, 4, 0, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#292524';
    ctx.beginPath();
    ctx.moveTo(-4, 0); ctx.lineTo(4, 0); ctx.lineTo(2, -30); ctx.lineTo(-2, -30);
    ctx.fill();

    ctx.lineWidth = 2;
    ctx.strokeStyle = '#292524';
    ctx.lineCap = 'round';

    ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(-10, -25); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(12, -22); ctx.lineTo(14, -28); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -25); ctx.lineTo(-6, -38); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -28); ctx.lineTo(5, -40); ctx.stroke();

    ctx.restore();
};

/** Draw Ice Crystal (Translucent) */
export const drawIceCrystal = (ctx: CanvasRenderingContext2D, t: Entity, time: number) => {
    ctx.save();
    ctx.translate(t.pos.x, t.pos.y);
    const scale = t.scale || 1.0;
    ctx.scale(scale, scale);

    const glow = Math.sin(time * 0.05 + t.pos.x) * 5;

    ctx.fillStyle = 'rgba(6, 182, 212, 0.1)';
    ctx.beginPath(); ctx.ellipse(0, 5, 15, 6, 0, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = 'rgba(165, 243, 252, 0.4)';
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 1;
    ctx.shadowBlur = 10 + glow;
    ctx.shadowColor = '#67e8f9';

    ctx.beginPath();
    ctx.moveTo(0, -40); ctx.lineTo(10, -10); ctx.lineTo(0, 0); ctx.lineTo(-10, -10);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = 'rgba(207, 250, 254, 0.5)';
    ctx.beginPath(); ctx.moveTo(-5, -25); ctx.lineTo(-15, -5); ctx.lineTo(-5, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(5, -30); ctx.lineTo(18, -8); ctx.lineTo(5, 0); ctx.closePath(); ctx.fill(); ctx.stroke();

    ctx.restore();
};

/** Draw Ruin Pillar (Ancient Stone) */
export const drawRuinPillar = (ctx: CanvasRenderingContext2D, t: Entity) => {
    ctx.save();
    ctx.translate(t.pos.x, t.pos.y);
    const scale = t.scale || 1.0;
    ctx.scale(scale, scale);

    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(0, 5, 14, 5, 0, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#57534e';
    ctx.fillRect(-10, -35, 20, 35);

    ctx.fillStyle = '#44403c';
    ctx.fillRect(5, -35, 5, 35);

    ctx.strokeStyle = '#292524';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-5, -30); ctx.lineTo(0, -25); ctx.lineTo(-2, -20); ctx.stroke();

    ctx.fillStyle = '#e5e7eb';
    ctx.beginPath();
    ctx.moveTo(-10, -35); ctx.lineTo(10, -35); ctx.lineTo(10, -30);
    ctx.lineTo(5, -25); ctx.lineTo(0, -30); ctx.lineTo(-5, -28); ctx.lineTo(-10, -30);
    ctx.fill();

    ctx.restore();
};

// =====================================================================
// MOUNTAIN & CLIFF RENDERING
// =====================================================================

/** Continuous Mountain Rendering v3 (Green/Brown Pixel Art) */
export const drawMountain = (
    ctx: CanvasRenderingContext2D,
    x: number, y: number, seed: number, palette: any,
    neighbors?: { n: boolean, s: boolean, e: boolean, w: boolean, ne: boolean, nw: boolean, se: boolean, sw: boolean }
) => {
    const C_GRASS_BASE = '#5D9F45';
    const C_GRASS_LIGHT = '#9CCB5B';

    const px = Math.floor(x);
    const py = Math.floor(y);

    ctx.fillStyle = C_GRASS_BASE;
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);

    const numTufts = 8;
    for (let i = 0; i < numTufts; i++) {
        const tx = (px + (seed * 17 + i * 13) % (TILE_SIZE - 4));
        const ty = (py + (seed * 23 + i * 7) % (TILE_SIZE - 4));

        ctx.fillStyle = C_GRASS_LIGHT;
        ctx.fillRect(tx, ty, 2, 2);
        ctx.fillRect(tx + 2, ty - 1, 1, 2);
    }

    if (neighbors && !neighbors.s) {
        ctx.fillStyle = C_GRASS_LIGHT;
        ctx.fillRect(px, py + TILE_SIZE - 3, TILE_SIZE, 3);

        ctx.fillStyle = '#C2D686';
        ctx.fillRect(px, py + TILE_SIZE - 4, TILE_SIZE, 1);
    }

    if (neighbors) {
        if (!neighbors.w) {
            ctx.fillStyle = 'rgba(0,0,0,0.2)';
            ctx.fillRect(px, py, 4, TILE_SIZE);
        }
        if (!neighbors.e) {
            ctx.fillStyle = 'rgba(0,0,0,0.2)';
            ctx.fillRect(px + TILE_SIZE - 4, py, 4, TILE_SIZE);
        }
    }
};

/** Draw Cliff Face */
export const drawCliff = (ctx: CanvasRenderingContext2D, x: number, y: number, seed: number) => {
    const C_GRASS_BASE = '#5D9F45';
    const C_ROCK_BASE = '#634938';
    const C_ROCK_SHADOW = '#3E2D24';
    const C_ROCK_DARK = '#4E382C';
    const C_ROCK_LIGHT = '#8D6F53';
    const C_ROCK_HIGHLIGHT = '#A68A64';

    const px = Math.floor(x);
    const py = Math.floor(y);
    const cliffHeight = 40;

    ctx.fillStyle = C_ROCK_BASE;
    ctx.fillRect(px, py, TILE_SIZE, cliffHeight);

    const BLOCK_SIZE = 6;
    const cols = TILE_SIZE / BLOCK_SIZE;
    const rows = Math.ceil(cliffHeight / BLOCK_SIZE);

    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            const blockSeed = (seed * 11 + c * 7 + r * 13) % 100;
            const bx = px + c * BLOCK_SIZE;
            const by = py + r * BLOCK_SIZE;

            const h = Math.min(BLOCK_SIZE, (py + cliffHeight) - by);
            if (h <= 0) continue;

            if (blockSeed < 20) {
                ctx.fillStyle = C_ROCK_SHADOW;
                ctx.fillRect(bx, by, BLOCK_SIZE, h);
            } else if (blockSeed > 60) {
                ctx.fillStyle = C_ROCK_LIGHT;
                ctx.fillRect(bx, by, BLOCK_SIZE, h);

                ctx.fillStyle = C_ROCK_HIGHLIGHT;
                ctx.fillRect(bx, by, BLOCK_SIZE, 2);

                ctx.fillStyle = C_ROCK_SHADOW;
                ctx.fillRect(bx + BLOCK_SIZE - 2, by, 2, h);
                ctx.fillRect(bx, by + h - 2, BLOCK_SIZE, 2);
            } else {
                if (blockSeed % 2 === 0) {
                    ctx.fillStyle = C_ROCK_DARK;
                    ctx.fillRect(bx, by, BLOCK_SIZE, h);
                }
            }
        }
    }

    ctx.fillStyle = C_GRASS_BASE;
    const overhangCount = TILE_SIZE / 2;
    for (let i = 0; i < overhangCount; i++) {
        const ox = px + i * 2;
        const len = 3 + ((seed * 7 + i * 3) % 4);
        ctx.fillRect(ox, py, 2, len);

        if ((seed + i) % 10 === 0) {
            ctx.fillRect(ox, py, 2, len + 3);
        }
    }

    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(px, py + cliffHeight - 5, TILE_SIZE, 10);
};

// =====================================================================
// EAST SEA RENDERING
// =====================================================================

/**
 * Renders the East Sea with dynamic shader-like effects.
 * Includes gradients, rolling waves, shoreline foam, and specular highlights.
 */
export const drawEastSea = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, time: number, weather: WeatherType) => {
    ctx.save();

    // 1. Clip Area
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    // 2. Gradient Base
    const gradient = ctx.createLinearGradient(x, y, x, y + h);
    if (weather === WeatherType.NEON_NIGHT || weather === WeatherType.BLOOD_MOON) {
        gradient.addColorStop(0, '#0c4a6e');
        gradient.addColorStop(0.5, '#082f49');
        gradient.addColorStop(1, '#020617');
    } else {
        gradient.addColorStop(0, '#0ea5e9');
        gradient.addColorStop(0.5, '#0284c7');
        gradient.addColorStop(1, '#0c4a6e');
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(x, y, w, h);

    // 3. Caustics / Wave Pattern (Overlay)
    ctx.globalCompositeOperation = 'overlay';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';

    const t = time * 0.05;
    for (let i = y; i < y + h; i += 20) {
        const offset = Math.sin((i - y) * 0.05 + t) * 10;
        ctx.fillRect(x + offset, i, w, 2);
    }

    // 4. Rolling Waves (Vertical Noise Lines) - DYNAMIC COUNT
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.lineWidth = 2;

    const spacing = 60;
    const waveCount = Math.ceil(w / spacing);

    for (let i = 0; i < waveCount; i++) {
        const wx = x + i * spacing + (time * 0.02 * 20) % spacing;

        ctx.beginPath();
        let first = true;
        for (let wy = y; wy <= y + h; wy += 20) {
            const waveX = wx + Math.sin((wy - y) * 0.02 + t + i) * 10;
            if (first) {
                ctx.moveTo(waveX, wy);
                first = false;
            } else {
                ctx.lineTo(waveX, wy);
            }
        }
        ctx.stroke();
    }

    // 5. Shoreline Foam
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    const foamSize = 10 + Math.sin(t * 2) * 5;

    // Left foam
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let fy = y; fy <= y + h; fy += 10) {
        ctx.lineTo(x + foamSize + Math.sin(fy * 0.1 + t) * 5, fy);
    }
    ctx.lineTo(x, y + h);
    ctx.fill();

    // 6. Sparkles (Sunny Only - Cross Shape)
    if (weather === WeatherType.SUNNY) {
        ctx.fillStyle = '#ffffff';
        const sparkleCount = Math.floor((w * h) / 1000);
        for (let i = 0; i < sparkleCount; i++) {
            const seed = i * 123.45;
            const phase = t * 3 + seed;
            if (Math.sin(phase) > 0.95) {
                const rx = (Math.sin(seed) * 0.5 + 0.5) * w;
                const ry = (Math.cos(seed) * 0.5 + 0.5) * h;

                const cx = x + rx;
                const cy = y + ry;
                const size = 4;
                ctx.fillRect(cx - size, cy, size * 2, 1);
                ctx.fillRect(cx, cy - size, 1, size * 2);
            }
        }
    }

    // 7. Moon Reflection (Neon/Blood Moon)
    if (weather === WeatherType.NEON_NIGHT || weather === WeatherType.BLOOD_MOON) {
        ctx.globalCompositeOperation = 'screen';
        const moonColor = weather === WeatherType.BLOOD_MOON ? 'rgba(239, 68, 68, 0.3)' : 'rgba(148, 163, 184, 0.3)';

        const refX = x + w / 2;
        const refW = 60;

        const refGrad = ctx.createLinearGradient(refX - refW, y, refX + refW, y);
        refGrad.addColorStop(0, 'rgba(0,0,0,0)');
        refGrad.addColorStop(0.5, moonColor);
        refGrad.addColorStop(1, 'rgba(0,0,0,0)');

        ctx.fillStyle = refGrad;
        ctx.fillRect(refX - refW, y, refW * 2, h);

        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        for (let ly = y; ly < y + h; ly += 10 + Math.random() * 20) {
            ctx.fillRect(refX - refW, ly, refW * 2, 2 + Math.sin(ly) * 2);
        }
    }

    ctx.restore();
};
