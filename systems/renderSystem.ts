
// Force Recompile 1
// ... existing imports ...
import { TILE_SIZE, INTERNAL_WIDTH, INTERNAL_HEIGHT, SPRITE_PALETTES, MAP_WIDTH, MAP_HEIGHT, IAIDO_CHARGE_FRAMES } from '../constants';
import { Entity, TileType, WeatherType, FloatingText, Decoration, DecorationType, MapType, CharacterClass, ShrineType, BossType, PropType, Vector2, TreeType, BossTriggerState } from '../types';
import { drawElderSprite, drawBlacksmithSprite, drawMerchantSprite, drawGuardSprite, drawDrunkardSprite, drawHealerSprite, drawAssassinSprite, drawScoutEnemySprite, drawCultPriestSprite, drawSwordSaintSprite } from './npcRenderSystem';
import { drawDevilBoy, drawTridentProjectile, drawShriekWave } from './bosses/DevilBoy';
import { drawRottingShogun, drawShogunSlash, drawGhostSpirit } from './bosses/RottingShogun';
import { drawBuilding, drawStoneFloor } from './buildingRenderSystem';

// Helper for drawing rectangles
const r = (ctx: CanvasRenderingContext2D, c: string, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
};

// =====================================================================
// HELPER: Isometric Perspective (2.5D)
// Transforms a circle into a ground-plane ellipse (Squash Y by 0.5)
// =====================================================================
const isoArc = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, startAngle: number = 0, endAngle: number = Math.PI * 2) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.5); // 2.5D Perspective
    ctx.beginPath();
    ctx.arc(0, 0, r, startAngle, endAngle);
    ctx.restore();
};

const isoStroke = (ctx: CanvasRenderingContext2D) => {
    ctx.save();
    ctx.scale(1, 0.5);
    ctx.stroke();
    ctx.restore();
};



// ... (Existing Background Image Management code stays the same) ...
let cachedStoryBg: HTMLImageElement | null = null;

export const loadStoryBackground = (url: string) => {
    const img = new Image();
    img.src = url;
    img.onload = () => {
        cachedStoryBg = img;
        console.log(`[RenderSystem] Story Background Loaded: ${url}`);
    };
    img.onerror = (e) => {
        console.error(`[RenderSystem] Failed to load story background: ${url}`, e);
    };
};

export const getStoryBackground = (): HTMLImageElement | null => {
    return cachedStoryBg;
};

/**
 * Renders the East Sea with dynamic shader-like effects.
 * Includes gradients, rolling waves, shoreline foam, and specular highlights.
 */
export const drawEastSea = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, time: number, weather: WeatherType) => {
    ctx.save();

    // 1. Clip Area (Efficiency)
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    // 2. Deep Sea Gradient (Base) - Now vertical for general water bodies
    const gradient = ctx.createLinearGradient(x, y, x, y + h);
    if (weather === WeatherType.NEON_NIGHT || weather === WeatherType.BLOOD_MOON) {
        gradient.addColorStop(0, '#0c4a6e'); // Dark Blue shore
        gradient.addColorStop(0.5, '#082f49'); // Deep Navy
        gradient.addColorStop(1, '#0c4a6e'); // Back to shore
    } else {
        gradient.addColorStop(0, '#0ea5e9'); // Azure Shore
        gradient.addColorStop(0.5, '#0284c7'); // Ocean Blue (deepest in center)
        gradient.addColorStop(1, '#0ea5e9'); // Back to shore
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(x, y, w, h);

    // 3. Caustics / Wave Pattern (OPTIMIZED - every 80px instead of 40px)
    ctx.globalCompositeOperation = 'overlay';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    const t = time * 0.02;
    for (let i = y; i < y + h; i += 80) { // PERF: Was 40, now 80
        const offset = Math.sin((i - y) * 0.05 + t) * 15;
        ctx.fillRect(x + offset, i, w, 35); // Wider bands to compensate
    }

    // 4. Rolling Waves - OPTIMIZED (fewer waves, larger spacing)
    ctx.globalCompositeOperation = 'source-over';
    const waveCount = Math.max(2, Math.floor(w / 100)); // PERF: Was 60, now 100
    const spacing = w / waveCount;

    for (let i = 0; i < waveCount; i++) {
        const wx = x + i * spacing + (t * 20) % spacing;
        ctx.beginPath();
        for (let wy = y; wy <= y + h; wy += 30) { // PERF: Was 15, now 30
            const waveX = wx + Math.sin((wy - y) * 0.03 + t + i) * 8;
            if (wy === y) ctx.moveTo(waveX, wy);
            else ctx.lineTo(waveX, wy);
        }
        ctx.lineWidth = 3 + Math.sin(i + t) * 1.5;
        const alpha = Math.max(0.03, 0.15 - (i / waveCount) * 0.12);
        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
        ctx.stroke();
    }

    // 5. Shoreline Foam (OPTIMIZED - every 16px instead of 8px)
    const foamW = 8 + Math.abs(Math.sin(t * 0.5)) * 6;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';

    // Top edge
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let fx = 0; fx <= w; fx += 16) { // PERF: Was 8, now 16
        const fy = Math.sin((x + fx) * 0.1 + t * 2) * 3 + Math.sin((x + fx) * 0.05 + t) * 2;
        ctx.lineTo(x + fx, y + foamW + fy);
    }
    ctx.lineTo(x + w, y);
    ctx.closePath();
    ctx.fill();

    // Bottom edge
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    for (let fx = 0; fx <= w; fx += 16) { // PERF: Was 8, now 16
        const fy = Math.sin((x + fx) * 0.1 + t * 2) * 3;
        ctx.lineTo(x + fx, y + h - foamW + fy);
    }
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();

    // Left edge
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let fy = 0; fy <= h; fy += 16) { // PERF: Was 8, now 16
        const fx = Math.sin((y + fy) * 0.1 + t * 2) * 3 + Math.abs(Math.sin(t)) * 4;
        ctx.lineTo(x + foamW + fx, y + fy);
    }
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fill();

    // Right edge
    ctx.beginPath();
    ctx.moveTo(x + w, y);
    for (let fy = 0; fy <= h; fy += 16) { // PERF: Was 8, now 16
        const fx = Math.sin((y + fy) * 0.1 + t * 2) * 3;
        ctx.lineTo(x + w - foamW - fx, y + fy);
    }
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();

    // 6. Sparkles / Glimmer - OPTIMIZED (fewer sparkles, simpler drawing)
    if (weather === WeatherType.SUNNY) {
        const sparkleCount = Math.max(2, Math.floor((w * h) / 15000)); // PERF: Was 8000, now 15000
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        for (let i = 0; i < sparkleCount; i++) {
            const rx = (i * 137.5) % w;
            const ry = (i * 83.3) % h;
            const phase = (t * 0.3 + i * 0.8) % (Math.PI * 2);
            const alpha = (Math.sin(phase) + 1) * 0.3;
            if (alpha > 0.1) {
                ctx.globalAlpha = alpha;
                const size = 2 + Math.sin(phase * 0.5);
                // Simple circle instead of expensive radial gradient
                ctx.beginPath();
                ctx.arc(x + rx, y + ry, size, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.globalAlpha = 1.0;
    }

    // 7. Night Reflection (Moon)
    if (weather === WeatherType.NEON_NIGHT || weather === WeatherType.BLOOD_MOON) {
        ctx.globalCompositeOperation = 'screen';
        const moonColor = weather === WeatherType.BLOOD_MOON ? 'rgba(239, 68, 68, 0.08)' : 'rgba(100, 116, 139, 0.08)';
        ctx.fillStyle = moonColor;
        ctx.fillRect(x, y, w, h);

        // Reflection strip (centered)
        const refW = Math.min(80, w / 3);
        const refX = x + w / 2;
        const refGrad = ctx.createLinearGradient(refX - refW, 0, refX + refW, 0);
        refGrad.addColorStop(0, 'rgba(255,255,255,0)');
        refGrad.addColorStop(0.5, weather === WeatherType.BLOOD_MOON ? 'rgba(239, 68, 68, 0.2)' : 'rgba(203, 213, 225, 0.2)');
        refGrad.addColorStop(1, 'rgba(255,255,255,0)');

        ctx.fillStyle = refGrad;
        ctx.fillRect(refX - refW, y, refW * 2, h);
    }

    ctx.restore();
};

// --- ATMOSPHERIC & FOV SYSTEMS ---

export const drawAtmosphericLight = (ctx: CanvasRenderingContext2D, width: number, height: number, time: number, weather: WeatherType) => {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0); // Reset to UI/Screen space

    // 1. Base Ambient Tint (Subtle contrast boost)
    // We don't want to wash out colors, just add a bit of atmosphere
    if (weather === WeatherType.FOG) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.15)';
        ctx.fillRect(0, 0, width, height);
    }

    // 2. The Vignette / Focus Glow (Radial Mask)
    // Softens the edge and focuses on center. No more hard arcs!
    const centerX = width / 2;
    const centerY = height / 2;
    // Breathing focus radius
    const focusRadius = (Math.min(width, height) * 0.45) + Math.sin(time * 0.002) * 20;

    const grad = ctx.createRadialGradient(centerX, centerY, 50, centerX, centerY, focusRadius * 1.8);
    grad.addColorStop(0, 'rgba(0,0,0,0)'); // Perfectly clear center
    grad.addColorStop(0.4, 'rgba(0,0,0,0.02)'); // Very soft falloff
    grad.addColorStop(1, 'rgba(0,0,10,0.3)'); // Soft blue/dark vignette

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // 3. Central Bloom (Very subtle amber glow to warm up characters)
    ctx.globalCompositeOperation = 'screen';
    const bloomGrad = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 80);
    bloomGrad.addColorStop(0, 'rgba(253, 224, 71, 0.05)');
    bloomGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bloomGrad;
    ctx.beginPath(); ctx.arc(centerX, centerY, 80, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
};

export const drawBackgroundImage = (ctx: CanvasRenderingContext2D, img: HTMLImageElement, width: number, height: number) => {
    ctx.drawImage(img, 0, 0, width, height);
};

export const drawInkDomain = (ctx: CanvasRenderingContext2D, width: number, height: number, time: number) => {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0); // Reset to screen space

    // 1. Dark Void Base (Multiply to darken world)
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.95)'; // Deep dark blue/slate, almost black
    ctx.fillRect(0, 0, width, height);

    // 2. Ethereal Mist (Screen to add atmosphere without washing out)
    ctx.globalCompositeOperation = 'screen';

    // Animate a subtle pulse
    const pulse = Math.sin(time * 0.002) * 0.1 + 0.1;
    const grad = ctx.createRadialGradient(width / 2, height / 2, width * 0.2, width / 2, height / 2, width);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.0)');
    grad.addColorStop(1, `rgba(148, 163, 184, ${pulse})`); // Slate mist

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.restore();
};

export const drawScreenShatter = (ctx: CanvasRenderingContext2D, width: number, height: number, progress: number) => {
    if (progress <= 0) return;

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    const flashAlpha = Math.max(0, (progress - 0.8) * 5.0);
    if (flashAlpha > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${flashAlpha})`;
        ctx.fillRect(0, 0, width, height);
    }

    if (progress < 0.95 && progress > 0.05) {
        ctx.beginPath();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = (1.0 - progress) * 150 * Math.sin(Math.PI * progress);
        ctx.moveTo(-50, height + 50);
        ctx.lineTo(width + 50, -50);
        ctx.stroke();
    }

    if (progress < 0.85) {
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = '#7f1d1d';
        for (let i = 0; i < 15; i++) {
            const seed = i * 1337;
            const size = (20 + (i * 5)) * progress;
            const t = (i / 15);
            const baseX = width * t;
            const baseY = height * (1 - t);
            const scatterX = Math.sin(seed) * 200;
            const scatterY = Math.cos(seed) * 200;
            ctx.beginPath();
            ctx.arc(baseX + scatterX, baseY + scatterY, size, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    ctx.restore();
};

// ... (Existing Draw Death Line, Void Presence, Void Dash stay same) ...
const drawDeathLine = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    ctx.save();
    ctx.translate(entity.pos.x, entity.pos.y);
    const scale = 1.0 + Math.sin(time * 0.2) * 0.1;
    ctx.scale(scale, scale);
    ctx.shadowColor = '#fff'; ctx.shadowBlur = 15;
    ctx.strokeStyle = '#fff'; ctx.lineCap = 'round';
    ctx.rotate(-Math.PI / 4);
    ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-25, 0); ctx.lineTo(25, 0); ctx.stroke();
    ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-35, 0); ctx.lineTo(35, 0); ctx.stroke();
    ctx.rotate(Math.PI / 2); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.stroke();
    ctx.restore();
};

export const drawVoidPresence = (ctx: CanvasRenderingContext2D, player: Entity, time: number) => {
    ctx.save();
    ctx.translate(player.pos.x, player.pos.y);
    const pulse = Math.sin(time * 0.1) * 2;
    ctx.fillStyle = '#000'; ctx.shadowBlur = 10; ctx.shadowColor = '#fff';
    ctx.beginPath(); ctx.arc(0, 0, 8 + pulse, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#000'; ctx.shadowBlur = 0;
    for (let i = 0; i < 3; i++) {
        const angle = (time * 0.05) + (i * (Math.PI * 2 / 3));
        const dist = 15 + Math.sin(time * 0.2 + i) * 5;
        ctx.beginPath(); ctx.arc(Math.cos(angle) * dist, Math.sin(angle) * dist, 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(0, 0, 20 + pulse * 0.5, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
};

export const drawVoidDash = (ctx: CanvasRenderingContext2D, player: Entity, time: number) => {
    ctx.save();
    ctx.translate(player.pos.x, player.pos.y);
    const angle = Math.atan2(player.velocity.y, player.velocity.x);
    ctx.rotate(angle);
    ctx.fillStyle = '#000'; ctx.shadowBlur = 10; ctx.shadowColor = '#fff';
    ctx.beginPath(); ctx.arc(0, 0, 10, Math.PI / 2, -Math.PI / 2);
    ctx.lineTo(-60, -2); ctx.lineTo(-60, 2); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 15; ctx.shadowColor = '#22d3ee'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-40, 0); ctx.stroke();
    ctx.fillStyle = '#000'; ctx.shadowBlur = 0;
    for (let i = 0; i < 5; i++) {
        const rX = -10 - Math.random() * 40; const rY = (Math.random() - 0.5) * 15;
        ctx.beginPath(); ctx.arc(rX, rY, Math.random() * 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
};

// --- CACHE & HELPERS ---
const treeCache: Map<string, HTMLCanvasElement> = new Map();

/**
 * Procedural Tree Generation v2.0 (High Fidelity 2.5D)
 */
const getCachedTree = (palette: any, mapType: MapType, treeType: TreeType = TreeType.OAK): HTMLCanvasElement => {
    // Unique key including v4 to bust cache
    const key = `${palette.TREE_LIGHT}-${palette.TREE_DARK}-${palette.TREE_TRUNK}-${mapType}-${treeType}-v4`;
    if (treeCache.has(key)) return treeCache.get(key)!;

    const canvas = document.createElement('canvas');
    const size = 200; // Large buffer
    canvas.width = size; canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const cx = size / 2;
    const cy = size - 30;
    const scale = 1.0;

    // Palette Selection
    let trunkColor = palette.TREE_TRUNK || '#365314';
    let leafColor = palette.TREE_LIGHT || '#65a30d';
    let leafShadow = palette.TREE_DARK || '#1e293b';
    let leafHighlight = '#a3e635';

    if (treeType === TreeType.GINKGO) {
        trunkColor = '#57534e'; // Greyer trunk
        leafColor = '#fbbf24';  // Amber/Gold
        leafShadow = '#b45309'; // Dark Orange/Brown shadow
        leafHighlight = '#fcd34d'; // Bright Yellow highlight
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

        // Bark Texture
        ctx.strokeStyle = 'rgba(0,0,0,0.2)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(cx - w * 0.3, cy - h * 0.8); ctx.lineTo(cx - w * 0.4, cy + 5); ctx.stroke();
    };

    // --- Helper: Draw Volumetric Foliage Clump ---
    const drawFoliageClump = (x: number, y: number, r: number, color: string, shadow: string, highlight: string) => {
        ctx.save(); ctx.translate(x, y);

        // 1. Shadow Layer (AO)
        ctx.fillStyle = shadow;
        ctx.beginPath(); ctx.arc(5, 5, r, 0, Math.PI * 2); ctx.fill();

        // 2. Main Volume with Gradient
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

        // 3. Leaf Texture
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
    ctx.beginPath(); ctx.ellipse(cx, cy + 5, 24 * scale, 8 * scale, 0, 0, Math.PI * 2); ctx.fill();

    if (treeType === TreeType.PINE) {
        drawNaturalTrunk(10, 80);
        const layers = 6;
        const baseW = 50; const topW = 10; const startY = cy - 20; const endY = cy - 110;
        for (let i = 0; i < layers; i++) {
            const progress = i / layers;
            const layerY = startY - (startY - endY) * progress;
            const layerW = baseW - (baseW - topW) * progress;
            ctx.fillStyle = '#064e3b';
            ctx.beginPath(); ctx.moveTo(cx, layerY - 15); ctx.lineTo(cx + layerW, layerY + 10); for (let j = 0; j < 5; j++) ctx.lineTo(cx + layerW - j * (layerW * 0.4), layerY + 15 + (j % 2) * 5); ctx.lineTo(cx, layerY + 20); ctx.lineTo(cx - layerW, layerY + 10); ctx.closePath(); ctx.fill();
            ctx.fillStyle = mapType === MapType.ICE_WORLD ? '#f1f5f9' : '#065f46';
            ctx.beginPath(); ctx.moveTo(cx, layerY - 20); ctx.lineTo(cx + layerW - 5, layerY + 5); ctx.lineTo(cx + layerW / 2, layerY + 12); ctx.lineTo(cx, layerY + 15); ctx.lineTo(cx - layerW / 2, layerY + 12); ctx.lineTo(cx - layerW + 5, layerY + 5); ctx.closePath(); ctx.fill();
        }
    }
    else if (treeType === TreeType.WILLOW) {
        drawNaturalTrunk(10, 50);
        ctx.strokeStyle = leafColor; ctx.lineWidth = 2;
        for (let i = 0; i < 30; i++) {
            ctx.beginPath(); ctx.moveTo(cx + (Math.random() - 0.5) * 20, cy - 50); ctx.bezierCurveTo(cx + (Math.random() - 0.5) * 60, cy - 30, cx + (Math.random() - 0.5) * 60, cy + 20, cx + (Math.random() - 0.5) * 10, cy + 30); ctx.stroke();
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

    treeCache.set(key, canvas); return canvas;
};

// NEW: Draw Dead Tree (Spooky/Frozen)
const drawDeadTree = (ctx: CanvasRenderingContext2D, t: Entity) => {
    ctx.save();
    ctx.translate(t.pos.x, t.pos.y);
    const scale = t.scale || 1.0;
    ctx.scale(scale, scale);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath(); ctx.ellipse(0, 5, 12, 4, 0, 0, Math.PI * 2); ctx.fill();

    // Trunk
    ctx.fillStyle = '#292524'; // Very dark stone/wood
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(4, 0);
    ctx.lineTo(2, -30);
    ctx.lineTo(-2, -30);
    ctx.fill();

    // Branches
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#292524';
    ctx.lineCap = 'round';

    ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(-10, -25); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(12, -22); ctx.lineTo(14, -28); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -25); ctx.lineTo(-6, -38); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -28); ctx.lineTo(5, -40); ctx.stroke();

    ctx.restore();
};

// NEW: Draw Ice Crystal (Translucent)
const drawIceCrystal = (ctx: CanvasRenderingContext2D, t: Entity, time: number) => {
    ctx.save();
    ctx.translate(t.pos.x, t.pos.y);
    const scale = t.scale || 1.0;
    ctx.scale(scale, scale);

    // Pulse effect
    const glow = Math.sin(time * 0.05 + t.pos.x) * 5;

    // Shadow
    ctx.fillStyle = 'rgba(6, 182, 212, 0.1)';
    ctx.beginPath(); ctx.ellipse(0, 5, 15, 6, 0, 0, Math.PI * 2); ctx.fill();

    // Crystal Shape
    ctx.fillStyle = 'rgba(165, 243, 252, 0.4)'; // Cyan tint
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 1;
    ctx.shadowBlur = 10 + glow;
    ctx.shadowColor = '#67e8f9';

    // Main shard
    ctx.beginPath();
    ctx.moveTo(0, -40);
    ctx.lineTo(10, -10);
    ctx.lineTo(0, 0);
    ctx.lineTo(-10, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Side shards
    ctx.fillStyle = 'rgba(207, 250, 254, 0.5)';
    ctx.beginPath(); ctx.moveTo(-5, -25); ctx.lineTo(-15, -5); ctx.lineTo(-5, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(5, -30); ctx.lineTo(18, -8); ctx.lineTo(5, 0); ctx.closePath(); ctx.fill(); ctx.stroke();

    ctx.restore();
};

// NEW: Draw Ruin Pillar (Ancient Stone)
const drawRuinPillar = (ctx: CanvasRenderingContext2D, t: Entity) => {
    ctx.save();
    ctx.translate(t.pos.x, t.pos.y);
    const scale = t.scale || 1.0;
    ctx.scale(scale, scale);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(0, 5, 14, 5, 0, 0, Math.PI * 2); ctx.fill();

    // Pillar Body (Broken)
    ctx.fillStyle = '#57534e'; // Stone 600
    ctx.fillRect(-10, -35, 20, 35);

    // Shading
    ctx.fillStyle = '#44403c'; // Darker side
    ctx.fillRect(5, -35, 5, 35);

    // Cracks
    ctx.strokeStyle = '#292524';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-5, -30); ctx.lineTo(0, -25); ctx.lineTo(-2, -20); ctx.stroke();

    // Moss/Frost (Top)
    ctx.fillStyle = '#e5e7eb'; // Frost
    ctx.beginPath();
    ctx.moveTo(-10, -35); ctx.lineTo(10, -35); ctx.lineTo(10, -30);
    ctx.lineTo(5, -25); ctx.lineTo(0, -30); ctx.lineTo(-5, -28); ctx.lineTo(-10, -30);
    ctx.fill();

    ctx.restore();
};

// ================== CONTINUOUS MOUNTAIN RENDERING v2 (Seamless) ==================
// ================== CONTINUOUS MOUNTAIN RENDERING v3 (Green/Brown Pixel Art) ==================
export const drawMountain = (ctx: CanvasRenderingContext2D, x: number, y: number, seed: number, palette: any, neighbors?: { n: boolean, s: boolean, e: boolean, w: boolean, ne: boolean, nw: boolean, se: boolean, sw: boolean }) => {
    // Palette: Green Grass + Brown Cliffs (Pixel Art Style)
    const C_GRASS_BASE = '#5D9F45'; // Vibrant Green
    const C_GRASS_LIGHT = '#9CCB5B'; // Sunny Highlights
    const C_ROCK_BASE = '#634938'; // Medium Brown
    const C_ROCK_SHADOW = '#3E2D24'; // Dark Brown/Black
    const C_ROCK_LIGHT = '#8D6F53'; // Light Brown

    const px = Math.floor(x);
    const py = Math.floor(y);

    // 1. Plateau (Grass Top) V2 - Organic Textures
    // ---------------------------------------------------------
    ctx.fillStyle = C_GRASS_BASE;
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);

    // Grass Texture: Tufts/Blades instead of noise
    // We want a "lush" feel.
    const numTufts = 8;
    for (let i = 0; i < numTufts; i++) {
        const tx = (px + (seed * 17 + i * 13) % (TILE_SIZE - 4));
        const ty = (py + (seed * 23 + i * 7) % (TILE_SIZE - 4));

        ctx.fillStyle = C_GRASS_LIGHT;
        // Draw a small "V" or blade shape (2 pixels high)
        ctx.fillRect(tx, ty, 2, 2);
        ctx.fillRect(tx + 2, ty - 1, 1, 2); // Varying height
    }

    // Grass Rim Light (South Edge) - Thicker and brighter for "Majestic" feel
    if (neighbors && !neighbors.s) {
        // Main Highlights
        ctx.fillStyle = C_GRASS_LIGHT;
        ctx.fillRect(px, py + TILE_SIZE - 3, TILE_SIZE, 3);

        // Edge Pop (Almost white/yellowish for sun hit)
        ctx.fillStyle = '#C2D686';
        ctx.fillRect(px, py + TILE_SIZE - 4, TILE_SIZE, 1);
    }

    // 2. Cliff Face (South) - The "Height" of the mountain
    // ---------------------------------------------------------
    // South Cliff Removed (Moved to drawCliff)
    /*


        // Base Rock Block
        ctx.fillStyle = C_ROCK_BASE;
        ctx.fillRect(px, baseY, TILE_SIZE, cliffHeight);

        // Columnar Striations (The "Basalt" Look)
        // Divide width into columns
        const colWidth = 10;
        const cols = TILE_SIZE / colWidth; // 48 / 10 = 4.8

        for (let i = 0; i < cols; i++) {
            const cx = px + i * colWidth;
            const colSeed = (seed + i * 13) % 100;

            // Jitter the top of the column (Grass Overhang)
            const jitterY = (colSeed % 4) - 2; // -2 to +1

            // Draw Column Body (slightly different brown for variety?)
            if (colSeed % 3 === 0) ctx.fillStyle = C_ROCK_LIGHT;
            else ctx.fillStyle = C_ROCK_BASE;

            const h = cliffHeight;
            ctx.fillRect(cx, baseY + jitterY, colWidth, h - jitterY);

            // Vertical Crack (separator)
            ctx.fillStyle = C_ROCK_SHADOW;
            ctx.fillRect(cx + colWidth - 2, baseY, 2, cliffHeight);

            // Horizontal Ledges / Cracks inside column
            if (colSeed % 2 === 0) {
                const crackY = baseY + 10 + (colSeed % 20);
                ctx.fillRect(cx + 2, crackY, colWidth - 4, 2);
            }
        }

        // 3. Grass Overhang (Jagged Edge)
        // ---------------------------------------------------------
        ctx.fillStyle = C_GRASS_BASE;
        const overhangCount = TILE_SIZE / 4;
        for (let i = 0; i < overhangCount; i++) {
            const ox = px + i * 4;
            // Random length extending down
            const len = 2 + ((seed + i * 7) % 4);
            ctx.fillRect(ox, baseY, 4, len);
        }

        // 4. Cast Shadow (Base)
        // ---------------------------------------------------------
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(px, baseY + cliffHeight - 5, TILE_SIZE, 10);
    */

    // 5. Side Walls (East/West) - For depth
    // ---------------------------------------------------------
    if (neighbors) {
        // West Wall (Left side visible?) -> Usually not visible in top-down 
        // unless implies height. We'll use shadow to imply it.
        if (!neighbors.w) {
            ctx.fillStyle = 'rgba(0,0,0,0.2)'; // Self-shadow on the grass
            ctx.fillRect(px, py, 4, TILE_SIZE);
        }
        // East Wall (Right Side)
        if (!neighbors.e) {
            ctx.fillStyle = 'rgba(0,0,0,0.2)';
            ctx.fillRect(px + TILE_SIZE - 4, py, 4, TILE_SIZE);
        }
    }
};

export const drawCliff = (ctx: CanvasRenderingContext2D, x: number, y: number, seed: number) => {
    // Palette: Organic Rock Colors V2
    const C_GRASS_BASE = '#5D9F45';
    const C_ROCK_BASE = '#634938';
    const C_ROCK_SHADOW = '#3E2D24'; // Deep cracks
    const C_ROCK_DARK = '#4E382C';   // Shadow side
    const C_ROCK_LIGHT = '#8D6F53';  // Highlights
    const C_ROCK_HIGHLIGHT = '#A68A64'; // Top edge light

    const px = Math.floor(x);
    const py = Math.floor(y); // This is the TOP of the current tile (where cliff starts covering)

    const cliffHeight = 40; // Cliff covers most of the tile (TileSize=48)

    // 1. Base Fill
    ctx.fillStyle = C_ROCK_BASE;
    ctx.fillRect(px, py, TILE_SIZE, cliffHeight);

    // 2. Organic Rock Blocks (Noise Pattern)
    // Grid size for "chunks" of rock
    const BLOCK_SIZE = 6;
    const cols = TILE_SIZE / BLOCK_SIZE;
    const rows = Math.ceil(cliffHeight / BLOCK_SIZE);

    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            // Pseudo-random hash for this block
            const blockSeed = (seed * 11 + c * 7 + r * 13) % 100;
            const bx = px + c * BLOCK_SIZE;
            const by = py + r * BLOCK_SIZE;

            // Clip bottom height
            const h = Math.min(BLOCK_SIZE, (py + cliffHeight) - by);
            if (h <= 0) continue;

            if (blockSeed < 20) {
                // deep crack / shadow
                ctx.fillStyle = C_ROCK_SHADOW;
                ctx.fillRect(bx, by, BLOCK_SIZE, h);
            } else if (blockSeed > 60) {
                // Protruding Rock Block
                ctx.fillStyle = C_ROCK_LIGHT;
                ctx.fillRect(bx, by, BLOCK_SIZE, h);

                // Highlight on top edge of this block
                ctx.fillStyle = C_ROCK_HIGHLIGHT;
                ctx.fillRect(bx, by, BLOCK_SIZE, 2);

                // Shadow on right/bottom side for depth
                ctx.fillStyle = C_ROCK_SHADOW;
                ctx.fillRect(bx + BLOCK_SIZE - 2, by, 2, h); // Right
                ctx.fillRect(bx, by + h - 2, BLOCK_SIZE, 2); // Bottom
            } else {
                // Slight variation of base
                if (blockSeed % 2 === 0) {
                    ctx.fillStyle = C_ROCK_DARK;
                    ctx.fillRect(bx, by, BLOCK_SIZE, h);
                }
            }
        }
    }

    // 3. Grass Overhang (Detailed V2)
    ctx.fillStyle = C_GRASS_BASE;
    const overhangCount = TILE_SIZE / 2; // Every 2 pixels
    for (let i = 0; i < overhangCount; i++) {
        const ox = px + i * 2;
        // More organic lengths: 2, 4, 3, 5...
        const len = 3 + ((seed * 7 + i * 3) % 4);
        ctx.fillRect(ox, py, 2, len);

        // Random chance for longer vine/grass
        if ((seed + i) % 10 === 0) {
            ctx.fillRect(ox, py, 2, len + 3);
        }
    }

    // 4. Cast Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(px, py + cliffHeight - 5, TILE_SIZE, 10);
};




export const drawBossAltar = (ctx: CanvasRenderingContext2D, x: number, y: number, time: number, active: boolean, broken: boolean) => {
    ctx.save();
    ctx.translate(x, y);

    // Scaling
    const scale = 1.0;
    ctx.scale(scale, scale);

    const shake = broken ? (Math.random() - 0.5) * 2 : 0;
    ctx.translate(shake, shake);

    // 1. Stone Base (Raised Platform)
    // Shadow
    ctx.fillStyle = broken ? 'rgba(0,0,0,0.6)' : 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 30, 60, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    // Steps (3 layers)
    for (let i = 0; i < 3; i++) {
        const w = 70 - i * 10;
        const h = 40 - i * 6;
        const yOff = 20 - i * 12;

        // Face
        ctx.fillStyle = i % 2 === 0 ? (broken ? '#334155' : '#475569') : (broken ? '#1e293b' : '#334155');
        ctx.beginPath();
        ctx.ellipse(0, yOff, w, h / 2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Side (Thickness)
        ctx.fillStyle = broken ? '#0f172a' : '#1e293b';
        ctx.fillRect(-w + 5, yOff - 5, (w - 5) * 2, 10);
    }

    // Top Platform
    ctx.fillStyle = broken ? '#94a3b8' : '#cbd5e1'; // Darker if broken
    ctx.beginPath();
    ctx.ellipse(0, 0, 40, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    if (broken) {
        // Cracks on floor
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-10, 0); ctx.lineTo(10, 5); ctx.lineTo(20, -5);
        ctx.stroke();
    }

    // 2. Pillars (Red Torii Style)
    const drawPillar = (px: number, py: number, isBroken: boolean) => {
        if (isBroken && Math.random() > 0.8) return; // Flickering/missing parts if super broken?

        ctx.fillStyle = broken ? '#7f1d1d' : '#b91c1c'; // Darker red
        const h = broken ? 30 : 60; // Snapped off
        ctx.fillRect(px - 4, py - h, 8, h);

        // Gold bands (tarnished)
        ctx.fillStyle = broken ? '#713f12' : '#facc15';
        if (!broken) {
            ctx.fillRect(px - 5, py - 50, 10, 4);
            ctx.fillRect(px - 5, py - 10, 10, 4);
        } else {
            ctx.fillRect(px - 5, py - 10, 10, 4); // Only bottom band remains
        }

        // Base
        ctx.fillStyle = '#171717';
        ctx.beginPath(); ctx.ellipse(px, py, 6, 3, 0, 0, Math.PI * 2); ctx.fill();
    };

    drawPillar(-25, 5, false);
    drawPillar(25, 5, false);
    drawPillar(-25, -20, true); // Back ones might be broken
    drawPillar(25, -20, true);

    // 3. Roof / Lintel (Simplified Torii top)
    if (!broken) {
        ctx.fillStyle = '#991b1b';
        ctx.beginPath();
        // Curved roof shape
        ctx.moveTo(-40, -60);
        ctx.quadraticCurveTo(0, -70, 40, -60); // Top curve
        ctx.lineTo(45, -50);
        ctx.quadraticCurveTo(0, -60, -45, -50);
        ctx.closePath();
        ctx.fill();
        // Gold tips
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-42, -62, 4, 14);
        ctx.fillRect(38, -62, 4, 14);
    } else {
        // Collapsed Roof Debris
        ctx.fillStyle = '#7f1d1d';
        ctx.save();
        ctx.translate(10, 10);
        ctx.rotate(0.5);
        ctx.fillRect(-20, -5, 40, 10);
        ctx.restore();
    }

    // 4. Center Artifact (Floating Seal)
    const hover = broken ? 0 : Math.sin(time * 0.003) * 5;
    ctx.translate(0, -30 + hover);

    if (broken) {
        // SHATTERED STATE
        // Dark Void
        ctx.fillStyle = '#000';
        ctx.beginPath(); ctx.ellipse(0, 10, 15, 5, 0, 0, Math.PI * 2); ctx.fill();

        // Smoke
        const smokeCount = 5;
        for (let i = 0; i < smokeCount; i++) {
            const a = time * 0.002 + i;
            const r = 10 + Math.sin(time * 0.005 + i) * 5;
            ctx.fillStyle = 'rgba(100, 116, 139, 0.4)';
            ctx.beginPath();
            ctx.arc(Math.cos(a) * r, Math.sin(a) * r - 10 - i * 5, 5, 0, Math.PI * 2);
            ctx.fill();
        }

    } else if (active) {
        // VULNERABLE STATE: Glowing Red Seal
        const glow = Math.sin(time * 0.01) * 10 + 20;
        ctx.shadowBlur = glow;
        ctx.shadowColor = '#ef4444';

        // Spinning Talismans
        const numTalismans = 4;
        for (let i = 0; i < numTalismans; i++) {
            const angle = time * 0.001 + (i * Math.PI * 2 / numTalismans);
            const r = 35;
            const tx = Math.cos(angle) * r;
            const ty = Math.sin(angle) * (r * 0.3); // Isometric tilt

            ctx.save();
            ctx.translate(tx, ty);
            ctx.fillStyle = '#fef2f2'; // Paper
            ctx.fillRect(-4, -6, 8, 12);
            ctx.fillStyle = '#ef4444'; // Ink
            ctx.fillRect(-2, -4, 4, 8);
            ctx.restore();
        }

        // Core Orb
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.stroke();
    } else {
        // LOCKED STATE: Stone/Grey Seal
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();

        // Chains
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-20, 20); ctx.lineTo(20, -20);
        ctx.moveTo(20, 20); ctx.lineTo(-20, -20);
        ctx.stroke();

        // Locked Text hint overhead
        if (Math.sin(time * 0.005) > 0) {
            ctx.shadowBlur = 5; ctx.shadowColor = '#fff';
            ctx.fillStyle = '#fff';
            ctx.font = '12px Arial';
            ctx.textAlign = 'center';
            ctx.fillText("🔒", 0, -20);
        }
    }

    // Reset shadow
    ctx.shadowBlur = 0;
    ctx.restore();
};

// =====================================================================
// [NEW] LEVEL UP ALTAR (Jade/Cyan Style - 2.5D)
// Interactive altar for player level ups
// =====================================================================
export const drawLevelAltar = (ctx: CanvasRenderingContext2D, x: number, y: number, time: number) => {
    ctx.save();
    ctx.translate(x, y);

    // Color Palette: Jade/Cyan/White
    const C_JADE_DARK = '#0d4f4f';
    const C_JADE_MID = '#0d9488';
    const C_JADE_LIGHT = '#5eead4';
    const C_GOLD = '#fcd34d';
    const C_WHITE = '#f0fdfa';
    const C_STONE = '#64748b';
    const C_STONE_DARK = '#334155';

    // 1. Ground Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 35, 55, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Stone Base (3 Stepped Layers)
    for (let i = 0; i < 3; i++) {
        const w = 60 - i * 12;
        const h = 35 - i * 8;
        const yOff = 25 - i * 15;

        // Top Face (Ellipse)
        ctx.fillStyle = i === 2 ? C_JADE_MID : (i % 2 === 0 ? C_STONE : C_STONE_DARK);
        ctx.beginPath();
        ctx.ellipse(0, yOff, w, h / 2.5, 0, 0, Math.PI * 2);
        ctx.fill();

        // Side Face (Thickness) - Only visible layers
        if (i < 2) {
            ctx.fillStyle = C_STONE_DARK;
            ctx.beginPath();
            ctx.moveTo(-w, yOff);
            ctx.lineTo(-w, yOff + 10);
            ctx.lineTo(0, yOff + 18);
            ctx.lineTo(w, yOff + 10);
            ctx.lineTo(w, yOff);
            ctx.ellipse(0, yOff, w, h / 2.5, 0, Math.PI, 0, true);
            ctx.closePath();
            ctx.fill();
        }
    }

    // 3. Inner Jade Ring (Top Platform)
    ctx.strokeStyle = C_JADE_LIGHT;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -5, 28, 10, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Rune Markings (4 glowing symbols)
    const runeGlow = Math.sin(time * 0.005) * 0.3 + 0.7;
    ctx.shadowColor = C_JADE_LIGHT;
    ctx.shadowBlur = 10 * runeGlow;
    ctx.fillStyle = C_JADE_LIGHT;
    ctx.font = 'bold 12px serif';
    ctx.textAlign = 'center';
    const runes = ['☰', '☵', '☲', '☳'];
    runes.forEach((r, i) => {
        const angle = (i * Math.PI / 2) + time * 0.0005;
        const rx = Math.cos(angle) * 22;
        const ry = Math.sin(angle) * 8 - 5;
        ctx.fillText(r, rx, ry + 4);
    });
    ctx.shadowBlur = 0;

    // 4. Central Pillar (Jade Column)
    const pillarH = 50;
    // Pillar Body
    ctx.fillStyle = C_JADE_DARK;
    ctx.fillRect(-8, -pillarH - 5, 16, pillarH);
    // Pillar Highlight (Left Edge)
    ctx.fillStyle = C_JADE_MID;
    ctx.fillRect(-8, -pillarH - 5, 4, pillarH);
    // Pillar Rim Light (Top)
    ctx.fillStyle = C_JADE_LIGHT;
    ctx.fillRect(-8, -pillarH - 5, 16, 3);
    // Pillar Base Ring
    ctx.fillStyle = C_JADE_MID;
    ctx.beginPath();
    ctx.ellipse(0, -5, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 5. Floating Crystal (Levitating Gem)
    const hover = Math.sin(time * 0.003) * 6;
    const crystalY = -pillarH - 25 + hover;

    // Crystal Glow Aura
    const glowPulse = Math.sin(time * 0.008) * 10 + 15;
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = glowPulse;

    // Crystal Body (Diamond Shape)
    ctx.fillStyle = C_JADE_LIGHT;
    ctx.beginPath();
    ctx.moveTo(0, crystalY - 15); // Top
    ctx.lineTo(10, crystalY);      // Right
    ctx.lineTo(0, crystalY + 12);  // Bottom
    ctx.lineTo(-10, crystalY);     // Left
    ctx.closePath();
    ctx.fill();

    // Crystal Inner Highlight
    ctx.fillStyle = C_WHITE;
    ctx.beginPath();
    ctx.moveTo(0, crystalY - 10);
    ctx.lineTo(5, crystalY - 2);
    ctx.lineTo(0, crystalY + 5);
    ctx.lineTo(-3, crystalY - 2);
    ctx.closePath();
    ctx.fill();

    // 6. Orbiting Particles (Spirit Energy)
    const numOrbs = 4;
    for (let i = 0; i < numOrbs; i++) {
        const angle = time * 0.002 + (i * Math.PI * 2 / numOrbs);
        const orbR = 25;
        const ox = Math.cos(angle) * orbR;
        const oy = Math.sin(angle) * (orbR * 0.4) + crystalY; // Isometric tilt

        ctx.fillStyle = `rgba(94, 234, 212, ${0.6 + Math.sin(time * 0.01 + i) * 0.3})`;
        ctx.beginPath();
        ctx.arc(ox, oy, 3, 0, Math.PI * 2);
        ctx.fill();
    }

    // 7. Light Rays (Upward)
    ctx.globalCompositeOperation = 'lighter';
    const rayAlpha = 0.1 + Math.sin(time * 0.004) * 0.05;
    ctx.fillStyle = `rgba(94, 234, 212, ${rayAlpha})`;
    ctx.beginPath();
    ctx.moveTo(-5, crystalY - 15);
    ctx.lineTo(-12, crystalY - 80);
    ctx.lineTo(12, crystalY - 80);
    ctx.lineTo(5, crystalY - 15);
    ctx.closePath();
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';

    ctx.shadowBlur = 0;
    ctx.restore();
};

const drawDock = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-20, -20, 40, 40);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(-18, -20, 4, 40);
    ctx.fillRect(-8, -20, 4, 40);
    ctx.fillRect(2, -20, 4, 40);
    ctx.fillRect(12, -20, 4, 40);
    ctx.fillStyle = '#451a03';
    ctx.beginPath(); ctx.arc(-20, -20, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(20, -20, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-20, 20, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(20, 20, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
};

const drawBoatSprite = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    ctx.save();
    const rotation = entity.rotation || 0;
    ctx.rotate(rotation);

    if (entity.isSpecial) {
        // Realm Ferry Visuals
        const pulse = Math.sin(time * 0.1) * 5 + 10;
        ctx.shadowBlur = pulse;
        ctx.shadowColor = '#3b82f6';

        r(ctx, '#450a0a', -28, -12, 56, 24);
        r(ctx, '#7f1d1d', -28, -22, 56, 10);

        ctx.fillStyle = '#facc15';
        ctx.fillRect(-28, -24, 56, 2);
        ctx.fillRect(-28, 12, 56, 2);

        r(ctx, '#e2e8f0', -5, -50, 10, 35);
        r(ctx, '#1e293b', 0, -50, 2, 35);

        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(28, -12);
        ctx.lineTo(45, 0);
        ctx.lineTo(28, 12);
        ctx.fill();

        ctx.fillStyle = '#3b82f6';
        ctx.beginPath(); ctx.arc(32, -5, 2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(32, 5, 2, 0, Math.PI * 2); ctx.fill();

        ctx.shadowBlur = 0;
    } else {
        // Standard Boat
        r(ctx, '#3f2c22', -25, -10, 50, 20);
        r(ctx, '#8b4513', -25, -20, 50, 10);
        r(ctx, '#fff', -5, -45, 10, 30);
        r(ctx, '#5d4037', 0, -45, 2, 30);
        ctx.fillStyle = '#8b4513';
        ctx.beginPath();
        ctx.moveTo(25, -10);
        ctx.lineTo(35, 0);
        ctx.lineTo(25, 10);
        ctx.fill();
    }
    ctx.restore();
};

export const drawTileDetail = (ctx: CanvasRenderingContext2D, x: number, y: number, tile: TileType, seed: number, decoration: Decoration | undefined, palette: any, time: number, puddles: { x: number, y: number, w: number, h: number }[], weather: WeatherType, renderBase: boolean = true, neighbors?: { n: boolean, s: boolean, e: boolean, w: boolean, ne: boolean, nw: boolean, se: boolean, sw: boolean }, assets?: { tree1: HTMLImageElement, bush1: HTMLImageElement }, renderDecor: boolean = true, northMountainSeed?: number) => {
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

        } else if (tile === TileType.MOUNTAIN && renderBase) {
            // Base ground for mountain (Grass underneath)
            ctx.fillStyle = palette.GRASS_DARK || '#14532d';
            ctx.fillRect(px, py, TILE_SIZE + 1, TILE_SIZE + 1); // Fill gaps
            drawMountain(ctx, px, py, seed, palette, neighbors);
        } else if (tile === TileType.GRASS || tile === TileType.SNOW || tile === TileType.SAND) {
            let baseColor = (tile === TileType.GRASS) ? (palette.GRASS_BASE || '#166534') : (tile === TileType.SNOW ? (palette.SNOW_BASE || '#f1f5f9') : (palette.SAND_BASE || '#d6d3d1'));

            // Simple rectangular fill (no circle blending to avoid fish-scale artifacts)
            if (renderBase) {
                ctx.fillStyle = baseColor;
                ctx.fillRect(px, py, TILE_SIZE + 1, TILE_SIZE + 1);

                // Draw Cliff from North Mountain if present (Overdraws ground)
                if (northMountainSeed !== undefined) {
                    drawCliff(ctx, px, py, northMountainSeed);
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
                    drawBossAltar(ctx, dx, dy, time, !!decoration.active, false);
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

                        // Image (Brush2a.png) - Assuming ~40px size
                        const size = 48;
                        ctx.drawImage(assets.bush1, -size / 2, -size + 10, size, size);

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
                    drawBossAltar(ctx, dx, dy, time, !!decoration.active, false);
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

const drawCorruptedHeart = (ctx: CanvasRenderingContext2D, t: Entity, time: number) => {
    ctx.save();
    ctx.translate(t.pos.x, t.pos.y);

    // ENHANCED: Larger base scale (2x) + heartbeat animation
    const baseScale = 2.0; // Enlarged from 1.0
    const scale = (t.scale || 1.0) * baseScale * (1 + Math.sin(time * 0.005) * 0.15);
    ctx.scale(scale, scale);

    // ENHANCED: Multi-layer glow effect
    // Layer 1: Outer aura (large, soft)
    ctx.shadowBlur = 50 + Math.sin(time * 0.008) * 20;
    ctx.shadowColor = '#ef4444';

    // Draw outer glow ring
    const ringPulse = 1 + Math.sin(time * 0.01) * 0.2;
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.3)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -8, 35 * ringPulse, 0, Math.PI * 2);
    ctx.stroke();

    // Layer 2: Inner ring (brighter)
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -8, 25 * ringPulse, 0, Math.PI * 2);
    ctx.stroke();

    // Heart Shape (main body - deep red)
    ctx.shadowBlur = 30 + Math.sin(time * 0.01) * 15;
    ctx.shadowColor = '#dc2626';
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.bezierCurveTo(15, 10, 25, -15, 0, -25);
    ctx.bezierCurveTo(-25, -15, -15, 10, 0, 10);
    ctx.fill();

    // Pulse Inner (breathing glow)
    const pulse = Math.abs(Math.sin(time * 0.005));
    ctx.fillStyle = `rgba(239, 68, 68, ${pulse * 0.6})`;
    ctx.fill();

    // ENHANCED: Core bright spot
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#fca5a5';
    ctx.fillStyle = `rgba(252, 165, 165, ${0.3 + pulse * 0.4})`;
    ctx.beginPath();
    ctx.arc(0, -8, 8, 0, Math.PI * 2);
    ctx.fill();

    // Veins / Cracks
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -20); ctx.quadraticCurveTo(5, -10, 10, -5);
    ctx.moveTo(0, -15); ctx.quadraticCurveTo(-5, -5, -8, 0);
    ctx.stroke();

    // Critical State Visuals (activated/disturbed)
    if (t.bossTriggerState && t.bossTriggerState !== BossTriggerState.IDLE) {
        // Enhanced warning effect
        ctx.shadowBlur = 25;
        ctx.shadowColor = '#facc15';
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 10);
        ctx.bezierCurveTo(15, 10, 25, -15, 0, -25);
        ctx.bezierCurveTo(-25, -15, -15, 10, 0, 10);
        ctx.stroke();

        // Shake effect
        if (Math.random() > 0.7) {
            const jx = (Math.random() - 0.5) * 8;
            const jy = (Math.random() - 0.5) * 8;
            ctx.translate(jx, jy);
        }
    }

    ctx.restore();
};

export const drawDetailedTree = (ctx: CanvasRenderingContext2D, t: Entity, palette: any, time: number, mapType: MapType, assets?: { tree1: HTMLImageElement, bush1: HTMLImageElement }) => {
    // --- SPECIAL SNOW MAP OBJECTS ---
    if (t.subtype === DecorationType.ICE_CRYSTAL) {
        drawIceCrystal(ctx, t, time);
        return;
    }
    if (t.subtype === DecorationType.RUIN_PILLAR) {
        drawRuinPillar(ctx, t);
        return;
    }
    if (t.subtype === DecorationType.DEAD_TREE) {
        drawDeadTree(ctx, t);
        return;
    }
    if (t.subtype === DecorationType.CORRUPTED_HEART) {
        drawCorruptedHeart(ctx, t, time);
        return;
    }

    // --- NEW: BUILDING RENDERER ---
    if (t.subtype === DecorationType.BUILDING) {
        drawBuilding(ctx, t, time);
        return;
    }

    // --- NEW: SPIRIT CONSOLE RENDERER ---
    if (t.subtype === DecorationType.SPIRIT_CONSOLE) {
        drawBuilding(ctx, t, time); // drawBuilding now handles SPIRIT_CONSOLE dispatch
        return;
    }

    // ==========================================
    // SPRITE TREE (Using Tree1a.png)
    // ==========================================
    if (assets && assets.tree1 && assets.tree1.complete && assets.tree1.naturalWidth > 0) {
        ctx.save();
        ctx.translate(t.pos.x, t.pos.y);

        // Deterministic Variations based on position
        const treeSeed = t.pos.x * 13 + t.pos.y * 37;
        const isFlipped = (treeSeed % 100 > 50);
        const scaleVar = 0.9 + (treeSeed % 20) * 0.01; // 0.9 - 1.1
        const finalScale = (t.scale || 1) * scaleVar;

        // Wind Animation (Sway)
        const windForce = Math.sin(time * 0.002 + t.pos.x * 0.005) * 0.03 + Math.sin(time * 0.01) * 0.01;

        ctx.transform(isFlipped ? -finalScale : finalScale, 0, windForce, finalScale, 0, 0);

        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.beginPath();
        // Counter-transform shadow to stay flat on ground? 
        // Simply drawing it before transform is easier, but here we are already transformed.
        // We want shadow to scale but not necessarily rotate.
        // Let's draw shadow "flat" relative to the skew.
        ctx.ellipse(0, 5, 20, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Draw Image (Tree1a.png)
        // Adjust height to match game scale (approx 160-180px)
        const targetH = 180;
        const ratio = assets.tree1.width / assets.tree1.height;
        const targetW = targetH * ratio;

        // Anchor at bottom center (trunk base)
        ctx.drawImage(assets.tree1, -targetW / 2, -targetH + 15, targetW, targetH);

        ctx.restore();
        return;
    }

    // Default Tree (Fallback to Procedural)
    const cachedCanvas = getCachedTree(palette, mapType, t.treeType); // Uses new TreeType logic

    // Wind Effect Calculation: Slower, more natural sway
    const windForce = Math.sin(time * 0.003 + t.pos.x * 0.01) * 0.1 + Math.sin(time * 0.01) * 0.05;
    const scale = t.scale || 1;

    ctx.save();
    ctx.translate(t.pos.x, t.pos.y);

    // Apply Skew Transform for "Bending" effect (Roots fixed, canopy moves)
    ctx.transform(1, 0, windForce, 1, 0, 0);

    ctx.scale(scale, scale);
    // Draw offset to align base with pivot (0,0)
    ctx.drawImage(cachedCanvas, -100, -170);
    ctx.restore();
};

export const drawShrine = (ctx: CanvasRenderingContext2D, s: Entity, time: number) => {
    ctx.save(); ctx.translate(s.pos.x, s.pos.y);
    const glow = Math.sin(time * 0.1) * 5; ctx.shadowBlur = 15 + glow; ctx.shadowColor = s.color;
    ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.ellipse(0, 10, 25, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = '#334155'; ctx.fillRect(-10, -30, 20, 40);
    ctx.fillStyle = s.color; const hover = Math.sin(time * 0.05) * 4; ctx.translate(0, hover);
    if (s.shrineType === ShrineType.LEGENDARY) {
        ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.moveTo(0, -50); ctx.lineTo(15, -20); ctx.lineTo(-15, -20); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -35, 5, 0, Math.PI * 2); ctx.fill();
    }
    else if (s.shrineType === ShrineType.BLOOD) { ctx.beginPath(); ctx.moveTo(0, -50); ctx.lineTo(10, -40); ctx.lineTo(0, -30); ctx.lineTo(-10, -40); ctx.fill(); }
    else if (s.shrineType === ShrineType.HEAL) { ctx.fillRect(-4, -50, 8, 20); ctx.fillRect(-10, -44, 20, 8); }
    else if (s.shrineType === ShrineType.COOLDOWN) { ctx.beginPath(); ctx.moveTo(0, -50); ctx.lineTo(8, -35); ctx.lineTo(0, -20); ctx.lineTo(-8, -35); ctx.fill(); }
    else { ctx.beginPath(); ctx.arc(0, -40, 8, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -40, 12, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
};

export const drawElectroBlast = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => { const maxDur = 25; const progress = 1 - (p.duration! / maxDur); ctx.save(); ctx.translate(p.pos.x, p.pos.y); const r = Math.min(250, p.radius + (progress * 80)); ctx.lineWidth = 4 * (1 - progress); ctx.strokeStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2 * (1 - progress); ctx.beginPath(); ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2); ctx.stroke(); if (progress < 0.3) { ctx.fillStyle = '#bae6fd'; ctx.globalAlpha = 0.8 * (1 - progress * 3); ctx.beginPath(); ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2); ctx.fill(); } ctx.strokeStyle = '#60a5fa'; ctx.lineWidth = 2; ctx.globalAlpha = 1.0 - progress; const arcs = 6; for (let i = 0; i < arcs; i++) { const angle = (i / arcs) * Math.PI * 2 + time * 0.5; ctx.beginPath(); ctx.moveTo(0, 0); const midX = Math.cos(angle) * r * 0.5 + (Math.random() - 0.5) * 10; const midY = Math.sin(angle) * r * 0.5 + (Math.random() - 0.5) * 10; const endX = Math.cos(angle) * r; const endY = Math.sin(angle) * r; ctx.lineTo(midX, midY); ctx.lineTo(endX, endY); ctx.stroke(); } ctx.restore(); };
export const drawTeslaDetonation = (ctx: CanvasRenderingContext2D, p: Entity) => { const maxDur = 30; const progress = 1 - (p.duration! / maxDur); ctx.save(); ctx.translate(p.pos.x, p.pos.y); const r = Math.min(300, p.radius + (progress * 150)); ctx.globalAlpha = 1 - progress; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 10 * (1 - progress); ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3; const sparks = 12; for (let i = 0; i < sparks; i++) { const angle = (i / sparks) * Math.PI * 2 + Math.random(); const dist = r * 0.8; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(angle) * dist, Math.sin(angle) * dist); ctx.stroke(); } ctx.restore(); };
export const drawDetailedBullet = (ctx: CanvasRenderingContext2D, p: Entity) => { ctx.save(); ctx.translate(p.pos.x, p.pos.y); const angle = Math.atan2(p.velocity.y, p.velocity.x); ctx.rotate(angle); const casingColor = '#facc15'; const rimColor = '#854d0e'; const warheadColor = '#cbd5e1'; const highlight = 'rgba(255,255,255,0.7)'; const glowColor = p.color; ctx.shadowBlur = 10; ctx.shadowColor = glowColor; ctx.fillStyle = casingColor; ctx.fillRect(-6, -3, 8, 6); ctx.fillStyle = rimColor; ctx.fillRect(-8, -3, 2, 6); ctx.fillStyle = warheadColor; ctx.beginPath(); ctx.moveTo(2, -3); ctx.lineTo(6, -2); ctx.lineTo(8, 0); ctx.lineTo(6, 2); ctx.lineTo(2, 3); ctx.fill(); ctx.fillStyle = highlight; ctx.fillRect(-6, -1, 10, 1); ctx.shadowBlur = 0; ctx.restore(); };
export const drawElectroLasso = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => { const t = time; ctx.save(); ctx.translate(p.pos.x, p.pos.y); ctx.fillStyle = '#0ea5e9'; ctx.shadowBlur = 20; ctx.shadowColor = '#0ea5e9'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill(); ctx.rotate(t * 0.5); ctx.fillStyle = '#facc15'; ctx.fillRect(-4, -15, 8, 30); ctx.fillRect(-15, -4, 30, 8); ctx.restore(); };
export const drawMagneticField = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    const r = p.radius;
    const pulse = 0.5 + Math.sin(time * 0.2) * 0.2;

    // Radial gradient background
    const grad = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r);
    grad.addColorStop(0, 'rgba(34, 211, 238, 0)');
    grad.addColorStop(0.7, `rgba(6, 182, 212, ${0.1 + pulse * 0.1})`);
    grad.addColorStop(1, `rgba(250, 204, 21, ${0.3 + pulse * 0.2})`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Rotating dashed outer ring
    ctx.save();
    ctx.rotate(time * 0.05);
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#22d3ee';
    ctx.strokeStyle = '#0891b2';
    ctx.lineWidth = 6;
    ctx.setLineDash([15, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // Counter-rotating inner ring
    ctx.rotate(time * -0.15);
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, r - 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Electric arcs
    const segments = 5;
    ctx.strokeStyle = 'rgba(165, 243, 252, 0.5)';
    ctx.lineWidth = 2;
    ctx.setLineDash([]);
    ctx.shadowBlur = 5;
    ctx.shadowColor = '#67e8f9';
    for (let i = 0; i < segments; i++) {
        const angle = (time * 0.1) + (i / segments) * Math.PI * 2;
        const startX = Math.cos(angle) * r;
        const startY = Math.sin(angle) * r;
        const jitterX = (Math.random() - 0.5) * 30;
        const jitterY = (Math.random() - 0.5) * 30;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        const midX = (startX + jitterX) / 2 + (Math.random() - 0.5) * 20;
        const midY = (startY + jitterY) / 2 + (Math.random() - 0.5) * 20;
        ctx.lineTo(midX, midY);
        ctx.lineTo(jitterX, jitterY);
        ctx.stroke();
    }

    // Pulsing center core
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.beginPath();
    ctx.arc(0, 0, 10 + Math.random() * 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
};
export const drawTNTBarrel = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => { ctx.save(); ctx.translate(p.pos.x, p.pos.y); const distTraveled = Math.hypot(p.velocity.x, p.velocity.y) * time; ctx.rotate(distTraveled * 0.05); ctx.fillStyle = '#78350f'; ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#b45309'; ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(16, 0); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(0, 16); ctx.stroke(); ctx.translate(0, -16); ctx.fillStyle = '#ef4444'; if (Math.random() > 0.5) ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill(); ctx.restore(); };
export const drawHighNoonTarget = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => { ctx.save(); ctx.translate(p.pos.x, p.pos.y - p.radius - 20); const scale = 1.0 + Math.sin(time * 0.2) * 0.2; ctx.scale(scale, scale); ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 3; ctx.shadowColor = '#ef4444'; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-4, -2); ctx.lineTo(-4, 2); ctx.moveTo(4, -2); ctx.lineTo(4, 2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(0, -5); ctx.moveTo(0, 5); ctx.lineTo(0, 15); ctx.moveTo(-15, 0); ctx.lineTo(-5, 0); ctx.moveTo(5, 0); ctx.lineTo(15, 0); ctx.stroke(); ctx.restore(); };
export const drawHighNoonImpact = (ctx: CanvasRenderingContext2D, p: Entity) => { const maxDur = 10; const progress = 1 - (p.duration! / maxDur); ctx.save(); ctx.translate(p.pos.x, p.pos.y); ctx.fillStyle = '#facc15'; ctx.globalAlpha = Math.max(0, 1 - progress * 1.5); ctx.beginPath(); ctx.arc(0, 0, 60 * progress, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = Math.max(0, 1 - progress); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; const cracks = 8; for (let i = 0; i < cracks; i++) { const angle = (i / cracks) * Math.PI * 2; const dist = 30 + progress * 20; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(angle) * dist * 0.5 + (Math.random() - 0.5) * 10, Math.sin(angle) * dist * 0.5 + (Math.random() - 0.5) * 10); ctx.lineTo(Math.cos(angle) * dist, Math.sin(angle) * dist); ctx.stroke(); } ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 4 * (1 - progress); ctx.beginPath(); ctx.arc(0, 0, 40 + progress * 40, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
export const drawMuzzleFlash = (ctx: CanvasRenderingContext2D, p: Entity) => { ctx.save(); ctx.translate(p.pos.x, p.pos.y); const size = p.radius; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, size * 0.4, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#facc15'; ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.arc(0, 0, size * 0.7, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#ef4444'; ctx.globalAlpha = 0.6; const spikes = 5; ctx.beginPath(); for (let i = 0; i < spikes * 2; i++) { const a = (i / (spikes * 2)) * Math.PI * 2; const r = (i % 2 === 0) ? size : size * 0.5; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.fill(); ctx.restore(); };
export const drawVoidSlash = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => {
    const maxDur = 15; // Synced with duration in combatSystem
    const progress = 1 - (p.duration! / maxDur);
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    ctx.rotate(p.rotation || 0);

    const w = p.radius * (1 + progress);

    // Simplified Trails
    ctx.fillStyle = 'rgba(124, 58, 237, 0.3)';
    for (let i = 0; i < 3; i++) {
        const offset = -i * 10 * progress;
        const spread = ((i * 17) % 20 - 10) * progress;
        ctx.fillRect(-20 + offset, spread - 2, 40, 4);
    }

    // Main Slash - Replaced shadowBlur with bright stroke
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-10, -w / 2);
    ctx.quadraticCurveTo(20, 0, -10, w / 2);
    ctx.quadraticCurveTo(40, 0, -10, -w / 2);
    ctx.fill();

    ctx.strokeStyle = '#d8b4fe';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
};
export const drawInkSlash = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => { const maxDur = 25; const progress = 1 - (p.duration! / maxDur); ctx.save(); ctx.translate(p.pos.x, p.pos.y); ctx.rotate(p.rotation || 0); const r = p.radius * (0.8 + progress * 0.2); ctx.fillStyle = '#000000'; ctx.beginPath(); const points = 30; for (let i = 0; i <= points; i++) { const a = (i / points) * Math.PI * 2; const offset = Math.sin(a * 10 + time * 0.5) * 10; ctx.lineTo(Math.cos(a) * (r + offset), Math.sin(a) * (r + offset)); } ctx.fill(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4 * (1 - progress); ctx.beginPath(); ctx.moveTo(-r * 1.2, 0); ctx.lineTo(r * 1.2, 0); ctx.stroke(); ctx.fillStyle = '#1e293b'; for (let i = 0; i < 8; i++) { const a = Math.random() * Math.PI * 2; const d = r + Math.random() * 30; const s = 4 + Math.random() * 6; ctx.fillRect(Math.cos(a) * d, Math.sin(a) * d, s, s); } ctx.restore(); };
export const drawElementalSword = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => { ctx.save(); ctx.translate(p.pos.x, p.pos.y); ctx.rotate(p.rotation || 0); const length = 40; const width = 8; const element = p.element || 'METAL'; const drawHandle = (color: string, guardColor: string, gripColor: string) => { ctx.fillStyle = guardColor; ctx.beginPath(); ctx.moveTo(-width, 0); ctx.lineTo(width, 0); ctx.lineTo(0, 4); ctx.fill(); ctx.fillStyle = color; ctx.fillRect(-2, 2, 4, 12); ctx.fillStyle = gripColor; ctx.fillRect(-2, 5, 4, 1); ctx.fillRect(-2, 9, 4, 1); ctx.fillStyle = guardColor; ctx.beginPath(); ctx.arc(0, 14, 3, 0, Math.PI * 2); ctx.fill(); }; if (element === 'METAL') { ctx.shadowBlur = 10; ctx.shadowColor = '#facc15'; drawHandle('#e2e8f0', '#facc15', '#94a3b8'); const grad = ctx.createLinearGradient(0, -length, 0, 0); grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.5, '#e2e8f0'); grad.addColorStop(1, '#94a3b8'); ctx.fillStyle = grad; ctx.beginPath(); ctx.moveTo(0, -length); ctx.lineTo(width, 0); ctx.lineTo(0, 5); ctx.lineTo(-width, 0); ctx.fill(); ctx.fillStyle = '#facc15'; ctx.fillRect(-1, -length * 0.8, 2, length * 0.8); if (Math.floor(time * 0.2) % 10 === 0) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -length * 0.8, 3, 0, Math.PI * 2); ctx.fill(); } } else if (element === 'WOOD') { ctx.shadowBlur = 5; ctx.shadowColor = '#22c55e'; ctx.fillStyle = '#78350f'; ctx.fillRect(-2, 0, 4, 14); ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.ellipse(-5, 2, 4, 8, Math.PI / 4, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(5, 2, 4, 8, -Math.PI / 4, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#15803d'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(width, -10, 0, -length); ctx.quadraticCurveTo(-width, -10, 0, 0); ctx.stroke(); ctx.fillStyle = '#4ade80'; ctx.fill(); ctx.fillStyle = '#facc15'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(width, -10 - i * 10); ctx.lineTo(width + 4, -10 - i * 10 - 2); ctx.lineTo(width, -10 - i * 10 - 4); ctx.fill(); } ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.ellipse(0, -length / 2, 4, 8, Math.PI / 4, 0, Math.PI * 2); ctx.fill(); } else if (element === 'WATER') { ctx.shadowBlur = 8; ctx.shadowColor = '#38bdf8'; drawHandle('#0c4a6e', '#38bdf8', '#0ea5e9'); ctx.fillStyle = 'rgba(56, 189, 248, 0.8)'; ctx.beginPath(); ctx.moveTo(0, -length); for (let y = -length; y < 0; y += 5) { const wave = Math.sin(y * 0.3 + time * 0.2) * 3; ctx.lineTo(width + wave, y); } ctx.lineTo(0, 5); for (let y = 0; y > -length; y -= 5) { const wave = Math.sin(y * 0.3 + time * 0.2) * 3; ctx.lineTo(-width + wave, y); } ctx.fill(); ctx.fillStyle = '#fff'; if (Math.random() > 0.8) { ctx.beginPath(); ctx.arc((Math.random() - 0.5) * 10, -length / 2 + (Math.random() - 0.5) * 20, 2, 0, Math.PI * 2); ctx.fill(); } } else if (element === 'FIRE') { ctx.shadowBlur = 15; ctx.shadowColor = '#ef4444'; drawHandle('#1c1917', '#7f1d1d', '#b91c1c'); ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.moveTo(0, -length); ctx.lineTo(width * 1.5, 0); ctx.lineTo(0, 5); ctx.lineTo(-width * 1.5, 0); ctx.fill(); ctx.fillStyle = '#ef4444'; ctx.beginPath(); const flick = Math.sin(time * 0.5) * 2; ctx.moveTo(0, -length - 5 + flick); ctx.lineTo(width, -length / 2); ctx.lineTo(width + flick, 0); ctx.lineTo(0, 5); ctx.lineTo(-width - flick, 0); ctx.lineTo(-width, -length / 2); ctx.fill(); ctx.fillStyle = '#fef08a'; ctx.fillRect(-2, -length / 2, 4, length / 2); } else if (element === 'EARTH') { ctx.shadowBlur = 5; ctx.shadowColor = '#000'; drawHandle('#78350f', '#92400e', '#573010'); ctx.fillStyle = '#78350f'; ctx.fillRect(-width, -length, width * 2, length); ctx.fillStyle = '#b45309'; ctx.fillRect(-width + 2, -length + 2, width * 2 - 4, length - 4); ctx.strokeStyle = '#000'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-width + 4, -length + 10); ctx.lineTo(0, -length + 20); ctx.lineTo(-2, -length + 25); ctx.stroke(); } ctx.restore(); };
export const drawWindDragon = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => { if (!p.trail) p.trail = []; p.trail.unshift({ x: p.pos.x, y: p.pos.y }); if (p.trail.length > 30) p.trail.pop(); ctx.save(); ctx.strokeStyle = '#4ade80'; ctx.lineWidth = p.radius; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; if (p.trail.length > 2) { ctx.beginPath(); ctx.moveTo(p.trail[0].x, p.trail[0].y); for (let i = 1; i < p.trail.length; i++) { const point = p.trail[i]; const size = p.radius * (1 - i / p.trail.length); ctx.lineWidth = size; ctx.lineTo(point.x, point.y); if (i % 3 === 0) { ctx.save(); ctx.translate(point.x, point.y); ctx.fillStyle = 'rgba(255, 255, 255, 0.3)'; ctx.beginPath(); ctx.arc(0, 0, size * 0.5, 0, Math.PI * 2); ctx.fill(); ctx.restore(); } } ctx.shadowBlur = 15; ctx.shadowColor = '#22c55e'; ctx.stroke(); ctx.shadowBlur = 0; } ctx.translate(p.pos.x, p.pos.y); const angle = Math.atan2(p.velocity.y, p.velocity.x); ctx.rotate(angle); ctx.fillStyle = '#22c55e'; ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-10, -15); ctx.lineTo(-5, 0); ctx.lineTo(-10, 15); ctx.fill(); ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(-5, -5, 3, 0, Math.PI * 2); ctx.arc(5, 5, 2, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#ecfccb'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(10, 5); ctx.quadraticCurveTo(20, 10, 5, 20); ctx.moveTo(10, -5); ctx.quadraticCurveTo(20, -10, 5, -20); ctx.stroke(); ctx.restore(); };
export const drawSlash = (ctx: CanvasRenderingContext2D, p: Entity, isProjectile: boolean = false) => { const maxDur = p.maxDuration || 15; const isBlood = p.color === '#ef4444'; ctx.save(); ctx.translate(p.pos.x, p.pos.y); ctx.rotate(p.rotation || 0); if (isProjectile) { const r = p.radius || 60; const arcLength = Math.PI / 3; const steps = 30; ctx.fillStyle = isBlood ? '#fca5a5' : '#fff'; for (let i = 0; i < steps; i++) { const angle = -arcLength / 2 + (i / steps) * arcLength; const x = Math.cos(angle) * r; const y = Math.sin(angle) * r; ctx.fillRect(x, y, 4, 6); } ctx.fillStyle = isBlood ? '#7f1d1d' : '#000'; for (let j = 0; j < 3; j++) { const layerR = r - (j * 5 + 5); for (let i = 0; i < steps; i++) { if (Math.random() > 0.8) continue; const angle = -arcLength / 2 + (i / steps) * arcLength; const x = Math.cos(angle) * layerR; const y = Math.sin(angle) * layerR; const size = 4 + Math.random() * 4; ctx.fillRect(x - size / 2, y - size / 2, size, size); } } if (Math.random() > 0.3) { const angle = -arcLength / 2 + Math.random() * arcLength; const dist = r - Math.random() * 30; const size = 2 + Math.random() * 3; ctx.fillStyle = isBlood ? '#ef4444' : (Math.random() > 0.6 ? '#000' : 'rgba(0,0,0,0.5)'); ctx.fillRect(Math.cos(angle) * dist - 10 - Math.random() * 40, Math.sin(angle) * dist, size, size); } } else { if (p.alpha) ctx.globalAlpha = p.alpha; const progress = 1 - (p.duration! / maxDur); const swingProgress = 1 - Math.pow(1 - progress, 3); const totalArc = Math.PI / 2; const startAngle = -totalArc / 2; const endAngle = totalArc / 2; const currentEndAngle = startAngle + (endAngle - startAngle) * swingProgress; const r = p.radius; const drawKatana = (angle: number, alpha: number, type: 'SHADOW' | 'NORMAL' | 'GHOST') => { ctx.save(); ctx.rotate(angle); ctx.globalAlpha = alpha; const handleOffset = 10; const hiltLen = 20; const guardPos = handleOffset + hiltLen; const bladeLen = r - guardPos - 15; if (type === 'SHADOW') { ctx.fillStyle = isBlood ? 'rgba(50, 0, 0, 0.8)' : 'rgba(0, 0, 0, 0.8)'; ctx.fillRect(guardPos + 2, -2, bladeLen, 6); ctx.fillRect(handleOffset, -3, hiltLen, 6); } else if (type === 'GHOST') { const grad = ctx.createLinearGradient(guardPos, 0, guardPos + bladeLen, 0); if (isBlood) { grad.addColorStop(0, 'rgba(239, 68, 68, 0)'); grad.addColorStop(0.1, 'rgba(239, 68, 68, 0.3)'); grad.addColorStop(0.5, 'rgba(255, 200, 200, 0.1)'); grad.addColorStop(1, 'rgba(239, 68, 68, 0)'); } else { grad.addColorStop(0, 'rgba(255, 255, 255, 0)'); grad.addColorStop(0.1, 'rgba(186, 230, 253, 0.3)'); grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.1)'); grad.addColorStop(1, 'rgba(255, 255, 255, 0)'); } ctx.fillStyle = grad; ctx.globalCompositeOperation = 'lighter'; ctx.beginPath(); ctx.moveTo(guardPos + 5, -2); ctx.lineTo(guardPos + bladeLen, -4); ctx.lineTo(guardPos + bladeLen + 15, 0); ctx.lineTo(guardPos + bladeLen, 4); ctx.lineTo(guardPos + 5, 2); ctx.fill(); } else { ctx.fillStyle = '#e2e8f0'; ctx.fillRect(handleOffset, -3, hiltLen, 6); ctx.fillStyle = '#0f172a'; for (let k = 0; k < 4; k++) { const hx = handleOffset + 2 + k * 5; ctx.beginPath(); ctx.moveTo(hx, -3); ctx.lineTo(hx + 2, 3); ctx.lineTo(hx + 3, 3); ctx.lineTo(hx + 1, -3); ctx.fill(); ctx.beginPath(); ctx.moveTo(hx, 3); ctx.lineTo(hx + 2, -3); ctx.lineTo(hx + 3, -3); ctx.lineTo(hx + 1, 3); ctx.fill(); } ctx.fillStyle = '#f59e0b'; ctx.fillRect(handleOffset - 2, -3, 2, 6); ctx.fillStyle = '#d97706'; ctx.beginPath(); ctx.ellipse(guardPos, 0, 3, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fcd34d'; ctx.beginPath(); ctx.ellipse(guardPos, 0, 1.5, 6, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#b45309'; ctx.fillRect(guardPos + 1, -2, 4, 4); const grad = ctx.createLinearGradient(0, -5, 0, 5); if (isBlood) { grad.addColorStop(0, '#7f1d1d'); grad.addColorStop(0.5, '#ef4444'); grad.addColorStop(1, '#7f1d1d'); } else { grad.addColorStop(0, '#94a3b8'); grad.addColorStop(0.3, '#cbd5e1'); grad.addColorStop(0.5, '#f8fafc'); grad.addColorStop(0.6, '#e2e8f0'); grad.addColorStop(1, '#ffffff'); } ctx.fillStyle = grad; const bStart = guardPos + 5; ctx.beginPath(); ctx.moveTo(bStart, -2); ctx.lineTo(bStart + bladeLen, -1); ctx.lineTo(bStart + bladeLen + 8, 0); ctx.lineTo(bStart + bladeLen, 3); ctx.lineTo(bStart, 3); ctx.fill(); ctx.fillStyle = 'rgba(255, 255, 255, 0.4)'; for (let k = 0; k < bladeLen; k += 3) { const wave = (k % 6 === 0) ? 1 : 0; ctx.fillRect(bStart + k, 1 + wave, 2, 1); } const glintPos = (swingProgress * 2) % 1.5; if (glintPos < 1.0) { const glintX = bStart + bladeLen * glintPos; ctx.save(); ctx.beginPath(); ctx.rect(bStart, -3, bladeLen, 8); ctx.clip(); ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)'; ctx.lineWidth = 3; ctx.shadowBlur = 5; ctx.shadowColor = 'white'; ctx.beginPath(); ctx.moveTo(glintX, -5); ctx.lineTo(glintX - 15, 5); ctx.stroke(); ctx.restore(); } if (swingProgress < 0.8) { ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(bStart + 10, -12, bladeLen * 0.6, 1); ctx.fillRect(bStart + 20, 10, bladeLen * 0.4, 1); } } ctx.restore(); }; for (let i = 1; i <= 5; i++) { const lag = i * 0.05; const shadowAngle = currentEndAngle - lag; if (shadowAngle < startAngle) continue; const shadowAlpha = (1 - swingProgress) * 0.3 * (1 - i / 6); drawKatana(shadowAngle, shadowAlpha, 'SHADOW'); } if (swingProgress > 0.1 && swingProgress < 0.95) { for (let i = 1; i <= 3; i++) { const ghostAngle = currentEndAngle - (i * 0.06); if (ghostAngle > startAngle) { drawKatana(ghostAngle, 0.4 - (i * 0.1), 'GHOST'); } } } const steps = 120; const stepSize = (currentEndAngle - startAngle) / steps; for (let i = 0; i < steps; i++) { const angle = startAngle + i * stepSize; if (angle > currentEndAngle) continue; const globalPos = i / steps; const distFromTip = Math.abs(currentEndAngle - angle); let baseColor; if (isBlood) { if (distFromTip < 0.15) baseColor = '#fff'; else if (distFromTip < 0.35) baseColor = '#ef4444'; else baseColor = '#450a0a'; } else { if (distFromTip < 0.15) { baseColor = '#ffffff'; } else if (distFromTip < 0.35) { baseColor = Math.random() > 0.3 ? '#e2e8f0' : '#bae6fd'; } else { baseColor = '#000000'; } } let thickness = Math.sin(globalPos * Math.PI) * 50; if (thickness < 2) thickness = 2; if (Math.random() > 0.92) continue; const cx = Math.cos(angle) * r; const cy = Math.sin(angle) * r; const px = Math.cos(angle + Math.PI / 2); const py = Math.sin(angle + Math.PI / 2); const bleedWidth = thickness + 20; ctx.fillStyle = baseColor; ctx.globalAlpha = p.alpha ?? 0.7; for (let j = 0; j < 6; j++) { const offset = (Math.random() - 0.5) * bleedWidth; const size = Math.random() * 4 + 1; const jitterX = (Math.random() - 0.5) * 4; const jitterY = (Math.random() - 0.5) * 4; ctx.fillRect(cx + px * offset + jitterX, cy + py * offset + jitterY, size, size); } if (distFromTip < 0.3) ctx.fillStyle = isBlood ? '#fca5a5' : '#ffffff'; else ctx.fillStyle = baseColor; ctx.globalAlpha = 1.0; for (let j = 0; j < 3; j++) { const offset = (Math.random() - 0.5) * thickness; ctx.fillRect(cx + px * offset, cy + py * offset, 2, 2); } if (Math.random() > 0.9) { const sprayDist = bleedWidth * 0.8 + Math.random() * 20; const sprayOffset = (Math.random() > 0.5 ? 1 : -1) * sprayDist; ctx.fillStyle = isBlood ? '#7f1d1d' : '#000000'; ctx.globalAlpha = 0.6; ctx.fillRect(cx + px * sprayOffset, cy + py * sprayOffset, 2, 2); } } let mainSwordAlpha = 1.0; if (swingProgress > 0.4) { mainSwordAlpha = Math.max(0, 1.0 - Math.pow((swingProgress - 0.4) * 1.6, 2)); } drawKatana(currentEndAngle, mainSwordAlpha, 'NORMAL'); if (swingProgress > 0.1 && swingProgress < 0.8) { const speedFactor = Math.sin(swingProgress * Math.PI); const shakeCount = Math.floor(speedFactor * 12) + 3; for (let k = 0; k < shakeCount; k++) { const distAlongBlade = 20 + Math.random() * (r - 20); const particleX = Math.cos(currentEndAngle) * distAlongBlade; const particleY = Math.sin(currentEndAngle) * distAlongBlade; const tangent = currentEndAngle + Math.PI / 2; const jitterAmt = (Math.random() - 0.5) * 40 * speedFactor; const lagAmt = -Math.random() * 30 * speedFactor; const px = particleX + Math.cos(tangent) * jitterAmt + Math.cos(currentEndAngle) * lagAmt; const py = particleY + Math.sin(tangent) * jitterAmt + Math.sin(currentEndAngle) * lagAmt; const size = Math.random() * 3 + 1; let pColor = Math.random() > 0.6 ? '#000000' : '#ffffff'; if (isBlood) pColor = Math.random() > 0.6 ? '#7f1d1d' : '#ef4444'; ctx.fillStyle = pColor; ctx.globalAlpha = Math.random() * 0.8 + 0.2; ctx.fillRect(px, py, size, size); } } if (swingProgress < 0.9) { const tipAngle = currentEndAngle; const tipX = Math.cos(tipAngle) * r; const tipY = Math.sin(tipAngle) * r; ctx.fillStyle = isBlood ? '#450a0a' : '#000'; for (let k = 0; k < 4; k++) { if (Math.random() > 0.4) { const scatterD = Math.random() * 60; const scatterA = tipAngle + (Math.random() - 0.5) * 0.8; const sx = tipX + Math.cos(scatterA) * scatterD; const sy = tipY + Math.sin(scatterA) * scatterD; const s = Math.random() * 4 + 1; ctx.fillRect(sx, sy, s, s); } } if (swingProgress > 0.1 && swingProgress < 0.6) { ctx.fillStyle = isBlood ? '#fca5a5' : '#fff'; const sx = Math.cos(tipAngle) * (r * 0.8); const sy = Math.sin(tipAngle) * (r * 0.8); ctx.fillRect(sx + (Math.random() - 0.5) * 20, sy + (Math.random() - 0.5) * 20, 2, 2); } } } ctx.restore(); };
export const drawInkCyclone = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => { const maxDur = 25; const progress = 1 - (p.duration! / maxDur); const t = time; ctx.save(); ctx.translate(p.pos.x, p.pos.y); ctx.rotate(t * 0.5); const r = p.radius * (0.5 + progress * 0.5); ctx.fillStyle = '#000'; const spikes = 24; ctx.beginPath(); for (let i = 0; i <= spikes; i++) { const angle = (i / spikes) * Math.PI * 2; const jitter = Math.sin(t + i * 5) * 10; const dist = r + jitter; ctx.lineTo(Math.cos(angle) * dist, Math.sin(angle) * dist); } ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2); ctx.stroke(); ctx.fillStyle = '#000'; for (let i = 0; i < 8; i++) { const a = Math.random() * Math.PI * 2; const d = r + Math.random() * 40; const s = 4 + Math.random() * 6; ctx.fillRect(Math.cos(a) * d, Math.sin(a) * d, s, s); } ctx.restore(); };
export const drawBloodRitual = (ctx: CanvasRenderingContext2D, p: Entity) => { const maxDur = 40; const progress = 1 - (p.duration! / maxDur); ctx.save(); ctx.translate(p.pos.x, p.pos.y); ctx.globalAlpha = 1 - progress; ctx.fillStyle = '#ef4444'; ctx.strokeStyle = '#991b1b'; ctx.lineWidth = 3; const r = progress * 100; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); for (let i = 0; i < 10; i++) { const yOff = -progress * 80 - Math.random() * 20; const xOff = (Math.random() - 0.5) * 60; ctx.fillRect(xOff, yOff, 4, 4); } ctx.restore(); };
export const drawBlizzard = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => { const t = time; ctx.save(); ctx.translate(p.pos.x, p.pos.y); const lines = 12; const r = p.radius; ctx.rotate(t * 0.05); ctx.strokeStyle = 'rgba(186, 230, 253, 0.15)'; ctx.lineWidth = 40; ctx.beginPath(); for (let i = 0; i < lines; i++) { const angle = (i / lines) * Math.PI * 2; const dist = r * 0.6 + Math.sin(t * 0.1 + i) * (r * 0.2); const x = Math.cos(angle) * dist; const y = Math.sin(angle) * dist; ctx.moveTo(x, y); ctx.arc(0, 0, dist, angle, angle + 0.5); } ctx.stroke(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = '#fff'; const particles = 20; for (let i = 0; i < particles; i++) { const pAngle = (i / particles) * Math.PI * 2 + (t * 0.1 * (i % 2 === 0 ? 1 : -0.5)); const pDist = (r * 0.2) + ((t * 20 + i * 50) % (r * 0.8)); const px = Math.cos(pAngle) * pDist; const py = Math.sin(pAngle) * pDist; const size = (Math.sin(t * 0.2 + i) + 1.5) * 2; ctx.beginPath(); ctx.arc(px, py, size, 0, Math.PI * 2); ctx.fill(); } ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)'; ctx.lineWidth = 2; ctx.setLineDash([10, 20]); ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); };
export const drawAurora = (ctx: CanvasRenderingContext2D, time: number) => { const t = time * 0.001; const gradient = ctx.createLinearGradient(0, 0, 0, INTERNAL_HEIGHT * 0.6); gradient.addColorStop(0, 'rgba(56, 189, 248, 0.0)'); gradient.addColorStop(0.3, 'rgba(56, 189, 248, 0.15)'); gradient.addColorStop(0.6, 'rgba(168, 85, 247, 0.15)'); gradient.addColorStop(1, 'rgba(168, 85, 247, 0.0)'); ctx.save(); ctx.fillStyle = gradient; ctx.globalCompositeOperation = 'screen'; ctx.beginPath(); ctx.moveTo(0, INTERNAL_HEIGHT); for (let x = 0; x <= INTERNAL_WIDTH; x += 10) { const y = (INTERNAL_HEIGHT * 0.2) + Math.sin(x * 0.005 + t) * 50 + Math.sin(x * 0.01 + t * 2) * 30; ctx.lineTo(x, y); } ctx.lineTo(INTERNAL_WIDTH, 0); ctx.lineTo(0, 0); ctx.fill(); ctx.restore(); };
export const drawDragon = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => { ctx.save(); ctx.translate(p.pos.x, p.pos.y); const angle = Math.atan2(p.velocity.y, p.velocity.x); ctx.rotate(angle); ctx.fillStyle = '#10b981'; ctx.shadowBlur = 15; ctx.shadowColor = '#10b981'; ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(-10, -15); ctx.lineTo(-5, 0); ctx.lineTo(-10, 15); ctx.fill(); ctx.fillStyle = 'rgba(16, 185, 129, 0.5)'; ctx.beginPath(); ctx.arc(-15, 0, 10, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(5, -5, 2, 0, Math.PI * 2); ctx.arc(5, 5, 2, 0, Math.PI * 2); ctx.fill(); ctx.restore(); };

export const drawTornado = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    const height = 180;
    const maxRadius = p.radius * 1.5;
    const minRadius = p.radius * 0.2;

    const renderList: {
        z: number,
        draw: (ctx: CanvasRenderingContext2D) => void
    }[] = [];

    const numLeaves = 80;
    const numWindStrands = 20;

    for (let i = 0; i < numLeaves; i++) {
        const speed = 0.002;
        const progress = (time * speed + (i / numLeaves)) % 1.0;

        const currentRadius = minRadius + (maxRadius - minRadius) * Math.pow(progress, 2);

        const spiralFreq = 20.0;
        const angle = -time * 0.03 + progress * spiralFreq + (i * 10);

        const x = Math.cos(angle) * currentRadius;
        const y = -progress * height;
        const z = Math.sin(angle) * currentRadius;

        let color = '#facc15';
        if (progress < 0.2) color = '#451a03';
        else if (progress < 0.4) color = '#991b1b';
        else if (progress < 0.7) color = '#ea580c';

        renderList.push({
            z: z,
            draw: (c) => {
                c.save();
                c.translate(x, y);
                const scale = 0.6 + (z / maxRadius) * 0.4;
                c.scale(scale, scale);
                c.rotate(angle + time * 0.1);
                c.fillStyle = color;
                c.beginPath();
                c.ellipse(0, 0, 8, 4, Math.PI / 4, 0, Math.PI * 2);
                c.fill();
                c.strokeStyle = 'rgba(0,0,0,0.2)';
                c.lineWidth = 1;
                c.beginPath(); c.moveTo(-8, 0); c.lineTo(8, 0); c.stroke();
                c.restore();
            }
        });
    }

    for (let i = 0; i < numWindStrands; i++) {
        const speed = 0.003;
        const progress = (time * speed + (i / numWindStrands)) % 1.0;
        const currentRadius = minRadius + (maxRadius - minRadius) * Math.pow(progress, 2);
        const currentHeight = -progress * height;
        const angle = -time * 0.04 + progress * 12.0 + (i * 5);
        const z = Math.sin(angle) * currentRadius;

        renderList.push({
            z: z,
            draw: (c) => {
                c.strokeStyle = `rgba(250, 204, 21, ${0.4 * Math.sin(progress * Math.PI)})`;
                c.lineWidth = 2 + progress * 3;
                c.beginPath();
                c.ellipse(0, currentHeight, currentRadius, currentRadius * 0.3, 0, angle, angle + 1.5);
                c.stroke();
            }
        });
    }

    renderList.sort((a, b) => a.z - b.z);

    ctx.fillStyle = 'rgba(69, 26, 3, 0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 0, minRadius * 2, minRadius, 0, 0, Math.PI * 2);
    ctx.fill();

    renderList.forEach(item => item.draw(ctx));

    ctx.restore();
};

export const drawLeaf = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => { ctx.save(); ctx.translate(p.pos.x, p.pos.y); const rotation = (p.rotation || 0) + time * 0.05 + (p.id ? parseFloat(p.id.substring(2)) || 0 : 0); ctx.rotate(rotation); ctx.fillStyle = p.color || '#22c55e'; ctx.beginPath(); ctx.ellipse(0, 0, p.radius, p.radius * 0.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); };
export const drawImpactBurst = (ctx: CanvasRenderingContext2D, p: Entity) => { const maxDur = p.maxDuration || 20; const progress = 1 - (p.duration! / maxDur); const r = p.radius + progress * 20; ctx.save(); ctx.translate(p.pos.x, p.pos.y); ctx.strokeStyle = p.color; ctx.lineWidth = 2 * (1 - progress); ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r, 0); ctx.lineTo(0, r); ctx.lineTo(-r, 0); ctx.closePath(); ctx.stroke(); ctx.restore(); };
export const drawDebris = (ctx: CanvasRenderingContext2D, p: Entity) => { ctx.save(); ctx.translate(p.pos.x, p.pos.y); ctx.rotate(p.rotation || 0); ctx.fillStyle = p.color; ctx.globalAlpha = p.alpha ?? 1; ctx.fillRect(-p.radius, -p.radius, p.radius * 2, p.radius * 2); ctx.restore(); };
export const drawHanLiSprite = (ctx: CanvasRenderingContext2D, entity: Entity, palette: any, time: number) => {
    // [V3.3 Scale Adjustment] Match Xuanmen Height (~85px)
    ctx.save();
    ctx.scale(1.4, 1.4);
    ctx.translate(0, -12);

    const t = time * 0.05; const isAttacking = entity.attackAnim && entity.attackAnim > 0; const hover = Math.sin(t) * 2 - 6; ctx.translate(0, hover); const robeSway = Math.sin(t * 1.5) * 1.5; const hairSway = Math.sin(t * 2.0 + 1) * 2; const headRadius = 9; const neckHeight = 3; const torsoHeight = 24; const legHeight = 10; const footY = 16; const torsoTop = footY - legHeight - torsoHeight; const headCenterY = torsoTop - neckHeight - headRadius + 1;

    // --- CLOUD RENDER START ---
    ctx.save();
    ctx.translate(0, footY + 8);

    const vx = entity.velocity.x;
    const vy = entity.velocity.y;
    const speed = Math.hypot(vx, vy);

    if (speed > 0.5) {
        const trailLen = Math.min(speed, 8.0);
        const dirX = vx / speed;
        const dirY = vy / speed;

        for (let i = 1; i <= 3; i++) {
            const lag = i * 0.15;
            const wobble = Math.sin(t * 10 + i * 2) * 2;
            const tx = -dirX * (i * 6 + trailLen) + (-dirY * wobble);
            const ty = -dirY * (i * 6 + trailLen) + (dirX * wobble);

            const trailSize = (1.0 - i * 0.25) * 0.8;
            const trailAlpha = (0.6 - i * 0.15) * Math.min(1.0, speed / 2);

            ctx.save();
            ctx.translate(tx, ty);
            ctx.scale(trailSize, trailSize);
            ctx.fillStyle = `rgba(255, 255, 255, ${trailAlpha})`;
            ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
            if (i === 1) {
                ctx.strokeStyle = `rgba(255, 255, 255, ${trailAlpha * 0.5})`;
                ctx.lineWidth = 2;
                ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(-15, 0); ctx.stroke();
            }
            ctx.restore();
        }
    }

    const cloudAlpha = 0.8 + Math.sin(t * 3) * 0.15;
    const cloudPulse = 0.9 + Math.sin(t * 2) * 0.05;

    ctx.scale(cloudPulse, cloudPulse);

    ctx.fillStyle = `rgba(255, 255, 255, ${cloudAlpha})`;
    ctx.beginPath(); ctx.ellipse(0, 4, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-12, 2, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(12, 2, 7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -3, 8, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
    // --- CLOUD RENDER END ---

    ctx.save(); ctx.translate(0, torsoTop + 10); ctx.rotate(-Math.PI / 6); const scabbardLen = 38; ctx.fillStyle = '#334155'; ctx.fillRect(-3, -scabbardLen / 2, 6, scabbardLen); ctx.fillStyle = palette.ACCENT; ctx.fillRect(-3, scabbardLen / 2 - 4, 6, 4); if (!isAttacking) { ctx.fillStyle = '#94a3b8'; ctx.fillRect(-2, -scabbardLen / 2 - 12, 4, 12); ctx.fillStyle = palette.ACCENT; ctx.fillRect(-5, -scabbardLen / 2, 10, 3); ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -scabbardLen / 2 - 12); ctx.quadraticCurveTo(5 + hairSway, -scabbardLen / 2 - 5, 2 + hairSway, -scabbardLen / 2); ctx.stroke(); } ctx.restore(); ctx.fillStyle = palette.HAIR; ctx.beginPath(); ctx.moveTo(-9, headCenterY); ctx.quadraticCurveTo(-14 + hairSway, torsoTop + 10, -10 + hairSway, torsoTop + 30); ctx.lineTo(10 + hairSway, torsoTop + 30); ctx.quadraticCurveTo(14 + hairSway, torsoTop + 10, 9, headCenterY); ctx.fill(); ctx.fillStyle = palette.SKIN; ctx.fillRect(-3, torsoTop - neckHeight, 6, neckHeight + 2); const bootHeight = 12; const bootWidth = 7; const bootTop = footY - bootHeight; ctx.fillStyle = '#0a0a0a'; ctx.fillRect(-9, bootTop, bootWidth, bootHeight); ctx.fillRect(-11, footY - 4, bootWidth + 2, 6); ctx.fillStyle = '#262626'; ctx.fillRect(-11, footY - 4, 2, 6); ctx.fillStyle = '#0a0a0a'; ctx.fillRect(2, bootTop, bootWidth, bootHeight); ctx.fillRect(2, footY - 4, bootWidth + 2, 6); ctx.fillStyle = '#262626'; ctx.fillRect(9, footY - 4, 2, 6); ctx.fillStyle = palette.ROBE_INNER; ctx.beginPath(); ctx.moveTo(-5, torsoTop); ctx.lineTo(5, torsoTop); ctx.lineTo(0, torsoTop + 10); ctx.fill(); ctx.fillStyle = palette.ROBE_BASE; ctx.beginPath(); ctx.moveTo(-9, torsoTop); ctx.lineTo(-4, torsoTop); ctx.lineTo(-4, torsoTop + torsoHeight + 4); ctx.lineTo(-10 + robeSway, torsoTop + torsoHeight + 4); ctx.fill(); ctx.beginPath(); ctx.moveTo(9, torsoTop); ctx.lineTo(4, torsoTop); ctx.lineTo(4, torsoTop + torsoHeight + 4); ctx.lineTo(10 + robeSway, torsoTop + torsoHeight + 4); ctx.fill(); ctx.fillStyle = palette.ACCENT; ctx.fillRect(-4, torsoTop, 1, torsoHeight + 4); ctx.fillRect(3, torsoTop, 1, torsoHeight + 4); const beltY = torsoTop + torsoHeight * 0.6; ctx.fillStyle = palette.ROBE_DARK; ctx.fillRect(-9, beltY, 18, 5); ctx.fillStyle = '#a7f3d0'; ctx.fillRect(-2, beltY, 4, 5); ctx.fillStyle = palette.ROBE_BASE; ctx.beginPath(); ctx.moveTo(-9, torsoTop + 4); ctx.lineTo(-15, torsoTop + 16); ctx.lineTo(-11, torsoTop + 22); ctx.lineTo(-9, torsoTop + 18); ctx.fill(); ctx.fillStyle = palette.ACCENT; ctx.fillRect(-15, torsoTop + 16, 4, 2); ctx.fillStyle = palette.ROBE_BASE; ctx.beginPath(); ctx.moveTo(9, torsoTop + 4); ctx.lineTo(15, torsoTop + 16); ctx.lineTo(11, torsoTop + 22); ctx.lineTo(9, torsoTop + 18); ctx.fill(); ctx.fillStyle = palette.ACCENT; ctx.fillRect(11, torsoTop + 16, 4, 2); ctx.save(); ctx.translate(10, beltY + 2); const breath = Math.sin(t * 3); const scale = 1.0 + breath * 0.1; ctx.scale(scale, scale); ctx.rotate(Math.PI / 8 + Math.sin(t * 2) * 0.1); ctx.fillStyle = palette.GOURD || '#a3e635'; ctx.beginPath(); ctx.arc(0, 3, 4, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(0, -3, 2.5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(-2, 1, 2, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#ef4444'; ctx.fillRect(-1, -6, 2, 2); ctx.restore(); ctx.fillStyle = palette.SKIN; ctx.beginPath(); ctx.ellipse(0, headCenterY, headRadius, headRadius + 1, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = palette.HAIR; ctx.beginPath(); ctx.arc(0, headCenterY - 10, 5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = palette.ACCENT; ctx.fillRect(-6, headCenterY - 10, 12, 1); ctx.fillStyle = palette.HAIR; ctx.beginPath(); ctx.moveTo(-9, headCenterY - 6); ctx.lineTo(-10, headCenterY + 4); ctx.lineTo(-8, headCenterY + 8); ctx.lineTo(-6, headCenterY - 2); ctx.fill(); ctx.beginPath(); ctx.moveTo(9, headCenterY - 6); ctx.lineTo(10, headCenterY + 4); ctx.lineTo(8, headCenterY + 8); ctx.lineTo(6, headCenterY - 2); ctx.fill(); ctx.beginPath(); ctx.arc(0, headCenterY - 7, 10, 0, Math.PI, false); ctx.fill(); ctx.fillStyle = '#0f172a'; ctx.fillRect(-5, headCenterY - 1, 2, 2); ctx.fillRect(3, headCenterY - 1, 2, 2); ctx.fillStyle = '#854d0e'; ctx.fillRect(-1, headCenterY + 3, 2, 1);
    ctx.restore(); // [V3.3] End Scale
};

// 🎨 提取自图1的高级配色板
const XUANMEN_PALETTE = {
    SKIN: '#fce7cf',
    HAIR: '#1e1b4b', // 深蓝黑
    ROBE_DARK: '#172554', // 内衬深蓝
    ROBE_MAIN: '#1e40af', // 主色蓝
    ROBE_LIGHT: '#3b82f6', // 高光蓝
    GOLD_DARK: '#b45309', // 金边暗部
    GOLD_MAIN: '#f59e0b', // 金边亮部
    GOLD_LIGHT: '#fcd34d', // 金色高光
    BELT: '#451a03',      // 皮带
    ACCENT_GREY: '#334155' // 护甲灰
};

const drawXuanmenHighFidelity = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    ctx.save();

    // 基础呼吸动画 (身体上下微动)
    const breathe = Math.sin(time * 0.05) * 1.5;
    ctx.translate(0, breathe);

    // 翻转处理 (根据朝向)
    // Note: entity.facing might be 0, 1, -1. checking < 0 handles Left.
    if (entity.facing && entity.facing < 0) {
        ctx.scale(-1, 1);
    }

    // --- 1. 背后的飘带 (Ribbons) [最底层] ---
    // 使用正弦波模拟飘动
    const ribbonSway = Math.sin(time * 0.1) * 5;
    const ribbonSway2 = Math.cos(time * 0.08) * 5;

    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.strokeStyle = XUANMEN_PALETTE.ROBE_DARK;

    // 左飘带
    ctx.beginPath();
    ctx.moveTo(-10, -35); // 肩膀起点
    ctx.bezierCurveTo(-25, -30, -35 + ribbonSway, -10, -40 + ribbonSway2, 10);
    ctx.stroke();

    // 右飘带
    ctx.beginPath();
    ctx.moveTo(10, -35);
    ctx.bezierCurveTo(25, -30, 35 - ribbonSway, -10, 40 - ribbonSway2, 10);
    ctx.stroke();

    // --- 2. 下半身/裙摆 (Skirt/Tabard) ---
    // 使用梯形和曲线，而不是矩形
    ctx.fillStyle = XUANMEN_PALETTE.ROBE_DARK;
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(12, 0);
    ctx.lineTo(18, 25); // 裙摆向外扩散
    ctx.quadraticCurveTo(0, 30, -18, 25); // 底部圆弧
    ctx.fill();

    // 前摆 (Front Flap) - 有金边
    ctx.fillStyle = XUANMEN_PALETTE.ROBE_MAIN;
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(8, 0);
    ctx.lineTo(10, 22);
    ctx.lineTo(-10, 22);
    ctx.fill();

    // 前摆金边纹路
    ctx.strokeStyle = XUANMEN_PALETTE.GOLD_MAIN;
    ctx.lineWidth = 2;
    ctx.stroke();

    // --- 3. 躯干与护甲 (Torso & Armor) ---
    // 胸部
    ctx.fillStyle = XUANMEN_PALETTE.ROBE_MAIN;
    ctx.fillRect(-11, -28, 22, 28); // 稍微加高一点覆盖脖子根部

    // 领口 (V型交领)
    ctx.fillStyle = XUANMEN_PALETTE.GOLD_DARK;
    ctx.beginPath();
    ctx.moveTo(-11, -28);
    ctx.lineTo(0, -12); // 领口稍微调高
    ctx.lineTo(11, -28);
    ctx.lineTo(11, -16); // 厚度
    ctx.lineTo(0, -2);
    ctx.lineTo(-11, -16);
    ctx.fill();

    // 腰带 (Belt)
    ctx.fillStyle = XUANMEN_PALETTE.BELT;
    ctx.fillRect(-10, -2, 20, 4);
    // 腰带扣 (Buckle)
    ctx.fillStyle = XUANMEN_PALETTE.GOLD_LIGHT;
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();

    // --- 4. 肩甲 (Pauldrons) ---
    const drawPauldron = (xOffset: number) => {
        ctx.fillStyle = XUANMEN_PALETTE.ACCENT_GREY;
        ctx.beginPath();
        // 略微上移
        ctx.moveTo(xOffset, -28);
        ctx.quadraticCurveTo(xOffset + (xOffset > 0 ? 12 : -12), -28, xOffset + (xOffset > 0 ? 14 : -14), -20);
        ctx.lineTo(xOffset + (xOffset > 0 ? 10 : -10), -14);
        ctx.lineTo(xOffset, -14);
        ctx.fill();

        // 金边
        ctx.strokeStyle = XUANMEN_PALETTE.GOLD_MAIN;
        ctx.lineWidth = 1.5;
        ctx.stroke();
    };
    drawPauldron(-12);
    drawPauldron(12);

    // --- 5. 宽袖 (Wide Sleeves) ---
    const armSway = Math.sin(time * 0.1 + 1) * 2;

    const drawSleeve = (isLeft: boolean) => {
        const dir = isLeft ? -1 : 1;
        const startX = dir * 15; // 稍微收紧一点肩膀
        const startY = -24;      // 提高手臂连接点，更接近肩膀

        ctx.fillStyle = XUANMEN_PALETTE.ROBE_MAIN;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        // 外侧曲线
        ctx.quadraticCurveTo(startX + (dir * 20), startY + 12, startX + (dir * 18) + armSway, startY + 28);
        // 内侧收回
        ctx.lineTo(startX + (dir * 8) + armSway, startY + 25);
        ctx.quadraticCurveTo(startX + (dir * 5), startY + 12, startX, startY + 5);
        ctx.fill();

        // 袖口金边
        ctx.strokeStyle = XUANMEN_PALETTE.GOLD_MAIN;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(startX + (dir * 18) + armSway, startY + 28);
        ctx.lineTo(startX + (dir * 8) + armSway, startY + 25);
        ctx.stroke();

        // 手 (Hands)
        ctx.fillStyle = XUANMEN_PALETTE.SKIN;
        ctx.beginPath();
        ctx.arc(startX + (dir * 8) + armSway, startY + 25, 3.5, 0, Math.PI * 2);
        ctx.fill();
    };

    drawSleeve(true);  // 左袖
    drawSleeve(false); // 右袖

    // --- 6. 头部 (Head) - 进一步优化比例 ---
    const headY = -37;  // 再次降低头部 (之前是-40)，缩短脖子
    const headRadius = 9;

    // 脖子 (Neck) - 短而精干
    ctx.fillStyle = XUANMEN_PALETTE.SKIN;
    ctx.beginPath();
    ctx.moveTo(-4, -28);  // 根部接衣领
    ctx.lineTo(4, -28);
    ctx.lineTo(4, headY + headRadius - 1); // 稍微插入头部
    ctx.lineTo(-4, headY + headRadius - 1);
    ctx.fill();

    // 脖子阴影（增加立体感）
    ctx.fillStyle = 'rgba(0,0,0,0.1)';
    ctx.fillRect(-5, -28, 10, 4);

    // 脸型
    ctx.fillStyle = XUANMEN_PALETTE.SKIN;
    ctx.beginPath();
    ctx.ellipse(0, headY, headRadius, headRadius + 1, 0, 0, Math.PI * 2);
    ctx.fill();

    // 头发 (Hair Base)
    ctx.fillStyle = XUANMEN_PALETTE.HAIR;
    ctx.beginPath();
    // 发际线
    ctx.arc(0, headY - 3, headRadius + 0.5, Math.PI, 0);
    ctx.fill();

    // 两侧头发/鬓角 - 稍微内收，不那么炸
    ctx.beginPath();
    ctx.moveTo(-headRadius, headY - 3);
    ctx.lineTo(-headRadius - 0.5, headY + 5);
    ctx.lineTo(-headRadius + 2, headY + 8);
    ctx.lineTo(-headRadius + 2, headY);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(headRadius, headY - 3);
    ctx.lineTo(headRadius + 0.5, headY + 5);
    ctx.lineTo(headRadius - 2, headY + 8);
    ctx.lineTo(headRadius - 2, headY);
    ctx.fill();

    // 刘海
    ctx.fillStyle = XUANMEN_PALETTE.HAIR;
    ctx.beginPath();
    ctx.arc(0, headY - 5, 10, 0, Math.PI, false);
    ctx.fill();

    // 束发冠
    ctx.fillStyle = XUANMEN_PALETTE.GOLD_MAIN;
    ctx.fillRect(-5, headY - 18, 10, 6);

    // 发髻
    ctx.fillStyle = XUANMEN_PALETTE.HAIR;
    ctx.beginPath();
    ctx.arc(0, headY - 20, 5, 0, Math.PI * 2);
    ctx.fill();

    // 发簪
    ctx.strokeStyle = XUANMEN_PALETTE.GOLD_LIGHT;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, headY - 18);
    ctx.lineTo(12, headY - 18);
    ctx.stroke();

    // 飘带
    ctx.strokeStyle = XUANMEN_PALETTE.ROBE_DARK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(5, headY - 18);
    ctx.quadraticCurveTo(15, headY - 14, 18 + ribbonSway * 0.5, headY + 5);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-5, headY - 18);
    ctx.quadraticCurveTo(-15, headY - 14, -18 + ribbonSway * 0.5, headY + 5);
    ctx.stroke();

    // --- 7. 五官 ---
    ctx.fillStyle = '#0f172a';

    // 眉毛
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(-6, headY - 1); ctx.lineTo(-2, headY);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(6, headY - 1); ctx.lineTo(2, headY);
    ctx.stroke();

    // 眼睛
    ctx.fillRect(-5, headY + 2, 2, 2);
    ctx.fillRect(3, headY + 2, 2, 2);

    // 嘴巴
    ctx.fillStyle = '#854d0e';
    ctx.fillRect(-1, headY + 6, 2, 1);

    ctx.restore();
};

// 🎨 攻击状态专用绘制函数 (Attack Pose with Magic Circle) - High Fidelity v7
const drawCultivatorAttack = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    ctx.save();

    // 1. 震动效果 (施法时的能量爆发感)
    const shake = Math.sin(time * 0.5) * 1;
    ctx.translate(shake, 0);

    // 翻转处理 (根据朝向)
    const dir = entity.facing && entity.facing < 0 ? -1 : 1;
    if (dir < 0) ctx.scale(-1, 1);

    // --- Palette Definition (High Fidelity) ---
    const P = {
        SKIN: '#fce7cf',
        HAIR: '#0f172a',
        ROBE_DARK: '#172554',
        ROBE_MID: '#1e40af',
        ROBE_LIGHT: '#3b82f6',
        GOLD_DARK: '#b45309',
        GOLD_MID: '#f59e0b',
        GOLD_LIGHT: '#fcd34d',
        BELT: '#451a03',
        ACCENT_GREY: '#334155'
    };

    // --- 1. 后层元素 (Back Layer) ---

    // A. 后飘带 (Back Ribbons) - S形狂舞
    const fastSway = Math.sin(time * 0.2) * 8;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.strokeStyle = P.ROBE_DARK;

    ctx.beginPath();
    ctx.moveTo(-10, -35);
    ctx.bezierCurveTo(-30, -45, -50 + fastSway, -25, -60 - fastSway, -5);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(10, -35);
    ctx.bezierCurveTo(30, -45, 50 - fastSway, -25, 60 + fastSway, -5);
    ctx.stroke();

    // B. 后手臂 (Back Arm - Left Hand - Mudra/Thrust)
    // 原来的前手动作（捏诀）移到后层
    ctx.save();
    ctx.translate(-12, -32); // 肩部 (Back Shoulder)

    // 袖子：向前/自然下垂
    ctx.fillStyle = P.ROBE_DARK; // Back Arm uses Dark
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-5, -5, -10, 0); // Elbow
    ctx.lineTo(-20, 10); // Wrist
    ctx.quadraticCurveTo(-15, 15, -5, 20); // Sleeve hanging
    ctx.quadraticCurveTo(0, 5, 0, 0);
    ctx.fill();

    // 手掌 (捏诀) - Positioned lower/back
    ctx.fillStyle = P.SKIN;
    ctx.beginPath(); ctx.arc(-21, 10, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();


    // --- 2. 身体姿态 (Body - Wide Stance) ---

    // C. 下半身 (Skirt/Legs) - 马步
    ctx.fillStyle = P.ROBE_DARK; // 内衬/后摆
    ctx.beginPath();
    ctx.moveTo(-16, -10);
    ctx.lineTo(16, -10);
    ctx.lineTo(28, 25);   // 右腿
    ctx.quadraticCurveTo(0, 32, -28, 25); // 底部连线
    ctx.lineTo(-16, -10);
    ctx.fill();

    // 外罩前摆 (Outer Robe)
    ctx.fillStyle = P.ROBE_MID;
    ctx.beginPath();
    ctx.moveTo(-16, -28); // 上接躯干
    ctx.lineTo(16, -28);
    ctx.lineTo(18, 20);   // 前摆飘起
    ctx.quadraticCurveTo(0, 28, -18, 20);
    ctx.lineTo(-16, -28);
    ctx.fill();

    // 金边细节
    ctx.strokeStyle = P.GOLD_MID;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-18, 20);
    ctx.quadraticCurveTo(0, 28, 18, 20);
    ctx.stroke();
    // 垂下的装饰带
    ctx.fillStyle = P.GOLD_MID;
    ctx.fillRect(-3, -10, 6, 25);
    ctx.fillStyle = P.GOLD_LIGHT;
    ctx.fillRect(-1, -10, 2, 22);

    // D. 躯干 (Torso)
    ctx.fillStyle = P.ROBE_MID;
    ctx.beginPath();
    ctx.moveTo(-14, -28);
    ctx.lineTo(14, -28);
    ctx.lineTo(12, -10); // 收腰
    ctx.lineTo(-12, -10);
    ctx.fill();

    // 领口 (V-Neck)
    ctx.fillStyle = P.ROBE_DARK;
    ctx.beginPath();
    ctx.moveTo(-14, -28); ctx.lineTo(0, -15); ctx.lineTo(14, -28); ctx.fill();
    ctx.strokeStyle = P.GOLD_MID;
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-14, -28); ctx.lineTo(0, -15); ctx.lineTo(14, -28); ctx.stroke();

    // 腰带 & 扣
    ctx.fillStyle = P.BELT;
    ctx.fillRect(-13, -12, 26, 5);
    ctx.fillStyle = P.GOLD_MID;
    ctx.beginPath(); ctx.arc(0, -9.5, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = P.GOLD_LIGHT;
    ctx.beginPath(); ctx.arc(0, -9.5, 3, 0, Math.PI * 2); ctx.fill();

    // 肩甲 (Pauldrons)
    const drawPauldron = (x: number) => {
        ctx.fillStyle = P.ACCENT_GREY;
        ctx.beginPath();
        ctx.moveTo(x, -28);
        ctx.quadraticCurveTo(x + (x > 0 ? 12 : -12), -30, x + (x > 0 ? 14 : -14), -22);
        ctx.lineTo(x, -24);
        ctx.fill();
        ctx.strokeStyle = P.GOLD_MID; ctx.lineWidth = 1; ctx.stroke();
    };
    drawPauldron(-12);
    drawPauldron(12);

    // --- 3. 头部 (Head) ---
    const headY = -40;

    // 脸 (侧颜/3/4侧)
    ctx.fillStyle = P.SKIN;
    ctx.beginPath(); ctx.ellipse(0, headY, 9, 10, 0, 0, Math.PI * 2); ctx.fill();

    // 头发
    ctx.fillStyle = P.HAIR;
    ctx.beginPath(); ctx.arc(0, headY - 3, 9.5, Math.PI, 0);
    ctx.lineTo(9.5, headY + 5); ctx.lineTo(-9.5, headY + 5); ctx.fill();

    // 金冠 (Crown) - 更加精细
    ctx.fillStyle = P.GOLD_MID;
    ctx.fillRect(-6, headY - 15, 12, 5);
    ctx.fillStyle = P.HAIR; // 发包
    ctx.beginPath(); ctx.arc(0, headY - 16, 5, Math.PI, 0); ctx.fill();
    // 发簪
    ctx.strokeStyle = P.GOLD_LIGHT; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-12, headY - 14); ctx.lineTo(12, headY - 14); ctx.stroke();

    // 表情 (Angry/Focus)
    ctx.fillStyle = '#000';
    ctx.fillRect(-6, headY, 3, 2); // Eye L
    ctx.fillRect(3, headY, 3, 2); // Eye R
    ctx.strokeStyle = '#000'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-7, headY - 3); ctx.lineTo(-3, headY - 1); ctx.stroke(); // Brow L
    ctx.beginPath(); ctx.moveTo(7, headY - 3); ctx.lineTo(3, headY - 1); ctx.stroke(); // Brow R


    // --- 4. 前层元素 (Front Layer) ---

    // E. 前手臂 (Front Arm - Right Hand - Raised High Casting)
    // 原来的后手动作（举手）移到前层
    ctx.save();
    ctx.translate(12, -30); // 肩部 (Front Shoulder)

    // 袖子：高举，袖口垂下被吹开
    ctx.fillStyle = P.ROBE_MID;
    ctx.beginPath();
    ctx.moveTo(0, 0); // Shoulder
    ctx.quadraticCurveTo(15, -20, 22, -25); // Raise Arm forward/up
    ctx.lineTo(30, -15); // Wrist
    ctx.quadraticCurveTo(25, 0, 10, 5); // Sleeve drape
    ctx.fill();

    // 金边
    ctx.strokeStyle = P.GOLD_MID; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(30, -15); ctx.quadraticCurveTo(25, 0, 10, 5); ctx.stroke();

    // 手掌
    ctx.fillStyle = P.SKIN;
    ctx.beginPath(); ctx.arc(26, -28, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();


    // --- F. 核心特效：黄金符文法阵 (Magic Rune Circle) ---
    // 位置：与前手(Raised Front Hand)对应
    // Front Shoulder (12, -30) -> Hand approx (12+14, -30-2 or so?)
    // Manual tuning for visual alignment with new Front Hand

    ctx.save();
    ctx.translate(40, -55); // 前上方 (Front/Up)

    // 旋转动画
    ctx.rotate(time * 0.05);

    // 光晕
    ctx.shadowBlur = 15;
    ctx.shadowColor = P.GOLD_LIGHT;

    // 外圈
    ctx.strokeStyle = P.GOLD_LIGHT;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.stroke();

    // 内构
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.rect(-14, -14, 28, 28); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(17, 10); ctx.lineTo(-17, 10); ctx.closePath(); ctx.stroke();

    // 粒子产生点
    ctx.shadowBlur = 0;
    ctx.restore();

    // --- G. 能量粒子 (Particles) ---
    const pY = (time * 0.15) % 30;
    ctx.fillStyle = 'rgba(252, 211, 77, 0.7)';
    ctx.beginPath(); ctx.arc(0 - Math.sin(pY) * 5, 10 - pY, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(35 + Math.sin(pY) * 5, -5 - pY, 2, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
};

export const drawXuanmenSprite = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    ctx.save();
    const t = time * 0.05;

    // Check if performing action - SIMPLIFIED: Only use attackAnim
    const isCasting = entity.attackAnim && entity.attackAnim > 0;
    const castProgress = isCasting ? entity.attackAnim / (entity.maxAttackAnim || 24) : 0;

    const hover = Math.sin(t) * 3 - 5;
    ctx.translate(0, hover);

    // Palette (Taoist Blue/Gold)
    const C_SKIN = '#fce7cf';
    const C_ROBE_DEEP = '#172554';
    const C_ROBE_MAIN = '#1e40af';
    const C_GOLD = '#fbbf24';
    const C_HAIR = '#1e1b4b';

    if (isCasting) {
        // High Quality Attack Pose with Magic Circle (v6) - V5 (Sync V5, Micro-Stance)
        drawCultivatorAttackV5(ctx, entity, time);
    } else {
        // High Quality Frontal Model - V5 (Slim, Windy, Full Detail)
        drawXuanmenHighFidelityV5(ctx, entity, time);
    }
    ctx.restore();
};

// =====================================================================
// FIVE ELEMENTS SPIRIT GUARDIANS (拟人化五行守护灵)
// =====================================================================
export const drawFiveElementsSpirit = (ctx: CanvasRenderingContext2D, entity: Entity, time: number, phase: number) => {
    ctx.save();
    // Render BEHIND player: translate slightly up and apply ghost effect
    const float = Math.sin(time * 0.05) * 5;
    ctx.translate(entity.pos.x, entity.pos.y - 45 + float); // Float above/behind head

    // Global Spirit Appearance
    ctx.globalAlpha = 0.6; // Semi-transparent phantom

    // Scale slightly larger than player to look like a guardian
    // Mirrors player facing? No, Spirits usually look forward or at enemies. Let's keep them centered.
    ctx.scale(1.2, 1.2);

    switch (phase) {
        case 0: // METAL (Gold - The Armored Warlord)
            drawMetalSpirit(ctx, time);
            break;
        case 1: // WOOD (Green - The Forest Goddess)
            drawWoodSpirit(ctx, time);
            break;
        case 2: // WATER (Blue - The Dragon Nymph)
            drawWaterSpirit(ctx, time);
            break;
        case 3: // FIRE (Red - The Flame Asura)
            drawFireSpirit(ctx, time);
            break;
        case 4: // EARTH (Brown - The Stone Golem)
            drawEarthSpirit(ctx, time);
            break;
    }

    ctx.restore();
};

const drawMetalSpirit = (ctx: CanvasRenderingContext2D, time: number) => {
    // Sharp, Geometric, Golden
    const t = time * 0.1;

    // 1. Halo of Blades
    ctx.save();
    ctx.rotate(t * 0.5);
    for (let i = 0; i < 6; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.fillStyle = `rgba(253, 224, 71, 0.4)`;
        ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(4, -45); ctx.lineTo(0, -55); ctx.lineTo(-4, -45); ctx.fill();
    }
    ctx.restore();

    // 2. Body (Armored Torso)
    ctx.fillStyle = '#fef08a'; // Pale Gold
    ctx.beginPath();
    ctx.moveTo(-10, -15);
    ctx.lineTo(10, -15);
    ctx.lineTo(6, 10);
    ctx.lineTo(-6, 10);
    ctx.fill();

    // 3. Head (Helmet)
    ctx.fillStyle = '#fbbf24'; // Deep Gold
    ctx.beginPath(); ctx.moveTo(0, -25); ctx.lineTo(7, -15); ctx.lineTo(0, -12); ctx.lineTo(-7, -15); ctx.fill();
    // Plume
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -25); ctx.quadraticCurveTo(5, -30, 8, -22); ctx.stroke();

    // 4. Floating Arms (Disembodied Gauntlets)
    const armFloat = Math.cos(t) * 3;
    const drawGauntlet = (x: number) => {
        ctx.fillStyle = '#ecc94b';
        ctx.fillRect(x - 4, -5 + armFloat, 8, 12);
        ctx.fillStyle = '#fff'; // Energy Fist
        ctx.beginPath(); ctx.arc(x, 7 + armFloat, 4, 0, Math.PI * 2); ctx.fill();
    };
    drawGauntlet(-18);
    drawGauntlet(18);
};

const drawWoodSpirit = (ctx: CanvasRenderingContext2D, time: number) => {
    // Flowing, Organic, Green
    const t = time * 0.05;
    const sway = Math.sin(t) * 3;

    // 1. Aura of Leaves
    for (let i = 0; i < 5; i++) {
        const angle = (i / 5) * Math.PI * 2 + t;
        const lx = Math.cos(angle) * 25;
        const ly = Math.sin(angle) * 5; // Flat orbit
        ctx.fillStyle = '#86efac';
        ctx.beginPath(); ctx.ellipse(lx, ly, 3, 2, angle, 0, Math.PI * 2); ctx.fill();
    }

    // 2. Body (Dress)
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.bezierCurveTo(-10, -5, -15 + sway, 15, -10, 20); // Skirt Left
    ctx.lineTo(10, 20);
    ctx.bezierCurveTo(15 + sway, 15, 10, -5, 0, -15); // Skirt Right
    ctx.fill();

    // 3. Head (Flower)
    ctx.fillStyle = '#fce7f3'; // Pink skin
    ctx.beginPath(); ctx.arc(0, -18, 5, 0, Math.PI * 2); ctx.fill();
    // Hair/Vines
    ctx.strokeStyle = '#15803d'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -23); ctx.bezierCurveTo(-10, -18, -10, -5, -5, 0); ctx.stroke();
    // Flower Pin
    ctx.fillStyle = '#ec4899'; ctx.beginPath(); ctx.arc(-4, -20, 2, 0, Math.PI * 2); ctx.fill();
};

const drawWaterSpirit = (ctx: CanvasRenderingContext2D, time: number) => {
    // Fluid, Mermaid-like, Blue
    const t = time * 0.06;
    const wave = Math.sin(t * 2) * 2;

    // 1. Water Ring (Bubble)
    ctx.save();
    ctx.scale(1, 0.3);
    ctx.strokeStyle = 'rgba(147, 197, 253, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 40, 25, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    // 2. Tail (Mermaid) - Curving
    ctx.fillStyle = '#3b82f6';
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.quadraticCurveTo(-10 - wave, 15, 0, 25); // Tail tip
    ctx.quadraticCurveTo(10 - wave, 15, 6, 0);
    ctx.fill();
    // Fin
    ctx.fillStyle = '#60a5fa';
    ctx.beginPath(); ctx.moveTo(0, 25); ctx.lineTo(-8, 32); ctx.lineTo(8, 32); ctx.fill();

    // 3. Torso & Head
    ctx.fillStyle = '#bfdbfe'; // Pale Blue Skin
    ctx.fillRect(-5, -15, 10, 15);
    ctx.beginPath(); ctx.arc(0, -18, 5, 0, Math.PI * 2); ctx.fill();

    // 4. Flowing Hair (Water)
    ctx.fillStyle = 'rgba(37, 99, 235, 0.7)';
    ctx.beginPath();
    ctx.moveTo(0, -23);
    ctx.bezierCurveTo(12, -18, 15 + wave, 0, 10, 10); // Long hair right
    ctx.bezierCurveTo(-15 - wave, 0, -12, -18, 0, -23); // Long hair left
    ctx.fill();
};

const drawFireSpirit = (ctx: CanvasRenderingContext2D, time: number) => {
    // Wild, Many-armed, Red
    const t = time * 0.2; // Fast flicker

    // 1. Core Flame
    ctx.globalCompositeOperation = 'lighter';
    const flick = (Math.random() - 0.5) * 2;
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(-8, 10);
    ctx.quadraticCurveTo(-12, -10, 0 + flick, -30); // Flame tip
    ctx.quadraticCurveTo(12, -10, 8, 10);
    ctx.fill();

    // 2. Asura Arms (4 arms)
    ctx.strokeStyle = '#fca5a5';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';

    // Upper Arms
    ctx.beginPath(); ctx.moveTo(-6, -5); ctx.lineTo(-18, -15 + Math.sin(t) * 3); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -5); ctx.lineTo(18, -15 - Math.sin(t) * 3); ctx.stroke();
    // Lower Arms
    ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-15, 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(15, 10); ctx.stroke();

    // 3. Face Mask
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath(); ctx.moveTo(-4, -18); ctx.lineTo(4, -18); ctx.lineTo(0, -26); ctx.fill();

    // Eyes
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-2, -22, 1, 1); ctx.fillRect(1, -22, 1, 1);
};

const drawEarthSpirit = (ctx: CanvasRenderingContext2D, time: number) => {
    // Bulky, Golem, Brown
    const hover = Math.sin(time * 0.03) * 2;

    // 1. Orbiting Rocks
    for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + time * 0.02;
        const rx = Math.cos(a) * 22;
        const ry = Math.sin(a) * 8;
        ctx.fillStyle = '#78350f';
        ctx.fillRect(rx - 2, ry - 2, 4, 4);
    }

    // 2. Chest Block
    ctx.translate(0, hover);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(-12, -15, 24, 20); // Big square chest

    // 3. Shoulders
    ctx.fillStyle = '#b45309';
    ctx.beginPath(); ctx.arc(-14, -15, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(14, -15, 8, 0, Math.PI * 2); ctx.fill();

    // 4. Head (Small block)
    ctx.fillStyle = '#572e0d';
    ctx.fillRect(-5, -24, 10, 9);
    // Single Eye
    ctx.fillStyle = '#fcd34d';
    ctx.fillRect(-1, -20, 2, 2);

};

export const drawProp = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    if (p.propType === PropType.BARREL) {
        const sway = Math.sin(time * 0.05) * 0.1;
        ctx.rotate(sway);

        const tasselSway = Math.sin(time * 0.1 + 1) * 3;
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.moveTo(0, 15);
        ctx.lineTo(0 + tasselSway, 30);
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#b91c1c';
        ctx.stroke();

        ctx.fillStyle = '#b91c1c';
        ctx.beginPath();
        ctx.arc(0 + tasselSway, 30, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0 + tasselSway, 30);
        ctx.lineTo(-3 + tasselSway * 1.2, 40);
        ctx.lineTo(3 + tasselSway * 1.2, 40);
        ctx.fill();

        const pulse = Math.sin(time * 0.1) * 0.5 + 0.5;
        const glowGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 16);
        glowGrad.addColorStop(0, '#facc15');
        glowGrad.addColorStop(0.6, '#ef4444');
        glowGrad.addColorStop(1, '#991b1b');

        ctx.fillStyle = glowGrad;
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 10 + pulse * 10;

        ctx.beginPath();
        ctx.ellipse(0, 0, 14, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.strokeStyle = 'rgba(69, 10, 10, 0.3)';
        ctx.lineWidth = 1;

        ctx.beginPath();
        ctx.ellipse(0, -8, 11, 3, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(0, 8, 11, 3, 0, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#451a03';
        ctx.fillRect(-8, -19, 16, 4);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(-6, -20, 12, 2);

        ctx.fillStyle = '#451a03';
        ctx.fillRect(-6, 16, 12, 3);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(-4, 18, 8, 2);

        ctx.fillStyle = '#fef08a';
        ctx.globalAlpha = 0.8 + pulse * 0.2;
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1.0;

        if (pulse > 0.8) {
            ctx.strokeStyle = 'rgba(254, 202, 202, 0.3)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(0, 0, 18, 0, Math.PI * 2);
            ctx.stroke();
        }

    }
    else if (p.propType === PropType.CHEST) {
        const wobble = p.propActive ? Math.sin(time * 0.05) * 1.5 : 0;
        ctx.translate(0, wobble);

        const width = 36;
        const height = 24;
        const depth = 8;

        ctx.fillStyle = '#78350f';
        ctx.fillRect(-width / 2, -height / 2, width, height);

        ctx.fillStyle = '#451a03';
        ctx.fillRect(-width / 2, -5, width, 1);
        ctx.fillRect(-width / 2, 5, width, 1);

        ctx.fillStyle = '#f59e0b';
        const cSize = 4;
        ctx.fillRect(-width / 2, -height / 2, cSize, height);
        ctx.fillRect(width / 2 - cSize, -height / 2, cSize, height);

        const lidGrad = ctx.createLinearGradient(0, -height / 2 - depth, 0, -height / 2);
        lidGrad.addColorStop(0, '#a16207');
        lidGrad.addColorStop(1, '#713f12');
        ctx.fillStyle = lidGrad;
        ctx.beginPath();
        ctx.arc(0, -height / 2, width / 2, Math.PI, 0);
        ctx.fill();

        ctx.fillStyle = '#fcd34d';
        ctx.fillRect(-4, -height / 2 - depth + 2, 8, height + depth - 2);

        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(0, -2, 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(0, -2, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(0, -3, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0, -3); ctx.lineTo(1.5, 1); ctx.lineTo(-1.5, 1);
        ctx.fill();

        if (p.propActive && Math.random() > 0.92) {
            ctx.fillStyle = '#fff';
            const sx = (Math.random() - 0.5) * width * 1.2;
            const sy = (Math.random() - 0.5) * height * 1.5 - 10;
            ctx.beginPath();
            ctx.moveTo(sx, sy - 2); ctx.lineTo(sx + 1, sy); ctx.lineTo(sx, sy + 2); ctx.lineTo(sx - 1, sy);
            ctx.fill();
        }
    }

    ctx.restore();
};

// 🎨 玄门高保真绘制 V2 (优化头部比例与发型)
const drawXuanmenHighFidelityV2 = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    ctx.save();

    // 基础呼吸动画 (身体上下微动)
    const breathe = Math.sin(time * 0.05) * 1.5;
    ctx.translate(0, breathe);

    // 翻转处理
    if (entity.facing && entity.facing < 0) {
        ctx.scale(-1, 1);
    }

    // --- 1. 背后的飘带 (Ribbons) ---
    const ribbonSway = Math.sin(time * 0.1) * 5;
    const ribbonSway2 = Math.cos(time * 0.08) * 5;

    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.strokeStyle = XUANMEN_PALETTE.ROBE_DARK;

    ctx.beginPath();
    ctx.moveTo(-10, -35);
    ctx.bezierCurveTo(-25, -30, -35 + ribbonSway, -10, -40 + ribbonSway2, 10);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(10, -35);
    ctx.bezierCurveTo(25, -30, 35 - ribbonSway, -10, 40 - ribbonSway2, 10);
    ctx.stroke();

    // --- 2. 下半身/裙摆 ---
    ctx.fillStyle = XUANMEN_PALETTE.ROBE_DARK;
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(12, 0);
    ctx.lineTo(18, 25);
    ctx.quadraticCurveTo(0, 30, -18, 25);
    ctx.fill();

    // 前摆
    ctx.fillStyle = XUANMEN_PALETTE.ROBE_MAIN;
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(8, 0);
    ctx.lineTo(10, 22);
    ctx.lineTo(-10, 22);
    ctx.fill();

    ctx.strokeStyle = XUANMEN_PALETTE.GOLD_MAIN;
    ctx.lineWidth = 2;
    ctx.stroke();

    // --- 3. 躯干与护甲 ---
    // 胸部：稍微加高一点覆盖脖子根部
    ctx.fillStyle = XUANMEN_PALETTE.ROBE_MAIN;
    ctx.fillRect(-11, -28, 22, 28);

    // 领口
    ctx.fillStyle = XUANMEN_PALETTE.GOLD_DARK;
    ctx.beginPath();
    ctx.moveTo(-11, -28);
    ctx.lineTo(0, -12); // 领口稍微调高
    ctx.lineTo(11, -28);
    ctx.lineTo(11, -16);
    ctx.lineTo(0, -2);
    ctx.lineTo(-11, -16);
    ctx.fill();

    // 腰带
    ctx.fillStyle = XUANMEN_PALETTE.BELT;
    ctx.fillRect(-10, -2, 20, 4);
    ctx.fillStyle = XUANMEN_PALETTE.GOLD_LIGHT;
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();

    // --- 4. 肩甲 ---
    const drawPauldron = (xOffset: number) => {
        ctx.fillStyle = XUANMEN_PALETTE.ACCENT_GREY;
        ctx.beginPath();
        ctx.moveTo(xOffset, -28);
        ctx.quadraticCurveTo(xOffset + (xOffset > 0 ? 12 : -12), -28, xOffset + (xOffset > 0 ? 14 : -14), -20);
        ctx.lineTo(xOffset + (xOffset > 0 ? 10 : -10), -14);
        ctx.lineTo(xOffset, -14);
        ctx.fill();

        ctx.strokeStyle = XUANMEN_PALETTE.GOLD_MAIN;
        ctx.lineWidth = 1.5;
        ctx.stroke();
    };
    drawPauldron(-12);
    drawPauldron(12);

    // --- 5. 宽袖 ---
    const armSway = Math.sin(time * 0.1 + 1) * 2;
    const drawSleeve = (isLeft: boolean) => {
        const dir = isLeft ? -1 : 1;
        const startX = dir * 15; // 收紧肩膀
        const startY = -24;      // 提高连接点

        ctx.fillStyle = XUANMEN_PALETTE.ROBE_MAIN;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.quadraticCurveTo(startX + (dir * 20), startY + 12, startX + (dir * 18) + armSway, startY + 28);
        ctx.lineTo(startX + (dir * 8) + armSway, startY + 25);
        ctx.quadraticCurveTo(startX + (dir * 5), startY + 12, startX, startY + 5);
        ctx.fill();

        ctx.strokeStyle = XUANMEN_PALETTE.GOLD_MAIN;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(startX + (dir * 18) + armSway, startY + 28);
        ctx.lineTo(startX + (dir * 8) + armSway, startY + 25);
        ctx.stroke();

        // 手
        ctx.fillStyle = XUANMEN_PALETTE.SKIN;
        ctx.beginPath();
        ctx.arc(startX + (dir * 8) + armSway, startY + 25, 3.5, 0, Math.PI * 2);
        ctx.fill();
    };
    drawSleeve(true);
    drawSleeve(false);

    // --- 6. 头部 (Head) - V2 改进版 ---
    const headY = -37;  // 降低头部 -37
    const headRadius = 9;

    // 脖子
    ctx.fillStyle = XUANMEN_PALETTE.SKIN;
    ctx.beginPath();
    ctx.moveTo(-4, -28);
    ctx.lineTo(4, -28);
    ctx.lineTo(4, headY + headRadius - 1);
    ctx.lineTo(-4, headY + headRadius - 1);
    ctx.fill();

    // 脖子阴影
    ctx.fillStyle = 'rgba(0,0,0,0.1)';
    ctx.fillRect(-4, -28, 8, 3);

    // 脸型
    ctx.fillStyle = XUANMEN_PALETTE.SKIN;
    ctx.beginPath();
    ctx.ellipse(0, headY, headRadius, headRadius + 1, 0, 0, Math.PI * 2);
    ctx.fill();

    // 头发 (露出额头)
    ctx.fillStyle = XUANMEN_PALETTE.HAIR;

    // 头顶
    ctx.beginPath();
    ctx.arc(0, headY - 2, 9.5, Math.PI, 0);
    ctx.fill();

    // 鬓角 (收窄)
    ctx.beginPath();
    ctx.moveTo(-9, headY - 2);
    ctx.lineTo(-9.5, headY + 4);
    ctx.lineTo(-8, headY + 8);
    ctx.lineTo(-7, headY + 4);
    ctx.lineTo(-7, headY - 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(9, headY - 2);
    ctx.lineTo(9.5, headY + 4);
    ctx.lineTo(8, headY + 8);
    ctx.lineTo(7, headY + 4);
    ctx.lineTo(7, headY - 2);
    ctx.fill();

    // 刘海 (改进：更短，露出前面)
    ctx.beginPath();
    ctx.moveTo(-4, headY - 8);
    ctx.quadraticCurveTo(0, headY - 6, 4, headY - 8);
    ctx.lineTo(10, headY - 10);
    ctx.lineTo(-10, headY - 10);
    ctx.fill();

    // 金冠
    ctx.fillStyle = XUANMEN_PALETTE.GOLD_MAIN;
    ctx.fillRect(-5, headY - 16, 10, 5);

    // 发髻
    ctx.fillStyle = XUANMEN_PALETTE.HAIR;
    ctx.beginPath();
    ctx.arc(0, headY - 18, 5, 0, Math.PI * 2);
    ctx.fill();

    // 发簪
    ctx.strokeStyle = XUANMEN_PALETTE.GOLD_LIGHT;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, headY - 16);
    ctx.lineTo(12, headY - 16);
    ctx.stroke();

    // 冠上飘带
    ctx.strokeStyle = XUANMEN_PALETTE.ROBE_DARK;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(5, headY - 16);
    ctx.quadraticCurveTo(15, headY - 12, 18 + ribbonSway * 0.5, headY + 5);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-5, headY - 16);
    ctx.quadraticCurveTo(-15, headY - 12, -18 + ribbonSway * 0.5, headY + 5);
    ctx.stroke();

    // --- 7. 五官 ---
    ctx.fillStyle = '#0f172a';

    // 眉毛
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(-6, headY - 2); ctx.lineTo(-2, headY - 1);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(6, headY - 2); ctx.lineTo(2, headY - 1);
    ctx.stroke();

    // 眼睛
    ctx.fillRect(-5, headY + 1, 2, 2);
    ctx.fillRect(3, headY + 1, 2, 2);

    // 嘴巴
    ctx.fillStyle = '#854d0e';
    ctx.fillRect(-1, headY + 5, 2, 1);

    ctx.restore();
};

// 🎨 玄门攻击姿态 V2 (High Fidelity Attack with Improved Face/Cloth)
// 🎨 玄门待机/移动 V3 (Open Robe & Visible Legs)
const drawXuanmenHighFidelityV3 = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    ctx.save();
    const P = XUANMEN_PALETTE;

    // 呼吸动画
    const breathY = Math.sin(time * 0.002) * 1;
    ctx.translate(0, breathY);

    // 翻转
    const dir = entity.facing && entity.facing < 0 ? -1 : 1;
    if (dir < 0) ctx.scale(-1, 1);

    // --- 1. 后层元素 ---

    // 后飘带 (Ribbons)
    const sway = Math.sin(time * 0.003) * 5;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.strokeStyle = P.ROBE_DARK;
    ctx.beginPath(); ctx.moveTo(-12, -35); ctx.bezierCurveTo(-30, -35, -45 + sway, -15, -50 + sway, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(12, -35); ctx.bezierCurveTo(30, -35, 45 - sway, -15, 50 - sway, 0); ctx.stroke();

    // 后摆 (Inner Lining) - 深色衬底
    ctx.fillStyle = '#0f172a'; // Deep Dark
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(14, 0);
    ctx.lineTo(18, 28);
    ctx.lineTo(-18, 28);
    ctx.fill();

    // --- 2. 腿部 (Legs & Boots) - 立姿 ---
    ctx.fillStyle = P.ROBE_DARK; // 裤子颜色

    // 左腿
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(-10, 25); // 裤脚
    ctx.lineTo(-4, 25);
    ctx.lineTo(-2, 0);
    ctx.fill();

    // 右腿
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(10, 25);
    ctx.lineTo(4, 25);
    ctx.lineTo(2, 0);
    ctx.fill();

    // 靴子
    ctx.fillStyle = P.BELT;
    // 左靴
    ctx.beginPath(); ctx.ellipse(-7, 27, 4, 2, 0, 0, Math.PI * 2); ctx.fill();
    // 右靴
    ctx.beginPath(); ctx.ellipse(7, 27, 4, 2, 0, 0, Math.PI * 2); ctx.fill();


    // --- 3. 下摆 (Robe Flaps - Open Style) ---

    // 侧边大身 (Side Robes) - 分左右两片，露出中间腿部
    ctx.fillStyle = P.ROBE_MAIN;

    // 左片 (Left Flap)
    ctx.beginPath();
    ctx.moveTo(-11, -2); // Waist
    ctx.lineTo(-11, 22); // Outer Hem
    ctx.lineTo(-4, 20);  // Inner Hem (Shorter to reveal leg)
    ctx.lineTo(-4, -2);
    ctx.fill();
    // 左片金边
    ctx.strokeStyle = P.GOLD_MAIN; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-11, 22); ctx.lineTo(-4, 20); ctx.lineTo(-4, 10); ctx.stroke();

    // 右片 (Right Flap)
    ctx.fillStyle = P.ROBE_MAIN;
    ctx.beginPath();
    ctx.moveTo(11, -2);
    ctx.lineTo(11, 22);
    ctx.lineTo(4, 20);
    ctx.lineTo(4, -2);
    ctx.fill();
    // 右片金边
    ctx.beginPath(); ctx.moveTo(11, 22); ctx.lineTo(4, 20); ctx.lineTo(4, 10); ctx.stroke();

    // 中央垂片 (Central Panel) - 较短，装饰性
    ctx.fillStyle = P.ROBE_MAIN; // 或稍深/稍浅
    ctx.beginPath();
    ctx.moveTo(-3, -2);
    ctx.lineTo(3, -2);
    ctx.lineTo(4, 15);
    ctx.lineTo(0, 18); // Pointy tip
    ctx.lineTo(-4, 15);
    ctx.fill();
    // 中央金边纹理
    ctx.strokeStyle = P.GOLD_LIGHT; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-3, 15); ctx.lineTo(0, 18); ctx.lineTo(3, 15); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 12); ctx.stroke(); // 中线


    // --- 4. 上半身 (Torso) ---
    // D. 躯干
    ctx.fillStyle = P.ROBE_MAIN;
    ctx.fillRect(-11, -28, 22, 28); // Standard Torso

    // 领口
    ctx.fillStyle = P.GOLD_DARK;
    ctx.beginPath();
    ctx.moveTo(-11, -28); ctx.lineTo(0, -12); ctx.lineTo(11, -28); ctx.lineTo(11, -16); ctx.lineTo(0, -2); ctx.lineTo(-11, -16); ctx.fill();

    // 腰带
    ctx.fillStyle = P.BELT;
    ctx.fillRect(-10, -2, 20, 4);
    ctx.fillStyle = P.GOLD_LIGHT;
    ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fill();

    // 肩甲
    const drawPauldron = (xOffset: number) => {
        ctx.fillStyle = P.ACCENT_GREY;
        ctx.beginPath();
        ctx.moveTo(xOffset, -28);
        ctx.quadraticCurveTo(xOffset + (xOffset > 0 ? 12 : -12), -28, xOffset + (xOffset > 0 ? 14 : -14), -20);
        ctx.lineTo(xOffset + (xOffset > 0 ? 10 : -10), -14);
        ctx.lineTo(xOffset, -14);
        ctx.fill();
        ctx.strokeStyle = P.GOLD_MAIN; ctx.lineWidth = 1; ctx.stroke();
    };
    drawPauldron(-12);
    drawPauldron(12);

    // 手臂 (Arms) - 自然下垂
    ctx.fillStyle = P.ROBE_MAIN;
    const armWiggle = Math.sin(time * 0.005) * 2;
    // 左臂
    ctx.beginPath();
    ctx.moveTo(-16, -24);
    ctx.lineTo(-24 - armWiggle, -5);
    ctx.lineTo(-18 - armWiggle, 0);
    ctx.lineTo(-12, -20);
    ctx.fill();
    ctx.fillStyle = P.SKIN; ctx.beginPath(); ctx.arc(-21 - armWiggle, -2, 3, 0, Math.PI * 2); ctx.fill();
    // 右臂
    ctx.fillStyle = P.ROBE_MAIN;
    ctx.beginPath();
    ctx.moveTo(16, -24);
    ctx.lineTo(24 + armWiggle, -5);
    ctx.lineTo(18 + armWiggle, 0);
    ctx.lineTo(12, -20);
    ctx.fill();
    ctx.fillStyle = P.SKIN; ctx.beginPath(); ctx.arc(21 + armWiggle, -2, 3, 0, Math.PI * 2); ctx.fill();


    // --- 5. 头部 (Head) ---
    const headY = -37;
    const headRadius = 9;

    // 脖子
    ctx.fillStyle = P.SKIN;
    ctx.beginPath(); ctx.moveTo(-4, -28); ctx.lineTo(4, -28); ctx.lineTo(4, headY + headRadius - 1); ctx.lineTo(-4, headY + headRadius - 1); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.1)'; ctx.fillRect(-4, -28, 8, 3); // Shadow

    // 脸
    ctx.fillStyle = P.SKIN;
    ctx.beginPath(); ctx.ellipse(0, headY, headRadius, headRadius + 1, 0, 0, Math.PI * 2); ctx.fill();

    // 头发
    ctx.fillStyle = P.HAIR;
    ctx.beginPath(); ctx.arc(0, headY - 2, 9.5, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-9, headY - 2); ctx.lineTo(-9.5, headY + 4); ctx.lineTo(-8, headY + 8); ctx.lineTo(-7, headY + 4); ctx.lineTo(-7, headY - 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(9, headY - 2); ctx.lineTo(9.5, headY + 4); ctx.lineTo(8, headY + 8); ctx.lineTo(7, headY + 4); ctx.lineTo(7, headY - 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-4, headY - 8); ctx.quadraticCurveTo(0, headY - 6, 4, headY - 8); ctx.lineTo(10, headY - 10); ctx.lineTo(-10, headY - 10); ctx.fill();

    // 冠
    ctx.fillStyle = P.GOLD_MAIN; ctx.fillRect(-5, headY - 16, 10, 5);
    ctx.fillStyle = P.HAIR; ctx.beginPath(); ctx.arc(0, headY - 18, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = P.GOLD_LIGHT; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-12, headY - 16); ctx.lineTo(12, headY - 16); ctx.stroke();
    // 冠带
    ctx.strokeStyle = P.ROBE_DARK; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(5, headY - 16); ctx.quadraticCurveTo(15, headY - 12, 18, headY + 5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-5, headY - 16); ctx.quadraticCurveTo(-15, headY - 12, -18, headY + 5); ctx.stroke();

    // 五官
    ctx.fillStyle = '#0f172a'; ctx.lineWidth = 1; ctx.strokeStyle = '#0f172a';
    ctx.beginPath(); ctx.moveTo(-7, headY - 2); ctx.lineTo(-2, headY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(7, headY - 2); ctx.lineTo(2, headY); ctx.stroke();
    ctx.fillRect(-5, headY + 1, 2, 2); ctx.fillRect(3, headY + 1, 2, 2);
    ctx.fillStyle = '#854d0e'; ctx.fillRect(-1, headY + 5, 2, 1);

    ctx.restore();
};

// 🎨 玄门待机/移动 V4 (Full Reference Alignment: High Collar, Armored, Wide Sleeves)
const drawXuanmenHighFidelityV4 = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    ctx.save();
    const P = XUANMEN_PALETTE;

    const breathY = Math.sin(time * 0.002) * 1;
    ctx.translate(0, breathY);

    const dir = entity.facing && entity.facing < 0 ? -1 : 1;
    if (dir < 0) ctx.scale(-1, 1);

    // --- 1. 后层 (Back Layer) ---
    // 飘带
    const sway = Math.sin(time * 0.003) * 5;
    ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.strokeStyle = P.ROBE_DARK;
    ctx.beginPath(); ctx.moveTo(-15, -35); ctx.bezierCurveTo(-35, -35, -55 + sway, -15, -60 + sway, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(15, -35); ctx.bezierCurveTo(35, -35, 55 - sway, -15, 60 - sway, 0); ctx.stroke();

    // 后身/内衬 (Back Robe)
    ctx.fillStyle = '#172554'; // Darker Blue
    ctx.beginPath(); ctx.moveTo(-18, -20); ctx.lineTo(18, -20); ctx.lineTo(22, 28); ctx.lineTo(-22, 28); ctx.fill();

    // --- 2. 下半身 (Legs) ---
    // 裤子 (Dark Grey/Black)
    ctx.fillStyle = '#1e293b';
    ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(-9, 28); ctx.lineTo(-3, 28); ctx.lineTo(-1, 0); ctx.fill();
    ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(9, 28); ctx.lineTo(3, 28); ctx.lineTo(1, 0); ctx.fill();

    // 战靴 (Reference Style: Upturned toe, Gold trim)
    const drawRefBoot = (x: number) => {
        ctx.fillStyle = '#0f172a'; // Black Boot
        ctx.beginPath(); ctx.moveTo(x - 5, 28); ctx.lineTo(x + 5, 28); ctx.lineTo(x + 5, 31); ctx.lineTo(x - 5, 31); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x + 4, 31); ctx.quadraticCurveTo(x + 6, 26, x + 7, 25); ctx.lineTo(x + 5, 31); ctx.fill(); // Toe tip up
        ctx.strokeStyle = P.GOLD_DARK; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x - 5, 28); ctx.lineTo(x + 5, 28); ctx.stroke();
    };
    drawRefBoot(-6);
    drawRefBoot(6);


    // --- 3. 躯干与外袍 (Torso & Outer Robe) ---

    // 主袍 (Main Robe Body)
    ctx.fillStyle = P.ROBE_MAIN;
    ctx.fillRect(-12, -28, 24, 28);

    // 侧摆 (Side Flaps) - 宽大且有云纹金边
    // 左
    ctx.beginPath();
    ctx.moveTo(-12, -2); ctx.lineTo(-20, 25); ctx.lineTo(-6, 22); ctx.lineTo(-6, -2); ctx.fill();
    ctx.strokeStyle = P.GOLD_MAIN; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-12, -2); ctx.lineTo(-20, 25); ctx.lineTo(-6, 22); ctx.lineTo(-6, 10); ctx.stroke();
    // 装饰纹理点
    ctx.fillStyle = P.GOLD_LIGHT; ctx.fillRect(-14, 18, 2, 2); ctx.fillRect(-10, 10, 2, 2);

    // 右
    ctx.fillStyle = P.ROBE_MAIN;
    ctx.beginPath(); ctx.moveTo(12, -2); ctx.lineTo(20, 25); ctx.lineTo(6, 22); ctx.lineTo(6, -2); ctx.fill();
    ctx.strokeStyle = P.GOLD_MAIN; ctx.beginPath(); ctx.moveTo(12, -2); ctx.lineTo(20, 25); ctx.lineTo(6, 22); ctx.lineTo(6, 10); ctx.stroke();
    ctx.fillStyle = P.GOLD_LIGHT; ctx.fillRect(12, 18, 2, 2); ctx.fillRect(8, 10, 2, 2);

    // 中央垂片 (Central Panel) - 华丽
    ctx.fillStyle = P.ROBE_DARK; // Contrast
    ctx.beginPath(); ctx.moveTo(-5, -2); ctx.lineTo(5, -2); ctx.lineTo(6, 18); ctx.lineTo(0, 22); ctx.lineTo(-6, 18); ctx.fill();
    ctx.strokeStyle = P.GOLD_LIGHT; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-5, -2); ctx.lineTo(-6, 18); ctx.lineTo(0, 22); ctx.lineTo(6, 18); ctx.lineTo(5, -2); ctx.stroke();
    // 龙纹/云纹暗示
    ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, 15); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 8, 2, 0, Math.PI * 2); ctx.stroke();


    // --- 4. 领口与肩甲 (Collar & Pauldrons) ---

    // 立领 (High Collar)
    // 白内领
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath(); ctx.moveTo(-6, -28); ctx.lineTo(6, -28); ctx.lineTo(8, -32); ctx.lineTo(-8, -32); ctx.fill();
    // 蓝外领
    ctx.fillStyle = P.ROBE_DARK;
    ctx.beginPath(); ctx.moveTo(-9, -28); ctx.lineTo(-7, -28); ctx.lineTo(-8, -33); ctx.lineTo(-10, -31); ctx.fill();
    ctx.beginPath(); ctx.moveTo(9, -28); ctx.lineTo(7, -28); ctx.lineTo(8, -33); ctx.lineTo(10, -31); ctx.fill();

    // 交领线条 (V-Neck lines on torso)
    ctx.strokeStyle = P.GOLD_MAIN; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-6, -28); ctx.lineTo(0, -18); ctx.lineTo(6, -28); ctx.stroke();

    // 宽腰带 (Ornate Belt)
    ctx.fillStyle = '#451a03'; // Leather base
    ctx.fillRect(-11, -5, 22, 6);
    // 金饰
    ctx.fillStyle = P.GOLD_MAIN;
    ctx.fillRect(-11, -5, 22, 1); // Top rim
    ctx.fillRect(-11, 0, 22, 1);  // Bottom rim
    // 中央护心镜/扣
    ctx.beginPath(); ctx.arc(0, -2, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(0, -2, 2, 0, Math.PI * 2); ctx.fill();


    // 肩甲 (Layered Pauldrons)
    const drawLayeredPauldron = (x: number) => {
        const d = x > 0 ? 1 : -1;
        // Bottom Layer (Cloth/Leather)
        ctx.fillStyle = P.ROBE_DARK;
        ctx.beginPath(); ctx.moveTo(x, -28); ctx.lineTo(x + d * 16, -28); ctx.lineTo(x + d * 14, -18); ctx.lineTo(x, -18); ctx.fill();
        // Top Layer (Gold Armor)
        ctx.fillStyle = P.ACCENT_GREY;
        ctx.beginPath(); ctx.moveTo(x, -28); ctx.lineTo(x + d * 14, -28); ctx.lineTo(x + d * 12, -20); ctx.lineTo(x, -20); ctx.fill();
        ctx.strokeStyle = P.GOLD_LIGHT; ctx.lineWidth = 1; ctx.stroke();
    };
    drawLayeredPauldron(-12);
    drawLayeredPauldron(12);


    // --- 5. 袖子 (Wide Sleeves) ---
    // 宽袍大袖
    const drawSleeve = (isLeft: boolean) => {
        const d = isLeft ? -1 : 1;
        const armWave = Math.sin(time * 0.005) * 2;
        ctx.fillStyle = P.ROBE_MAIN;
        ctx.beginPath();
        ctx.moveTo(d * 18, -25); // Shoulder
        ctx.quadraticCurveTo(d * (35 + armWave), -15, d * (28 + armWave), 5); // Bottom outer
        ctx.lineTo(d * (18 + armWave), 0); // Bottom inner
        ctx.lineTo(d * 12, -20); // Armpit
        ctx.fill();

        // 袖口金边 (Cuff)
        ctx.strokeStyle = P.GOLD_MAIN; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(d * (35 + armWave), -15); ctx.lineTo(d * (28 + armWave), 5); ctx.stroke();

        // 手 (Hand peeking out)
        ctx.fillStyle = P.SKIN;
        ctx.beginPath(); ctx.arc(d * (26 + armWave), -2, 3, 0, Math.PI * 2); ctx.fill();
    };
    drawSleeve(true);
    drawSleeve(false);


    // --- 6. 头部 (Head) - Same as V2/V3 ---
    const headY = -37;
    const headRadius = 9;
    ctx.fillStyle = P.SKIN; ctx.beginPath(); ctx.moveTo(-4, -28); ctx.lineTo(4, -28); ctx.lineTo(4, headY + headRadius - 1); ctx.lineTo(-4, headY + headRadius - 1); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.1)'; ctx.fillRect(-4, -28, 8, 3);
    ctx.fillStyle = P.SKIN; ctx.beginPath(); ctx.ellipse(0, headY, headRadius, headRadius + 1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = P.HAIR; ctx.beginPath(); ctx.arc(0, headY - 2, 9.5, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-9, headY - 2); ctx.lineTo(-9.5, headY + 4); ctx.lineTo(-8, headY + 8); ctx.lineTo(-7, headY + 4); ctx.lineTo(-7, headY - 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(9, headY - 2); ctx.lineTo(9.5, headY + 4); ctx.lineTo(8, headY + 8); ctx.lineTo(7, headY + 4); ctx.lineTo(7, headY - 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-4, headY - 8); ctx.quadraticCurveTo(0, headY - 6, 4, headY - 8); ctx.lineTo(10, headY - 10); ctx.lineTo(-10, headY - 10); ctx.fill();
    ctx.fillStyle = P.GOLD_MAIN; ctx.fillRect(-5, headY - 16, 10, 5);
    ctx.fillStyle = P.HAIR; ctx.beginPath(); ctx.arc(0, headY - 18, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = P.GOLD_LIGHT; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-12, headY - 16); ctx.lineTo(12, headY - 16); ctx.stroke();
    ctx.strokeStyle = P.ROBE_DARK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(5, headY - 16); ctx.quadraticCurveTo(15, headY - 12, 18, headY + 5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-5, headY - 16); ctx.quadraticCurveTo(-15, headY - 12, -18, headY + 5); ctx.stroke();
    ctx.fillStyle = '#0f172a'; ctx.lineWidth = 1; ctx.strokeStyle = '#0f172a';
    ctx.beginPath(); ctx.moveTo(-7, headY - 2); ctx.lineTo(-2, headY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(7, headY - 2); ctx.lineTo(2, headY); ctx.stroke();
    ctx.fillRect(-5, headY + 1, 2, 2); ctx.fillRect(3, headY + 1, 2, 2);
    ctx.fillStyle = '#854d0e'; ctx.fillRect(-1, headY + 5, 2, 1);

    ctx.restore();
};

// 🎨 玄门飞行法宝 V2 (2.5D Stereoscopic Golden Bagua Disk)
const drawXuanmenMountV2 = (ctx: CanvasRenderingContext2D, time: number) => {
    ctx.save();
    ctx.translate(0, 32); // Base position
    const hover = Math.sin(time * 0.005) * 3;
    ctx.translate(0, hover);

    // Perspective (Flat disk)
    ctx.scale(1, 0.45);

    // --- 1. 2.5D 厚度 (Thickness/Side) ---
    // Stack multiple layers to create volume
    const thickness = 6;
    const radius = 24;

    // Bottom Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath(); ctx.ellipse(0, thickness + 10, radius * 1.2, radius * 1.2, 0, 0, Math.PI * 2); ctx.fill();

    // Side Layers (Dark Gold -> Light Gold)
    for (let i = 0; i < thickness; i++) {
        const yOff = thickness - i;
        ctx.fillStyle = i === 0 ? '#b45309' : (i < 3 ? '#d97706' : '#f59e0b'); // Amber-700 -> 600 -> 500
        ctx.beginPath();
        ctx.ellipse(0, yOff, radius, radius, 0, 0, Math.PI * 2);
        ctx.fill();
        // Rim Highlight on side
        if (i === thickness - 1) {
            ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 1; ctx.stroke();
        }
    }

    // --- 2. 顶面 (Top Face) ---
    // Main Surface
    ctx.fillStyle = 'rgba(251, 191, 36, 0.9)'; // Amber-400
    ctx.beginPath(); ctx.ellipse(0, 0, radius, radius, 0, 0, Math.PI * 2); ctx.fill();
    // Inner dark ring
    ctx.fillStyle = 'rgba(69, 26, 3, 0.8)'; // Dark Brown center
    ctx.beginPath(); ctx.ellipse(0, 0, radius * 0.8, radius * 0.8, 0, 0, Math.PI * 2); ctx.fill();

    // Rotating Runes (Bagua)
    ctx.save();
    ctx.rotate(time * 0.002);
    ctx.strokeStyle = '#fef3c7'; // Light Yellow lines
    ctx.lineWidth = 2;

    // Octogon
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const x = Math.cos(ang) * (radius * 0.7);
        const y = Math.sin(ang) * (radius * 0.7);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();

    // Inner details (Trigrams)
    ctx.lineWidth = 1;
    for (let i = 0; i < 8; i++) {
        ctx.save();
        ctx.rotate((i / 8) * Math.PI * 2);
        ctx.translate(radius * 0.5, 0);
        // Draw 3 lines (Trigram representation)
        ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(6, -3); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(6, 0); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, 3); ctx.lineTo(6, 3); ctx.stroke();
        ctx.restore();
    }
    ctx.restore();

    // --- 3. 核心 (Core Crystal) ---
    // Floating crystal in center
    ctx.save();
    const crystalHover = Math.sin(time * 0.01) * 5; // Fast bob
    ctx.translate(0, crystalHover - 5); // Pop out
    // 2.5D Crystal? Just a bright diamond
    ctx.fillStyle = '#fffbeb';
    ctx.shadowBlur = 10; ctx.shadowColor = '#fbbf24';
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(6, 0); ctx.lineTo(0, 8); ctx.lineTo(-6, 0); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.restore();

    // --- 4. 环绕粒子 (Orbiting Particles) ---
    // 3D Orbit effect
    ctx.save();
    // No scale here to keep particles round? No, keep scale for orbit path.
    // Orbit path visual
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.3)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(0, 0, radius * 1.6, radius * 1.6, 0, 0, Math.PI * 2); ctx.stroke();

    const pCount = 3;
    for (let i = 0; i < pCount; i++) {
        const offset = (i / pCount) * Math.PI * 2;
        const pAng = time * 0.003 + offset;
        const px = Math.cos(pAng) * (radius * 1.6);
        const py = Math.sin(pAng) * (radius * 1.6);

        // Z-sorting: if py < 0 (back), draw dim. if py > 0 (front), draw bright.
        const isFront = py > 0;
        const pSize = isFront ? 3 : 2;
        ctx.fillStyle = isFront ? '#fbbf24' : '#b45309';

        ctx.beginPath(); ctx.arc(px, py, pSize, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    ctx.restore();
};

const drawXuanmenMount = (ctx: CanvasRenderingContext2D, time: number) => {
    ctx.save();
    ctx.translate(0, 32); // Just below feet (Feet at 28-31)

    // 浮动动画 (Hover)
    const hover = Math.sin(time * 0.005) * 2;
    ctx.translate(0, hover);

    // Perspective flatten
    ctx.scale(1, 0.4);

    // --- 1. 光晕 (Aura) ---
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#fbbf24'; // Gold Glow
    ctx.fillStyle = 'rgba(251, 191, 36, 0.15)';
    ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;

    // --- 2. 旋转法阵 (Rotating Array) ---
    ctx.save();
    ctx.rotate(time * 0.002); // Slow Rotate Clockwise
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.8)'; // Gold Main
    ctx.lineWidth = 1.5;

    // Outer Ring
    ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.stroke();

    // Inner Octogram/Bagua
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 4);
        ctx.moveTo(18, 0); ctx.lineTo(12, 0); // Trigram dashes
    }
    ctx.stroke();

    // Center Square geometry
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(-10, -10, 20, 20);
    ctx.rotate(Math.PI / 4);
    ctx.strokeRect(-10, -10, 20, 20);
    ctx.restore();

    // --- 3. 核心流光 (Core) ---
    ctx.save();
    ctx.rotate(-time * 0.003); // Counter-Rotate
    ctx.fillStyle = '#fef3c7'; // Bright center
    ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.restore();
};

// 🎨 玄门待机/移动 V5 (Final Polish: Slimmer, Windy, Shorter Ribbons)
const drawXuanmenHighFidelityV5 = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    ctx.save();

    // Draw Mount (Underlay) - V2 (2.5D)
    drawXuanmenMountV2(ctx, time);

    const P = XUANMEN_PALETTE;

    // 呼吸动画 (Up/Down)
    const breathY = Math.sin(time * 0.003) * 1.5;
    ctx.translate(0, breathY);

    // 风场 (Wind Effect) - 统一的摆动参数
    const windBase = Math.sin(time * 0.004);
    const windStrong = Math.sin(time * 0.006) * 1.5;

    const dir = entity.facing && entity.facing < 0 ? -1 : 1;
    if (dir < 0) ctx.scale(-1, 1);

    // --- 1. 后层 (Back Layer) ---

    // 头带 (Shorter & Flowing)
    ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.strokeStyle = P.ROBE_DARK;
    // Length reduced, control points adjusted
    const ribSway = windStrong * 3;
    ctx.beginPath(); ctx.moveTo(-12, -37); ctx.bezierCurveTo(-25, -35, -35 + ribSway, -25, -40 + ribSway, -10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(12, -37); ctx.bezierCurveTo(25, -35, 35 + ribSway, -25, 40 + ribSway, -10); ctx.stroke();

    // 后摆 (Back Coat Tail) - Narrower, not a cape
    ctx.fillStyle = '#172554';
    ctx.beginPath();
    ctx.moveTo(-10, -10);
    ctx.lineTo(10, -10);
    ctx.lineTo(14 + windBase * 2, 25);
    ctx.lineTo(-14 + windBase * 2, 25);
    ctx.fill();

    // --- 2. 下半身 (Legs) - Splayed Stance (外八字) ---
    ctx.fillStyle = '#1e293b';
    // Legs slightly wider at bottom
    ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(-9, 28); ctx.lineTo(-4, 28); ctx.lineTo(-1, 0); ctx.fill();
    ctx.beginPath(); ctx.moveTo(5, 0); ctx.lineTo(9, 28); ctx.lineTo(4, 28); ctx.lineTo(1, 0); ctx.fill();

    // 战靴 (Upturned & Rotated) - BIGGER
    const drawRefBoot = (x: number, isLeft: boolean) => {
        ctx.save();
        ctx.translate(x, 28);
        const angle = isLeft ? -0.3 : 0.3; // ~17 degrees splay
        ctx.rotate(angle);

        ctx.fillStyle = '#0f172a';
        // Base: Wider (-6 to 6), Taller (0 to 4)
        ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.lineTo(6, 4); ctx.lineTo(-6, 4); ctx.fill();

        // Toe tip (Big Curve)
        if (isLeft) {
            // Point Left: Larger curve
            ctx.beginPath(); ctx.moveTo(-5, 4); ctx.quadraticCurveTo(-9, -2, -10, -4); ctx.lineTo(-6, 4); ctx.fill();
        } else {
            // Point Right
            ctx.beginPath(); ctx.moveTo(5, 4); ctx.quadraticCurveTo(9, -2, 10, -4); ctx.lineTo(6, 4); ctx.fill();
        }

        ctx.strokeStyle = P.GOLD_DARK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.stroke();
        ctx.restore();
    };
    drawRefBoot(-6, true);
    drawRefBoot(6, false);


    // --- 3. 躯干与外袍 (Torso & Robe) - Slimmer Profile ---
    const torsoW = 11; // Broader Chest

    // 主袍
    ctx.fillStyle = P.ROBE_MAIN;
    ctx.fillRect(-torsoW, -30, torsoW * 2, 30);

    // 侧摆 (Side Flaps) - 随风摆动
    // 左
    const flapSway = windBase * 2;
    ctx.beginPath();
    ctx.moveTo(-torsoW, -5);
    ctx.lineTo(-torsoW - 6 + flapSway, 22); // Flared out + wind
    ctx.lineTo(-5 + flapSway, 20);
    ctx.lineTo(-5, -5);
    ctx.fill();
    ctx.strokeStyle = P.GOLD_MAIN; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-torsoW, -5); ctx.lineTo(-torsoW - 6 + flapSway, 22); ctx.lineTo(-5 + flapSway, 20); ctx.lineTo(-5, 10); ctx.stroke();
    // 装饰
    ctx.fillStyle = P.GOLD_LIGHT; ctx.fillRect(-torsoW - 2 + flapSway, 18, 2, 2);

    // 右
    ctx.fillStyle = P.ROBE_MAIN;
    ctx.beginPath();
    ctx.moveTo(torsoW, -5);
    ctx.lineTo(torsoW + 6 + flapSway, 22);
    ctx.lineTo(5 + flapSway, 20);
    ctx.lineTo(5, -5);
    ctx.fill();
    ctx.strokeStyle = P.GOLD_MAIN; ctx.beginPath(); ctx.moveTo(torsoW, -5); ctx.lineTo(torsoW + 6 + flapSway, 22); ctx.lineTo(5 + flapSway, 20); ctx.lineTo(5, 10); ctx.stroke();
    ctx.fillStyle = P.GOLD_LIGHT; ctx.fillRect(torsoW + 2 + flapSway, 18, 2, 2);

    // 垂带 (Hanging Strips from Belt) - NEW Dynamic Detail
    ctx.fillStyle = '#94a3b8'; // Silver/Grey Strips from ref
    ctx.beginPath(); ctx.moveTo(-6, -5); ctx.quadraticCurveTo(-8 + windStrong, 10, -7 + windStrong * 1.5, 20); ctx.lineTo(-4 + windStrong * 1.5, 20); ctx.quadraticCurveTo(-5 + windStrong, 10, -3, -5); ctx.fill();
    ctx.beginPath(); ctx.moveTo(6, -5); ctx.quadraticCurveTo(8 + windStrong, 10, 7 + windStrong * 1.5, 20); ctx.lineTo(4 + windStrong * 1.5, 20); ctx.quadraticCurveTo(5 + windStrong, 10, 3, -5); ctx.fill();

    // 中央垂片 (Central Panel)
    ctx.fillStyle = P.ROBE_DARK;
    ctx.beginPath(); ctx.moveTo(-4, -5); ctx.lineTo(4, -5); ctx.lineTo(5 + windBase, 16); ctx.lineTo(0 + windBase, 19); ctx.lineTo(-5 + windBase, 16); ctx.fill();
    ctx.strokeStyle = P.GOLD_LIGHT; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-4, -5); ctx.lineTo(-5 + windBase, 16); ctx.lineTo(0 + windBase, 19); ctx.lineTo(5 + windBase, 16); ctx.lineTo(4, -5); ctx.stroke();


    // --- 4. 领口与肩甲 (Slimmer) ---

    // 立领
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath(); ctx.moveTo(-5, -30); ctx.lineTo(5, -30); ctx.lineTo(7, -34); ctx.lineTo(-7, -34); ctx.fill();
    ctx.fillStyle = P.ROBE_DARK;
    ctx.beginPath(); ctx.moveTo(-8, -30); ctx.lineTo(-6, -30); ctx.lineTo(-7, -35); ctx.lineTo(-9, -33); ctx.fill();
    ctx.beginPath(); ctx.moveTo(8, -30); ctx.lineTo(6, -30); ctx.lineTo(7, -35); ctx.lineTo(9, -33); ctx.fill();
    // 交领
    ctx.strokeStyle = P.GOLD_MAIN; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-5, -30); ctx.lineTo(0, -20); ctx.lineTo(5, -30); ctx.stroke();

    // 腰带 (Slimmer)
    ctx.fillStyle = '#451a03';
    ctx.fillRect(-torsoW - 1, -8, torsoW * 2 + 2, 5);
    ctx.fillStyle = P.GOLD_MAIN;
    ctx.fillRect(-torsoW - 1, -8, torsoW * 2 + 2, 1);
    ctx.fillRect(-torsoW - 1, -3, torsoW * 2 + 2, 1);
    ctx.beginPath(); ctx.arc(0, -5.5, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(0, -5.5, 2, 0, Math.PI * 2); ctx.fill();


    // 肩甲 (Layered)
    const drawLayeredPauldron = (x: number) => {
        const d = x > 0 ? 1 : -1;
        // Adjusted for slimmer shoulders
        ctx.fillStyle = P.ROBE_DARK;
        ctx.beginPath(); ctx.moveTo(x, -30); ctx.lineTo(x + d * 14, -30); ctx.lineTo(x + d * 12, -20); ctx.lineTo(x, -20); ctx.fill();
        ctx.fillStyle = P.ACCENT_GREY;
        ctx.beginPath(); ctx.moveTo(x, -30); ctx.lineTo(x + d * 12, -30); ctx.lineTo(x + d * 10, -22); ctx.lineTo(x, -22); ctx.fill();
        ctx.strokeStyle = P.GOLD_LIGHT; ctx.lineWidth = 1; ctx.stroke();
    };
    drawLayeredPauldron(-torsoW);
    drawLayeredPauldron(torsoW);


    // --- 5. 袖子 (Slimmer Bell) ---
    const drawSleeve = (isLeft: boolean) => {
        const d = isLeft ? -1 : 1;
        const armWave = Math.sin(time * 0.005 + (isLeft ? 0 : 3)) * 1.5; // Asym sway
        ctx.fillStyle = P.ROBE_MAIN;
        ctx.beginPath();
        const sx = d * 14;
        ctx.moveTo(sx, -26);
        ctx.quadraticCurveTo(d * (28 + armWave), -15, d * (24 + armWave), 2);
        ctx.lineTo(d * (16 + armWave), -2);
        ctx.lineTo(d * 10, -22);
        ctx.fill();

        ctx.strokeStyle = P.GOLD_MAIN; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(d * (28 + armWave), -15); ctx.lineTo(d * (24 + armWave), 2); ctx.stroke();

        ctx.fillStyle = P.SKIN;
        ctx.beginPath(); ctx.arc(d * (22 + armWave), -4, 2.5, 0, Math.PI * 2); ctx.fill();
    };
    drawSleeve(true);
    drawSleeve(false);


    // --- 6. 头部 (Head) - V2 Standard ---
    const headY = -39; // Slightly higher
    const headRadius = 8.5; // Slightly slimmer
    // Neck
    ctx.fillStyle = P.SKIN; ctx.beginPath(); ctx.moveTo(-3, -30); ctx.lineTo(3, -30); ctx.lineTo(3, headY + headRadius); ctx.lineTo(-3, headY + headRadius); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.1)'; ctx.fillRect(-3, -30, 6, 2);

    ctx.fillStyle = P.SKIN; ctx.beginPath(); ctx.ellipse(0, headY, headRadius, headRadius + 1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = P.HAIR; ctx.beginPath(); ctx.arc(0, headY - 2, 9, Math.PI, 0); ctx.fill(); // Hair
    ctx.beginPath(); ctx.moveTo(-8.5, headY - 2); ctx.lineTo(-9, headY + 4); ctx.lineTo(-8, headY + 8); ctx.lineTo(-7, headY + 4); ctx.lineTo(-6, headY - 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(8.5, headY - 2); ctx.lineTo(9, headY + 4); ctx.lineTo(8, headY + 8); ctx.lineTo(7, headY + 4); ctx.lineTo(6, headY - 2); ctx.fill();

    // Crown
    ctx.fillStyle = P.GOLD_MAIN; ctx.fillRect(-4, headY - 16, 8, 4);
    ctx.fillStyle = P.HAIR; ctx.beginPath(); ctx.arc(0, headY - 18, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = P.GOLD_LIGHT; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-10, headY - 16); ctx.lineTo(10, headY - 16); ctx.stroke();
    ctx.strokeStyle = P.ROBE_DARK; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(4, headY - 16); ctx.quadraticCurveTo(12, headY - 12, 14, headY + 5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-4, headY - 16); ctx.quadraticCurveTo(-12, headY - 12, -14, headY + 5); ctx.stroke();

    // Face
    ctx.fillStyle = '#0f172a'; ctx.lineWidth = 1; ctx.strokeStyle = '#0f172a';
    ctx.beginPath(); ctx.moveTo(-6, headY - 2); ctx.lineTo(-2, headY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, headY - 2); ctx.lineTo(2, headY); ctx.stroke();
    ctx.fillRect(-4, headY + 1, 2, 2); ctx.fillRect(2, headY + 1, 2, 2);
    ctx.fillStyle = '#854d0e'; ctx.fillRect(-1, headY + 5, 2, 1);

    ctx.restore();
};

const drawCultivatorAttackV2 = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    ctx.save();

    // 1. 震动效果 (施法时的能量爆发感)
    const shake = Math.sin(time * 0.5) * 1;
    ctx.translate(shake, 0);

    // 翻转处理
    const dir = entity.facing && entity.facing < 0 ? -1 : 1;
    if (dir < 0) ctx.scale(-1, 1);

    const P = XUANMEN_PALETTE; // Use the global palette

    // --- 1. 后层元素 (Back Layer) ---

    // A. 后飘带 (Back Ribbons) - 更加狂野的飘动
    const fastSway = Math.sin(time * 0.2) * 8;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.strokeStyle = P.ROBE_DARK;

    ctx.beginPath();
    ctx.moveTo(-10, -35);
    ctx.bezierCurveTo(-30, -45, -50 + fastSway, -25, -60 - fastSway, -5);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(10, -35);
    ctx.bezierCurveTo(30, -45, 50 - fastSway, -25, 60 + fastSway, -5);
    ctx.stroke();

    // B. 后手臂 (Back Arm - Left Hand - Mudra/Thrust)
    ctx.save();
    ctx.translate(-12, -32); // 肩部

    // 袖子
    ctx.fillStyle = P.ROBE_DARK;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-5, -5, -10, 0); // Elbow
    ctx.lineTo(-20, 10); // Wrist
    ctx.quadraticCurveTo(-15, 15, -5, 20); // Sleeve hanging
    ctx.quadraticCurveTo(0, 5, 0, 0);
    ctx.fill();

    // 手掌 (捏诀)
    ctx.fillStyle = P.SKIN;
    ctx.beginPath(); ctx.arc(-21, 10, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // --- 2. 身体姿态 (Body - Wide Stance) ---

    // C. 下半身 (Legs Breakdown) - 马步细节

    // 1. 后裙摆 (Back Skirt Shadow)
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.lineTo(0, 25); ctx.fill();

    // 2. 裤子 (Pants)
    ctx.fillStyle = P.ROBE_DARK;
    const drawLeg = (isLeft: boolean) => {
        const dir = isLeft ? -1 : 1;
        ctx.beginPath();
        ctx.moveTo(dir * 4, 0);
        ctx.quadraticCurveTo(dir * 25, 10, dir * 28, 25); // 外侧弧线
        ctx.lineTo(dir * 18, 25); // 裤脚
        ctx.quadraticCurveTo(dir * 15, 10, 0, 5);   // 内侧弧线
        ctx.fill();
    };
    drawLeg(true);
    drawLeg(false);

    // 3. 靴子 (Boots)
    ctx.fillStyle = P.BELT;
    const drawBoot = (isLeft: boolean) => {
        const dir = isLeft ? -1 : 1;
        ctx.beginPath();
        ctx.ellipse(dir * 23, 27, 5, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
    };
    drawBoot(true);
    drawBoot(false);

    // 外罩前摆
    ctx.fillStyle = P.ROBE_MAIN;
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(8, 0);
    ctx.lineTo(18, 20);
    ctx.quadraticCurveTo(0, 28, -18, 20);
    ctx.lineTo(-8, 0);
    ctx.fill();

    // 金边
    ctx.strokeStyle = P.GOLD_MAIN;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-18, 20);
    ctx.quadraticCurveTo(0, 28, 18, 20);
    ctx.stroke();

    // D. 躯干 (Torso) - 完全复刻 V2 标准
    ctx.fillStyle = P.ROBE_MAIN;
    ctx.fillRect(-11, -28, 22, 28);

    // 领口 (V型交领)
    ctx.fillStyle = P.GOLD_DARK;
    ctx.beginPath();
    ctx.moveTo(-11, -28);
    ctx.lineTo(0, -12);
    ctx.lineTo(11, -28);
    ctx.lineTo(11, -16);
    ctx.lineTo(0, -2);
    ctx.lineTo(-11, -16);
    ctx.fill();

    // 腰带
    ctx.fillStyle = P.BELT;
    ctx.fillRect(-10, -2, 20, 4);
    // 腰带扣
    ctx.fillStyle = P.GOLD_LIGHT;
    ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();

    // 肩甲 (Pauldrons) - 使用 V2 样式
    const drawPauldron = (xOffset: number) => {
        ctx.fillStyle = P.ACCENT_GREY;
        ctx.beginPath();
        ctx.moveTo(xOffset, -28);
        ctx.quadraticCurveTo(xOffset + (xOffset > 0 ? 12 : -12), -28, xOffset + (xOffset > 0 ? 14 : -14), -20);
        ctx.lineTo(xOffset + (xOffset > 0 ? 10 : -10), -14);
        ctx.lineTo(xOffset, -14);
        ctx.fill();

        ctx.strokeStyle = P.GOLD_MAIN;
        ctx.lineWidth = 1.5;
        ctx.stroke();
    };
    drawPauldron(-12);
    drawPauldron(12);

    // --- 3. 头部 (Head) - V2 完美复刻 ---
    const headY = -37;
    const headRadius = 9;

    // 脖子
    ctx.fillStyle = P.SKIN;
    ctx.beginPath();
    ctx.moveTo(-4, -28);
    ctx.lineTo(4, -28);
    ctx.lineTo(4, headY + headRadius - 1);
    ctx.lineTo(-4, headY + headRadius - 1);
    ctx.fill();
    // 脖子阴影
    ctx.fillStyle = 'rgba(0,0,0,0.1)';
    ctx.fillRect(-4, -28, 8, 3);

    // 脸型
    ctx.fillStyle = P.SKIN;
    ctx.beginPath();
    ctx.ellipse(0, headY, headRadius, headRadius + 1, 0, 0, Math.PI * 2);
    ctx.fill();

    // 头发
    ctx.fillStyle = P.HAIR;
    // 头顶
    ctx.beginPath(); ctx.arc(0, headY - 2, 9.5, Math.PI, 0); ctx.fill();
    // 鬓角
    ctx.beginPath(); ctx.moveTo(-9, headY - 2); ctx.lineTo(-9.5, headY + 4); ctx.lineTo(-8, headY + 8); ctx.lineTo(-7, headY + 4); ctx.lineTo(-7, headY - 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(9, headY - 2); ctx.lineTo(9.5, headY + 4); ctx.lineTo(8, headY + 8); ctx.lineTo(7, headY + 4); ctx.lineTo(7, headY - 2); ctx.fill();
    // 刘海
    ctx.beginPath(); ctx.moveTo(-4, headY - 8); ctx.quadraticCurveTo(0, headY - 6, 4, headY - 8); ctx.lineTo(10, headY - 10); ctx.lineTo(-10, headY - 10); ctx.fill();

    // 金冠
    ctx.fillStyle = P.GOLD_MAIN; ctx.fillRect(-5, headY - 16, 10, 5);
    // 发髻
    ctx.fillStyle = P.HAIR; ctx.beginPath(); ctx.arc(0, headY - 18, 5, 0, Math.PI * 2); ctx.fill();
    // 发簪
    ctx.strokeStyle = P.GOLD_LIGHT; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-12, headY - 16); ctx.lineTo(12, headY - 16); ctx.stroke();
    // 冠上飘带
    ctx.strokeStyle = P.ROBE_DARK; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(5, headY - 16); ctx.quadraticCurveTo(15, headY - 12, 18, headY + 5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-5, headY - 16); ctx.quadraticCurveTo(-15, headY - 12, -18, headY + 5); ctx.stroke();

    // 五官
    ctx.fillStyle = '#0f172a';
    // 眉毛 - 稍微愤怒一点？(Angled)
    ctx.lineWidth = 1; ctx.strokeStyle = '#0f172a';
    ctx.beginPath(); ctx.moveTo(-7, headY - 2); ctx.lineTo(-2, headY); ctx.stroke(); // Angled down
    ctx.beginPath(); ctx.moveTo(7, headY - 2); ctx.lineTo(2, headY); ctx.stroke();   // Angled down
    // 眼睛
    ctx.fillRect(-5, headY + 1, 2, 2);
    ctx.fillRect(3, headY + 1, 2, 2);
    // 嘴巴 (施法时可能微张？或者抿紧)
    ctx.fillStyle = '#854d0e';
    ctx.fillRect(-1, headY + 5, 2, 1);


    // --- 4. 前层元素 (Front Layer) ---

    // E. 前手臂 (Front Arm - Right Hand - Raised High Casting)
    ctx.save();
    ctx.translate(12, -30); // 肩部

    // 袖子
    ctx.fillStyle = P.ROBE_MAIN;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(15, -20, 22, -25); // Raise 
    ctx.lineTo(30, -15); // Wrist
    ctx.quadraticCurveTo(25, 0, 10, 5); // Drape
    ctx.fill();

    // 金边
    ctx.strokeStyle = P.GOLD_MAIN; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(30, -15); ctx.quadraticCurveTo(25, 0, 10, 5); ctx.stroke();

    // 手掌
    ctx.fillStyle = P.SKIN;
    ctx.beginPath(); ctx.arc(26, -28, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // --- F. 核心特效：黄金符文法阵 (Magic Rune Circle) ---
    ctx.save();
    ctx.translate(40, -55);
    ctx.rotate(time * 0.05);

    // 光晕
    ctx.shadowBlur = 15;
    ctx.shadowColor = P.GOLD_LIGHT;

    // 外圈
    ctx.strokeStyle = P.GOLD_LIGHT;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.stroke();

    // 内构
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.rect(-14, -14, 28, 28); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(17, 10); ctx.lineTo(-17, 10); ctx.closePath(); ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.restore();

    // --- G. 能量粒子 ---
    const pY = (time * 0.15) % 30;
    ctx.fillStyle = 'rgba(252, 211, 77, 0.7)';
    ctx.beginPath(); ctx.arc(0 - Math.sin(pY) * 5, 10 - pY, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(35 + Math.sin(pY) * 5, -5 - pY, 2, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
};

// 🎨 玄门攻击姿态 V3 (Thick Legs & Ma Bu Stance)
const drawCultivatorAttackV3 = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    ctx.save();

    // 1. 震动效果
    const shake = Math.sin(time * 0.5) * 1;
    ctx.translate(shake, 0);

    const dir = entity.facing && entity.facing < 0 ? -1 : 1;
    if (dir < 0) ctx.scale(-1, 1);

    const P = XUANMEN_PALETTE;

    // --- 1. 后层元素 ---

    // A. 后飘带
    const fastSway = Math.sin(time * 0.2) * 8;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.strokeStyle = P.ROBE_DARK;
    ctx.beginPath();
    ctx.moveTo(-10, -35);
    ctx.bezierCurveTo(-30, -45, -50 + fastSway, -25, -60 - fastSway, -5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(10, -35);
    ctx.bezierCurveTo(30, -45, 50 - fastSway, -25, 60 + fastSway, -5);
    ctx.stroke();

    // B. 后手臂
    ctx.save();
    ctx.translate(-12, -32);
    ctx.fillStyle = P.ROBE_DARK;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-5, -5, -10, 0);
    ctx.lineTo(-20, 10);
    ctx.quadraticCurveTo(-15, 15, -5, 20);
    ctx.quadraticCurveTo(0, 5, 0, 0);
    ctx.fill();
    ctx.fillStyle = P.SKIN;
    ctx.beginPath(); ctx.arc(-21, 10, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // --- 2. 身体姿态 (Body - Legs Breakdown V3) ---

    // 1. 后裙摆 (Back Skirt Shadow) - 延伸以填补腿间
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.lineTo(0, 35); ctx.fill();

    // 2. 裤子 (Pants - Baggy & Thick)
    ctx.fillStyle = P.ROBE_DARK;
    const drawLeg = (isLeft: boolean) => {
        const dir = isLeft ? -1 : 1;
        ctx.beginPath();
        ctx.moveTo(dir * 5, 0);
        // 增粗增宽：控制点外移(32)，终点下移(32)
        ctx.quadraticCurveTo(dir * 32, 12, dir * 30, 32);
        ctx.lineTo(dir * 16, 32); // 裤脚宽阔
        ctx.quadraticCurveTo(dir * 12, 12, 0, 8);
        ctx.fill();
    };
    drawLeg(true);
    drawLeg(false);

    // 3. 靴子 (Boots)
    ctx.fillStyle = P.BELT;
    const drawBoot = (isLeft: boolean) => {
        const dir = isLeft ? -1 : 1;
        ctx.beginPath();
        // Move boots to match leg end
        ctx.ellipse(dir * 23, 34, 6, 3, 0, 0, Math.PI * 2);
        ctx.fill();
    };
    drawBoot(true);
    drawBoot(false);

    // 外罩前摆 (Longer to match legs)
    ctx.fillStyle = P.ROBE_MAIN;
    ctx.beginPath();
    ctx.moveTo(-8, 0);
    ctx.lineTo(8, 0);
    ctx.lineTo(20, 25);
    ctx.quadraticCurveTo(0, 35, -20, 25); // Longer tip
    ctx.lineTo(-8, 0);
    ctx.fill();

    // 金边
    ctx.strokeStyle = P.GOLD_MAIN;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-20, 25);
    ctx.quadraticCurveTo(0, 35, 20, 25);
    ctx.stroke();

    // D. 躯干 (Torso) - Slim V2 Standard
    ctx.fillStyle = P.ROBE_MAIN;
    ctx.fillRect(-11, -28, 22, 28);

    // 领口
    ctx.fillStyle = P.GOLD_DARK;
    ctx.beginPath();
    ctx.moveTo(-11, -28);
    ctx.lineTo(0, -12);
    ctx.lineTo(11, -28);
    ctx.lineTo(11, -16);
    ctx.lineTo(0, -2);
    ctx.lineTo(-11, -16);
    ctx.fill();

    // 腰带
    ctx.fillStyle = P.BELT;
    ctx.fillRect(-10, -2, 20, 4);
    ctx.fillStyle = P.GOLD_LIGHT;
    ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();

    // 肩甲
    const drawPauldron = (xOffset: number) => {
        ctx.fillStyle = P.ACCENT_GREY;
        ctx.beginPath();
        ctx.moveTo(xOffset, -28);
        ctx.quadraticCurveTo(xOffset + (xOffset > 0 ? 12 : -12), -28, xOffset + (xOffset > 0 ? 14 : -14), -20);
        ctx.lineTo(xOffset + (xOffset > 0 ? 10 : -10), -14);
        ctx.lineTo(xOffset, -14);
        ctx.fill();
        ctx.strokeStyle = P.GOLD_MAIN;
        ctx.lineWidth = 1.5;
        ctx.stroke();
    };
    drawPauldron(-12);
    drawPauldron(12);

    // --- 3. 头部 (Head) - V2 Standard ---
    const headY = -37;
    const headRadius = 9;

    // 脖子
    ctx.fillStyle = P.SKIN;
    ctx.beginPath();
    ctx.moveTo(-4, -28); ctx.lineTo(4, -28); ctx.lineTo(4, headY + headRadius - 1); ctx.lineTo(-4, headY + headRadius - 1); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.1)'; ctx.fillRect(-4, -28, 8, 3);

    // 脸
    ctx.fillStyle = P.SKIN;
    ctx.beginPath(); ctx.ellipse(0, headY, headRadius, headRadius + 1, 0, 0, Math.PI * 2); ctx.fill();

    // 头发
    ctx.fillStyle = P.HAIR;
    ctx.beginPath(); ctx.arc(0, headY - 2, 9.5, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-9, headY - 2); ctx.lineTo(-9.5, headY + 4); ctx.lineTo(-8, headY + 8); ctx.lineTo(-7, headY + 4); ctx.lineTo(-7, headY - 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(9, headY - 2); ctx.lineTo(9.5, headY + 4); ctx.lineTo(8, headY + 8); ctx.lineTo(7, headY + 4); ctx.lineTo(7, headY - 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-4, headY - 8); ctx.quadraticCurveTo(0, headY - 6, 4, headY - 8); ctx.lineTo(10, headY - 10); ctx.lineTo(-10, headY - 10); ctx.fill();

    // 冠
    ctx.fillStyle = P.GOLD_MAIN; ctx.fillRect(-5, headY - 16, 10, 5);
    ctx.fillStyle = P.HAIR; ctx.beginPath(); ctx.arc(0, headY - 18, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = P.GOLD_LIGHT; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-12, headY - 16); ctx.lineTo(12, headY - 16); ctx.stroke();
    ctx.strokeStyle = P.ROBE_DARK; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(5, headY - 16); ctx.quadraticCurveTo(15, headY - 12, 18, headY + 5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-5, headY - 16); ctx.quadraticCurveTo(-15, headY - 12, -18, headY + 5); ctx.stroke();

    // 五官
    ctx.fillStyle = '#0f172a';
    ctx.lineWidth = 1; ctx.strokeStyle = '#0f172a';
    ctx.beginPath(); ctx.moveTo(-7, headY - 2); ctx.lineTo(-2, headY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(7, headY - 2); ctx.lineTo(2, headY); ctx.stroke();
    ctx.fillRect(-5, headY + 1, 2, 2);
    ctx.fillRect(3, headY + 1, 2, 2);
    ctx.fillStyle = '#854d0e'; ctx.fillRect(-1, headY + 5, 2, 1);


    // --- 4. 前层元素 ---

    // E. 前手臂
    ctx.save();
    ctx.translate(12, -30);
    ctx.fillStyle = P.ROBE_MAIN;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(15, -20, 22, -25);
    ctx.lineTo(30, -15);
    ctx.quadraticCurveTo(25, 0, 10, 5);
    ctx.fill();
    ctx.strokeStyle = P.GOLD_MAIN; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(30, -15); ctx.quadraticCurveTo(25, 0, 10, 5); ctx.stroke();
    ctx.fillStyle = P.SKIN;
    ctx.beginPath(); ctx.arc(26, -28, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // --- F. 法阵 ---
    ctx.save();
    ctx.translate(40, -55);
    ctx.rotate(time * 0.05);
    ctx.shadowBlur = 15; ctx.shadowColor = P.GOLD_LIGHT;
    ctx.strokeStyle = P.GOLD_LIGHT; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.rect(-14, -14, 28, 28); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(17, 10); ctx.lineTo(-17, 10); ctx.closePath(); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.restore();

    // --- G. 粒子 ---
    const pY = (time * 0.15) % 30;
    ctx.fillStyle = 'rgba(252, 211, 77, 0.7)';
    ctx.beginPath(); ctx.arc(0 - Math.sin(pY) * 5, 10 - pY, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(35 + Math.sin(pY) * 5, -5 - pY, 2, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
};

// 🎨 玄门攻击姿态 V4 (Straight Legs & Raised Stance)
const drawCultivatorAttackV4 = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    ctx.save();

    // 1. 震动效果
    const shake = Math.sin(time * 0.5) * 1;
    ctx.translate(shake, 0);

    const dir = entity.facing && entity.facing < 0 ? -1 : 1;
    if (dir < 0) ctx.scale(-1, 1);

    const P = XUANMEN_PALETTE;

    // --- 1. 后层元素 ---
    // A. 后飘带
    const fastSway = Math.sin(time * 0.2) * 8;
    ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.strokeStyle = P.ROBE_DARK;
    ctx.beginPath(); ctx.moveTo(-10, -35); ctx.bezierCurveTo(-30, -45, -50 + fastSway, -25, -60 - fastSway, -5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(10, -35); ctx.bezierCurveTo(30, -45, 50 - fastSway, -25, 60 + fastSway, -5); ctx.stroke();

    // B. 后手臂
    ctx.save(); ctx.translate(-12, -32); ctx.fillStyle = P.ROBE_DARK;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-5, -5, -10, 0); ctx.lineTo(-20, 10); ctx.quadraticCurveTo(-15, 15, -5, 20); ctx.quadraticCurveTo(0, 5, 0, 0); ctx.fill();
    ctx.fillStyle = P.SKIN; ctx.beginPath(); ctx.arc(-21, 10, 3.5, 0, Math.PI * 2); ctx.fill(); ctx.restore();

    // --- 2. 身体姿态 (Body - Legs Breakdown V4) ---

    // 1. 后裙摆 (Back Skirt Shadow)
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.lineTo(0, 30); ctx.fill();

    // 2. 裤子 (Pants - Straight Stance) - 修正罗圈腿
    ctx.fillStyle = P.ROBE_DARK;
    const drawLeg = (isLeft: boolean) => {
        const dir = isLeft ? -1 : 1;
        ctx.beginPath();
        ctx.moveTo(dir * 5, 0);
        // 使用直线或微弧线代替大圆弧，避免罗圈腿
        ctx.lineTo(dir * 25, 12); // 膝盖外侧 (直线)
        ctx.lineTo(dir * 28, 30); // 裤脚外侧 (直线)
        ctx.lineTo(dir * 18, 30); // 裤脚内侧
        ctx.lineTo(dir * 12, 12); // 膝盖内侧
        ctx.lineTo(0, 5);         // 裆部连接
        ctx.fill();
    };
    drawLeg(true);
    drawLeg(false);

    // 3. 靴子 (Boots)
    ctx.fillStyle = P.BELT;
    const drawBoot = (isLeft: boolean) => {
        const dir = isLeft ? -1 : 1;
        ctx.beginPath();
        ctx.ellipse(dir * 23, 32, 6, 3, 0, 0, Math.PI * 2); // Slightly higher than V3 (30-32 vs 34)
        ctx.fill();
    };
    drawBoot(true);
    drawBoot(false);

    // 外罩前摆
    ctx.fillStyle = P.ROBE_MAIN;
    ctx.beginPath();
    ctx.moveTo(-8, 0); ctx.lineTo(8, 0); ctx.lineTo(20, 25); ctx.quadraticCurveTo(0, 35, -20, 25); ctx.lineTo(-8, 0); ctx.fill();
    ctx.strokeStyle = P.GOLD_MAIN; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-20, 25); ctx.quadraticCurveTo(0, 35, 20, 25); ctx.stroke();

    // D. 躯干 (Torso)
    ctx.fillStyle = P.ROBE_MAIN; ctx.fillRect(-11, -28, 22, 28);
    ctx.fillStyle = P.GOLD_DARK; ctx.beginPath(); ctx.moveTo(-11, -28); ctx.lineTo(0, -12); ctx.lineTo(11, -28); ctx.lineTo(11, -16); ctx.lineTo(0, -2); ctx.lineTo(-11, -16); ctx.fill();

    // 腰带
    ctx.fillStyle = P.BELT; ctx.fillRect(-10, -2, 20, 4);
    ctx.fillStyle = P.GOLD_LIGHT; ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();

    // 肩甲
    const drawPauldron = (xOffset: number) => {
        ctx.fillStyle = P.ACCENT_GREY; ctx.beginPath(); ctx.moveTo(xOffset, -28); ctx.quadraticCurveTo(xOffset + (xOffset > 0 ? 12 : -12), -28, xOffset + (xOffset > 0 ? 14 : -14), -20); ctx.lineTo(xOffset + (xOffset > 0 ? 10 : -10), -14); ctx.lineTo(xOffset, -14); ctx.fill();
        ctx.strokeStyle = P.GOLD_MAIN; ctx.lineWidth = 1.5; ctx.stroke();
    };
    drawPauldron(-12); drawPauldron(12);

    // --- 3. 头部 (Head) - V2 Standard ---
    const headY = -37; const headRadius = 9;
    ctx.fillStyle = P.SKIN; ctx.beginPath(); ctx.moveTo(-4, -28); ctx.lineTo(4, -28); ctx.lineTo(4, headY + headRadius - 1); ctx.lineTo(-4, headY + headRadius - 1); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.1)'; ctx.fillRect(-4, -28, 8, 3);
    ctx.fillStyle = P.SKIN; ctx.beginPath(); ctx.ellipse(0, headY, headRadius, headRadius + 1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = P.HAIR; ctx.beginPath(); ctx.arc(0, headY - 2, 9.5, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-9, headY - 2); ctx.lineTo(-9.5, headY + 4); ctx.lineTo(-8, headY + 8); ctx.lineTo(-7, headY + 4); ctx.lineTo(-7, headY - 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(9, headY - 2); ctx.lineTo(9.5, headY + 4); ctx.lineTo(8, headY + 8); ctx.lineTo(7, headY + 4); ctx.lineTo(7, headY - 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-4, headY - 8); ctx.quadraticCurveTo(0, headY - 6, 4, headY - 8); ctx.lineTo(10, headY - 10); ctx.lineTo(-10, headY - 10); ctx.fill();
    ctx.fillStyle = P.GOLD_MAIN; ctx.fillRect(-5, headY - 16, 10, 5);
    ctx.fillStyle = P.HAIR; ctx.beginPath(); ctx.arc(0, headY - 18, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = P.GOLD_LIGHT; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-12, headY - 16); ctx.lineTo(12, headY - 16); ctx.stroke();
    ctx.strokeStyle = P.ROBE_DARK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(5, headY - 16); ctx.quadraticCurveTo(15, headY - 12, 18, headY + 5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-5, headY - 16); ctx.quadraticCurveTo(-15, headY - 12, -18, headY + 5); ctx.stroke();
    ctx.fillStyle = '#0f172a'; ctx.lineWidth = 1; ctx.strokeStyle = '#0f172a';
    ctx.beginPath(); ctx.moveTo(-7, headY - 2); ctx.lineTo(-2, headY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(7, headY - 2); ctx.lineTo(2, headY); ctx.stroke();
    ctx.fillRect(-5, headY + 1, 2, 2); ctx.fillRect(3, headY + 1, 2, 2);
    ctx.fillStyle = '#854d0e'; ctx.fillRect(-1, headY + 5, 2, 1);

    // --- 4. 前层元素 ---
    // E. 前手臂
    ctx.save(); ctx.translate(12, -30); ctx.fillStyle = P.ROBE_MAIN; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(15, -20, 22, -25); ctx.lineTo(30, -15); ctx.quadraticCurveTo(25, 0, 10, 5); ctx.fill();
    ctx.strokeStyle = P.GOLD_MAIN; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(30, -15); ctx.quadraticCurveTo(25, 0, 10, 5); ctx.stroke();
    ctx.fillStyle = P.SKIN; ctx.beginPath(); ctx.arc(26, -28, 4, 0, Math.PI * 2); ctx.fill(); ctx.restore();

    // --- F. 法阵 ---
    ctx.save(); ctx.translate(40, -55); ctx.rotate(time * 0.05); ctx.shadowBlur = 15; ctx.shadowColor = P.GOLD_LIGHT; ctx.strokeStyle = P.GOLD_LIGHT; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1; ctx.beginPath(); ctx.rect(-14, -14, 28, 28); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(17, 10); ctx.lineTo(-17, 10); ctx.closePath(); ctx.stroke(); ctx.shadowBlur = 0; ctx.restore();

    // --- G. 粒子 ---
    const pY = (time * 0.15) % 30; ctx.fillStyle = 'rgba(252, 211, 77, 0.7)'; ctx.beginPath(); ctx.arc(0 - Math.sin(pY) * 5, 10 - pY, 2, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(35 + Math.sin(pY) * 5, -5 - pY, 2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
};

// 🎨 玄门攻击姿态 V5 (Sync with Idle V5: High Fidelity, Micro-Stance)
const drawCultivatorAttackV5 = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    ctx.save();

    // Draw Mount (Underlay) - V2 (2.5D)
    drawXuanmenMountV2(ctx, time);

    const P = XUANMEN_PALETTE;

    // 震动
    const shake = Math.sin(time * 0.5) * 1;
    ctx.translate(shake, 0);

    const dir = entity.facing && entity.facing < 0 ? -1 : 1;
    if (dir < 0) ctx.scale(-1, 1);

    // 风场
    const windStrong = Math.sin(time * 0.008) * 2;


    // --- 1. 后层 (Back Layer) ---

    // 头带 (V5 Style - Short & Flowing)
    ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.strokeStyle = P.ROBE_DARK;
    const ribSway = windStrong * 4; // Faster movement in attack
    ctx.beginPath(); ctx.moveTo(-12, -37); ctx.bezierCurveTo(-30, -45, -45 + ribSway, -35, -50 + ribSway, -15); ctx.stroke(); // Creating a dynamic arc
    ctx.beginPath(); ctx.moveTo(12, -37); ctx.bezierCurveTo(30, -45, 45 + ribSway, -35, 50 + ribSway, -15); ctx.stroke();

    // 后臂 (Back Arm - Casting Mudra)
    ctx.save(); ctx.translate(-14, -30);
    ctx.rotate(-0.2); // Slightly back
    ctx.fillStyle = P.ROBE_MAIN;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-10, 10); ctx.lineTo(-5, 15); ctx.lineTo(0, 5); ctx.fill(); // Sleeve base
    // Wide Sleeve hanging down
    ctx.beginPath(); ctx.moveTo(-10, 10); ctx.quadraticCurveTo(-20, 20, -15, 30); ctx.lineTo(-5, 15); ctx.fill();
    ctx.fillStyle = P.SKIN; ctx.beginPath(); ctx.arc(-11, 11, 3, 0, Math.PI * 2); ctx.fill(); // Hand
    ctx.restore();

    // 后身/内衬
    ctx.fillStyle = '#172554';
    ctx.beginPath(); ctx.moveTo(-10, -10); ctx.lineTo(10, -10); ctx.lineTo(10, 25); ctx.lineTo(-10, 25); ctx.fill();


    // --- 2. 下半身 (Legs) - Separated Stance (分离站姿) ---
    // Stance: Wider and separated to avoid "glued" look
    ctx.fillStyle = '#1e293b';

    // Left Leg (Shifted Left)
    ctx.beginPath();
    ctx.moveTo(-7, 0);
    ctx.lineTo(-18, 25); // Outer
    ctx.lineTo(-11, 25); // Inner (Gap creates separation)
    ctx.lineTo(-3, 0);
    ctx.fill();

    // Right Leg (Shifted Right)
    ctx.beginPath();
    ctx.moveTo(7, 0);
    ctx.lineTo(18, 25);
    ctx.lineTo(11, 25);
    ctx.lineTo(3, 0);
    ctx.fill();

    // 战靴 (Big Boots from V5.2)
    const drawRefBoot = (x: number, isLeft: boolean) => {
        ctx.save();
        ctx.translate(x, 25); // Slightly higher due to knee bend? -> y=25
        const angle = isLeft ? -0.4 : 0.4; // Wider splay for attack (~23 deg)
        ctx.rotate(angle);

        ctx.fillStyle = '#0f172a';
        // Base
        ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.lineTo(6, 4); ctx.lineTo(-6, 4); ctx.fill();
        // Toe tip (Big Curve)
        if (isLeft) {
            ctx.beginPath(); ctx.moveTo(-5, 4); ctx.quadraticCurveTo(-9, -2, -10, -4); ctx.lineTo(-6, 4); ctx.fill();
        } else {
            ctx.beginPath(); ctx.moveTo(5, 4); ctx.quadraticCurveTo(9, -2, 10, -4); ctx.lineTo(6, 4); ctx.fill();
        }
        ctx.strokeStyle = P.GOLD_DARK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.stroke();
        ctx.restore();
    };
    drawRefBoot(-17, true);
    drawRefBoot(17, false);


    // --- 3. 躯干与外袍 (Torso) - V5 Broad ---
    const torsoW = 11;
    ctx.fillStyle = P.ROBE_MAIN;
    ctx.fillRect(-torsoW, -30, torsoW * 2, 30);

    // 侧摆 (Side Flaps) - Shortened to reveal legs
    // Left
    ctx.beginPath(); ctx.moveTo(-torsoW, -5); ctx.lineTo(-16, 14); ctx.lineTo(-8, 12); ctx.lineTo(-5, -5); ctx.fill();
    ctx.strokeStyle = P.GOLD_MAIN; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-torsoW, -5); ctx.lineTo(-16, 14); ctx.lineTo(-8, 12); ctx.lineTo(-8, 8); ctx.stroke();
    // Right
    ctx.beginPath(); ctx.moveTo(torsoW, -5); ctx.lineTo(16, 14); ctx.lineTo(8, 12); ctx.lineTo(5, -5); ctx.fill();
    ctx.strokeStyle = P.GOLD_MAIN; ctx.beginPath(); ctx.moveTo(torsoW, -5); ctx.lineTo(16, 14); ctx.lineTo(8, 12); ctx.lineTo(8, 8); ctx.stroke();

    // 中央垂片 - Shortened
    ctx.fillStyle = P.ROBE_DARK;
    ctx.beginPath(); ctx.moveTo(-4, -5); ctx.lineTo(4, -5); ctx.lineTo(5, 10); ctx.lineTo(0, 13); ctx.lineTo(-5, 10); ctx.fill();
    ctx.strokeStyle = P.GOLD_LIGHT; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-4, -5); ctx.lineTo(-5, 10); ctx.lineTo(0, 13); ctx.lineTo(5, 10); ctx.lineTo(4, -5); ctx.stroke();

    // --- 4. 细节 (Collar, Belt, Shoulder) ---
    // Collar
    ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.moveTo(-5, -30); ctx.lineTo(5, -30); ctx.lineTo(7, -34); ctx.lineTo(-7, -34); ctx.fill();
    ctx.fillStyle = P.ROBE_DARK;
    ctx.beginPath(); ctx.moveTo(-8, -30); ctx.lineTo(-6, -30); ctx.lineTo(-7, -35); ctx.lineTo(-9, -33); ctx.fill();
    ctx.beginPath(); ctx.moveTo(8, -30); ctx.lineTo(6, -30); ctx.lineTo(7, -35); ctx.lineTo(9, -33); ctx.fill();
    ctx.strokeStyle = P.GOLD_MAIN; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-5, -30); ctx.lineTo(0, -20); ctx.lineTo(5, -30); ctx.stroke();

    // Belt
    ctx.fillStyle = '#451a03'; ctx.fillRect(-torsoW - 1, -8, torsoW * 2 + 2, 5);
    ctx.fillStyle = P.GOLD_MAIN; ctx.fillRect(-torsoW - 1, -8, torsoW * 2 + 2, 1); ctx.fillRect(-torsoW - 1, -3, torsoW * 2 + 2, 1);
    ctx.beginPath(); ctx.arc(0, -5.5, 4, 0, Math.PI * 2); ctx.fill();

    // Shoulders
    const drawPauldron = (x: number) => {
        const d = x > 0 ? 1 : -1;
        ctx.fillStyle = P.ROBE_DARK; ctx.beginPath(); ctx.moveTo(x, -30); ctx.lineTo(x + d * 14, -30); ctx.lineTo(x + d * 12, -20); ctx.lineTo(x, -20); ctx.fill();
        ctx.fillStyle = P.ACCENT_GREY; ctx.beginPath(); ctx.moveTo(x, -30); ctx.lineTo(x + d * 12, -30); ctx.lineTo(x + d * 10, -22); ctx.lineTo(x, -22); ctx.fill();
        ctx.strokeStyle = P.GOLD_LIGHT; ctx.lineWidth = 1; ctx.stroke();
    };
    drawPauldron(-torsoW); drawPauldron(torsoW);


    // --- 5. 头部 (Head) - V5 Standard ---
    const headY = -39; const headRadius = 8.5;
    ctx.fillStyle = P.SKIN; ctx.beginPath(); ctx.moveTo(-3, -30); ctx.lineTo(3, -30); ctx.lineTo(3, headY + headRadius); ctx.lineTo(-3, headY + headRadius); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.1)'; ctx.fillRect(-3, -30, 6, 2);
    ctx.fillStyle = P.SKIN; ctx.beginPath(); ctx.ellipse(0, headY, headRadius, headRadius + 1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = P.HAIR; ctx.beginPath(); ctx.arc(0, headY - 2, 9, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-8.5, headY - 2); ctx.lineTo(-9, headY + 4); ctx.lineTo(-8, headY + 8); ctx.lineTo(-7, headY + 4); ctx.lineTo(-6, headY - 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(8.5, headY - 2); ctx.lineTo(9, headY + 4); ctx.lineTo(8, headY + 8); ctx.lineTo(7, headY + 4); ctx.lineTo(6, headY - 2); ctx.fill();
    ctx.fillStyle = P.GOLD_MAIN; ctx.fillRect(-4, headY - 16, 8, 4);
    ctx.fillStyle = P.HAIR; ctx.beginPath(); ctx.arc(0, headY - 18, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = P.GOLD_LIGHT; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-10, headY - 16); ctx.lineTo(10, headY - 16); ctx.stroke();
    ctx.strokeStyle = P.ROBE_DARK; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(4, headY - 16); ctx.quadraticCurveTo(12, headY - 12, 14, headY + 5); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-4, headY - 16); ctx.quadraticCurveTo(-12, headY - 12, -14, headY + 5); ctx.stroke();
    ctx.fillStyle = '#0f172a'; ctx.lineWidth = 1; ctx.strokeStyle = '#0f172a';
    ctx.beginPath(); ctx.moveTo(-6, headY - 2); ctx.lineTo(-2, headY); ctx.stroke(); ctx.beginPath(); ctx.moveTo(6, headY - 2); ctx.lineTo(2, headY); ctx.stroke();
    ctx.fillRect(-4, headY + 1, 2, 2); ctx.fillRect(2, headY + 1, 2, 2);
    ctx.fillStyle = '#854d0e'; ctx.fillRect(-1, headY + 5, 2, 1);


    // --- 6. 前臂 & 法阵 (Magic) ---
    // Right Arm (Front) - Casting
    ctx.save(); ctx.translate(14, -30);
    ctx.rotate(Math.sin(time * 0.1) * 0.1);
    ctx.fillStyle = P.ROBE_MAIN;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(15, -15); ctx.lineTo(25, -10); ctx.lineTo(5, 5); ctx.fill(); // Sleeve
    ctx.strokeStyle = P.GOLD_MAIN; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(25, -10); ctx.lineTo(5, 5); ctx.stroke();
    ctx.fillStyle = P.SKIN; ctx.beginPath(); ctx.arc(22, -12, 3, 0, Math.PI * 2); ctx.fill(); // Hand
    ctx.restore();

    // Magic Circle
    ctx.save(); ctx.translate(40, -55); ctx.rotate(time * 0.05);
    ctx.shadowBlur = 10; ctx.shadowColor = P.GOLD_LIGHT;
    ctx.strokeStyle = P.GOLD_LIGHT; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1; ctx.beginPath(); ctx.rect(-12, -12, 24, 24); ctx.stroke();
    ctx.shadowBlur = 0; ctx.restore();

    ctx.restore();
};

export const drawPixelSprite = (ctx: CanvasRenderingContext2D, entity: Entity, palette: any, time: number, characterClass: CharacterClass) => {
    // Intercept prop drawing
    if (entity.type === 'prop') {
        drawProp(ctx, entity, time);
        return;
    }

    // --- STORY NPC OVERRIDES ---
    if (entity.id === 'ELDER_NPC') {
        ctx.save();
        ctx.translate(Math.floor(entity.pos.x), Math.floor(entity.pos.y));
        drawElderSprite(ctx, entity, time);
        ctx.restore();
        return;
    }
    if (entity.id === 'BLACKSMITH_NPC') {
        ctx.save();
        ctx.translate(Math.floor(entity.pos.x), Math.floor(entity.pos.y));
        drawBlacksmithSprite(ctx, entity, time);
        ctx.restore();
        return;
    }
    if (entity.id === 'MERCHANT_NPC') {
        ctx.save();
        ctx.translate(Math.floor(entity.pos.x), Math.floor(entity.pos.y));
        drawMerchantSprite(ctx, entity, time);
        ctx.restore();
        return;
    }
    if (entity.id === 'GUARD_CAPTAIN_NPC') {
        ctx.save();
        ctx.translate(Math.floor(entity.pos.x), Math.floor(entity.pos.y));
        drawGuardSprite(ctx, entity, time);
        ctx.restore();
        return;
    }
    if (entity.id === 'DRUNKARD_NPC') {
        ctx.save();
        ctx.translate(Math.floor(entity.pos.x), Math.floor(entity.pos.y));
        drawDrunkardSprite(ctx, entity, time);
        ctx.restore();
        return;
    }
    if (entity.id === 'HEALER_NPC') {
        ctx.save();
        ctx.translate(Math.floor(entity.pos.x), Math.floor(entity.pos.y));
        drawHealerSprite(ctx, entity, time);
        ctx.restore();
        return;
    }
    if (entity.id === 'ASSASSIN_NPC') {
        ctx.save();
        ctx.translate(Math.floor(entity.pos.x), Math.floor(entity.pos.y));
        drawAssassinSprite(ctx, entity, time);
        ctx.restore();
        return;
    }
    if (entity.id === 'SCOUT_ENEMY_NPC' || entity.id === 'SCOUT_ENEMY') {
        ctx.save();
        ctx.translate(Math.floor(entity.pos.x), Math.floor(entity.pos.y));
        drawScoutEnemySprite(ctx, entity, time);
        ctx.restore();
        return;
    }
    if (entity.id === 'CULT_PRIEST_NPC') {
        ctx.save();
        ctx.translate(Math.floor(entity.pos.x), Math.floor(entity.pos.y));
        drawCultPriestSprite(ctx, entity, time);
        ctx.restore();
        return;
    }
    if (entity.id === 'SWORD_SAINT_NPC') {
        ctx.save();
        ctx.translate(Math.floor(entity.pos.x), Math.floor(entity.pos.y));
        drawSwordSaintSprite(ctx, entity, time);
        ctx.restore();
        return;
    }

    const { pos, type, facing, deathTimer } = entity; const x = Math.floor(pos.x); const y = Math.floor(pos.y); ctx.save(); ctx.translate(x, y); if (entity.alpha !== undefined) ctx.globalAlpha = entity.alpha;

    if (entity.isElite) {
        ctx.scale(1.3, 1.3);
        ctx.shadowColor = entity.eliteAffix === 'SPEED' ? '#3b82f6' : entity.eliteAffix === 'EXPLOSIVE' ? '#ef4444' : '#facc15';
        ctx.shadowBlur = 10;
        ctx.strokeStyle = ctx.shadowColor; ctx.lineWidth = 2; ctx.globalAlpha = 0.5 + Math.sin(time * 0.2) * 0.3; ctx.beginPath(); ctx.arc(0, 0, 25, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = entity.alpha !== undefined ? entity.alpha : 1.0;
    }

    if (entity.type === 'enemy' && entity.markedForDeath) {
        drawDeathLine(ctx, entity, time);
    }

    if (type === 'item') {
        const bob = Math.sin(time * 0.1 + entity.id.charCodeAt(0)) * 3; const zHeight = entity.z || 0;
        ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(0, 5, 6, 3, 0, 0, Math.PI * 2); ctx.fill();
        ctx.translate(0, -zHeight + bob);
        ctx.shadowBlur = 10; ctx.shadowColor = entity.color;
        ctx.fillStyle = entity.color; ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.shadowBlur = 0; ctx.beginPath(); ctx.arc(-2, -2, 2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 10px Arial'; ctx.textAlign = 'center'; ctx.shadowColor = 'black'; ctx.shadowBlur = 2;
        if (entity.itemType === 'HEALTH_POTION') ctx.fillText('HP', 0, -8); else if (entity.itemType === 'COOLDOWN_ORB') { ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -4); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(3, 0); ctx.stroke(); ctx.fillText('CD', 0, 10); } else ctx.fillText('XP', 0, -8);
        ctx.restore(); return;
    }

    if (type === 'portal') { const t = time; ctx.fillStyle = `hsl(${t % 360}, 70%, 50%)`; ctx.beginPath(); ctx.arc(0, 0, 40 + Math.sin(t * 0.2) * 5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill(); ctx.restore(); return; }

    if (type === 'boat') {
        drawBoatSprite(ctx, entity, time);
        ctx.restore();
        return;
    }

    const isMoving = Math.abs(entity.velocity.x) > 0.1 || Math.abs(entity.velocity.y) > 0.1; const bob = isMoving ? Math.sin(time * 0.3) * 2 : 0; if (entity.onBoat) ctx.translate(0, Math.sin(time * 0.1) * 2);

    if (entity.hitFlash && entity.hitFlash > 0) {
        ctx.filter = 'brightness(2.0)';
    }

    ctx.translate(0, bob); ctx.scale(facing || 1, 1);

    if (type === 'enemy') {
        if (entity.pullTimer && entity.pullTimer > 0) {
            ctx.rotate(Math.sin(time * 0.5) * 0.3); // Wobble when pulled
        }
        if (entity.stunTimer && entity.stunTimer > 0) {
            const t = time;
            if (entity.stunType === 'ELECTRIC') {
                ctx.strokeStyle = '#67e8f9'; ctx.lineWidth = 2; ctx.beginPath(); const h = entity.radius * 2; const w = entity.radius * 1.5; ctx.moveTo(-w / 2, -h / 2); for (let i = 0; i < 5; i++) { ctx.lineTo(-w / 2 + (Math.random() * w), -h / 2 + (i / 5) * h); } ctx.stroke(); ctx.shadowColor = '#06b6d4'; ctx.shadowBlur = 10;
            } else {
                if (Math.floor(t / 2) % 2 === 0) { ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-10, -20); ctx.lineTo(0, -30); ctx.lineTo(10, -20); ctx.stroke(); }
            }
            ctx.shadowBlur = 0;
        }
        if (entity.burnTimer && entity.burnTimer > 0) { ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(239, 68, 68, 0.4)'; ctx.beginPath(); ctx.arc(0, -15, entity.radius, 0, Math.PI * 2); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; if (Math.random() > 0.7) { ctx.fillStyle = '#f97316'; ctx.fillRect((Math.random() - 0.5) * 20, -10 - Math.random() * 20, 3, 3); } }
        if (entity.particleType === 'TARGETED') { drawHighNoonTarget(ctx, entity, time); }

        // NEW BOSS RENDERER
        if (entity.bossType === BossType.SHOGUN) {
            drawRottingShogun(ctx, entity, time);
            ctx.restore();
            return;
        } else if (entity.bossType === BossType.CONSTRUCT) {
            const scale = 3.0;
            ctx.scale(scale, scale);
            const float = Math.sin(time * 0.1) * 2;
            ctx.translate(0, float);
            ctx.fillStyle = '#0ea5e9';
            ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(15, 0); ctx.lineTo(0, 20); ctx.lineTo(-15, 0); ctx.fill();
            ctx.strokeStyle = '#bae6fd'; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.ellipse(0, 0, 20, 5, time * 0.1, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath(); ctx.ellipse(0, 0, 25, 8, -time * 0.15, 0, Math.PI * 2); ctx.stroke();
            ctx.fillStyle = '#fff';
            ctx.shadowBlur = 10; ctx.shadowColor = '#0ea5e9';
            ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        } else if (entity.bossType === BossType.TOXIC_TITAN) {
            drawEnhancedToxicTitan(ctx, entity, time);
            ctx.restore(); // FIX: Must restore outer ctx.save() before returning
            return;
        } else if (entity.bossType === BossType.DEVIL_BOY) {
            drawDevilBoy(ctx, entity, time);
            ctx.restore();
            return;
        } else {
            // Normal Enemies Rendering
            if (entity.enemyType === 'ELITE_KNIGHT') {
                drawEliteKnight(ctx, entity, time);
            } else if (entity.enemyType === 'ICE_SLIME') {
                drawIceJelly(ctx, entity, time);
            } else if (entity.enemyType === 'YETI') {
                drawBigYeti(ctx, entity, time);
            } else if (entity.enemyType === 'SHOOTER') {
                drawMushroom(ctx, entity, time);
            } else if (entity.enemyType === 'TANK') {
                drawStoneGolem(ctx, entity, time);
            } else if (entity.enemyType === 'BOSS_GRASS' || entity.enemyType === 'BOSS_ICE') {
                // Check if this is actually the new Toxic Titan
                if ((entity as any).bossType === BossType.TOXIC_TITAN) {
                    drawEnhancedToxicTitan(ctx, entity, time);
                } else {
                    const p = entity.enemyType === 'BOSS_GRASS' ? SPRITE_PALETTES.BOSS_GRASS : SPRITE_PALETTES.BOSS_ICE;
                    const s = 2;
                    r(ctx, p.OUTLINE, -40 * s, -40 * s, 80 * s, 80 * s);
                    r(ctx, p.DARK, -35 * s, -35 * s, 70 * s, 70 * s);
                    r(ctx, p.BASE, -30 * s, -30 * s, 60 * s, 40 * s);
                    r(ctx, p.LIGHT, -20 * s, -60 * s, 40 * s, 30 * s);
                    r(ctx, p.ACCENT, -10 * s, -50 * s, 5 * s, 5 * s);
                    r(ctx, p.ACCENT, 5 * s, -50 * s, 5 * s, 5 * s);
                }
            } else {
                drawBoar(ctx, entity, time);
            }

            if (!deathTimer && entity.hp < entity.maxHp) { const hpPct = Math.max(0, entity.hp / entity.maxHp); r(ctx, '#000', -20, -50, 40, 6); r(ctx, hpPct > 0.5 ? '#22c55e' : '#ef4444', -19, -49, 38 * hpPct, 4); }
        }
    }
    if (type === 'player') {
        if (entity.onBoat) {
            drawBoatSprite(ctx, entity, time);
        }

        if (characterClass === CharacterClass.SAMURAI && entity.modifiers?.iaidoMultiplier) {
            const isCharging = entity.stationaryTimer && entity.stationaryTimer > 0;
            const isCharged = entity.isIaidoCharged;

            if (isCharging || isCharged) {
                const chargePct = Math.min(1.0, (entity.stationaryTimer || 0) / IAIDO_CHARGE_FRAMES);
                ctx.save();
                ctx.scale(facing || 1, 1);
                let coreColor = '255, 255, 255';
                let glowColor = isCharged ? '#facc15' : '#22d3ee';

                ctx.globalCompositeOperation = 'lighter';

                if (!isCharged && Math.random() > 0.5) {
                    const angle = Math.random() * Math.PI * 2;
                    const dist = 60 * (1.0 - chargePct) + 20;
                    const px = Math.cos(angle) * dist;
                    const py = Math.sin(angle) * dist - 20;
                    ctx.fillStyle = glowColor;
                    ctx.globalAlpha = 0.5;
                    ctx.beginPath(); ctx.arc(px, py, 2, 0, Math.PI * 2); ctx.fill();
                }

                const pulse = Math.sin(time * 0.2) * 5;
                const radius = isCharged ? (35 + pulse) : (10 + chargePct * 20);
                const grad = ctx.createRadialGradient(0, -20, 5, 0, -20, radius);
                grad.addColorStop(0, `rgba(${coreColor}, ${0.1 + chargePct * 0.4})`);
                grad.addColorStop(1, 'rgba(0,0,0,0)');
                ctx.fillStyle = grad;
                ctx.beginPath(); ctx.arc(0, -20, radius, 0, Math.PI * 2); ctx.fill();

                if (isCharged && Math.random() > 0.8) {
                    ctx.fillStyle = '#fff';
                    const sx = (Math.random() - 0.5) * 30;
                    const sy = -20 + (Math.random() - 0.5) * 40;
                    ctx.beginPath(); ctx.arc(sx, sy, 2, 0, Math.PI * 2); ctx.fill();
                }
                ctx.restore();
            }
        }

        if (characterClass === CharacterClass.MAGE) {
            drawXuanmenSprite(ctx, entity, time);
        } else if (characterClass === CharacterClass.SAMURAI) {
            drawHanLiSprite(ctx, entity, SPRITE_PALETTES.SAMURAI, time);
        } else {
            // [V3.4 Scale Adjustment] Gunner scale reduced by 0.2x (1.4 -> 1.2)
            const GUNNER_SCALE = 1.2;
            ctx.save();
            ctx.scale(GUNNER_SCALE, GUNNER_SCALE);
            ctx.translate(0, -10);

            const p = SPRITE_PALETTES.GUNNER; const breathe = Math.sin(time * 0.1) * 1;
            const coatSway = Math.sin(time * 0.2) * 3; ctx.fillStyle = p.COAT_DARK; ctx.beginPath(); ctx.moveTo(-14, -25); ctx.lineTo(14, -25); ctx.lineTo(18 + coatSway, -5); ctx.lineTo(-18 + coatSway, -5); ctx.fill();
            const armY = -38 + breathe; let recoil = (entity.attackAnim && entity.attackAnim > 0) ? -6 : 0;
            ctx.save(); r(ctx, p.COAT_DARK, 4, armY + 2, 12, 5); r(ctx, p.SKIN, 16, armY + 2, 4, 4); r(ctx, p.GUN_HANDLE, 16 + recoil, armY + 3, 4, 5); r(ctx, p.GUN_METAL, 18 + recoil, armY + 1, 14, 4); r(ctx, '#000', 32 + recoil, armY + 1, 1, 4); ctx.restore();
            r(ctx, p.BOOTS, -11, -6, 8, 6); r(ctx, p.BOOTS, 3, -6, 8, 6); r(ctx, p.PANTS, -10, -24, 7, 18); r(ctx, p.PANTS, 3, -24, 7, 18);
            r(ctx, p.SHIRT, -9, -44 + breathe, 18, 22); r(ctx, p.BELT, -10, -26 + breathe, 20, 4); r(ctx, '#9ca3af', -3, -26 + breathe, 6, 4);
            r(ctx, p.COAT_BASE, -12, -44 + breathe, 4, 20); r(ctx, p.COAT_BASE, 8, -44 + breathe, 4, 20);
            ctx.fillStyle = p.BADGE; ctx.beginPath(); ctx.arc(-4, -36 + breathe, 3, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = p.SCARF; ctx.beginPath(); ctx.moveTo(-8, -42 + breathe); ctx.lineTo(8, -42 + breathe); ctx.lineTo(0, -34 + breathe); ctx.fill();
            r(ctx, p.COAT_BASE, 6, -32 + breathe, 12, 6); r(ctx, p.SKIN, 18, -32 + breathe, 4, 4); r(ctx, p.GUN_HANDLE, 18 + recoil, -32 + breathe + 2, 4, 5); r(ctx, p.GUN_METAL, 20 + recoil, -32 + breathe, 14, 4);
            const headY = -54 + breathe; r(ctx, p.SKIN, -4, -44 + breathe, 8, 4); r(ctx, p.SKIN, -8, headY, 16, 12); r(ctx, p.HAIR, -9, headY, 2, 8); r(ctx, p.HAIR, 7, headY, 2, 8);
            ctx.fillStyle = '#000'; ctx.fillRect(-4, headY + 4, 2, 2); ctx.fillRect(2, headY + 4, 2, 2); ctx.fillRect(-2, headY + 8, 4, 1);
            const hatY = headY - 4; ctx.fillStyle = p.HAT_BASE; ctx.beginPath(); ctx.ellipse(0, hatY + 2, 22, 5, 0, Math.PI, 0); ctx.fill(); r(ctx, p.HAT_DARK, -10, hatY - 10, 20, 10); r(ctx, p.HAT_BASE, -10, hatY - 10, 20, 4);
            const funnelCount = entity.modifiers?.funnelCount || 0; if (funnelCount > 0) { const orbitR = 45; const t = time * 0.05; for (let i = 0; i < funnelCount; i++) { const fAngle = t + (i / funnelCount) * Math.PI * 2; const fx = Math.cos(fAngle) * orbitR; const fy = Math.sin(fAngle) * orbitR; ctx.save(); ctx.translate(fx, fy); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(0, 15, 6, 3, 0, 0, Math.PI * 2); ctx.fill(); const hover = Math.sin(t * 4 + i) * 2; ctx.translate(0, hover); ctx.fillStyle = '#1e3a8a'; ctx.beginPath(); ctx.moveTo(-6, -6); ctx.lineTo(6, -6); ctx.lineTo(4, 6); ctx.lineTo(-4, 6); ctx.fill(); ctx.fillStyle = i % 2 === 0 ? '#3b82f6' : '#a855f7'; ctx.fillRect(-4, -4, 8, 8); ctx.fillStyle = '#60a5fa'; ctx.shadowBlur = 4; ctx.shadowColor = '#60a5fa'; ctx.fillRect(-2, -2, 4, 4); ctx.shadowBlur = 0; ctx.fillStyle = '#93c5fd'; ctx.fillRect(-8, -2, 2, 4); ctx.fillRect(6, -2, 2, 4); ctx.restore(); } }

            ctx.restore();
        }

        // NEW: MAGE Passive Evolutions Visuals (Soul Harvest & Chaos Barrier)
        if (characterClass === CharacterClass.MAGE && entity.modifiers) {
            if (entity.modifiers.hasSoulHarvest) {
                drawSoulHarvestAura(ctx, entity, time, entity.modifiers.soulCount || 0);
            }
            if (entity.modifiers.hasChaosBarrier) {
                const isBarrierActive = !entity.modifiers.chaosBarrierCooldown || entity.modifiers.chaosBarrierCooldown <= 0;
                drawChaosBarrier(ctx, entity, time, isBarrierActive);
            }
        }
    }
    ctx.restore();
};

// --- NEW BOSS VFX RENDERERS ---

const drawVolumetricSpore = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    const radius = p.radius || 14;

    // Dynamic Scale & Rotation - Pulsating like a living cell
    const scalePulse = 1 + Math.sin(time * 0.15) * 0.1;
    ctx.scale(scalePulse, scalePulse);
    ctx.rotate(time * 0.05);

    // Color Palette
    const isEnraged = p.color === '#ef4444';
    const cCore = isEnraged ? '#b91c1c' : '#15803d'; // Dark Red / Dark Green
    const cMembrane = isEnraged ? '#ef4444' : '#4ade80'; // Bright Red / Bright Green
    const cGlow = isEnraged ? '#fecaca' : '#bbf7d0'; // Pale Red / Pale Green

    // 1. Trail (Droplets) - Replaces simple circles with randomized "slime balls"
    for (let i = 0; i < 3; i++) {
        const tOffset = (time * 0.1 + i * 2) % 5;
        const dist = 14 + tOffset * 6; // Further out
        const size = (7 - tOffset) * scalePulse;
        if (size <= 0) continue;

        ctx.fillStyle = cMembrane;
        ctx.globalAlpha = 0.5 * (1 - tOffset / 5);
        ctx.beginPath();
        const angle = (time * 0.05 + i * 2 + p.id.charCodeAt(0));
        // Oval shapes for trail
        const trailX = -Math.cos(angle) * dist;
        const trailY = -Math.sin(angle) * dist;
        ctx.ellipse(trailX, trailY, size, size * 0.6, angle, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1.0;

    // 2. Main Membrane (Irregular Cell)
    // Draw a wobbly polygon + curve instead of a perfect circle
    ctx.fillStyle = cMembrane;
    ctx.beginPath();
    const spikes = 12;
    for (let i = 0; i <= spikes; i++) {
        const theta = (i / spikes) * Math.PI * 2;
        // Perlin-ish noise via sin stacking
        const rVar = Math.sin(theta * 3 + time * 0.2) * 1.5 + Math.cos(theta * 5 - time * 0.3) * 1.0;
        const rFinal = radius + rVar;
        const x = Math.cos(theta) * rFinal;
        const y = Math.sin(theta) * rFinal;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.closePath();

    // Glow
    ctx.shadowColor = cGlow;
    ctx.shadowBlur = 20;
    ctx.fill();
    ctx.shadowBlur = 0;

    // 3. Nucleus (Dark Core)
    ctx.fillStyle = cCore;
    ctx.beginPath();
    // Offset nucleus slightly for 3D depth feel
    const nX = Math.sin(time * 0.1) * 2;
    const nY = Math.cos(time * 0.1) * 2;
    ctx.arc(nX, nY, radius * 0.55, 0, Math.PI * 2);
    ctx.fill();

    // 4. Surface Bubbles/Pores (Highlight)
    ctx.fillStyle = '#fff';
    ctx.globalAlpha = 0.4;
    // Highlight bubble 1
    ctx.beginPath();
    ctx.ellipse(-radius * 0.3 + nX, -radius * 0.3 + nY, radius * 0.2, radius * 0.15, -0.5, 0, Math.PI * 2);
    ctx.fill();
    // Highlight bubble 2 (smaller)
    ctx.beginPath();
    ctx.arc(radius * 0.3 + nX, -radius * 0.1 + nY, radius * 0.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
};



const drawVineSim = (ctx: CanvasRenderingContext2D, time: number, h: number, w: number, seed: number) => {
    // Simulating a vine wrapping around the pillar
    ctx.beginPath();
    const steps = 15;
    const amplitude = w * 0.6;
    for (let i = 0; i <= steps; i++) {
        const t = i / steps; // 0 to 1
        const y = t * h; // height position

        // Helix calculation
        const angle = (t * Math.PI * 4) + (time * 0.05) + seed;
        const x = Math.sin(angle) * amplitude * (1 - t * 0.5); // Tapering amplitude

        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.lineCap = 'round';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#15803d'; // Dark Green
    ctx.stroke();

    // Highlights
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#4ade80'; // Neon Green
    ctx.stroke();
};





const drawShockwave = (ctx: CanvasRenderingContext2D, p: Entity) => {
    const maxDur = 60;
    const progress = 1 - (p.duration! / maxDur);
    // SAFETY: Clamp radius
    const maxRadius = Math.min(p.radius * progress, 250);
    const r = maxRadius;
    const isEnraged = p.color === '#ef4444'; // Default red from Phase 2

    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    ctx.scale(1, 0.6); // 3D perspective

    // CHROMATIC ABERRATION (Simulate RGB split)
    // We draw 3 layers with slight offsets in 'screen' mode
    const layers = 3;
    const colorChannels = isEnraged
        ? ['#ff0000', '#ff4d00', '#ff8800'] // Red/Orange split
        : ['#00ff00', '#00ff88', '#00ffcc']; // Green/Teal split

    for (let i = 0; i < layers; i++) {
        const offset = (i - 1) * 4; // -4, 0, 4 px shift
        ctx.globalCompositeOperation = 'screen';

        const lr = r - i * 5 + offset * 0.5;
        if (lr < 0) continue;

        ctx.beginPath();
        ctx.arc(offset, 0, lr, 0, Math.PI * 2);

        ctx.strokeStyle = colorChannels[i];
        ctx.lineWidth = 4;
        ctx.globalAlpha = (0.8 - i * 0.2) * (1 - progress);
        ctx.stroke();

        // Inner fill
        ctx.fillStyle = colorChannels[i];
        ctx.globalAlpha = 0.2 * (1 - progress);
        ctx.globalCompositeOperation = 'lighter'; // Extra glow
        ctx.fill();
    }

    // Reset Composite
    ctx.globalCompositeOperation = 'source-over';

    // Internal Dust Particles
    const dustCount = 8;
    ctx.fillStyle = isEnraged ? '#fee2e2' : '#dcfce7';
    for (let k = 0; k < dustCount; k++) {
        const a = (k / dustCount) * Math.PI * 2 + progress * 2;
        const dr = r * 0.8;
        ctx.globalAlpha = 0.5 * (1 - progress);
        ctx.beginPath();
        ctx.arc(Math.cos(a) * dr, Math.sin(a) * dr, 4, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
};

function drawBoar(ctx: CanvasRenderingContext2D, t: Entity, time: number) {
    ctx.save();
    const s = 1.3; ctx.scale(s, s);

    // Direction logic (basic flip based on velocity)
    const facing = (t.velocity?.x || 1) > 0 ? 1 : -1;
    ctx.scale(facing, 1);

    // Run Cycle
    const runCycle = Math.sin(time * 0.3);
    const yBob = Math.abs(runCycle) * 3;
    ctx.translate(0, -yBob);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath(); ctx.ellipse(0, 8 + yBob, 14, 4, 0, 0, Math.PI * 2); ctx.fill();

    // Body Gradient (Rich Fur)
    // Use Radial to give volume
    const grad = ctx.createRadialGradient(-2, -5, 2, 0, 0, 20);
    grad.addColorStop(0, '#b45309'); // Highlight (Orange-Brown)
    grad.addColorStop(0.6, '#78350f'); // Mid
    grad.addColorStop(1, '#451a03'); // Shadow
    ctx.fillStyle = grad;

    // Spiky Fur Shape
    ctx.beginPath();
    ctx.moveTo(-16, 0);
    ctx.quadraticCurveTo(-14, -15, -5, -18); // Back Hump
    ctx.lineTo(-2, -22); ctx.lineTo(2, -18); // Spike
    ctx.quadraticCurveTo(10, -15, 14, -2); // Head slope
    ctx.quadraticCurveTo(16, 5, 8, 8); // Tusk area
    ctx.quadraticCurveTo(0, 10, -12, 6); // Belly
    ctx.closePath();
    ctx.fill();

    // Snout (Darker)
    ctx.fillStyle = '#291307';
    ctx.beginPath(); ctx.ellipse(14, 0, 3, 4, 0, 0, Math.PI * 2); ctx.fill();
    // Nostril flare
    ctx.fillStyle = '#ef4444'; ctx.globalAlpha = 0.5 + Math.sin(time * 0.5) * 0.5;
    ctx.beginPath(); ctx.arc(15, -1, 1, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1.0;

    // Tusks (Sharp & Shiny)
    ctx.fillStyle = '#f3f4f6';
    ctx.shadowColor = 'rgba(0,0,0,0.3)'; ctx.shadowBlur = 2;
    ctx.beginPath(); ctx.moveTo(10, 2); ctx.quadraticCurveTo(16, 0, 18, -6); ctx.lineTo(15, -2); ctx.fill();
    ctx.shadowBlur = 0;

    // Mane/Mohawk (Dark Hair)
    ctx.fillStyle = '#451a03';
    ctx.beginPath(); ctx.moveTo(-8, -18); ctx.lineTo(-4, -24); ctx.lineTo(0, -18); ctx.lineTo(4, -22); ctx.lineTo(6, -16); ctx.fill();

    // Eye (Angry Glowing)
    ctx.fillStyle = '#111';
    ctx.beginPath(); ctx.ellipse(6, -8, 3, 2, 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(7, -8, 1.5, 0, Math.PI * 2); ctx.fill();
    // Brow
    ctx.strokeStyle = '#451a03'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(4, -11); ctx.lineTo(9, -9); ctx.stroke();

    // Legs (Articulated)
    ctx.fillStyle = '#5c2b08';
    // Back Leg
    const legB = Math.sin(time * 0.3);
    ctx.save(); ctx.translate(-10, 4); ctx.rotate(legB * 0.8);
    ctx.beginPath(); ctx.moveTo(-3, 0); ctx.lineTo(3, 0); ctx.lineTo(1, 8); ctx.lineTo(-1, 8); ctx.fill();
    ctx.restore();
    // Front Leg
    const legF = Math.sin(time * 0.3 + Math.PI);
    ctx.save(); ctx.translate(6, 6); ctx.rotate(legF * 0.8);
    ctx.beginPath(); ctx.moveTo(-3, 0); ctx.lineTo(3, 0); ctx.lineTo(1, 8); ctx.lineTo(-1, 8); ctx.fill();
    ctx.restore();

    ctx.restore();
};

function drawMushroom(ctx: CanvasRenderingContext2D, t: Entity, time: number) {
    ctx.save();
    const sq = Math.sin(time * 0.1) * 0.1;
    ctx.scale(1 + sq, 1 - sq);
    // Stem
    ctx.fillStyle = '#f5f5f4';
    ctx.fillRect(-6, -15, 12, 15);
    // Cap
    ctx.fillStyle = '#dc2626';
    ctx.beginPath(); ctx.arc(0, -15, 16, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#fff'; // Spots
    ctx.beginPath(); ctx.arc(-8, -22, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(8, -18, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -25, 4, 0, Math.PI * 2); ctx.fill();
    // Face
    ctx.fillStyle = '#000'; ctx.fillRect(-4, -10, 2, 2); ctx.fillRect(2, -10, 2, 2);
    ctx.restore();
};

function drawStoneGolem(ctx: CanvasRenderingContext2D, t: Entity, time: number) {
    ctx.save();
    const s = 1.3; ctx.scale(s, s);
    const wobble = Math.sin(time * 0.05) * 0.05;
    ctx.rotate(wobble);
    // Stones
    ctx.fillStyle = '#57534e'; ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#78716c'; ctx.beginPath(); ctx.arc(0, -14, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a8a29e'; ctx.beginPath(); ctx.arc(0, -24, 7, 0, Math.PI * 2); ctx.fill();
    // Moss
    ctx.fillStyle = '#4ade80'; ctx.beginPath(); ctx.arc(-4, -5, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(5, -18, 2, 0, Math.PI * 2); ctx.fill();
    // Eyes
    ctx.fillStyle = '#000'; ctx.fillRect(-2, -26, 1, 3); ctx.fillRect(1, -26, 1, 3);
    ctx.restore();
};

function drawIceJelly(ctx: CanvasRenderingContext2D, t: Entity, time: number) {
    ctx.save();
    const j = Math.abs(Math.sin(time * 0.15));
    ctx.translate(0, -j * 10);
    ctx.scale(1 - j * 0.2, 1 + j * 0.2);
    ctx.fillStyle = 'rgba(96, 165, 250, 0.8)';
    ctx.strokeStyle = '#2563eb'; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -20); ctx.bezierCurveTo(15, -20, 15, 0, 0, 0); ctx.bezierCurveTo(-15, 0, -15, -20, 0, -20);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.globalAlpha = 0.5;
    ctx.beginPath(); ctx.ellipse(-4, -12, 3, 6, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1.0;
    ctx.fillStyle = '#1d4ed8'; ctx.beginPath(); ctx.arc(0, -8, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
};

function drawBigYeti(ctx: CanvasRenderingContext2D, t: Entity, time: number) {
    ctx.save();
    const s = 1.8; ctx.scale(s, s);
    // Body
    ctx.fillStyle = '#f1f5f9';
    ctx.beginPath(); ctx.moveTo(-15, -40); ctx.lineTo(15, -40); ctx.lineTo(0, 0); ctx.fill();
    // Arms
    const armS = Math.sin(time * 0.1) * 0.2;
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath(); ctx.ellipse(-18, -20, 6, 15, 0.4 + armS, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(18, -20, 6, 15, -0.4 - armS, 0, Math.PI * 2); ctx.fill();
    // Face
    ctx.fillStyle = '#60a5fa'; ctx.beginPath(); ctx.arc(0, -32, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#000'; ctx.fillRect(-2, -33, 1, 1); ctx.fillRect(1, -33, 1, 1);
    ctx.restore();
};

export const drawBioMissile = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    const angle = Math.atan2(p.velocity.y, p.velocity.x);
    ctx.rotate(angle);

    const t = time * 0.2;
    // 1. Core (Plasma Head)
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#39ff14'; // Neon Green
    const pulse = 1 + Math.sin(t * 2) * 0.2;

    // Inner White Hot
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, 0, 8 * pulse, 4 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    // Outer Neon Halo
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = '#39ff14';
    ctx.beginPath();
    ctx.ellipse(-2, 0, 12 * pulse, 8 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. DNA Helix Trail (Procedural)
    // We generate the trail strictly from math relative to the head to avoid complex particle state management here
    // In a real particle system we'd stick these to world space, but for a missile this works visually as "engine exhaust"
    const trailLen = 15;
    for (let i = 0; i < trailLen; i++) {
        const offset = -(i * 4) - 10; // Distance behind
        const phaseA = t + i * 0.5;
        const phaseB = t + i * 0.5 + Math.PI; // 180 deg offset

        // Helix A
        const yA = Math.sin(phaseA) * 6 * (1 - i / trailLen); // Taper off
        ctx.fillStyle = `rgba(57, 255, 20, ${1 - i / trailLen})`;
        ctx.beginPath(); ctx.arc(offset, yA, 2, 0, Math.PI * 2); ctx.fill();

        // Helix B
        const yB = Math.sin(phaseB) * 6 * (1 - i / trailLen);
        ctx.fillStyle = `rgba(204, 255, 0, ${1 - i / trailLen})`; // Lime variation
        ctx.beginPath(); ctx.arc(offset, yB, 2, 0, Math.PI * 2); ctx.fill();

        // Connector (DNA Rungs) - Occasional
        if (i % 2 === 0) {
            ctx.strokeStyle = `rgba(255, 255, 255, ${0.2 * (1 - i / trailLen)})`;
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(offset, yA); ctx.lineTo(offset, yB); ctx.stroke();
        }
    }

    ctx.shadowBlur = 0;
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();
};

export const drawVenomBomb = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    const angle = Math.atan2(p.velocity.y, p.velocity.x);
    ctx.rotate(angle);

    const t = time * 0.3;
    const pulse = 1 + Math.sin(t * 5) * 0.2;

    // 1. Core (Unstable Payload)
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#a3e635'; // Lime-Yellow

    // Bubbling liquid core
    ctx.fillStyle = '#facc15'; // Toxic Yellow
    ctx.beginPath();
    // Wobbly circle
    for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + t;
        const r = 12 + Math.sin(a * 3 + t) * 3;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();

    // 2. Trailing Slime (Dripping)
    const trailLen = 10;
    for (let i = 0; i < trailLen; i++) {
        const offset = -(i * 6) - 15;
        const size = (1 - i / trailLen) * 8;
        const wobble = Math.sin(t * 10 + i) * 3;

        ctx.fillStyle = `rgba(163, 230, 53, ${0.8 - i / trailLen})`; // Lime
        ctx.beginPath();
        ctx.arc(offset, wobble, size, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.shadowBlur = 0;
    ctx.restore();
};



const drawCataclysmNova = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    const maxDur = 120;
    const progress = 1 - ((p.duration || 0) / maxDur);
    const r = p.radius + (progress * 300); // Expand to 300px + base

    // 1. Distortion Wave (simulate shockwave by displacing channels)
    // We can't do real displacement without shaders, so we use chromatic aberration rings
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.lineWidth = 15;

    // Red Channel
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 0, 0, ${1 - progress})`;
    ctx.stroke();

    // Blue Channel (Offset)
    ctx.beginPath(); ctx.arc(5, 0, r - 5, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(0, 0, 255, ${1 - progress})`;
    ctx.stroke();

    // Green Channel (Offset)
    ctx.beginPath(); ctx.arc(-5, 0, r + 5, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(0, 255, 0, ${1 - progress})`;
    ctx.stroke();
    ctx.restore();

    // 2. The Dust Wall (Rising Pillars)
    ctx.save();
    ctx.scale(1, 0.6); // Perspective
    const segments = 24;
    const wallHeight = 80 * Math.sin(progress * 3); // Rise and fall

    for (let i = 0; i < segments; i++) {
        // Randomize height slightly for jagged look
        const h = wallHeight * (0.8 + Math.random() * 0.4);
        const angle = (i / segments) * Math.PI * 2 + (time * 0.01);
        const px = Math.cos(angle) * r;
        const py = Math.sin(angle) * r;

        // Front-facing check (simple sort by y is hard here, just draw all)
        // Draw pillar
        const alpha = 1 - progress;

        // Base (Dust)
        ctx.fillStyle = `rgba(87, 83, 78, ${alpha})`;
        ctx.beginPath();
        ctx.ellipse(px, py, 20, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        // Column (Energy + Dust)
        ctx.fillStyle = `rgba(34, 197, 94, ${alpha * 0.5})`; // Green tint
        ctx.fillRect(px - 10, py - h, 20, h);

        // Top cap (Smoke)
        ctx.fillStyle = `rgba(100, 116, 139, ${alpha})`;
        ctx.beginPath();
        ctx.arc(px, py - h, 15, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();

    ctx.restore();
};

function drawEliteKnight(ctx: CanvasRenderingContext2D, t: Entity, time: number) {
    ctx.save();
    const s = 1.3; ctx.scale(s, s);
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.ellipse(0, 10, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
    const bounce = Math.sin(time * 0.1) * 2; ctx.translate(0, bounce);
    // Body
    ctx.fillStyle = '#374151'; ctx.fillRect(-10, -30, 20, 30);
    ctx.fillStyle = '#4b5563'; ctx.fillRect(-8, -28, 16, 26);
    // Emblem
    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(4, -18); ctx.lineTo(0, -14); ctx.lineTo(-4, -18); ctx.fill();
    // Helmet
    ctx.fillStyle = '#1f2937'; ctx.fillRect(-6, -38, 12, 10);
    ctx.fillStyle = '#ef4444'; ctx.shadowColor = '#ef4444'; ctx.shadowBlur = 5; ctx.fillRect(-4, -34, 8, 2); ctx.shadowBlur = 0;
    // Shield
    ctx.save();
    const shieldOffset = Math.sin(time * 0.05 + 1) * 3;
    ctx.translate(-16, -10 + shieldOffset);
    ctx.fillStyle = '#1e3a8a'; ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(8, -8); ctx.lineTo(6, 12); ctx.lineTo(0, 16); ctx.lineTo(-6, 12); ctx.lineTo(-8, -8); ctx.fill();
    ctx.fillStyle = '#3b82f6'; ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(5, -6); ctx.lineTo(4, 9); ctx.lineTo(0, 13); ctx.lineTo(-4, 9); ctx.lineTo(-5, -6); ctx.fill();
    ctx.restore();
    // Weapon
    ctx.save();
    const spearThrust = Math.sin(time * 0.2) * 5;
    ctx.translate(16, -10); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#94a3b8'; ctx.fillRect(-1, -25 + spearThrust, 2, 50);
    ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.moveTo(0, -35 + spearThrust); ctx.lineTo(4, -25 + spearThrust); ctx.lineTo(-4, -25 + spearThrust); ctx.fill();
    ctx.restore();
    ctx.restore();
}

function drawToxicTitan(ctx: CanvasRenderingContext2D, t: Entity, time: number) {
    ctx.save();
    const scale = 3.0;
    ctx.scale(scale, scale);

    // === COLOR PALETTE (废土毒系配色) ===
    const RADIOACTIVE_GREEN = '#00FF00';  // 放射绿 - 眼睛、核心
    const ACID_LIME = '#AEEF00';          // 酸液黄绿 - 毒雾高光
    const SWAMP_OLIVE = '#556B2F';        // 沼泽橄榄 - 身体中间调
    const DARK_PURPLE = '#3D1F3D';        // 深紫褐 - 阴影
    const RUST_ORANGE = '#B87333';        // 铁锈橙 - 盔甲
    const SCRAP_GREY = '#4A4A4A';         // 废铁灰 - 盔甲暗部

    // === 动画参数 ===
    const breathe = Math.sin(time * 0.03) * 0.5 + 0.5; // 0-1 呼吸
    const sludgeWave = Math.sin(time * 0.02);          // 污泥蠕动
    const drip = (time * 0.1) % 1;                      // 滴落循环

    // === 1. 污泥王座基座 (Sludge Throne Base) ===
    // 底层阴影
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 20, 35, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // 蠕动的污泥形状
    ctx.fillStyle = SWAMP_OLIVE;
    ctx.beginPath();
    ctx.moveTo(-30, 15);
    for (let i = 0; i <= 10; i++) {
        const x = -30 + i * 6;
        const wave = Math.sin(time * 0.05 + i * 0.5) * 3;
        ctx.lineTo(x, 10 + wave);
    }
    ctx.lineTo(30, 20);
    ctx.lineTo(-30, 20);
    ctx.closePath();
    ctx.fill();

    // 污泥高光泡泡
    ctx.fillStyle = ACID_LIME;
    ctx.globalAlpha = 0.4 + sludgeWave * 0.2;
    for (let i = 0; i < 5; i++) {
        const bx = -20 + i * 10 + Math.sin(time * 0.03 + i) * 3;
        const by = 12 + Math.sin(time * 0.04 + i * 2) * 2;
        ctx.fillRect(bx, by, 3, 3); // 像素方块泡泡
    }
    ctx.globalAlpha = 1;

    // === 2. 腐朽板甲躯干 (Corroded Armor Torso) ===
    // 躯干阴影
    ctx.fillStyle = DARK_PURPLE;
    ctx.fillRect(-18, -25, 36, 40);

    // 锈蚀盔甲主体
    ctx.fillStyle = RUST_ORANGE;
    ctx.fillRect(-15, -22, 30, 35);

    // 盔甲像素斑驳效果
    ctx.fillStyle = SCRAP_GREY;
    ctx.fillRect(-12, -18, 5, 5);
    ctx.fillRect(7, -10, 4, 6);
    ctx.fillRect(-8, 0, 6, 4);
    ctx.fillRect(2, -15, 5, 5);

    // 腐蚀像素斑点
    ctx.fillStyle = SWAMP_OLIVE;
    ctx.fillRect(-10, -5, 3, 3);
    ctx.fillRect(8, -8, 4, 3);
    ctx.fillRect(-5, 5, 3, 4);

    // === 3. 核心反应堆 (Chest Reactor Core) ===
    // 容器外框
    ctx.fillStyle = SCRAP_GREY;
    ctx.fillRect(-8, -12, 16, 14);

    // 半透明容器
    ctx.fillStyle = 'rgba(0, 255, 0, 0.2)';
    ctx.fillRect(-6, -10, 12, 10);

    // 翻滚的放射性液体
    const liquidLevel = -6 + Math.sin(time * 0.1) * 2;
    ctx.fillStyle = RADIOACTIVE_GREEN;
    ctx.globalAlpha = 0.6 + breathe * 0.4; // 呼吸发光
    ctx.shadowColor = RADIOACTIVE_GREEN;
    ctx.shadowBlur = 10 + breathe * 10;
    ctx.fillRect(-5, liquidLevel, 10, 6);

    // 液体高光像素
    ctx.fillStyle = '#FFFFFF';
    ctx.globalAlpha = 0.5 + breathe * 0.5;
    ctx.fillRect(-3, liquidLevel + 1, 2, 2);
    ctx.fillRect(2, liquidLevel + 2, 2, 1);
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;

    // === 4. 防毒面具王冠头部 (Gas Mask Crown Head) ===
    // 头部阴影
    ctx.fillStyle = DARK_PURPLE;
    ctx.beginPath();
    ctx.arc(0, -35, 12, 0, Math.PI * 2);
    ctx.fill();

    // 面具主体
    ctx.fillStyle = SCRAP_GREY;
    ctx.beginPath();
    ctx.arc(0, -35, 10, 0, Math.PI * 2);
    ctx.fill();

    // 面具细节 - 呼吸管
    ctx.fillStyle = RUST_ORANGE;
    ctx.fillRect(-14, -38, 5, 3);
    ctx.fillRect(9, -38, 5, 3);
    // 管子连接到后背
    ctx.strokeStyle = RUST_ORANGE;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, -36);
    ctx.quadraticCurveTo(-15, -20, -12, -5);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(12, -36);
    ctx.quadraticCurveTo(15, -20, 12, -5);
    ctx.stroke();

    // 王冠尖端 (生锈金属)
    ctx.fillStyle = RUST_ORANGE;
    ctx.beginPath();
    ctx.moveTo(-8, -42); ctx.lineTo(-6, -52); ctx.lineTo(-4, -42); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-2, -44); ctx.lineTo(0, -56); ctx.lineTo(2, -44); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(4, -42); ctx.lineTo(6, -52); ctx.lineTo(8, -42); ctx.fill();

    // 发光眼睛 (荧光黄绿闪烁)
    ctx.fillStyle = RADIOACTIVE_GREEN;
    ctx.shadowColor = RADIOACTIVE_GREEN;
    ctx.shadowBlur = 8;
    ctx.globalAlpha = 0.7 + Math.sin(time * 0.15) * 0.3;
    ctx.fillRect(-5, -37, 3, 3);
    ctx.fillRect(2, -37, 3, 3);
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;

    // === 5. 腐败法杖 (左手) (Corrupted Staff) ===
    // 扭曲金属杖身
    ctx.strokeStyle = SCRAP_GREY;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-22, -15);
    ctx.quadraticCurveTo(-30, -30, -25, -50);
    ctx.stroke();

    // 杖顶骷髅
    ctx.fillStyle = '#D4D4D4'; // 骨白
    ctx.beginPath();
    ctx.arc(-25, -55, 6, 0, Math.PI * 2);
    ctx.fill();
    // 骷髅眼窝
    ctx.fillStyle = SWAMP_OLIVE;
    ctx.fillRect(-27, -57, 2, 2);
    ctx.fillRect(-23, -57, 2, 2);

    // 滴落的毒液
    ctx.fillStyle = RADIOACTIVE_GREEN;
    ctx.shadowColor = RADIOACTIVE_GREEN;
    ctx.shadowBlur = 5;
    const dripY = -50 + drip * 30;
    ctx.globalAlpha = 1 - drip;
    ctx.fillRect(-26, dripY, 2, 4);
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;

    // 骨缝绿色史莱姆
    ctx.fillStyle = ACID_LIME;
    ctx.fillRect(-27, -53, 1, 2);
    ctx.fillRect(-24, -54, 2, 1);

    // === 6. 生化巨爪 (右手) (Mutant Bio-Claw) ===
    // 变异手臂 (比左臂大)
    ctx.fillStyle = SWAMP_OLIVE;
    ctx.beginPath();
    ctx.moveTo(18, -15);
    ctx.lineTo(28, -20);
    ctx.lineTo(35, -15);
    ctx.lineTo(30, 0);
    ctx.lineTo(20, 0);
    ctx.closePath();
    ctx.fill();

    // 针头般的利爪
    ctx.fillStyle = SCRAP_GREY;
    ctx.strokeStyle = RADIOACTIVE_GREEN;
    ctx.lineWidth = 1;
    // 5根利爪
    for (let i = 0; i < 5; i++) {
        const cx = 26 + i * 3;
        const cy = -18 - i * 2;
        const len = 12 + (i === 2 ? 5 : 0); // 中间最长
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + 2, cy - len);
        ctx.lineTo(cx + 4, cy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    }

    // 利爪滴毒效果
    ctx.fillStyle = RADIOACTIVE_GREEN;
    const clawDrip = (time * 0.08 + 0.5) % 1;
    ctx.globalAlpha = 1 - clawDrip;
    ctx.fillRect(32, -30 + clawDrip * 20, 2, 3);
    ctx.globalAlpha = 1;

    // === 7. 肩部毒气云雾 (Shoulder Toxic Mist) ===
    ctx.globalAlpha = 0.3 + Math.sin(time * 0.04) * 0.1;
    ctx.fillStyle = ACID_LIME;
    // 左肩云雾
    ctx.beginPath();
    ctx.arc(-20 + Math.sin(time * 0.02) * 3, -25, 8, 0, Math.PI * 2);
    ctx.fill();
    // 右肩云雾
    ctx.beginPath();
    ctx.arc(20 + Math.cos(time * 0.025) * 3, -20, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // === 8. 偶尔冒出的像素气泡 ===
    if (Math.sin(time * 0.5) > 0.8) {
        ctx.fillStyle = RADIOACTIVE_GREEN;
        ctx.fillRect(-5 + Math.sin(time) * 10, -60 - (time % 30), 3, 3);
    }

    ctx.restore();
}

// =====================================================================
// XUANMEN NEW VFX FUNCTIONS (S1/S2/S3 Enhancements)
// =====================================================================

// NEW: Nine-Character Seal Lightning Strike (九字真言·雷罚)
const drawLightPillar = (ctx: CanvasRenderingContext2D, p: Entity) => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    const r = p.radius || 60;
    const maxDur = p.maxDuration || 15;
    const progress = 1 - ((p.duration || maxDur) / maxDur);
    const time = Date.now() * 0.01;

    // === 1. Screen Flash (Intense at start) ===
    // === 1. Regional Flash (Subtle, localized) ===
    if (progress < 0.3) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const flashAlpha = (0.3 - progress) * 3.3; // Fade out

        // Radial gradient instead of full screen fill
        const flashR = r * 8; // Localized area (extends beyond pillar)
        const flashGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, flashR);
        flashGrad.addColorStop(0, `rgba(255, 255, 220, ${flashAlpha * 0.6})`); // Bright center
        flashGrad.addColorStop(0.5, `rgba(253, 224, 71, ${flashAlpha * 0.3})`); // Golden mid
        flashGrad.addColorStop(1, 'rgba(255, 255, 255, 0)'); // Fade to transparent

        ctx.fillStyle = flashGrad;
        ctx.beginPath();
        ctx.arc(0, 0, flashR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    // === 2. Divine Lightning Pillar (From Heaven) ===
    const pillarHeight = 800;
    const pillarWidth = 50 + r * 0.8;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Outer Glow (Golden)
    const pillarGrad = ctx.createLinearGradient(0, -pillarHeight, 0, 100);
    pillarGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    pillarGrad.addColorStop(0.1, 'rgba(251, 191, 36, 0.3)');
    pillarGrad.addColorStop(0.5, 'rgba(245, 158, 11, 0.6)');
    pillarGrad.addColorStop(0.8, 'rgba(217, 119, 6, 0.4)');
    pillarGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');

    ctx.fillStyle = pillarGrad;
    ctx.beginPath();
    ctx.moveTo(-pillarWidth, -pillarHeight);
    ctx.lineTo(pillarWidth, -pillarHeight);
    ctx.lineTo(pillarWidth * 1.5, 0);
    ctx.lineTo(-pillarWidth * 1.5, 0);
    ctx.closePath();
    ctx.fill();

    // Core (Bright White/Yellow)
    const coreGrad = ctx.createLinearGradient(0, -pillarHeight, 0, 50);
    coreGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    coreGrad.addColorStop(0.2, 'rgba(255, 255, 255, 0.9)');
    coreGrad.addColorStop(0.6, 'rgba(255, 250, 200, 0.8)');
    coreGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

    ctx.fillStyle = coreGrad;
    const coreWidth = pillarWidth * 0.4;
    ctx.beginPath();
    ctx.moveTo(-coreWidth, -pillarHeight);
    ctx.lineTo(coreWidth, -pillarHeight);
    ctx.lineTo(coreWidth * 1.2, 0);
    ctx.lineTo(-coreWidth * 1.2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // === 3. Electric Arcs (Jagged Lines) ===
    ctx.save();
    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 3;
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#facc15';

    for (let i = 0; i < 8; i++) {
        const arcAngle = (i / 8) * Math.PI * 2 + time * 0.5;
        const arcLen = 40 + Math.random() * 60;

        ctx.beginPath();
        ctx.moveTo(0, 0);

        let cx = 0, cy = 0;
        const segs = 4;
        for (let s = 1; s <= segs; s++) {
            const jitter = (Math.random() - 0.5) * 30;
            cx = Math.cos(arcAngle) * (arcLen * s / segs) + jitter;
            cy = Math.sin(arcAngle) * (arcLen * s / segs) * 0.5 + jitter;
            ctx.lineTo(cx, cy);
        }
        ctx.stroke();
    }
    ctx.restore();

    // === 4. Ground Rune Array (九宫格) ===
    ctx.save();
    ctx.rotate(time * 0.05);

    // Outer Circle
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 4;
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#f59e0b';
    ctx.beginPath();
    ctx.arc(0, 0, r * 2, 0, Math.PI * 2);
    ctx.stroke();

    // Inner Nine-Character Array (simplified)
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    const chars = ['临', '兵', '斗', '者', '皆', '阵', '列', '前', '行'];
    ctx.font = 'bold 16px serif';
    ctx.fillStyle = '#ef4444';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < 9; i++) {
        const charAngle = (i / 9) * Math.PI * 2 - Math.PI / 2;
        const charDist = r * 1.5;
        const cx = Math.cos(charAngle) * charDist;
        const cy = Math.sin(charAngle) * charDist;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-time * 0.05); // Counter-rotate so text is readable
        ctx.fillText(chars[i], 0, 0);
        ctx.restore();
    }

    // Grid Lines (Bagua style)
    for (let i = 0; i < 8; i++) {
        const lineAngle = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(lineAngle) * r * 2, Math.sin(lineAngle) * r * 2);
        ctx.stroke();
    }

    ctx.restore();

    // === 5. Impact Shockwave (Expands) ===
    if (progress > 0.1) {
        const waveR = r * 2 * progress * 3;
        const waveAlpha = Math.max(0, 1 - progress * 1.5);

        ctx.strokeStyle = `rgba(245, 158, 11, ${waveAlpha})`;
        ctx.lineWidth = 6 * (1 - progress);
        ctx.beginPath();
        ctx.arc(0, 0, waveR, 0, Math.PI * 2);
        ctx.stroke();
    }

    ctx.restore();
};

// S0 Spirit Talisman: Basic Attack (Yellow Paper, Red Rune)
const drawSpiritTalisman = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    const angle = Math.atan2(p.velocity.y, p.velocity.x);

    // Trail (Golden Dust)
    if (Math.random() > 0.5) {
        ctx.fillStyle = '#fef3c7'; // Pale yellow
        ctx.fillRect(-10 - Math.random() * 10, (Math.random() - 0.5) * 5, 2, 2);
    }

    // Flight wobble
    const wobble = Math.sin(time * 0.3 + (p.id?.charCodeAt(0) || 0)) * 2;
    ctx.rotate(angle);
    ctx.translate(0, wobble);

    // Talisman Body
    const w = 22;
    const h = 10;

    // Paper (Yellow)
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h / 2);
    ctx.lineTo(w / 2, -h / 2);
    ctx.lineTo(w / 2, h / 2);
    ctx.lineTo(-w / 2, h / 2);
    ctx.fill();

    // Border
    ctx.strokeStyle = '#b45309'; // Dark Gold/Brown
    ctx.lineWidth = 1;
    ctx.strokeRect(-w / 2, -h / 2, w, h);

    // Rune (Red)
    ctx.fillStyle = '#ef4444';
    ctx.font = 'bold 10px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('敕', 0, 1); // "Command" / "Order"

    // Glow
    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = 5;

    ctx.restore();
};

// S1 Soul-Fixing Talisman: Floating 3D Paper with Aura
const drawSoulFixTalisman = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    const angle = Math.atan2(p.velocity.y, p.velocity.x);

    // Lightning Particles (Yellow-White) - Replacing Ink Smoke
    if (Math.random() > 0.3) {
        ctx.save();
        ctx.strokeStyle = '#fef3c7'; // Light yellow-white
        ctx.lineWidth = 1.5;
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 5;

        const count = 2; // Arcs per frame
        for (let i = 0; i < count; i++) {
            const angleOffset = (Math.random() - 0.5) * Math.PI * 2;
            const dist = 15 + Math.random() * 8;
            const startX = Math.cos(angleOffset) * 8;
            const startY = Math.sin(angleOffset) * 8;
            const endX = Math.cos(angleOffset) * dist;
            const endY = Math.sin(angleOffset) * dist;

            // Jagged line
            ctx.beginPath();
            ctx.moveTo(startX, startY);
            const midX = (startX + endX) / 2 + (Math.random() - 0.5) * 5;
            const midY = (startY + endY) / 2 + (Math.random() - 0.5) * 5;
            ctx.lineTo(midX, midY);
            ctx.lineTo(endX, endY);
            ctx.stroke();
        }
        ctx.restore();
    }

    // Bobbing motion (Floating effect)
    const bob = Math.sin(time * 0.15) * 6;
    ctx.translate(0, bob);
    ctx.rotate(angle);

    // Aura Trail (Oppressive Gold Glow)
    const flicker = 15 + Math.random() * 10;
    ctx.shadowColor = '#fbbf24';
    ctx.shadowBlur = flicker;

    // Paper Body (3D layered effect)
    const w = 26;
    const h = 14;

    // Back layer (Thickness)
    ctx.fillStyle = '#d97706';
    ctx.fillRect(-w / 2 + 2, -h / 2 + 2, w, h);

    // Front Face (Gold gradient)
    const grad = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
    grad.addColorStop(0, '#fcd34d');
    grad.addColorStop(0.5, '#fffbeb'); // Bright center
    grad.addColorStop(1, '#fbbf24');
    ctx.fillStyle = grad;
    ctx.fillRect(-w / 2, -h / 2, w, h);

    // Rune "定" (Glowing Red V2)
    ctx.fillStyle = '#dc2626';
    ctx.font = 'bold 12px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = '#ef4444';
    ctx.shadowBlur = 8;
    ctx.fillText('定', 0, 0);
    ctx.shadowBlur = 0; // Reset

    // Sparks
    if (Math.random() > 0.6) {
        ctx.fillStyle = '#fef3c7';
        const sx = (Math.random() - 0.5) * w;
        const sy = (Math.random() - 0.5) * h;
        ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.restore();
};

// Godly Repulsion - Expanding purple shockwave
const drawGodlyRepulsion = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    const maxDur = 20;
    const progress = 1 - ((p.duration || maxDur) / maxDur);
    const r = p.radius;

    // Multiple rings
    for (let i = 0; i < 3; i++) {
        const ringProgress = Math.max(0, progress - i * 0.1);
        const ringR = r * (0.5 + ringProgress * 0.5);
        ctx.globalAlpha = (1 - ringProgress) * 0.6;
        ctx.strokeStyle = i === 0 ? '#c084fc' : '#7c3aed';
        ctx.lineWidth = 6 - i * 2;
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#a855f7';
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.stroke();
    }

    // Distortion lines
    ctx.strokeStyle = '#4c1d95';
    ctx.lineWidth = 2;
    ctx.globalAlpha = (1 - progress) * 0.8;
    for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + time * 0.1;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3);
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.stroke();
    }

    ctx.restore();
};

// Talisman Burst - Small golden explosion
const drawTalismanBurst = (ctx: CanvasRenderingContext2D, p: Entity) => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    const maxDur = p.maxDuration || 12;
    // Safety clamp: Ensure progress is never negative to prevent IndexSizeError in arc()
    const rawProgress = 1 - ((p.duration || maxDur) / maxDur);
    const progress = Math.max(0, Math.min(1, rawProgress));
    const r = Math.max(0, p.radius * progress);

    // Burst circle
    ctx.globalAlpha = 1 - progress;
    ctx.fillStyle = '#fef3c7';
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#facc15';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Inner glow
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
};

// Talisman Bagua Hit - Gold Octagon Flash
const drawTalismanHitBagua = (ctx: CanvasRenderingContext2D, p: Entity) => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    const maxDur = p.maxDuration || 15;
    const progress = 1 - ((p.duration || maxDur) / maxDur);
    const scale = 0.5 + progress * 0.5; // Expand slightly

    ctx.scale(scale, scale);
    ctx.rotate(progress * 0.5); // Slight rotation

    // Base Octagon
    ctx.globalAlpha = 1 - progress;
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#facc15';

    ctx.beginPath();
    const sides = 8;
    const r = p.radius || 30;
    for (let i = 0; i <= sides; i++) {
        const theta = (i / sides) * Math.PI * 2;
        const x = Math.cos(theta) * r;
        const y = Math.sin(theta) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();

    // Inner Trigram Lines (Simplified)
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, 0); ctx.lineTo(r * 0.5, 0);
    ctx.moveTo(0, -r * 0.5); ctx.lineTo(0, r * 0.5);
    ctx.stroke();

    // Center Flash
    ctx.fillStyle = '#fff';
    ctx.globalAlpha = (1 - progress) * 0.8;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
};

// =====================================================================
// NOTE: Xuanmen S2/S3/S4 VFX functions are defined below in the
// "2.5D VISUAL OVERHAUL" section for improved visuals.
// =====================================================================

// --- 2.5D VISUAL OVERHAUL ---

// 1. Boss Ground Spike: 2.5D Vine-Wrapped Rock (Stereoscopic)
const drawTectonicRupture = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    const maxDur = p.maxDuration || 120;
    const progress = 1 - ((p.duration || maxDur) / maxDur);
    const r = p.radius || 40;

    // No Warning Phase - Immediate Eruption
    // Eruption animation (0 -> 1 in first 0.15s)
    const eruptProg = Math.min(1, progress / 0.15);
    const shake = eruptProg < 1 ? (Math.random() - 0.5) * 5 : 0;

    const h = r * 2.5 * eruptProg; // Tall spike
    const w = r * 0.9;

    ctx.scale(1, 0.7); // Isometric squish
    ctx.translate(shake, shake);

    if (eruptProg > 0) {
        // A. Shadow Base
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.beginPath();
        ctx.ellipse(0, 0, w * 1.2, w * 0.4, 0, 0, Math.PI * 2);
        ctx.fill();

        // B. Main Rock Spire (Dark Grey with Texture)
        ctx.fillStyle = '#44403c';
        ctx.beginPath();
        ctx.moveTo(-w * 0.6, 0); // Left Base
        ctx.lineTo(0, -h);       // Tip
        ctx.lineTo(w * 0.6, 0);  // Right Base
        ctx.lineTo(0, h * 0.2);  // Bottom Center
        ctx.fill();

        // C. Rock Facets (Highlights for 3D feel)
        ctx.fillStyle = '#57534e'; // Lighter Grey
        ctx.beginPath();
        ctx.moveTo(0, -h);
        ctx.lineTo(w * 0.6, 0);
        ctx.lineTo(0, h * 0.2);
        ctx.fill();

        // D. Magma/Energy Core Cracks
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, -h * 0.8);
        ctx.lineTo(w * 0.2, -h * 0.4);
        ctx.lineTo(-w * 0.1, -h * 0.2);
        ctx.stroke();

        // E. 2.5D Wrapping Vines (The "Stereo" Effect)
        // Draw separate vine segments wrapping AROUND the rock
        ctx.strokeStyle = '#22c55e'; // Bright Poison Green
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';

        // Helix calculation
        const coils = 3;
        ctx.beginPath();
        for (let i = 0; i <= 20; i++) {
            const t = i / 20;
            const coilH = -h * t;
            const coilW = w * (0.6 - t * 0.3); // Tapering
            const coilX = Math.sin(t * Math.PI * 2 * coils) * coilW;
            // Only draw "front" segments to simulate depth? 
            // Better: Draw all, but use z-index illusion? Simple path is fine for 2.5D.
            if (i === 0) ctx.moveTo(coilX, coilH);
            else ctx.lineTo(coilX, coilH);
        }
        ctx.stroke();

        // F. Thorns
        ctx.fillStyle = '#14532d';
        for (let i = 0; i < 6; i++) {
            const thH = -h * (0.2 + i * 0.15);
            const thW = w * 0.5;
            const thDir = i % 2 === 0 ? 1 : -1;
            ctx.beginPath();
            ctx.moveTo(thW * thDir, thH);
            ctx.lineTo((thW + 10) * thDir, thH - 5);
            ctx.lineTo(thW * thDir, thH - 10);
            ctx.fill();
        }
    }

    ctx.restore();
};

// 2. Mage S2: Gravity Vortex (The "Shinra Tensei" Cinematic 3-Phase Effect)
// HIGH FIDELITY UPGRADE: Added particle systems, glow blending, and non-linear animation curves.
export const drawGravityVortex = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    ctx.save();
    ctx.translate(entity.pos.x, entity.pos.y);

    const seed = parseFloat(entity.id.replace(/\D/g, '')) || 0;
    const duration = entity.duration || 180;
    const maxDuration = entity.maxDuration || 180;
    const lifeT = 1 - (duration / maxDuration); // 0 -> 1

    const RADIUS = entity.radius || 150;

    // Cinematic Phases (Synced with GameCanvas logic)
    const T_GATHER = 0.76;
    const T_BURST = 0.80;

    // --- PHASE 1: THE GATHERING (0.0 -> 0.76) ---
    if (lifeT < T_GATHER) {
        const gatherT = lifeT / T_GATHER; // 0 -> 1
        const easeIn = Math.pow(gatherT, 3); // Cubic ease-in for tension

        // 1. Suction Particles (Inward Spirals)
        const numParticles = 32; // Increased count
        ctx.lineWidth = 1.5;
        for (let i = 0; i < numParticles; i++) {
            const pSeed = (seed + i * 13.7) % 1000;
            const angle = (pSeed / 1000) * Math.PI * 2 + (time * 0.05);
            // Dynamic radius based on time - spiraling in
            const startDist = RADIUS * (1.5 + (pSeed % 10) / 10);
            const dist = startDist * (1 - easeIn);

            if (dist > 25) { // Stop before hitting the larger pearl
                const px = Math.cos(angle) * dist;
                const py = Math.sin(angle) * dist;
                ctx.strokeStyle = `rgba(167, 139, 250, ${0.3 + easeIn * 0.7})`;
                ctx.beginPath();
                ctx.moveTo(px, py);
                const tailLen = 15 * easeIn;
                ctx.lineTo(px + Math.cos(angle) * tailLen, py + Math.sin(angle) * tailLen);
                ctx.stroke();
            }
        }

        // 2. Enhanced Singularity Pearl (Larger, Richer)
        // Size: 8px -> 24px (Significant presence)
        const pulse = Math.sin(time * 0.2) * 2;
        const pearlSize = 8 + easeIn * 16 + pulse;

        ctx.save();
        ctx.shadowBlur = 25 * easeIn;
        ctx.shadowColor = '#c084fc'; // Intense purple glow

        // 2a. Accretion Disk (Rotating Particle Ring)
        if (gatherT > 0.2) {
            ctx.save();
            ctx.rotate(time * 0.1);
            ctx.scale(1, 0.3); // Flatten to look like a disk
            ctx.beginPath();
            ctx.strokeStyle = `rgba(167, 139, 250, ${gatherT * 0.6})`;
            ctx.lineWidth = 2;
            ctx.arc(0, 0, pearlSize * 2.5, 0, Math.PI * 2);
            ctx.stroke();

            // Disk particles
            for (let k = 0; k < 12; k++) {
                const ka = (k / 12) * Math.PI * 2 + time * 0.2;
                const kr = pearlSize * (2.0 + Math.random() * 0.5);
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(Math.cos(ka) * kr, Math.sin(ka) * kr, 1.5, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }

        // 2b. Energy Arcs (Random electrical discharges)
        if (gatherT > 0.4 && Math.random() < gatherT) {
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.beginPath();
            const arcAngle = Math.random() * Math.PI * 2;
            ctx.moveTo(Math.cos(arcAngle) * pearlSize, Math.sin(arcAngle) * pearlSize);
            ctx.lineTo(Math.cos(arcAngle) * pearlSize * 2.5, Math.sin(arcAngle) * pearlSize * 2.5);
            ctx.stroke();
        }

        // 2c. Pearl Core (Obsidian Body)
        const pearlGrad = ctx.createRadialGradient(-4, -4, 0, 0, 0, pearlSize);
        pearlGrad.addColorStop(0, '#4b5563'); // Dark gray hint
        pearlGrad.addColorStop(0.3, '#000000'); // Pure black
        pearlGrad.addColorStop(1, '#1e1b4b'); // Deep indigo rim
        ctx.fillStyle = pearlGrad;

        ctx.beginPath();
        ctx.arc(0, 0, pearlSize, 0, Math.PI * 2);
        ctx.fill();

        // 2d. Specular Highlight (Glassy texture)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.beginPath();
        // Offset highlight to top-left
        ctx.ellipse(-pearlSize * 0.35, -pearlSize * 0.35, pearlSize * 0.25, pearlSize * 0.15, Math.PI / 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }
    // --- PHASE 2: THE BURST (0.4 -> 0.45) ---
    else if (lifeT < T_BURST) {
        const burstT = (lifeT - T_GATHER) / (T_BURST - T_GATHER);

        // 1. Chromatic Aberration Shockwave
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const waveR = RADIUS * (1.0 + burstT * 3.0);
        const waveWidth = 80 * (1 - burstT);
        const alpha = (1 - burstT) * 0.6;

        const aberrations = [
            { color: `rgba(255, 50, 50, ${alpha})`, off: 12 },
            { color: `rgba(255, 255, 255, ${alpha})`, off: 0 },
            { color: `rgba(50, 50, 255, ${alpha})`, off: -12 }
        ];

        aberrations.forEach(ab => {
            ctx.beginPath();
            ctx.arc(0, 0, Math.max(0, waveR + ab.off), 0, Math.PI * 2);
            ctx.lineWidth = waveWidth;
            ctx.strokeStyle = ab.color;
            ctx.stroke();
        });
        ctx.restore();

        // 2. Initial Debris Burst
        const numStones = 15;
        for (let i = 0; i < numStones; i++) {
            const sSeed = (seed + i * 41.3) % 1000;
            const angle = (sSeed / 1000) * Math.PI * 2;
            const dist = RADIUS * burstT * 4.0;
            const px = Math.cos(angle) * dist;
            const py = Math.sin(angle) * dist;

            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(burstT * 10 + sSeed);
            drawProceduralStone(ctx, sSeed, 8, 1);
            ctx.restore();
        }
    }
    // --- PHASE 3: AFTERMATH (0.45 -> 1.0) ---
    else {
        const aftermathT = (lifeT - T_BURST) / (1 - T_BURST);
        const fade = 1 - aftermathT;

        // 1. Expanding Dust Ring
        const numDust = 8;
        ctx.save();
        ctx.globalAlpha = fade * 0.3;
        ctx.fillStyle = '#4b5563';
        for (let i = 0; i < numDust; i++) {
            const dSeed = (seed + i * 19.9) % 1000;
            const angle = (dSeed / 1000) * Math.PI * 2;
            const dist = RADIUS * (1.5 + aftermathT * 2.0);
            const size = 60 + aftermathT * 100;
            ctx.beginPath();
            ctx.arc(Math.cos(angle) * dist, Math.sin(angle) * dist, size, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();

        // 2. Procedural Debris with Motion Blur
        const numDebris = 12;
        for (let i = 0; i < numDebris; i++) {
            const debSeed = (seed + i * 31.7) % 1000;
            const angle = (debSeed / 1000) * Math.PI * 2;
            const speed = 5 + (debSeed % 10);
            const easedDist = RADIUS * 1.5 + speed * Math.pow(aftermathT, 0.7) * 300;
            const px = Math.cos(angle) * easedDist;
            const py = Math.sin(angle) * easedDist;

            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(aftermathT * 8 + debSeed);

            if (fade > 0.2) {
                ctx.lineWidth = 4;
                ctx.strokeStyle = `rgba(107, 114, 128, ${fade * 0.4})`;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                const tailLen = -30 * fade;
                ctx.lineTo(Math.cos(-angle) * tailLen, Math.sin(-angle) * tailLen);
                ctx.stroke();
            }

            drawProceduralStone(ctx, debSeed, 6 + (debSeed % 6), fade);
            ctx.restore();
        }

        // 3. Ground Distortion
        ctx.save();
        ctx.scale(1, 0.5);
        const groundGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, RADIUS * 2);
        groundGrad.addColorStop(0, `rgba(0,0,0, ${fade * 0.3})`);
        groundGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = groundGrad;
        ctx.beginPath(); ctx.arc(0, 0, RADIUS * 2, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    ctx.restore();
};

/**
 * Procedural Stone Drawing Helper
 */
const drawProceduralStone = (ctx: CanvasRenderingContext2D, seed: number, baseSize: number, alpha: number) => {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#1f2937'; // Slate 800
    ctx.strokeStyle = '#4b5563'; // Slate 600
    ctx.lineWidth = 1;

    const sides = 3 + (Math.floor(seed) % 4); // 3-6 sides
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
        const theta = (i / sides) * Math.PI * 2;
        const rSeed = (seed + i * 7.7) % 100;
        const r = baseSize * (0.6 + (rSeed / 100) * 0.6);
        const x = Math.cos(theta) * r;
        const y = Math.sin(theta) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
};


// --- HELPER: Draw Ultimate Celestial Hand (Module 1: Composite Rendering) ---
const drawStarHand = (ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, scale: number, time: number, grip: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    // --- MATERIALS ---
    // Dynamic Nebula Texture (Procedural Noise/Gradient)
    const textureOffset = time * 0.2;

    // Helper: Draw Volumetric Segment with Texture Embedding
    const drawVolumetricSegment = (x1: number, y1: number, x2: number, y2: number, width: number) => {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len = Math.sqrt(dx * dx + dy * dy);
        const ang = Math.atan2(dy, dx);

        ctx.save();
        ctx.translate(x1, y1);
        ctx.rotate(ang);

        // 1. Define Volume Mask (Capsule)
        ctx.beginPath();
        ctx.arc(0, 0, width, Math.PI / 2, -Math.PI / 2);
        ctx.lineTo(len, -width * 0.8);
        ctx.arc(len, 0, width * 0.8, -Math.PI / 2, Math.PI / 2);
        ctx.lineTo(0, width);
        ctx.closePath();

        // 2. Texture Embedding - Combined fill to avoid clip
        const nebulaGrad = ctx.createLinearGradient(0, -20, len, 20);
        nebulaGrad.addColorStop(0, '#3b0764');
        nebulaGrad.addColorStop(1, '#000');
        ctx.fillStyle = nebulaGrad;
        ctx.fill();

        // Dots (Simulated Stars) - Reduced
        ctx.fillStyle = 'rgba(167, 139, 250, 0.4)';
        for (let i = 0; i < 2; i++) {
            const px = (time * 10 + i * 20) % (len + 20) - 10;
            ctx.fillRect(px, -1, 2, 2);
        }

        // 3. Volumetric Lighting (Inner Glow) - RESTORED BRIGHTNESS
        const innerGlow = ctx.createLinearGradient(0, -width, 0, width);
        innerGlow.addColorStop(0, 'rgba(139, 92, 246, 0.2)');
        innerGlow.addColorStop(0.5, 'rgba(124, 58, 237, 0.5)'); // Brighter core (0.3 -> 0.5)
        innerGlow.addColorStop(1, 'rgba(139, 92, 246, 0.2)');
        ctx.globalCompositeOperation = 'lighter'; // Re-added lighter for pop
        ctx.fillStyle = innerGlow;
        ctx.fill();

        // 4. Rim Light (Edge Highlight) - Removed shadowBlur
        ctx.strokeStyle = `rgba(192, 132, 252, ${0.4 + Math.sin(time * 10) * 0.2})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Bone/Structure Line
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, 0); ctx.stroke();

        ctx.restore();
    };

    // --- Helper: Draw Joint Star (Module 1.4) - RESTORED ---
    const drawJoint = (jx: number, jy: number, r: number) => {
        ctx.save();
        ctx.translate(jx, jy);
        // Pulse
        const scale = 1 + Math.sin(time * 5) * 0.15;
        ctx.scale(scale, scale);
        // Core
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
        // Cross Flare - Simplified
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.fillRect(-r * 1.5, -0.5, r * 3, 1);
        ctx.fillRect(-0.5, -r * 1.5, 1, r * 3);
        ctx.fill();
        ctx.restore();
    };

    // --- ANATOMY & ANIMATION (Module 2) ---
    const palmW = 35;
    const palmH = 40;

    // Palm Core - Nebula Sphere
    ctx.save();
    ctx.beginPath(); ctx.ellipse(0, 0, palmW, palmH, 0, 0, Math.PI * 2);
    ctx.clip();
    const palmGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, palmW);
    palmGrad.addColorStop(0, '#4c1d95');
    palmGrad.addColorStop(1, '#000');
    ctx.fillStyle = palmGrad; ctx.fill();
    // Palm Rim
    ctx.restore();
    ctx.strokeStyle = '#7c3aed'; ctx.lineWidth = 3; ctx.stroke();

    // Finger Config
    const fingers = [
        { baseAngle: Math.PI / 3, len: 50, w: 9, segs: 2, curlOffset: 0.5 }, // Thumb
        { baseAngle: -Math.PI / 6, len: 70, w: 8, segs: 3, curlOffset: 0.1 }, // Index
        { baseAngle: 0, len: 80, w: 8, segs: 3, curlOffset: 0.2 }, // Middle
        { baseAngle: Math.PI / 8, len: 75, w: 7, segs: 3, curlOffset: 0.3 }, // Ring
        { baseAngle: Math.PI / 5, len: 60, w: 6, segs: 3, curlOffset: 0.4 }  // Pinky
    ];

    // Module 2.2: Independent Grasping Action
    // "grip" parameter (0 to 1) controls the tightness

    // Draw Fingers (Full 5 fingers: Thumb + 4)
    // Order: Pinky -> Thumb (4 -> 0) to ensure thumb is drawn last (on top if overlapping)
    [4, 3, 2, 1, 0].forEach(idx => {
        const f = fingers[idx];
        const segLen = (f.len * 0.9) / f.segs;

        // Base Position
        const baseX = Math.cos(f.baseAngle - Math.PI / 2) * (palmW * 0.6);
        const baseY = Math.sin(f.baseAngle - Math.PI / 2) * (palmH * 0.8) + 10;

        let cx = baseX, cy = baseY;
        let angle = f.baseAngle - Math.PI / 2;

        drawJoint(cx, cy, f.w * 0.6);

        for (let s = 0; s < f.segs; s++) {
            // Curl Logic: TIGHTER GRIP (+0.3s adjusted via multiplier)
            // When grip is 1, fingers curl VERY tightly inward (fist)
            const baseCurl = 0.2; // Natural curve
            // Increased multiplier from 0.8 to 1.2 for tighter curl
            const activeCurl = grip * (1.2 + s * 0.3);

            angle += (s > 0 ? (baseCurl + activeCurl * 0.6) : activeCurl * 0.2);

            const nx = cx + Math.cos(angle) * segLen;
            const ny = cy + Math.sin(angle) * segLen;

            drawVolumetricSegment(cx, cy, nx, ny, f.w * (1 - s * 0.15));
            if (s < f.segs - 1) drawJoint(nx, ny, f.w * 0.5);

            cx = nx; cy = ny;
        }
    });

    // Palm Core Flare - Simplified
    ctx.globalCompositeOperation = 'lighter';
    const coreGrad = ctx.createRadialGradient(0, -10, 0, 0, -10, 20);
    coreGrad.addColorStop(0, 'rgba(255, 255, 255, 0.5)');
    coreGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath(); ctx.arc(0, -10, 30, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
};

// 3. Mage S3: Void Rift (Ultimate Edition)
const drawVoidRift = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    const r = p.radius || 150;
    const lifeT = (p.maxDuration! - p.duration!) / p.maxDuration!;

    const T_OPEN = 0.2;
    // EXTENDED: Push collapse from 0.85 to 0.92 to give +0.3s approx (0.07 * 4s = 0.28s)
    const T_COLLAPSE = 0.92;

    // --- Module 5: Ultimate Oppression - Screen Shake ---
    // At the peak of the grasp (just before collapse), shake the rift violently
    if (lifeT > 0.7 && lifeT < T_COLLAPSE) {
        const shakeIntensity = (lifeT - 0.7) * 20; // Ramp up
        const sx = (Math.random() - 0.5) * shakeIntensity;
        const sy = (Math.random() - 0.5) * shakeIntensity;
        ctx.translate(sx, sy);
    }

    // --- Module 4: Environment Interaction (Ground Light) ---
    // Cast light underneath everything (Simplified)
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const groundPulse = Math.sin(time * 0.2) * 0.1 + 0.9;
    const groundGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 2.0);
    groundGrad.addColorStop(0, `rgba(139, 92, 246, ${0.3 * groundPulse})`);
    groundGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = groundGrad;
    ctx.beginPath(); ctx.arc(0, 0, r * 2.0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Opening Scaling
    let mainScale = 1;
    if (lifeT < T_OPEN) {
        const t = lifeT / T_OPEN;
        mainScale = t * (2 - t); // EaseOutQuad
    } else if (lifeT > T_COLLAPSE) {
        const t = (lifeT - T_COLLAPSE) / (1 - T_COLLAPSE);
        mainScale = 1 - Math.pow(t, 3); // CubicIn collapse
    }

    if (mainScale <= 0) {
        // Just shockwaves left
        ctx.restore();
        return;
    }
    ctx.scale(mainScale, mainScale);

    // --- RIFT RENDERING (Background) ---
    // (Simplified from previous for reliability in "Ultimate" structure)
    ctx.save();
    // Mask - Reduced segments
    ctx.beginPath();
    for (let i = 0; i <= 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const noise = Math.sin(a * 8 + time) * 15;
        const d = r + noise;
        if (i == 0) ctx.moveTo(Math.cos(a) * d, Math.sin(a) * d);
        else ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
    }
    ctx.clip();
    // Nebula
    const nebGrad = ctx.createLinearGradient(-r, -r, r, r);
    nebGrad.addColorStop(0, '#000');
    nebGrad.addColorStop(0.5, '#2e1065');
    nebGrad.addColorStop(1, '#4c1d95');
    ctx.fillStyle = nebGrad; ctx.fill();
    // Stars - Reduced count and simplified drawing
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 12; i++) {
        const px = Math.sin(i * 55 + time * 0.1) * r;
        const py = Math.cos(i * 12 + time * 0.15) * r;
        ctx.fillRect(px, py, 2, 2);
    }
    ctx.restore();

    // Border - Reduced segments and removed shadowBlur
    ctx.beginPath();
    for (let i = 0; i <= 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const noise = Math.sin(a * 8 + time) * 15;
        const d = r + noise;
        if (i == 0) ctx.moveTo(Math.cos(a) * d, Math.sin(a) * d);
        else ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
    }
    ctx.strokeStyle = '#fcd34d'; ctx.lineWidth = 3;
    ctx.stroke();


    // --- Module 4: Rift Eruption (Particles) ---
    if (lifeT > T_OPEN && lifeT < T_COLLAPSE) {
        for (let i = 0; i < 5; i++) {
            const px = (Math.random() - 0.5) * r * 1.5;
            const py = (Math.random() - 0.5) * r * 0.5; // Flat oval origin
            const rise = (time * 5 + i * 20) % 100;
            ctx.globalAlpha = (1 - rise / 100);
            ctx.fillStyle = '#a78bfa';
            ctx.beginPath(); ctx.arc(px, py - rise, 2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
    }


    // --- Module 2: Heavy & Massive Animation (Hands) ---
    if (lifeT > T_OPEN && lifeT < T_COLLAPSE) {
        // Calculate Heavy Progress (Quartic Ease-Out)
        // t goes 0 -> 1 during the Hand Phase
        const handTotalT = (T_COLLAPSE - T_OPEN);
        const localT = (lifeT - T_OPEN) / handTotalT; // 0 to 1

        // "Heavy" Move: Starts fast, slows down heavily as it reaches center
        // Invert easeOut: 1 - (1-x)^4
        const moveProgress = 1 - Math.pow(1 - localT, 4);

        // Grip Animation: Clenches tighter and earlier
        // HOLD PHASE: Reach full grip at localT = 0.8 and HOLD it till 1.0 (End 0.3s later feel)
        let grip = 0;
        if (localT > 0.5) {
            // Ramp from 0.5 to 0.8, then hold at 1
            grip = Math.min(1, (localT - 0.5) / 0.3);
        }

        const startDist = r * 2.5;
        const endDist = r * 0.6;
        const currentDist = startDist - (startDist - endDist) * moveProgress;

        // Module 3: Energy Constellations (Lines)
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)'; // Cyan
        ctx.lineWidth = 1;
        for (let i = 0; i < 4; i++) {
            const angle = (Math.PI / 4) + i * (Math.PI / 2);
            // Jittery Line from Rift Edge to Hand Base
            const edgeX = Math.cos(angle) * r;
            const edgeY = Math.sin(angle) * r;
            const handX = Math.cos(angle) * currentDist;
            const handY = Math.sin(angle) * currentDist;

            ctx.beginPath();
            ctx.moveTo(edgeX, edgeY);
            // Midpoint Jitter
            const midX = (edgeX + handX) * 0.5 + (Math.random() - 0.5) * 10;
            const midY = (edgeY + handY) * 0.5 + (Math.random() - 0.5) * 10;
            ctx.lineTo(midX, midY);
            ctx.lineTo(handX, handY);
            ctx.stroke();
        }
        ctx.restore();

        // Draw Hands
        for (let i = 0; i < 4; i++) {
            const angle = (Math.PI / 4) + i * (Math.PI / 2);
            const rot = angle + Math.PI / 2;
            const hx = Math.cos(angle) * currentDist;
            const hy = Math.sin(angle) * currentDist;

            drawStarHand(ctx, hx, hy, rot, 1.3, time + i, grip);
        }
    }

    // --- ANNIHILATION FLASH ---
    if (lifeT >= T_COLLAPSE) {
        const burstT = (lifeT - T_COLLAPSE) / (1 - T_COLLAPSE);
        if (burstT < 0.3) {
            ctx.fillStyle = `rgba(255, 255, 255, ${1 - burstT * 3})`;
            ctx.fillRect(-1000, -1000, 2000, 2000); // Screen Flash
        }
        // Shockwave
        ctx.lineWidth = 20 * (1 - burstT);
        ctx.strokeStyle = '#fcd34d';
        ctx.beginPath(); ctx.arc(0, 0, burstT * r * 5, 0, Math.PI * 2); ctx.stroke();
    }

    ctx.restore();
};

// 4. Mage S3 Evolution: Spirit Sword (Ghostly Weapon)
const drawSpiritSword = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    // Rotate to face velocity
    if (p.velocity && (Math.abs(p.velocity.x) > 0.01 || Math.abs(p.velocity.y) > 0.01)) {
        const angle = Math.atan2(p.velocity.y, p.velocity.x) + Math.PI / 2;
        ctx.rotate(angle);
    } else {
        ctx.rotate(time * 0.1); // Idle spin
    }

    const scale = 1.0;
    ctx.scale(scale, scale);

    // Ethereal Glow
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#c084fc';

    // Blade Body (Energy)
    const bladeGrad = ctx.createLinearGradient(0, -30, 0, 10);
    bladeGrad.addColorStop(0, '#ffffff');
    bladeGrad.addColorStop(0.3, '#e879f9');
    bladeGrad.addColorStop(1, 'rgba(192, 132, 252, 0)');
    ctx.fillStyle = bladeGrad;

    ctx.beginPath();
    ctx.moveTo(0, -40); // Tip
    ctx.lineTo(6, -10);
    ctx.lineTo(2, 10);
    ctx.lineTo(-2, 10);
    ctx.lineTo(-6, -10);
    ctx.closePath();
    ctx.fill();

    // Core
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(0, -35);
    ctx.lineTo(2, -10);
    ctx.lineTo(0, 5);
    ctx.lineTo(-2, -10);
    ctx.fill();

    // Hilt / Crossguard (Ornate Gold/Purple)
    ctx.shadowBlur = 5;
    ctx.fillStyle = '#fae8ff';
    ctx.beginPath();
    ctx.moveTo(-10, 8);
    ctx.quadraticCurveTo(0, 15, 10, 8);
    ctx.lineTo(0, 2);
    ctx.fill();

    // Particles (Trail)
    if (Math.random() > 0.5) {
        ctx.fillStyle = '#d8b4fe';
        const py = -20 + Math.random() * 40;
        const px = (Math.random() - 0.5) * 10;
        ctx.beginPath(); ctx.arc(px, py, 2, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
};

// 5. Mage S4 Evolution: Nebula Field (Galaxy Ground Effect)
const drawNebulaField = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    const r = p.radius || 300;

    // Fade in/out
    const maxDur = p.maxDuration || 900;
    const curDur = p.duration || 0;
    const alpha = Math.min(1, curDur / 60, (maxDur - curDur) / 60);

    ctx.globalAlpha = Math.max(0, alpha);

    // 1. Base Dark Void (Ground Stain)
    ctx.save();
    ctx.scale(1, 0.5); // Perspective
    const baseGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    baseGrad.addColorStop(0, 'rgba(15, 5, 40, 0.8)'); // Dark Center
    baseGrad.addColorStop(0.7, 'rgba(59, 7, 100, 0.4)'); // Purple Edge
    baseGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = baseGrad;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();

    // 2. Spiral Galaxy Arms
    ctx.globalCompositeOperation = 'lighter';
    ctx.rotate(time * 0.02); // Slow rotation

    const arms = 3;
    for (let j = 0; j < arms; j++) {
        ctx.beginPath();
        const offset = (j / arms) * Math.PI * 2;
        for (let i = 0; i < 40; i++) {
            const t = i / 40;
            const theta = offset + t * Math.PI * 3;
            const dist = t * r * 0.9;
            const x = Math.cos(theta) * dist;
            const y = Math.sin(theta) * dist;
            const width = t * 60 * (1 - t) + 10;

            const pointAlpha = Math.sin(t * Math.PI) * 0.3;
            ctx.fillStyle = `rgba(167, 139, 250, ${pointAlpha})`; // Violet
            ctx.beginPath(); ctx.arc(x, y, width, 0, Math.PI * 2); ctx.fill();
        }
    }

    // 3. Stars (Static relative to field)
    const starCount = 30;
    // Pseudo-random but consistent stars
    const seed = p.pos.x;
    for (let i = 0; i < starCount; i++) {
        const starAngle = (seed + i * 13) % (Math.PI * 2);
        const starDist = ((seed + i * 7) % 100) / 100 * r;
        const sx = Math.cos(starAngle) * starDist;
        const sy = Math.sin(starAngle) * starDist;

        ctx.fillStyle = '#fff';
        const twinkle = Math.abs(Math.sin(time * 0.1 + i));
        const sz = 1 + twinkle * 2;
        ctx.beginPath(); ctx.arc(sx, sy, sz, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
    ctx.restore();
};

// NEW: Soul Harvest Aura (Passive Evo) - Orbiting souls around player
export const drawSoulHarvestAura = (ctx: CanvasRenderingContext2D, player: Entity, time: number, soulCount: number) => {
    if (soulCount <= 0) return;
    ctx.save();
    ctx.translate(player.pos.x, player.pos.y);

    const maxVisibleSouls = Math.min(soulCount, 20); // Cap visual souls
    const orbitRadius = 50 + Math.sin(time * 0.02) * 5;

    ctx.globalCompositeOperation = 'lighter';

    // Draw orbiting souls
    for (let i = 0; i < maxVisibleSouls; i++) {
        const angle = (i / maxVisibleSouls) * Math.PI * 2 + time * 0.03;
        const layerOffset = (i % 3) * 0.3; // Multi-layer orbit
        const r = orbitRadius * (0.8 + layerOffset);
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r * 0.6; // Flatten for 2.5D

        // Soul wisp
        const soulGrad = ctx.createRadialGradient(x, y, 0, x, y, 8);
        soulGrad.addColorStop(0, 'rgba(168, 85, 247, 0.9)'); // Purple core
        soulGrad.addColorStop(0.5, 'rgba(139, 92, 246, 0.5)');
        soulGrad.addColorStop(1, 'rgba(88, 28, 135, 0)');

        ctx.fillStyle = soulGrad;
        ctx.beginPath();
        ctx.arc(x, y, 8, 0, Math.PI * 2);
        ctx.fill();

        // Trail
        ctx.strokeStyle = 'rgba(139, 92, 246, 0.3)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 5, angle - 0.5, angle);
        ctx.stroke();
    }

    // Central aura glow
    const centralGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, 60);
    centralGrad.addColorStop(0, 'rgba(139, 92, 246, 0.1)');
    centralGrad.addColorStop(0.5, 'rgba(88, 28, 135, 0.05)');
    centralGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = centralGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 60, 0, Math.PI * 2);
    ctx.fill();

    // Soul counter text
    if (soulCount >= 10) {
        ctx.fillStyle = '#a855f7';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        const dmgBonus = Math.min(50, Math.floor(soulCount / 10));
        ctx.fillText(`+${dmgBonus}%`, 0, -70);
    }

    ctx.restore();
};

// NEW: Chaos Barrier (Passive Evo) - Hexagonal protective barrier
export const drawChaosBarrier = (ctx: CanvasRenderingContext2D, player: Entity, time: number, active: boolean) => {
    if (!active) return;
    ctx.save();
    ctx.translate(player.pos.x, player.pos.y);

    const radius = 45;
    const pulse = 1 + Math.sin(time * 0.15) * 0.1;

    ctx.globalCompositeOperation = 'lighter';

    // Hexagonal barrier segments
    const segments = 6;
    for (let i = 0; i < segments; i++) {
        const angle = (i / segments) * Math.PI * 2 + time * 0.02;
        const nextAngle = ((i + 1) / segments) * Math.PI * 2 + time * 0.02;

        const x1 = Math.cos(angle) * radius * pulse;
        const y1 = Math.sin(angle) * radius * pulse * 0.6;
        const x2 = Math.cos(nextAngle) * radius * pulse;
        const y2 = Math.sin(nextAngle) * radius * pulse * 0.6;

        // Segment glow
        const segGrad = ctx.createLinearGradient(x1, y1, x2, y2);
        segGrad.addColorStop(0, 'rgba(236, 72, 153, 0.8)'); // Pink
        segGrad.addColorStop(0.5, 'rgba(168, 85, 247, 0.9)'); // Purple
        segGrad.addColorStop(1, 'rgba(59, 130, 246, 0.8)'); // Blue

        ctx.strokeStyle = segGrad;
        ctx.lineWidth = 4;
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#a855f7';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
    }

    // Inner shimmer
    ctx.shadowBlur = 0;
    const shimmerGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 0.8);
    shimmerGrad.addColorStop(0, 'rgba(255, 255, 255, 0.1)');
    shimmerGrad.addColorStop(0.5, 'rgba(168, 85, 247, 0.05)');
    shimmerGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shimmerGrad;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.8, 0, Math.PI * 2);
    ctx.fill();

    // Rune symbols floating
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.font = '12px serif';
    ctx.textAlign = 'center';
    const runes = ['☯', '卍', '☆'];
    for (let i = 0; i < 3; i++) {
        const runeAngle = (i / 3) * Math.PI * 2 + time * 0.05;
        const rx = Math.cos(runeAngle) * radius * 0.5;
        const ry = Math.sin(runeAngle) * radius * 0.3 - 5;
        ctx.fillText(runes[i], rx, ry);
    }

    ctx.restore();
};

// 6. Chain Lightning Effect (Talisman Storm Evolution)
const drawChainLightning = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => {
    if (!p.targetPos) return;
    ctx.save();

    const startX = p.pos.x;
    const startY = p.pos.y;
    const endX = p.targetPos.x;
    const endY = p.targetPos.y;

    // Fade based on duration
    const alpha = Math.min(1, (p.duration || 8) / 8);

    // Draw main lightning bolt with jagged segments
    ctx.beginPath();
    ctx.moveTo(startX, startY);

    const dist = Math.hypot(endX - startX, endY - startY);
    const segments = Math.ceil(dist / 20);
    const dx = (endX - startX) / segments;
    const dy = (endY - startY) / segments;

    for (let i = 1; i < segments; i++) {
        const jitterX = (Math.random() - 0.5) * 25;
        const jitterY = (Math.random() - 0.5) * 25;
        ctx.lineTo(startX + dx * i + jitterX, startY + dy * i + jitterY);
    }
    ctx.lineTo(endX, endY);

    // Outer glow (Purple)
    ctx.strokeStyle = `rgba(167, 139, 250, ${alpha * 0.6})`;
    ctx.lineWidth = 8;
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#a78bfa';
    ctx.stroke();

    // Middle layer (Magenta)
    ctx.strokeStyle = `rgba(232, 121, 249, ${alpha * 0.8})`;
    ctx.lineWidth = 4;
    ctx.stroke();

    // Core (White)
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.lineWidth = 2;
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#fff';
    ctx.stroke();

    // Sparks at both ends
    ctx.fillStyle = '#fff';
    ctx.shadowBlur = 15;
    for (let i = 0; i < 3; i++) {
        const sparkX = startX + (Math.random() - 0.5) * 20;
        const sparkY = startY + (Math.random() - 0.5) * 20;
        ctx.beginPath(); ctx.arc(sparkX, sparkY, 2 + Math.random() * 2, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = 0; i < 3; i++) {
        const sparkX = endX + (Math.random() - 0.5) * 20;
        const sparkY = endY + (Math.random() - 0.5) * 20;
        ctx.beginPath(); ctx.arc(sparkX, sparkY, 2 + Math.random() * 2, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
};

// 7. Falling Meteor (Celestial Wrath Evolution)
const drawFallingMeteor = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    const r = p.radius || 30;
    const speed = Math.hypot(p.velocity.x, p.velocity.y);
    const angle = Math.atan2(p.velocity.y, p.velocity.x);
    ctx.rotate(angle);

    // Fiery Trail
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Long trailing flame
    const trailGrad = ctx.createLinearGradient(0, 0, -speed * 8, 0);
    trailGrad.addColorStop(0, 'rgba(255, 200, 50, 0.9)');
    trailGrad.addColorStop(0.3, 'rgba(255, 100, 0, 0.6)');
    trailGrad.addColorStop(0.7, 'rgba(200, 50, 0, 0.3)');
    trailGrad.addColorStop(1, 'rgba(100, 20, 0, 0)');

    ctx.fillStyle = trailGrad;
    ctx.beginPath();
    ctx.moveTo(r * 0.5, 0);
    ctx.lineTo(-speed * 8, r * 2);
    ctx.lineTo(-speed * 8, -r * 2);
    ctx.closePath();
    ctx.fill();

    // Inner bright trail
    const innerTrail = ctx.createLinearGradient(0, 0, -speed * 5, 0);
    innerTrail.addColorStop(0, 'rgba(255, 255, 200, 1)');
    innerTrail.addColorStop(0.5, 'rgba(255, 200, 100, 0.5)');
    innerTrail.addColorStop(1, 'rgba(255, 100, 0, 0)');

    ctx.fillStyle = innerTrail;
    ctx.beginPath();
    ctx.moveTo(r * 0.3, 0);
    ctx.lineTo(-speed * 5, r * 0.8);
    ctx.lineTo(-speed * 5, -r * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Meteor Core
    ctx.rotate(-angle); // Reset rotation for core

    // Rocky texture
    const coreGrad = ctx.createRadialGradient(r * 0.2, -r * 0.2, 0, 0, 0, r);
    coreGrad.addColorStop(0, '#fcd34d'); // Molten center
    coreGrad.addColorStop(0.3, '#dc2626');
    coreGrad.addColorStop(0.7, '#7f1d1d');
    coreGrad.addColorStop(1, '#450a0a');

    ctx.shadowBlur = 30;
    ctx.shadowColor = '#f97316';
    ctx.fillStyle = coreGrad;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();

    // Cracks
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.7;
    for (let i = 0; i < 4; i++) {
        const crackAngle = (i / 4) * Math.PI * 2 + time * 0.1;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(crackAngle) * r * 0.9, Math.sin(crackAngle) * r * 0.9);
        ctx.stroke();
    }

    ctx.restore();
};

// 8. Meteor Impact (Celestial Wrath Evolution)
const drawMeteorImpact = (ctx: CanvasRenderingContext2D, p: Entity) => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    const maxDur = p.maxDuration || 15;
    const progress = 1 - ((p.duration || 0) / maxDur);
    const r = p.radius * (1 + progress * 10); // Expand rapidly
    const alpha = 1 - progress;

    ctx.globalAlpha = alpha;
    ctx.globalCompositeOperation = 'lighter';

    // Shockwave ring
    ctx.strokeStyle = `rgba(239, 68, 68, ${alpha})`;
    ctx.lineWidth = 8 * (1 - progress);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();

    // Inner fire ring
    ctx.strokeStyle = `rgba(251, 191, 36, ${alpha * 0.8})`;
    ctx.lineWidth = 4 * (1 - progress);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.6, 0, Math.PI * 2); ctx.stroke();

    // Flash
    if (progress < 0.3) {
        const flashGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.5);
        flashGrad.addColorStop(0, `rgba(255, 255, 255, ${(0.3 - progress) * 2})`);
        flashGrad.addColorStop(1, 'rgba(255, 200, 100, 0)');
        ctx.fillStyle = flashGrad;
        ctx.beginPath(); ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
};

// 4. Mage S4: Chibaku Tensei (Ultimate Edition) - GEIBAKU TENSEI
// S4: Chibaku Tensei (Cinematic Drop Edition)
const drawChibakuTensei = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => {
    ctx.save();

    // DURATION LOGIC: Total 180 (3s). Drop takes 120 (2s). Impact at 120.
    const T_DROP_DURATION = 120;
    const maxDur = p.maxDuration || 180;
    const curDur = p.duration !== undefined ? p.duration : 180;
    const currentFrame = Math.max(0, maxDur - curDur);

    // --- 0. GLOBAL ATMOSPHERE ---
    ctx.translate(p.pos.x, p.pos.y);
    const viewW = 3000;

    // A. INSTANT OPPRESSIVE FILTER (Low-Pitch)
    ctx.fillStyle = 'rgba(10, 5, 5, 0.6)';
    ctx.fillRect(-viewW / 2, -viewW / 2, viewW, viewW);

    // Vignette
    let intensity = Math.min(1, Math.max(0, currentFrame / T_DROP_DURATION));
    if (isNaN(intensity)) intensity = 0;

    const vigGrad = ctx.createRadialGradient(0, 0, 100, 0, 0, viewW / 1.5);
    vigGrad.addColorStop(0, 'rgba(0,0,0,0)');
    vigGrad.addColorStop(0.5, `rgba(20, 0, 0, ${0.3 * intensity})`);
    vigGrad.addColorStop(1, `rgba(0, 0, 0, ${0.9 + 0.1 * intensity})`);
    ctx.fillStyle = vigGrad;
    ctx.fillRect(-viewW / 2, -viewW / 2, viewW, viewW);


    // --- PHASE 1: THE DESCENT (0 - 2.0s) ---
    if (currentFrame <= T_DROP_DURATION) {
        const t = currentFrame / T_DROP_DURATION;
        const dropT = t * t * t; // Accelerating fall

        // Position Calculation
        const startY = -1200;
        const endY = 0;
        const currentY = startY + (endY - startY) * dropT;

        const baseR = p.radius || 100;
        const scale = 0.5 + (dropT * 1.5);
        const currentR = baseR * scale;

        // Shadow on Ground
        ctx.save();
        ctx.translate(0, 0);
        ctx.scale(1, 0.5);
        ctx.fillStyle = `rgba(0, 0, 0, ${0.4 + 0.6 * dropT})`;
        ctx.beginPath();
        ctx.arc(0, 0, currentR * 1.0 * dropT, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // --- DRAW THE FALLING PLANETOID ---
        ctx.save();
        ctx.translate(0, currentY);

        // 1. Air Breaking Particles
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 20; i++) {
            const lx = (Math.random() - 0.5) * currentR * 2.2;
            const ly = (Math.random() * -150) - 50;
            ctx.fillStyle = `rgba(255, 120, 50, ${Math.random() * 0.5 * dropT})`;
            ctx.fillRect(lx, ly, 3 * scale, -Math.random() * 300 * dropT);
        }
        ctx.restore();

        // 2. Magma Core
        ctx.save();
        const planetR = currentR;
        const vibe = Math.random() * 5 * dropT;
        ctx.translate(vibe, vibe);

        ctx.fillStyle = '#1a0505';
        ctx.beginPath(); ctx.arc(0, 0, planetR, 0, Math.PI * 2); ctx.fill();

        ctx.globalCompositeOperation = 'lighter';
        const magGrad = ctx.createRadialGradient(0, -planetR * 0.3, planetR * 0.1, 0, 0, planetR);
        magGrad.addColorStop(0, 'rgba(255, 255, 200, 1.0)');
        magGrad.addColorStop(0.3, 'rgba(255, 100, 0, 0.8)');
        magGrad.addColorStop(1, 'rgba(50, 0, 0, 0)');
        ctx.fillStyle = magGrad;
        ctx.beginPath(); ctx.arc(0, 0, planetR, 0, Math.PI * 2); ctx.fill();

        // 3. Procedural Cracks
        ctx.beginPath(); ctx.arc(0, 0, planetR, 0, Math.PI * 2); ctx.clip();
        ctx.strokeStyle = '#ffaa00';
        ctx.lineWidth = 4 * scale;
        ctx.save();
        ctx.rotate(time * 2);
        for (let i = 0; i < 8; i++) {
            const ang = i * 45;
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ang) * planetR, Math.sin(ang) * planetR); ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(Math.cos(ang) * planetR * 0.5, Math.sin(ang) * planetR * 0.5);
            ctx.lineTo(Math.cos(ang + 1) * planetR, Math.sin(ang + 1) * planetR);
            ctx.stroke();
        }
        ctx.restore();
        ctx.restore();

        // 4. Orbiting Dust/Debris
        ctx.restore();
        ctx.save();
        ctx.translate(0, currentY);
        const debrisCount = 40;
        for (let i = 0; i < debrisCount; i++) {
            const seed = i * 13.7;
            const orbitSpeed = 4.0;
            const angle = time * orbitSpeed + seed;
            const ringR = currentR * (1.2 + Math.random() * 0.5);
            const dx = Math.cos(angle) * ringR;
            const dy = Math.sin(angle) * (ringR * 0.3);
            const size = (4 + Math.random() * 6) * scale;

            ctx.globalCompositeOperation = 'lighter';
            ctx.fillStyle = `rgba(100, 50, 20, ${0.6 + Math.random() * 0.4})`;
            ctx.beginPath(); ctx.arc(dx, dy, size, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
    }

    ctx.restore();
};

// NEW: Chibaku Shockwave (Director's Cut)
const drawChibakuShockwave = (ctx: CanvasRenderingContext2D, p: Entity) => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    // Duration: 40 frames
    const maxDur = p.maxDuration || 40;
    const life = p.duration || 40;
    const t = (maxDur - life) / maxDur; // 0 -> 1

    // 1. THE FLASH (REMOVED per User Request: "No White Screen")
    // if (t < 0.3) { ... }

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // 2. MUSHROOM CLOUD & PARTICLE STORM
    // Fix: Clamp t and ensure waveR is positive
    const safeT = Math.max(0, Math.min(1, t));
    const waveR = safeT * 3000;

    // A. Multi-Layer Shockwaves (3-Layers)
    // Layer 1: White Hot (Fastest)
    ctx.lineWidth = 80 * (1 - safeT);
    ctx.strokeStyle = `rgba(255, 255, 255, ${1 - safeT})`;
    ctx.beginPath(); ctx.arc(0, 0, Math.max(1, waveR), 0, Math.PI * 2); ctx.stroke();

    // Layer 2: Red Destruction (Mid)
    if (safeT > 0.1) {
        const t2 = (safeT - 0.1) / 0.9;
        ctx.lineWidth = 120 * (1 - t2);
        ctx.strokeStyle = `rgba(255, 50, 0, ${0.8 * (1 - t2)})`;
        ctx.beginPath(); ctx.arc(0, 0, Math.max(1, waveR * 0.8), 0, Math.PI * 2); ctx.stroke();
    }

    // Layer 3: Black Dust (Slowest/Widest)
    if (safeT > 0.2) {
        const t3 = (safeT - 0.2) / 0.8;
        ctx.lineWidth = 150 * (1 - t3);
        ctx.strokeStyle = `rgba(50, 0, 0, ${0.4 * (1 - t3)})`;  // Dark Red Smoke
        ctx.beginPath(); ctx.arc(0, 0, Math.max(1, waveR * 0.6), 0, Math.PI * 2); ctx.stroke();
    }

    // B. High-Density Particle Storm (120 Particles sampling)
    const partCount = 120;
    for (let i = 0; i < partCount; i++) {
        const seed = i * 7.7;
        const angle = (i / partCount) * Math.PI * 2 + Math.sin(t * 10 + seed);
        const spd = (t * 2000) * (0.5 + (Math.sin(seed) + 1) * 0.5);
        const size = (10 + Math.random() * 40) * (1 - t);

        const px = Math.cos(angle) * spd;
        const py = Math.sin(angle) * spd;

        // Color Shift: White -> Gold -> Red -> Grey Smoke
        let color = `rgba(255, 255, 255, ${1 - t})`;
        if (t > 0.15) color = `rgba(250, 204, 21, ${1 - t})`; // Gold
        if (t > 0.4) color = `rgba(220, 38, 38, ${1 - t})`; // Red
        if (t > 0.7) color = `rgba(87, 83, 78, ${1 - t})`; // Grey Smoke

        ctx.fillStyle = color;
        ctx.beginPath(); ctx.arc(px, py, size, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
    ctx.restore();
};

export const batchRenderProjectiles = (ctx: CanvasRenderingContext2D, projectiles: Entity[], time: number, camera: Vector2) => {
    projectiles.forEach(p => {
        if (p.projectileType === 'INK_DOMAIN') return; // Do not render controller

        if (p.projectileType === 'BULLET') drawDetailedBullet(ctx, p);
        else if (p.projectileType === 'ELECTRO_LASSO_THROW') drawElectroLasso(ctx, p, time);
        else if (p.projectileType === 'MAGNETIC_FIELD') drawMagneticField(ctx, p, time);
        else if (p.projectileType === 'ELECTRO_BLAST') drawElectroBlast(ctx, p, time);
        else if (p.projectileType === 'TNT_BARREL') drawTNTBarrel(ctx, p, time);
        else if (p.projectileType === 'HIGH_NOON_IMPACT') drawHighNoonImpact(ctx, p);
        else if (p.projectileType === 'VOID_SLASH') drawVoidSlash(ctx, p, time);
        else if (p.projectileType === 'INK_PUDDLE') drawInkSlash(ctx, p, time);
        else if (p.projectileType === 'SPIRIT_SWORD') drawElementalSword(ctx, p, time);
        else if (p.projectileType === 'ELEMENTAL_STAB') drawElementalSword(ctx, p, time);
        else if (p.projectileType === 'WIND_DRAGON') drawWindDragon(ctx, p, time);
        else if (p.projectileType === 'SLASH_WAVE') drawSlash(ctx, p, true);
        else if (p.projectileType === 'INK_CYCLONE') drawInkCyclone(ctx, p, time);
        else if (p.projectileType === 'BLOOD_RITUAL') drawBloodRitual(ctx, p);
        else if (p.projectileType === 'BLIZZARD') drawBlizzard(ctx, p, time);
        else if (p.projectileType === 'DRAGON') drawDragon(ctx, p, time);
        else if (p.projectileType === 'BIO_MISSILE') drawBioMissile(ctx, p, time);
        else if (p.projectileType === 'BIO_MISSILE') drawBioMissile(ctx, p, time);
        else if (p.projectileType === 'TOXIC_SPORE') drawVenomMist(ctx, p, time); // Refined Volumetric Mist
        else if (p.projectileType === 'VENOM_BULB') drawVenomBulb(ctx, p, time); // NEW: Neuro-Toxin Bloom
        else if (p.projectileType === 'POISON_POOL') drawPoisonPool(ctx, p, time); // NEW: Area Denial
        else if (p.projectileType === 'VENOM_EXPLOSION') drawVenomExplosion(ctx, p); // NEW: Shockwave
        else if (p.projectileType === 'ROOT_SPIKE') drawTectonicRupture(ctx, p, time);
        else if (p.projectileType === 'CATACLYSM_NOVA') drawCataclysmNova(ctx, p, time);
        else if (p.projectileType === 'TOXIC_NOVA') drawShockwave(ctx, p);
        else if (p.projectileType === 'TORNADO') drawTornado(ctx, p, time);
        // --- XUANMEN PROJECTILE RENDERING ---
        else if (p.projectileType === 'SPIRIT_TALISMAN') drawSpiritTalisman(ctx, p, time);
        else if (p.projectileType === 'SOUL_FIX_TALISMAN') drawSoulFixTalisman(ctx, p, time); // NEW: S1 Marking Talisman
        else if (p.projectileType === 'GODLY_REPULSION') drawGodlyRepulsion(ctx, p, time);
        else if (p.projectileType === 'TALISMAN_BURST') drawTalismanBurst(ctx, p);
        else if (p.projectileType === 'TALISMAN_HIT_BAGUA') drawTalismanHitBagua(ctx, p); // NEW: Hit effect
        else if (p.projectileType === 'GRAVITY_WELL') drawGravityWell(ctx, p, time);
        else if (p.projectileType === 'GRAVITY_VORTEX') drawGravityVortex(ctx, p, time); // NEW: S2 Targeting Vortex
        else if (p.projectileType === 'GRAVITY_VORTEX') drawGravityVortex(ctx, p, time); // NEW: S2 Targeting Vortex
        else if (p.projectileType === 'VOID_RIFT') drawVoidRift(ctx, p, time); // NEW: S3 Cosmic Rift
        else if (p.projectileType === 'LIGHTNING_STRIKE') drawLightPillar(ctx, p); // NEW: S1 Evolution
        else if (p.projectileType === 'SPIRIT_SWORD') drawSpiritSword(ctx, p, time); // NEW: S3 Evolution
        else if (p.projectileType === 'VOID_SPIRIT_SWORD') drawSpiritSword(ctx, p, time); // NEW: S3 Evolution Gate Variant
        else if (p.projectileType === 'NEBULA_FIELD') drawNebulaField(ctx, p, time); // NEW: S4 Evolution
        else if (p.projectileType === 'CHAIN_LIGHTNING') drawChainLightning(ctx, p, time); // NEW: Talisman Storm
        else if (p.projectileType === 'FALLING_METEOR') drawFallingMeteor(ctx, p, time); // NEW: Celestial Wrath
        else if (p.projectileType === 'METEOR_IMPACT') drawMeteorImpact(ctx, p); // NEW: Meteor Impact
        else if (p.projectileType === 'METEOR_STORM') { /* Container only, no visual */ }


        else if (p.projectileType === 'CHIBAKU_CORE') drawChibakuTensei(ctx, p, time);
        else if (p.projectileType === 'CHIBAKU_SHOCKWAVE') drawChibakuShockwave(ctx, p);
        // DEVIL BOY SKILLS
        else if (p.projectileType === 'TRIDENT_RAIN') drawTridentProjectile(ctx, p);
        else if (p.projectileType === 'SHRIEK_WAVE') drawShriekWave(ctx, p);
        // SHOGUN PROJECTILES
        else if (p.projectileType === 'SHOGUN_SLASH') drawShogunSlash(ctx, p);
        else if (p.projectileType === 'GHOST_SPIRIT') drawGhostSpirit(ctx, p, time);
        else if (p.projectileType === 'BEAM') {
            ctx.save();
            ctx.strokeStyle = p.color;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(p.pos.x, p.pos.y);
            ctx.lineTo(p.pos.x + Math.cos(time * 0.1) * 1000, p.pos.y + Math.sin(time * 0.1) * 1000);
            ctx.stroke();
            ctx.restore();
        }
        else if (p.projectileType === 'FUNNEL_SHOT') {
            ctx.save();
            ctx.translate(p.pos.x, p.pos.y);
            ctx.fillStyle = p.color;
            ctx.beginPath(); ctx.arc(0, 0, p.radius, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }
        else if (p.projectileType === 'VINE') {
            ctx.save();
            ctx.translate(p.pos.x, p.pos.y);
            const r = p.radius || 25;
            // Thorned Vine Coils
            ctx.fillStyle = '#15803d';
            ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();

            // Texture
            ctx.strokeStyle = '#22c55e';
            ctx.lineWidth = 2;
            const seed = p.pos.x;
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
                const angle = i / 6 * Math.PI * 2 + time * 0.05 + seed;
                ctx.moveTo(0, 0);
                ctx.lineTo(Math.cos(angle) * (r - 5), Math.sin(angle) * (r - 5));
            }
            ctx.stroke();
            ctx.restore();
        }
        else if (p.projectileType === 'EXPLOSIVE') {
            drawElectroBlast(ctx, p, time);
        } else {
            // Fallback: Generic Projectile (Fixes invisible bullets)
            ctx.save();
            ctx.translate(p.pos.x, p.pos.y);
            ctx.fillStyle = p.color || '#fff';
            ctx.beginPath();
            ctx.arc(0, 0, p.radius || 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 5; ctx.shadowColor = p.color || '#fff';
            ctx.stroke();
            ctx.restore();
        }
    });
};

// NOTE: drawLightPillar is defined earlier in the XUANMEN VFX section with enhanced visuals

export const batchRenderParticles = (ctx: CanvasRenderingContext2D, particles: Entity[], time: number) => {
    particles.forEach(p => {
        if (p.particleType === 'LIGHT_PILLAR') drawLightPillar(ctx, p); // NEW: Xuanmen S1 Detonate
        else if (p.particleType === 'MUZZLE_FLASH') drawMuzzleFlash(ctx, p);
        else if (p.particleType === 'TARGETED') drawHighNoonTarget(ctx, p, time);
        else if (p.particleType === 'LEAF') drawLeaf(ctx, p, time);
        else if (p.particleType === 'SHOCKWAVE') drawImpactBurst(ctx, p);
        else if (p.particleType === 'DEBRIS') drawDebris(ctx, p);
        else if (p.particleType === 'SLASH') drawSlash(ctx, p);
        else {
            ctx.save();
            ctx.translate(p.pos.x, p.pos.y);
            if (p.alpha !== undefined) ctx.globalAlpha = p.alpha;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    });
};

// ==========================================
// NEW ENHANCED BOSS RENDERER 3.0 (Organic 2.5D & Cinematic)
// Features: Bezier Skinning, HSL Shading, Pseudo-3D, Fluid Dynamics
// ==========================================

// --- MATH HELPERS ---

// HSL Helper: Generates cinematic shading colors
// bright: hue shift towards yellow, saturation up, lightness up
// dark: hue shift towards blue, saturation up, lightness down
function getCinematicColor(baseH: number, baseS: number, baseL: number, type: 'base' | 'light' | 'dark' | 'rim') {
    if (type === 'base') return `hsl(${baseH}, ${baseS}%, ${baseL}%)`;
    if (type === 'light') return `hsl(${baseH - 10}, ${Math.min(baseS + 10, 100)}%, ${Math.min(baseL + 20, 90)}%)`; // Warmer highlight
    if (type === 'dark') return `hsl(${baseH + 20}, ${Math.min(baseS + 15, 100)}%, ${Math.max(baseL - 25, 10)}%)`;  // Colder shadow
    if (type === 'rim') return `hsl(${baseH - 5}, ${Math.min(baseS + 20, 100)}%, ${Math.min(baseL + 40, 95)}%)`;   // Sharp rim light
    return `hsl(${baseH}, ${baseS}%, ${baseL}%)`;
}

// 2D Project Point: Simulates simple 3D rotation
function projectPoint(x: number, y: number, z: number, angleY: number): { x: number, y: number, scale: number } {
    const cos = Math.cos(angleY);
    const sin = Math.sin(angleY);
    const rx = x * cos - z * sin;
    const rz = x * sin + z * cos;
    const fl = 300; // Focal length
    const scale = fl / (fl + rz);
    return { x: rx * scale, y: y * scale, scale };
}

// Bezier Bone: Draws a fluid limb segment between two 3D points
function drawOrganicLimb(ctx: CanvasRenderingContext2D, x1: number, y1: number, r1: number, x2: number, y2: number, r2: number, color: string, shadeColor: string) {
    // Tangent calculations for smooth skinning
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const sn = Math.sin(angle);
    const cs = Math.cos(angle);

    // Outer points
    const p1x = x1 - sn * r1; const p1y = y1 + cs * r1;
    const p2x = x2 - sn * r2; const p2y = y2 + cs * r2;
    const p3x = x2 + sn * r2; const p3y = y2 - cs * r2;
    const p4x = x1 + sn * r1; const p4y = y1 - cs * r1;

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(p1x, p1y);
    ctx.lineTo(p2x, p2y);
    ctx.arc(x2, y2, r2, angle + Math.PI / 2, angle - Math.PI / 2); // Cap
    ctx.lineTo(p3x, p3y);
    ctx.lineTo(p4x, p4y);
    ctx.arc(x1, y1, r1, angle - Math.PI / 2, angle + Math.PI / 2); // Cap
    ctx.fill();

    // Volumetric shading (gradient along length)
    const grad = ctx.createLinearGradient(x1, y1, x2, y2);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.3)');
    ctx.fillStyle = grad;
    ctx.fill();

    // Core detail (Bone hint)
    ctx.strokeStyle = shadeColor;
    ctx.lineWidth = r2 * 0.5;
    ctx.globalAlpha = 0.3;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.globalAlpha = 1;
}

// --- MAIN RENDERER ---

// Dither Pattern: Adds grungy texture overlay
function drawDitherPattern(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string, density: number) {
    ctx.fillStyle = color;
    const step = 3;
    for (let py = y; py < y + h; py += step) {
        for (let px = x; px < x + w; px += step) {
            if (Math.random() < density) {
                ctx.fillRect(px, py, 1, 1);
            }
        }
    }
}

function drawEnhancedToxicTitan(ctx: CanvasRenderingContext2D, t: Entity, time: number) {
    ctx.save();

    // === 1. STATE & TRANSFORMS ===
    // Boss State Analysis
    const isEnraged = t.hp !== undefined && t.maxHp !== undefined && (t.hp / t.maxHp < 0.6);
    const isMoving = (Math.abs(t.velocity?.x || 0) > 0.1 || Math.abs(t.velocity?.y || 0) > 0.1);

    // Dynamic Scale
    const scale = isEnraged ? 3.4 : 3.0; // Slightly bigger in phase 2
    ctx.scale(scale, scale);

    // Global Physics Animation
    const breathe = Math.sin(time * 0.04) * 0.5 + 0.5;
    const wobble = Math.sin(time * 0.08) * 2; // Sideways sway
    const bob = Math.sin(time * 0.06) * 3;     // Vertical bob

    // Body Orientation (Pseudo-3D)
    const activeAngle = Math.sin(time * 0.03) * 0.2; // Slowly turning torso

    // PALETTE: HSL Dynamic
    // Green (Normal): Hue 90 (Slime), 120 (Glow)
    // Red (Enraged): Hue 0 (Blood), 30 (Fire)
    const hBase = isEnraged ? 0 : 90;
    const hGlow = isEnraged ? 10 : 120;

    const c = {
        slimeBase: getCinematicColor(hBase, 60, 30, 'base'),
        slimeLight: getCinematicColor(hBase, 70, 45, 'light'),
        slimeDark: getCinematicColor(hBase + 20, 70, 15, 'dark'),
        metalBase: '#52525b',
        metalLight: '#a1a1aa',
        metalDark: '#27272a',
        rust: '#b45309',
        glow: `hsl(${hGlow}, 100%, 60%)`,
        glowCore: '#fff'
    };

    // === 2. CORRUPTED ROOT SYSTEM (Base) ===
    ctx.save();
    ctx.translate(0, 25);

    // Root Cluster (Fractal-like spread)
    const rootCount = 6;
    ctx.fillStyle = '#27272a'; // Dark Bark

    // Draw thick main roots
    for (let i = 0; i < rootCount; i++) {
        const angle = (i / rootCount) * Math.PI * 2 + time * 0.02;
        const length = 45 + Math.sin(time * 0.1 + i * 2) * 5;
        const width = 8 - i;

        ctx.save();
        ctx.rotate(angle);

        ctx.beginPath();
        ctx.moveTo(0, -5);
        // Twisting root path
        ctx.bezierCurveTo(length * 0.3, -width * 2, length * 0.6, width * 2, length, 0);
        ctx.lineTo(length - 5, 2); // Taper end
        ctx.bezierCurveTo(length * 0.6, width * 2 + 5, length * 0.3, -width * 2 + 5, 0, 5);
        ctx.fill();

        // Green Veins (Emissive)
        ctx.lineWidth = 2;
        ctx.strokeStyle = c.slimeBase;
        ctx.globalAlpha = 0.6;
        ctx.beginPath();
        ctx.moveTo(5, 0);
        ctx.bezierCurveTo(length * 0.3, -width, length * 0.6, width, length - 10, 0);
        ctx.stroke();
        ctx.globalAlpha = 1.0;

        // Thorns
        ctx.fillStyle = '#18181b';
        if (i % 2 === 0) {
            ctx.beginPath();
            ctx.moveTo(length * 0.5, -width);
            ctx.lineTo(length * 0.5 + 5, -width - 8); // Spike up
            ctx.lineTo(length * 0.5 + 8, -width);
            ctx.fill();
        }

        ctx.restore();
    }

    // Shadow Base
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.beginPath(); ctx.ellipse(0, 5, 45, 15, 0, 0, Math.PI * 2); ctx.fill();

    ctx.restore();

    // === 3. TORSO (3D Projection) ===
    ctx.save();
    ctx.translate(0, bob); // Bobbing
    // ASYMMETRY: Slight rotation for dynamic pose
    ctx.rotate(-0.08);

    // 3D Body Points
    const bodyW = 22; const bodyH = 34; // Slightly larger for muscular build
    const pBL = projectPoint(-bodyW, 0, 0, activeAngle);
    const pBR = projectPoint(bodyW, 0, 0, activeAngle);
    const pTL = projectPoint(-bodyW * 1.3, -bodyH, 0, activeAngle);
    const pTR = projectPoint(bodyW * 1.3, -bodyH, 0, activeAngle);

    // MUSCULAR ANATOMY (Pectorals & Abs)
    ctx.fillStyle = c.metalDark; // Base skin color (dark purple/grey)
    ctx.beginPath();
    ctx.moveTo(pTL.x, pTL.y);
    // Broad Shoulders
    ctx.lineTo(pTR.x, pTR.y);
    // Tapered Waist (V-Shape)
    ctx.quadraticCurveTo(pBR.x * 0.8, -bodyH * 0.4, pBR.x, pBR.y);
    ctx.lineTo(pBL.x, pBL.y);
    ctx.quadraticCurveTo(pBL.x * 0.8, -bodyH * 0.4, pTL.x, pTL.y);
    ctx.fill();

    // SKIN TEXTURE (Leathery Pores)
    drawDitherPattern(ctx, -20, -30, 40, 30, 'rgba(0,0,0,0.3)', 0.4);

    // MUSCLE DEFINITION (Highlights & Shadows)
    ctx.save();
    // Pectorals
    ctx.fillStyle = c.metalBase; // Lighter muscle tone
    ctx.beginPath();
    // Left Pec
    ctx.moveTo(-2, -bodyH * 0.8);
    ctx.quadraticCurveTo(-15, -bodyH * 0.9, -18, -bodyH * 0.6); // Top & Shoulder
    ctx.quadraticCurveTo(-15, -bodyH * 0.3, -2, -bodyH * 0.4); // Bottom curve
    // Right Pec
    ctx.moveTo(2, -bodyH * 0.8);
    ctx.quadraticCurveTo(15, -bodyH * 0.9, 18, -bodyH * 0.6);
    ctx.quadraticCurveTo(15, -bodyH * 0.3, 2, -bodyH * 0.4);
    ctx.fill();

    // Abdominals (Six Pack hints)
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; // Shadow between abs
    ctx.beginPath();
    ctx.moveTo(0, -bodyH * 0.4); ctx.lineTo(0, 0); // Center line
    ctx.moveTo(-10, -bodyH * 0.25); ctx.quadraticCurveTo(0, -bodyH * 0.2, 10, -bodyH * 0.25); // Horizontal line
    ctx.stroke();

    // SCARS (Battle Damage)
    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1; ctx.globalAlpha = 0.6;
    ctx.beginPath(); ctx.moveTo(-12, -20); ctx.lineTo(-4, -12); ctx.stroke();
    ctx.globalAlpha = 1.0;
    ctx.restore();

    // Reactor Core (Inbedded in Chest)
    const coreY = -bodyH * 0.55;
    const coreR = 7;
    const liqH = 4 + breathe * 6;

    // Core Housing (Embedded Metal)
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.arc(0, coreY + 6, coreR + 2, 0, Math.PI * 2); ctx.fill();

    // Liquid
    ctx.fillStyle = c.glow;
    ctx.shadowColor = c.glow; ctx.shadowBlur = 15;
    ctx.globalCompositeOperation = 'lighter'; // BLOOM EFFECT
    ctx.beginPath(); ctx.arc(0, coreY + 6, coreR, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.shadowBlur = 0;

    // Loincloth (Ragged Cloth)
    ctx.fillStyle = '#3f3f46'; // Dark grey cloth
    ctx.beginPath();
    ctx.moveTo(-10, 0); ctx.lineTo(10, 0);
    ctx.lineTo(8, 12); ctx.lineTo(0, 15 + wobble); ctx.lineTo(-8, 12);
    ctx.fill();


    ctx.restore(); // End Torso

    // === 4. HEAD (Physics & Projection) ===
    ctx.save();

    // ANIMATION POSE LOGIC
    // Default Poses
    let headTargetY = -35 + bob * 0.5;
    let headTargetRot = Math.sin(time * 0.05) * 0.1 + activeAngle * 0.5;

    // State Override
    const animState = (t as any).modifiers?.animState || 'IDLE';
    let cameraZoom = 1.0;

    if (animState === 'CAST') {
        headTargetY -= 5; // Look up
        headTargetRot = -0.3 + Math.sin(time * 0.5) * 0.1; // Shaking upward
    }
    else if (animState === 'SMASH') {
        headTargetY += 5; // Chin tuck
        headTargetRot = 0.2; // Look down
    }
    else if (animState === 'ROAR') {
        headTargetRot = (Math.random() - 0.5) * 0.3; // Violent shake
        // Camera zoom removed - was causing render issues
    }

    // Camera zoom disabled - needs to be implemented at GameCanvas level, not here

    ctx.translate(0, headTargetY);
    ctx.rotate(headTargetRot);

    // Mask Shape
    const maskR = 11;
    const maskGrad = ctx.createRadialGradient(-3, -3, 2, 0, 0, maskR);
    maskGrad.addColorStop(0, '#71717a');
    maskGrad.addColorStop(1, '#27272a');
    ctx.fillStyle = maskGrad;
    ctx.beginPath(); ctx.arc(0, 0, maskR, 0, Math.PI * 2); ctx.fill();

    // Glowing Eyes (Rim Light)
    ctx.fillStyle = c.glowCore;
    ctx.shadowColor = c.glow; ctx.shadowBlur = 10;

    // Roar = Eyes flare
    const eyeScale = animState === 'ROAR' ? 1.5 : 1;
    const blink = Math.random() > 0.98 ? 0 : 1;
    ctx.globalAlpha = blink;

    ctx.save();
    ctx.scale(eyeScale, eyeScale);
    ctx.fillRect(-5, -2, 4, 4); ctx.fillRect(2, -2, 4, 4);
    ctx.restore();

    ctx.globalAlpha = 1; ctx.shadowBlur = 0;

    // Physics Tubes (Verlet Simulation Hook)
    // Simplified specific tube logic for rendering
    ctx.strokeStyle = '#333'; ctx.lineWidth = 3;
    const tubeSwing = Math.sin(time * 0.1) * 4;
    // Roar makes tubes fly out
    const tubeFlare = animState === 'ROAR' ? 10 : 0;

    ctx.beginPath(); ctx.moveTo(-8, 5); ctx.quadraticCurveTo(-15 + tubeSwing - tubeFlare, 15, -10 - tubeFlare, 25); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, 5); ctx.quadraticCurveTo(15 + tubeSwing + tubeFlare, 15, 10 + tubeFlare, 25); ctx.stroke();

    ctx.restore(); // End Head

    // === 5. ARMS LOGIC (Calculations) ===
    // Arm Targets
    let lArmRot = Math.sin(time * 0.04) * 0.1;
    let lArmY = bob * 0.8;
    let rArmRot = -Math.sin(time * 0.1) * 0.2;

    if (animState === 'CAST') {
        lArmRot = -2.5; // High up
        lArmY -= 15;
    } else if (animState === 'SMASH') {
        lArmRot = 0.5; // Back swing
        rArmRot = -2.0; // Right arm high up for smash
    } else if (animState === 'ROAR') {
        lArmRot = -1.0; // Spread
        rArmRot = 1.0; // Spread
    }

    // === 5. SEGMENTED CHITIN ARMS ===

    // Helper: Draw Spiked Plate
    const drawSpikedPlate = (ctx: CanvasRenderingContext2D, w: number, h: number, color: string) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(-w / 2, -h / 2);
        ctx.lineTo(w / 2, -h / 2);
        ctx.lineTo(w / 2 + 2, h / 2); // Flare out
        ctx.lineTo(0, h / 2 + 5);   // Point
        ctx.lineTo(-w / 2 - 2, h / 2);
        ctx.fill();
        // Ridge
        ctx.strokeStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath(); ctx.moveTo(0, -h / 2); ctx.lineTo(0, h / 2 + 5); ctx.stroke();
    };

    // Left Arm (Staff Holder)
    ctx.save();
    ctx.translate(-24, -25 + lArmY);
    ctx.rotate(lArmRot);

    // === 6. LEFT ARM (LIVING TOTEM) ===
    ctx.save();
    ctx.rotate(-0.1);

    // 1. Asymmetric Shoulder (3 Layers)
    // Layer 1 (Base)
    drawSpikedPlate(ctx, 24, 20, c.metalDark);
    // Layer 2 (Mid)
    ctx.translate(2, 4);
    drawSpikedPlate(ctx, 20, 16, c.slimeDark);
    // Layer 3 (Top Vent)
    ctx.translate(2, 4);
    drawSpikedPlate(ctx, 16, 12, c.metalBase);

    // Vent Glow
    ctx.fillStyle = c.glow;
    ctx.shadowColor = c.glow; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.restore();

    // 2. Arm to Wood Transition
    ctx.translate(0, 14);
    // Upper Arm (Muscle Fibers)
    ctx.fillStyle = c.slimeBase;
    ctx.beginPath();
    ctx.moveTo(-6, -8);
    ctx.quadraticCurveTo(-8, 0, -5, 12); // Muscle curve left
    ctx.lineTo(5, 12);
    ctx.quadraticCurveTo(8, 0, 6, -8); // Muscle curve right
    ctx.fill();

    // Forearm (Grafted Wood)
    ctx.translate(0, 12);
    ctx.rotate(0.2); // Twisted angle

    // Draw the "Totem" (S-Shape Root)
    ctx.save();
    ctx.translate(0, 20); // Center of staff

    // Pulse Effect
    const pulse = Math.sin(time * 0.1) * 2;

    ctx.fillStyle = '#3f2e22'; // Dark Wood
    ctx.beginPath();
    // Complex Root Shape
    ctx.moveTo(-4, -60); // Top
    ctx.bezierCurveTo(-12 - pulse, -30, 8 + pulse, -10, -3, 40); // S-Curve down
    ctx.lineTo(4, 40); // Bottom width
    ctx.bezierCurveTo(15 + pulse, -10, -5 - pulse, -30, 4, -60); // S-Curve up
    ctx.fill();

    // Wood Texture (Veins)
    const veinCount = 5;
    ctx.strokeStyle = c.slimeBase;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.5 + Math.sin(time * 0.15) * 0.3; // Pulsing opacity

    for (let i = 0; i < veinCount; i++) {
        ctx.beginPath();
        const vOffset = (i - 2) * 3;
        ctx.moveTo(vOffset, -50);
        ctx.quadraticCurveTo(vOffset + Math.sin(i) * 10, 0, vOffset, 30);
        ctx.stroke();
    }
    ctx.globalAlpha = 1.0;

    // 3. Living Cage Head (Holding Gem)
    ctx.translate(0, -65);

    // Back Roots
    ctx.strokeStyle = '#27272a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.stroke();

    // Gem (Heart)
    ctx.fillStyle = c.glow;
    ctx.shadowColor = c.glow; ctx.shadowBlur = 15 + pulse * 2;
    ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;

    // Front Cage Roots
    ctx.strokeStyle = '#3f2e22'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-5, 8); ctx.quadraticCurveTo(-8, 0, 0, -8); // Left root
    ctx.moveTo(5, 8); ctx.quadraticCurveTo(8, 0, 0, -8); // Right root
    ctx.stroke();

    ctx.restore(); // End Totem



    ctx.restore(); // End Left Arm

    // Right Arm (Heavy Claw)
    ctx.save();
    let rArmY = bob * 1.1 + 5;
    if (animState === 'SMASH') rArmY = -10;

    ctx.translate(24, -25 + rArmY);
    ctx.rotate(rArmRot);

    // Huge Spiked Pauldron
    ctx.save();
    ctx.rotate(0.2);
    drawSpikedPlate(ctx, 26, 22, c.metalDark);
    // 3 Huge Spikes
    ctx.fillStyle = '#e4e4e7';
    ctx.beginPath(); ctx.moveTo(-8, -8); ctx.lineTo(0, -25); ctx.lineTo(8, -8); ctx.fill();
    ctx.restore();

    // Upper Arm (Thick Plates)
    ctx.translate(0, 18);
    drawSpikedPlate(ctx, 18, 14, c.slimeBase);
    ctx.translate(0, 12);
    drawSpikedPlate(ctx, 16, 12, c.slimeDark);

    // Elbow
    ctx.translate(0, 10);
    ctx.fillStyle = '#333'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();

    // Forearm (Gauntlet)
    ctx.rotate(0.4);
    ctx.translate(0, 15);
    drawSpikedPlate(ctx, 18, 22, c.metalBase);
    // Gauntlet Spikes
    ctx.fillStyle = '#e4e4e7';
    ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(15, 5); ctx.lineTo(9, 10); ctx.fill();

    // Hand (Articulated Claws)
    ctx.translate(0, 15);
    ctx.rotate(0.2);

    // Palm
    ctx.fillStyle = c.metalDark;
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();

    // 3 Fingers
    ctx.fillStyle = '#e4e4e7'; // Bone
    for (let i = -1; i <= 1; i++) {
        ctx.save();
        ctx.rotate(i * 0.5);
        ctx.translate(0, 5);
        // Finger Segment 1
        ctx.fillRect(-2, 0, 4, 8);
        ctx.translate(0, 8);
        // Finger Segment 2 (Tip)
        ctx.beginPath(); ctx.moveTo(-2, 0); ctx.lineTo(2, 0); ctx.lineTo(0, 10); ctx.fill();
        // Blood
        ctx.fillStyle = 'rgba(220, 38, 38, 0.8)';
        ctx.beginPath(); ctx.arc(0, 10, 2, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    ctx.restore(); // End Right Arm


    ctx.restore();
}

// === CINEMATIC POST-FX ===
export const drawCinematicOverlay = (ctx: CanvasRenderingContext2D, width: number, height: number, bossStats: any) => {
    // 1. Dynamic Vignette (Oppression)
    // Darkens edges based on boss existing
    const grad = ctx.createRadialGradient(width / 2, height / 2, height * 0.3, width / 2, height / 2, height * 0.8);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.6)'); // Strong black edges

    ctx.fillStyle = grad;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillRect(0, 0, width, height);

    // 2. Glitch Effect (Random Radiation Interference)
    if (Math.random() > 0.98) {
        const sliceH = Math.random() * 50;
        const sliceY = Math.random() * height;

        ctx.save();
        // Shift RGB channels manually by drawing image copies? Too expensive.
        // Simple shift:
        const xShift = (Math.random() - 0.5) * 20;
        ctx.globalCompositeOperation = 'exclusion'; // Invert colors slightly in strip
        ctx.fillStyle = 'rgba(50, 255, 50, 0.2)';
        ctx.fillRect(0, sliceY, width, sliceH);
        ctx.restore();

        // Text glitch
        ctx.save();
        ctx.fillStyle = '#fff';
        ctx.font = '20px monospace';
        ctx.globalAlpha = 0.5;
        ctx.fillText("⚠ RADIATION CRITICAL ⚠", 50, sliceY);
        ctx.restore();
    }
};


export const drawVenomMist = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => {
    // ULTRA-OPTIMIZED: No gradients, no complex operations
    // Just simple solid circles for maximum performance
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    const lifeRatio = Math.min(1, (p.duration || 60) / 60);
    const baseRadius = 30 + (1 - lifeRatio) * 20;

    // Main toxic cloud - simple filled circle
    ctx.globalAlpha = 0.5 * lifeRatio;
    ctx.fillStyle = '#4ade80'; // Solid green
    ctx.beginPath();
    ctx.arc(0, 0, baseRadius, 0, Math.PI * 2);
    ctx.fill();

    // Dark inner core - even simpler
    ctx.globalAlpha = 0.3 * lifeRatio;
    ctx.fillStyle = '#166534';
    ctx.beginPath();
    ctx.arc(0, 0, baseRadius * 0.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
};

// ==========================================
// NEW: Neuro-Toxin Bloom VFX (High Fidelity)
// ==========================================

/**
 * 毒瘤 (Venom Bulb) - High quality pulsing organic bomb
 * Only ~8 of these exist at once, so we can afford expensive effects
 */
export const drawVenomBulb = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    const maxDur = p.maxDuration || 180; // 3 seconds to detonate
    const progress = 1 - ((p.duration || maxDur) / maxDur); // 0 to 1
    const baseRadius = p.radius || 40;

    // Heartbeat pulsing effect
    const pulse = 1 + Math.sin(time * 0.3 + progress * 10) * 0.15;
    const r = baseRadius * pulse;

    // Color shifts from green to red as it's about to explode
    const dangerLevel = Math.pow(progress, 2); // Exponential warning
    const greenR = Math.floor(74 + (239 - 74) * dangerLevel);  // 74 -> 239
    const greenG = Math.floor(222 + (68 - 222) * dangerLevel); // 222 -> 68
    const greenB = Math.floor(128 + (68 - 128) * dangerLevel); // 128 -> 68
    const coreColor = `rgb(${greenR}, ${greenG}, ${greenB})`;

    // --- Layer 1: Outer Glow (Shadow) ---
    ctx.shadowBlur = 20 + progress * 30;
    ctx.shadowColor = coreColor;

    // --- Layer 2: Semi-transparent Membrane ---
    const membraneGrad = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r);
    membraneGrad.addColorStop(0, `rgba(${greenR}, ${greenG}, ${greenB}, 0.8)`);
    membraneGrad.addColorStop(0.6, `rgba(${greenR}, ${greenG}, ${greenB}, 0.3)`);
    membraneGrad.addColorStop(1, `rgba(${greenR}, ${greenG}, ${greenB}, 0.0)`);
    ctx.fillStyle = membraneGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // --- Layer 3: Organic Veins (simple sine wave lines) ---
    ctx.strokeStyle = `rgba(0, 0, 0, 0.4)`;
    ctx.lineWidth = 2;
    const veinCount = 6;
    for (let i = 0; i < veinCount; i++) {
        const angle = (i / veinCount) * Math.PI * 2 + time * 0.02;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        const endX = Math.cos(angle) * r * 0.9;
        const endY = Math.sin(angle) * r * 0.9;
        const ctrlX = Math.cos(angle + 0.3) * r * 0.5;
        const ctrlY = Math.sin(angle + 0.3) * r * 0.5;
        ctx.quadraticCurveTo(ctrlX, ctrlY, endX, endY);
        ctx.stroke();
    }

    // --- Layer 4: Bright Core ---
    const coreGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.4);
    coreGrad.addColorStop(0, '#ffffff');
    coreGrad.addColorStop(0.5, coreColor);
    coreGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.4, 0, Math.PI * 2);
    ctx.fill();

    // --- Layer 5: Warning Ring (appears when about to explode) ---
    if (progress > 0.7) {
        const warningAlpha = (progress - 0.7) / 0.3;
        ctx.strokeStyle = `rgba(255, 255, 255, ${warningAlpha * 0.8})`;
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
    }

    ctx.restore();
};

/**
 * 毒池 (Poison Pool) - Lingering area damage zone
 * Bubbling acid effect with simple animation
 */
export const drawPoisonPool = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    const lifeRatio = Math.min(1, (p.duration || 200) / 200);
    const r = (p.radius || 80) * (0.8 + lifeRatio * 0.2); // Shrinks slightly over time

    // Pool base - ellipse for perspective
    ctx.globalAlpha = 0.7 * lifeRatio;
    const poolGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    poolGrad.addColorStop(0, '#84cc16'); // Lime center
    poolGrad.addColorStop(0.6, '#3f6212'); // Dark green
    poolGrad.addColorStop(1, 'rgba(63, 98, 18, 0)'); // Fade out
    ctx.fillStyle = poolGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Bubbles
    ctx.fillStyle = '#bef264';
    const bubbleCount = 5;
    for (let i = 0; i < bubbleCount; i++) {
        const bubbleAngle = (time * 0.05 + i * 1.2) % (Math.PI * 2);
        const bubbleDist = r * 0.3 + (i * 0.1 * r);
        const bubbleX = Math.cos(bubbleAngle) * bubbleDist;
        const bubbleY = Math.sin(bubbleAngle) * bubbleDist * 0.6; // Flatten for perspective
        const bubbleSize = 3 + Math.sin(time * 0.2 + i) * 2;
        ctx.beginPath();
        ctx.arc(bubbleX, bubbleY, bubbleSize, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
};

/**
 * 毒瘤爆炸 (Venom Explosion) - Quick expanding shockwave
 */
export const drawVenomExplosion = (ctx: CanvasRenderingContext2D, p: Entity) => {
    const maxDur = 20;
    const progress = 1 - ((p.duration || maxDur) / maxDur);

    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    const r = (p.radius || 100) * progress;

    // Shockwave ring
    ctx.globalAlpha = 1 - progress;
    ctx.strokeStyle = '#84cc16';
    ctx.lineWidth = 8 * (1 - progress);
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#84cc16';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // Inner flash
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = (1 - progress) * 0.5;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
};



// Gravity Well - Dark purple spiral vortex
const drawGravityWell = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    const r = p.radius;

    // Outer distortion ring
    ctx.globalAlpha = 0.3;
    ctx.strokeStyle = '#4c1d95';
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Spiral arms
    ctx.strokeStyle = '#7c3aed';
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.6;
    for (let arm = 0; arm < 4; arm++) {
        ctx.beginPath();
        const baseAngle = (arm / 4) * Math.PI * 2 + time * 0.05;
        for (let i = 0; i < 30; i++) {
            const dist = (i / 30) * r;
            const angle = baseAngle + (i / 30) * Math.PI * 2;
            const x = Math.cos(angle) * dist;
            const y = Math.sin(angle) * dist;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();
    }

    // Dark core
    const coreGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.4);
    coreGrad.addColorStop(0, 'rgba(0,0,0,0.9)');
    coreGrad.addColorStop(1, 'rgba(76,29,149,0.3)');
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
};





// ==========================================
// NEW: Atmospheric Perspective (Sky Glow)
// ==========================================
export const drawAtmosphere = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    ctx.save();

    // 1. Create a massive radial gradient
    // Center (Player view): Clear
    // Edges: Fade into sky color (Atmospheric Perspective)
    const cx = width / 2;
    const cy = height / 2;
    const maxRadius = Math.max(width, height);

    const fogGrad = ctx.createRadialGradient(cx, cy, maxRadius * 0.3, cx, cy, maxRadius * 0.8);

    // 2. Color Logic: Transparent -> Sky Blue/White
    fogGrad.addColorStop(0, 'rgba(255, 255, 255, 0.0)');
    fogGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.2)');
    fogGrad.addColorStop(1, 'rgba(224, 242, 254, 0.8)'); // Light Sky Blue

    ctx.fillStyle = fogGrad;
    ctx.globalCompositeOperation = 'source-over'; // Standard blending
    ctx.fillRect(0, 0, width, height);

    ctx.restore();
};
