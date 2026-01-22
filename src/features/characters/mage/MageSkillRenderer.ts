/**
 * Projectile Effect Renderer - 投射物特效渲染模块
 * 
 * 职责: 渲染链闪、流星等投射物特效
 * 
 * 架构: Feature-Slice Design
 * 从 renderSystem.ts 迁移
 */

import { Entity } from '@/types';

// ============================================================
// 链闪
// ============================================================

export const renderChainLightning = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    if (!p.targetPos) return;
    ctx.save();
    const startX = p.pos.x;
    const startY = p.pos.y;
    const endX = p.targetPos.x;
    const endY = p.targetPos.y;
    const alpha = Math.min(1, (p.duration || 8) / 8);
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
    ctx.strokeStyle = `rgba(167, 139, 250, ${alpha * 0.6})`;
    ctx.lineWidth = 8;
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#a78bfa';
    ctx.stroke();
    ctx.strokeStyle = `rgba(232, 121, 249, ${alpha * 0.8})`;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.lineWidth = 2;
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#fff';
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.shadowBlur = 15;
    for (let i = 0; i < 3; i++) {
        const sparkX = startX + (Math.random() - 0.5) * 20;
        const sparkY = startY + (Math.random() - 0.5) * 20;
        ctx.beginPath();
        ctx.arc(sparkX, sparkY, 2 + Math.random() * 2, 0, Math.PI * 2);
        ctx.fill();
    }
    for (let i = 0; i < 3; i++) {
        const sparkX = endX + (Math.random() - 0.5) * 20;
        const sparkY = endY + (Math.random() - 0.5) * 20;
        ctx.beginPath();
        ctx.arc(sparkX, sparkY, 2 + Math.random() * 2, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
};
export const drawChainLightning = renderChainLightning;

// ============================================================
// 流星
// ============================================================

export const renderFallingMeteor = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    const r = p.radius || 30;
    const speed = Math.hypot(p.velocity.x, p.velocity.y);
    const angle = Math.atan2(p.velocity.y, p.velocity.x);
    ctx.rotate(angle);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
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
    ctx.rotate(-angle); // 重置旋转
    const coreGrad = ctx.createRadialGradient(r * 0.2, -r * 0.2, 0, 0, 0, r);
    coreGrad.addColorStop(0, '#fcd34d');
    coreGrad.addColorStop(0.3, '#dc2626');
    coreGrad.addColorStop(0.7, '#7f1d1d');
    coreGrad.addColorStop(1, '#450a0a');
    ctx.shadowBlur = 30;
    ctx.shadowColor = '#f97316';
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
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
export const drawFallingMeteor = renderFallingMeteor;

// ============================================================
// 末日冲击波
// ============================================================

export const renderCataclysmNova = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    const maxDur = 120;
    const progress = 1 - ((p.duration || 0) / maxDur);
    const r = p.radius + (progress * 300);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 0, 0, ${1 - progress})`;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(5, 0, r - 5, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(0, 0, 255, ${1 - progress})`;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-5, 0, r + 5, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(0, 255, 0, ${1 - progress})`;
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.scale(1, 0.6);
    const segments = 24;
    const wallHeight = 80 * Math.sin(progress * 3);
    for (let i = 0; i < segments; i++) {
        const h = wallHeight * (0.8 + Math.random() * 0.4);
        const angle = (i / segments) * Math.PI * 2 + (time * 0.01);
        const px = Math.cos(angle) * r;
        const py = Math.sin(angle) * r;
        const alpha = 1 - progress;
        ctx.fillStyle = `rgba(87, 83, 78, ${alpha})`;
        ctx.beginPath();
        ctx.ellipse(px, py, 20, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(34, 197, 94, ${alpha * 0.5})`;
        ctx.fillRect(px - 10, py - h, 20, h);
        ctx.fillStyle = `rgba(100, 116, 139, ${alpha})`;
        ctx.beginPath();
        ctx.arc(px, py - h, 15, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
    ctx.restore();
};
export const drawCataclysmNova = renderCataclysmNova;

// ============================================================
// 星云力场
// ============================================================

export const renderNebulaField = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    const r = p.radius || 300;
    const maxDur = p.maxDuration || 900;
    const curDur = p.duration || 0;
    const alpha = Math.min(1, curDur / 60, (maxDur - curDur) / 60);
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.save();
    ctx.scale(1, 0.5);
    const baseGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    baseGrad.addColorStop(0, 'rgba(15, 5, 40, 0.8)');
    baseGrad.addColorStop(0.7, 'rgba(59, 7, 100, 0.4)');
    baseGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = baseGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    if (s2RepulsionImg.complete) {
        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        ctx.globalAlpha = 0.4;
        ctx.rotate(time * -0.01);
        ctx.drawImage(s2RepulsionImg, -r, -r, r * 2, r * 2);
        ctx.restore();
    }
    ctx.globalCompositeOperation = 'lighter';
    ctx.rotate(time * 0.02);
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
            ctx.fillStyle = `rgba(167, 139, 250, ${pointAlpha})`;
            ctx.beginPath();
            ctx.arc(x, y, width, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    const starCount = 30;
    const seed = p.pos.x;
    for (let i = 0; i < starCount; i++) {
        const starAngle = (seed + i * 13) % (Math.PI * 2);
        const starDist = ((seed + i * 7) % 100) / 100 * r;
        const sx = Math.cos(starAngle) * starDist;
        const sy = Math.sin(starAngle) * starDist;
        ctx.fillStyle = '#fff';
        const twinkle = Math.abs(Math.sin(time * 0.1 + i));
        const sz = 1 + twinkle * 2;
        ctx.beginPath();
        ctx.arc(sx, sy, sz, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
    ctx.restore();
};
export const drawNebulaField = renderNebulaField;

// ============================================================
// 流星撞击
// ============================================================

export const renderMeteorImpact = (
    ctx: CanvasRenderingContext2D,
    p: Entity
): void => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    const maxDur = p.maxDuration || 15;
    const progress = 1 - ((p.duration || 0) / maxDur);
    const r = p.radius * (1 + progress * 10);
    const alpha = 1 - progress;
    ctx.globalAlpha = alpha;
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(239, 68, 68, ${alpha})`;
    ctx.lineWidth = 8 * (1 - progress);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(251, 191, 36, ${alpha * 0.8})`;
    ctx.lineWidth = 4 * (1 - progress);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.6, 0, Math.PI * 2);
    ctx.stroke();
    if (progress < 0.3) {
        const flashGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.5);
        flashGrad.addColorStop(0, `rgba(255, 255, 255, ${(0.3 - progress) * 2})`);
        flashGrad.addColorStop(1, 'rgba(255, 200, 100, 0)');
        ctx.fillStyle = flashGrad;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
};
export const drawMeteorImpact = renderMeteorImpact;

// ============================================================
// 神罗天征 (S2 Repulsion) - INK STYLE REDESIGN
// ============================================================

const s2RepulsionImg = new Image();
s2RepulsionImg.src = "/assets/vfx/mage_s2_repulsion.png";
const s2RuneImg = new Image();
s2RuneImg.src = "/assets/vfx/mage_s2_rune.png";

export const renderRepulsionVortex = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    // [REDESIGN] 3D Volumetric Storm Array (UI/UX Flow)
    // Design: Isometric Base + Rising Cylinder + Chaos Lightning + Levitating Debris

    // Assets check
    const useAssets = s2RuneImg.complete && s2RepulsionImg.complete;

    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    const maxDur = p.maxDuration || 150;
    const progress = 1 - (p.duration! / maxDur); // 0 -> 1
    const radius = (p.radius || 150) * 1.2; // Visual Radius

    // Animation Phases
    // 0.0 - 0.2: Expansion (Deployment)
    // 0.2 - 0.9: Active (Storm & Levitation)
    // 0.9 - 1.0: Collapse (Dissipation)

    let activeT = 1.0;
    let scaleBase = 1.0;

    if (progress < 0.2) {
        // Pop in
        // Elastic ease out
        const t = progress / 0.2;
        const c4 = (2 * Math.PI) / 3;
        activeT = t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
        scaleBase = activeT;
    } else if (progress > 0.9) {
        // Fade out
        activeT = 1 - (progress - 0.9) / 0.1;
        scaleBase = activeT;
    }

    const cylinderHeight = 200 * activeT;

    // --- LAYER 1: Ground Array (Isometric) ---
    ctx.save();
    ctx.scale(scaleBase, scaleBase * 0.6); // Isometric Squash
    ctx.globalCompositeOperation = 'lighter';

    // 1.1 Outer Runes
    // 1.1 Outer Runes
    if (useAssets) {
        ctx.save();
        ctx.rotate(time * 0.01);
        ctx.globalAlpha = 0.6 * activeT;
        // Draw Rune Circle
        const size = radius * 2.2;
        ctx.drawImage(s2RuneImg, -size / 2, -size / 2, size, size);
        ctx.restore();
    } else {
        // Fallback Geometric
        ctx.beginPath();
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 3;
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.stroke();
    }

    ctx.restore(); // END LAYER 1 (Ground Runes) -> Lighter

    // --- LAYER 1.5: Inner Void Core (Procedural) ---
    // Repulsion/Gravity Well - Dark Core
    // Must be drawn with Normal/Source-Over to be dark (absorbing light)

    ctx.save();
    ctx.scale(scaleBase, scaleBase * 0.6); // Match Iso

    const coreSize = radius * 0.8;

    // Dark Hole (Source Over)
    ctx.globalCompositeOperation = 'source-over';
    const voidGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, coreSize);
    voidGrad.addColorStop(0, 'rgba(0, 0, 0, 0.9)'); // Deep black center
    voidGrad.addColorStop(0.6, 'rgba(20, 0, 40, 0.5)'); // Dark purple rim
    voidGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = voidGrad;
    ctx.beginPath();
    ctx.arc(0, 0, coreSize, 0, Math.PI * 2);
    ctx.fill();

    // Swirling Energy (Lighter on top of dark hole)
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.7 * activeT;
    const spiralCount = 8;
    for (let i = 0; i < spiralCount; i++) {
        const offset = (i / spiralCount) * Math.PI * 2;
        const speed = -time * 0.03;
        ctx.beginPath();
        for (let j = 0; j < 20; j++) {
            const r = (j / 20) * coreSize;
            const theta = offset + speed + (j * 0.2); // Curve
            const px = Math.cos(theta) * r;
            const py = Math.sin(theta) * r;
            if (j === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = `rgba(168, 85, 247, ${1 - (i % 2) * 0.5})`; // Purple
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    // Ground Glow (Re-added here to blend over the hole slightly)
    const gGrad = ctx.createRadialGradient(0, 0, radius * 0.2, 0, 0, radius);
    gGrad.addColorStop(0, 'rgba(168, 85, 247, 0.2)');
    gGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = gGrad;
    ctx.fill();

    ctx.restore();

    // --- LAYER 2: Volumetric Wind Cylinder (Rising Lines) ---
    // Simulate vertical fast-moving wind lines
    // We draw curved lines to simulate cylinder walls
    ctx.save();
    ctx.globalCompositeOperation = 'screen';

    const windCount = 12;
    const clipHeight = 250;

    // Masking? No, just fade out at top.
    for (let i = 0; i < windCount; i++) {
        const seed = i * 441.2;
        const speed = 2.0 + (seed % 3);
        const tCycle = (time * 0.005 * speed + seed) % 1; // 0 -> 1 (Bottom to Top)

        // Helix Parametrics
        const h = -tCycle * cylinderHeight;
        const angle = tCycle * Math.PI * 4 + seed; // Spin while rising
        const rWind = radius * (0.8 + Math.sin(tCycle * 10) * 0.1);

        // Project Isometric
        // Wall is vertical (y - h), but x/z are iso
        // ISO PROJECTION: x_screen = x, y_screen = y*0.6 + z(height)
        // Here 'h' is purely vertical offset

        const px = Math.cos(angle) * rWind;
        const pz = Math.sin(angle) * rWind;
        const py = pz * 0.6 + h; // y is flattened depth + height

        // Trail
        const tailLen = 40;
        const alpha = Math.sin(tCycle * Math.PI) * 0.5 * activeT;

        ctx.strokeStyle = `rgba(192, 132, 252, ${alpha})`; // Violet Light
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px, py + tailLen); // Vertical streak
        ctx.stroke();
    }
    ctx.restore();

    // --- LAYER 3: Internal Lightning Arcs ---
    // High energy chaos inside
    if (activeT > 0.5) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = '#fef08a'; // Yellow
        ctx.shadowColor = '#eab308';
        ctx.shadowBlur = 10;

        // Random chance per frame to flicker lightning
        if (Math.random() > 0.3) {
            const bolts = 2;
            for (let b = 0; b < bolts; b++) {
                ctx.beginPath();
                const startAngle = Math.random() * Math.PI * 2;
                const endAngle = startAngle + Math.PI + (Math.random() - 0.5); // Cross to other side

                // Iso projection pairs
                const sx = Math.cos(startAngle) * radius * 0.6;
                const sy = Math.sin(startAngle) * radius * 0.6 * 0.6; // Ground plane

                const ex = Math.cos(endAngle) * radius * 0.6;
                const ey = Math.sin(endAngle) * radius * 0.6 * 0.6 - (cylinderHeight * 0.7); // High up point

                ctx.moveTo(sx, sy);
                // Zag
                const midX = (sx + ex) / 2 + (Math.random() - 0.5) * 40;
                const midY = (sy + ey) / 2 + (Math.random() - 0.5) * 40;
                ctx.lineTo(midX, midY);
                ctx.lineTo(ex, ey);

                ctx.lineWidth = 1 + Math.random() * 2;
                ctx.globalAlpha = Math.random();
                ctx.stroke();
            }
        }
        ctx.restore();
    }

    // --- LAYER 4: Levitating Rocks (Anti-Gravity) ---
    ctx.save();
    const debrisCount = 8;
    for (let i = 0; i < debrisCount; i++) {
        const seed = i * 92.7;
        // Debris rises slowly and rotates
        const tDeb = (time * 0.002 + seed * 0.1) % 1;
        const hDeb = -tDeb * cylinderHeight * 0.8; // Don't go too high

        const orbitR = radius * (0.4 + (seed % 0.4));
        const orbitAng = time * 0.02 * ((i % 2 === 0) ? 1 : -1) + seed;

        const dx = Math.cos(orbitAng) * orbitR;
        const dy = Math.sin(orbitAng) * orbitR * 0.6 + hDeb;

        const size = 3 + (seed % 4);

        ctx.fillStyle = '#4c1d95'; // Dark Void Rock
        ctx.globalAlpha = activeT * (1 - tDeb); // Fade at top

        // Draw Rock (Polygon)
        ctx.translate(dx, dy);
        ctx.rotate(time * 0.1 + seed);
        ctx.fillRect(-size / 2, -size / 2, size, size);
        ctx.resetTransform();
        ctx.translate(p.pos.x, p.pos.y); // Reset to center
    }
    ctx.restore();

    ctx.restore();
};
export const drawRepulsionVortex = renderRepulsionVortex;


// [ASSET] Void Rift Assets (COSMIC INK STYLE V2)
const voidGalaxyImg = new Image();
voidGalaxyImg.src = "/assets/vfx/mage_s3_galaxy_v2.png"; // NEW: High-Quality Swirl
const voidRiftTearImg = new Image();
voidRiftTearImg.src = "/assets/vfx/mage_s3_tear_v2.png"; // NEW: Dimensional Tear
const voidKanjiImg = new Image();
voidKanjiImg.src = "/assets/vfx/void_kanji.png";   // Base: Kanji
// Helper to check if image is safe to draw
const isImageReady = (img: HTMLImageElement) => img.complete && img.naturalWidth > 0;

// [OPTIMIZATION] Shared Scratch Canvas for Soft Masking
const scratchCanvas = document.createElement('canvas');
scratchCanvas.width = 512;
scratchCanvas.height = 512;
const scratchCtx = scratchCanvas.getContext('2d', { alpha: true });

/**
 * Helper: Draw Softened Galaxy to Main Context
 * Renders the galaxy texture to scratch canvas, applies radial fade, then draws to main ctx.
 */
const drawSoftGalaxy = (
    targetCtx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    x: number,
    y: number,
    size: number,
    rotation: number,
    alpha: number
) => {
    if (!scratchCtx) return;

    // 1. Clear Scratch
    scratchCtx.globalCompositeOperation = 'source-over';
    scratchCtx.clearRect(0, 0, 512, 512);

    // 2. Draw Image Centered
    scratchCtx.save();
    scratchCtx.translate(256, 256);
    scratchCtx.rotate(rotation);
    // Draw slightly larger to fill mask
    scratchCtx.drawImage(img, -256, -256, 512, 512);
    scratchCtx.restore();

    // 3. Apply Soft Mask (Destination-In) to Feather Edges
    scratchCtx.globalCompositeOperation = 'destination-in';
    const grad = scratchCtx.createRadialGradient(256, 256, 128, 256, 256, 190); // Reduced radius!
    grad.addColorStop(0, 'rgba(0,0,0,1)');   // Opaque Core
    grad.addColorStop(1, 'rgba(0,0,0,0)');   // Transparent Edge
    scratchCtx.fillStyle = grad;
    scratchCtx.fillRect(0, 0, 512, 512);

    // 4. Draw to Main Layer (Screen Mode for Glow)
    targetCtx.save();
    targetCtx.globalCompositeOperation = 'screen';
    targetCtx.globalAlpha = alpha;
    targetCtx.translate(x, y);
    targetCtx.drawImage(scratchCanvas, -size / 2, -size / 2, size, size);
    targetCtx.restore();
};

/**
 * 绘制虚空裂隙 (S3 Base - Cosmic Ink Style V2)
 * Designed Flow:
 * 1. CHARGE: Ink strokes gather + Kanji appears.
 * 2. BURST: Dimensional Tear (mage_s3_tear_v2) slashes open with Screen blend.
 * 3. LOOP: Cosmic Ink Galaxy (mage_s3_galaxy_v2) spins with deep gold/purple hues.
 * 4. END: Implosion into singularity.
 */
/**
 * 绘制虚空裂隙 (S3 - 3D Volumetric Redesign)
 * Concept: "Tear in Reality" -> "Gravity Well" -> "Implosion"
 * Tech: Procedural Particles, Isometric Projection, Multi-layer Composite
 */
// [ASSET] Mage S3 Void Rift (Texture Based + Shader Tech)
const s3GalaxyImg = new Image();
s3GalaxyImg.src = "/assets/vfx/mage_s3_void_galaxy.png";
const s3EnergyTileImg = new Image(); // Tiling Texture for 3D Flow
s3EnergyTileImg.src = "/assets/vfx/mage_s3_void_energy_tile.png";

/**
 * 绘制虚空裂隙 (S3 - Spherical Texture Sliding Shader)
 * Technique: "Spherical UV Scrolling Illusion"
 * Instead of rotating a flat image, we:
 * 1. Create a Circular Clip (The Sphere)
 * 2. Scroll a Tiling Texture BEHIND the clip (X/Y Movement)
 * 3. Apply a Radial Gradient Overlay (Shadows) to simulate 3D depth
 */
export const renderVoidRift = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    // Assets check
    const useAssets = s3GalaxyImg.complete &&
        s3EnergyTileImg.complete && s3EnergyTileImg.naturalWidth > 0;

    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    const maxDur = p.maxDuration || 300;
    const curDur = p.duration || 0;
    const progress = 1 - (curDur / maxDur); // 0 -> 1(start)
    const radius = p.radius || 180;

    // Animation Curves
    let mainScale = 1.0;
    if (progress < 0.1) {
        // Pop In
        const t = progress / 0.1;
        mainScale = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    } else if (progress > 0.9) {
        // Implosion
        const t = (progress - 0.9) / 0.1;
        mainScale = 1 - t;
    }

    const visualSize = radius * 2.5 * mainScale;

    // --- LAYER 1: Ground Galaxy (Planar) ---
    if (useAssets) {
        ctx.save();
        ctx.scale(1, 0.55); // Isometric Perspective

        // 1.1 Main Disc
        ctx.save();
        ctx.rotate(time * 0.005);
        ctx.globalAlpha = 0.8 * mainScale;
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(s3GalaxyImg, -visualSize / 2, -visualSize / 2, visualSize, visualSize);
        ctx.restore();

        // 1.2 Dark Void Pool Base
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.arc(0, 0, visualSize * 0.35, 0, Math.PI * 2);
        ctx.fillStyle = '#000';
        ctx.fill();
        ctx.restore();
    } else {
        // Fallback Frame 
        ctx.save();
        ctx.scale(1, 0.55);
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.fillStyle = '#1e1b4b'; // Dark indigo
        ctx.fill();
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
    }

    // --- LAYER 2: The "3D" Void Sphere (Spherical Texture Sliding) ---
    // If assets are ready, we draw the shader ball. 
    // If only partial assets, we might skip or fallback.
    if (s3EnergyTileImg.complete && s3EnergyTileImg.naturalWidth > 0) {
        ctx.save();
        // Float Animation
        const floatY = -60 + Math.sin(time * 0.05) * 10;
        ctx.translate(0, floatY);

        // The sphere size
        const sphereRadius = visualSize * 0.3;

        // 2.1 The Clipping Mask (The Sphere Shape)
        ctx.beginPath();
        ctx.arc(0, 0, sphereRadius, 0, Math.PI * 2);
        ctx.clip(); // <--- CRITICAL: Everything drawn after this is inside the sphere

        // 2.2 Background (Black Hole Core)
        ctx.fillStyle = '#000';
        ctx.fillRect(-sphereRadius, -sphereRadius, sphereRadius * 2, sphereRadius * 2);

        // 2.3 The Flowing Energy (Texture Sliding)
        const texSize = sphereRadius * 4;

        // Scroll Math (The "Rolling" Effect)
        // Diagonal scrolling simulates complex rotation
        const scrollX = -(time * 1.5) % (texSize / 2);
        const scrollY = -(time * 0.8) % (texSize / 2);

        ctx.globalAlpha = 0.9;
        ctx.globalCompositeOperation = 'lighter';

        ctx.save();
        ctx.translate(scrollX, scrollY);
        // Draw 4 tiles to cover movement
        ctx.drawImage(s3EnergyTileImg, -texSize / 2, -texSize / 2, texSize, texSize);
        ctx.drawImage(s3EnergyTileImg, texSize / 2, -texSize / 2, texSize, texSize);
        ctx.drawImage(s3EnergyTileImg, -texSize / 2, texSize / 2, texSize, texSize);
        ctx.drawImage(s3EnergyTileImg, texSize / 2, texSize / 2, texSize, texSize);
        ctx.restore();

        // 2.4 Spherical Shading Overlay (The "3D" Look)
        // Radial Gradient: Transparent center -> Black edges
        const sphereGrad = ctx.createRadialGradient(0, 0, sphereRadius * 0.4, 0, 0, sphereRadius);
        sphereGrad.addColorStop(0, 'rgba(0, 0, 0, 0)'); // Center clear
        sphereGrad.addColorStop(0.6, 'rgba(0, 0, 0, 0.5)'); // Mid shadow
        sphereGrad.addColorStop(1, 'rgba(0, 0, 0, 1)'); // Edge black match

        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = sphereGrad;
        ctx.fill();

        // 2.5 Rim Light (Edge Glow)
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = '#d8b4fe';
        ctx.lineWidth = 3;
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#a855f7';
        ctx.stroke();

        ctx.restore(); // End Sphere Clip

        // 2.6 External Glow (Outside Clip)
        ctx.save();
        ctx.translate(0, floatY);
        const glowRad = ctx.createRadialGradient(0, 0, sphereRadius, 0, 0, sphereRadius * 1.5);
        glowRad.addColorStop(0, 'rgba(168, 85, 247, 0.6)');
        glowRad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glowRad;
        ctx.globalCompositeOperation = 'screen';
        ctx.beginPath();
        ctx.arc(0, 0, sphereRadius * 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    // --- LAYER 3: Volumetric Particles (Rising) ---
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const pCount = 10;
    for (let i = 0; i < pCount; i++) {
        const seed = i * 41.5;
        const tp = (time * 0.01 + seed) % 1; // 0 -> 1

        const ang = tp * Math.PI * 4 + seed;
        const rP = radius * (1 - tp) * 0.8;
        const hP = -tp * 150;

        const x = Math.cos(ang) * rP;
        const y = (Math.sin(ang) * rP * 0.55) + hP;

        const size = (1 - tp) * 4;
        ctx.fillStyle = '#d8b4fe';
        ctx.globalAlpha = Math.sin(tp * Math.PI);

        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
    }

    // Impact Frame Flash
    if (progress > 0.15 && progress < 0.2) {
        ctx.fillStyle = `rgba(168, 85, 247, ${0.2})`;
        ctx.globalCompositeOperation = 'overlay';
        ctx.fillRect(-radius * 2, -radius * 2, radius * 4, radius * 4);
    }

    ctx.restore();
    ctx.restore();
};

// [DEPRECATED] Old Procedural Renderer
const renderVoidRift_OLD = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    const maxDur = p.maxDuration || 300;
    const curDur = p.duration || 0;
    const progress = 1 - (curDur / maxDur); // 0 -> 1
    const radius = p.radius || 180;
    const isCollapse = progress > 0.9;

    // Scale Logic
    let baseScale = 1.0;
    if (progress < 0.1) {
        // Opening Phase: Vertical Tear -> Horizontal Opening
        const t = progress / 0.1;
        baseScale = t; // simple linear entry
    } else if (isCollapse) {
        // Collapse Phase
        const t = (progress - 0.9) / 0.1;
        baseScale = 1 - t;
    }

    const visualRadius = radius * 1.2 * baseScale;
    const isoRatio = 0.6; // Isometric squash

    // --- LAYER 1: Ground Void Stain (The Event Horizon) ---
    // Deepest black/purple pool on the floor
    ctx.save();
    ctx.scale(1, isoRatio);

    const poolGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, visualRadius);
    poolGrad.addColorStop(0, 'rgba(0, 0, 0, 0.95)'); // Core black
    poolGrad.addColorStop(0.6, 'rgba(28, 0, 50, 0.8)'); // Deep Purple
    poolGrad.addColorStop(0.9, 'rgba(76, 29, 149, 0.3)'); // Outer Violet
    poolGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.globalCompositeOperation = 'source-over'; // Paint over background
    ctx.fillStyle = poolGrad;
    ctx.beginPath();
    ctx.arc(0, 0, visualRadius, 0, Math.PI * 2);
    ctx.fill();

    // 1.1 Rim Glow (Lighter)
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(139, 92, 246, ${0.5 * baseScale})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, visualRadius * 0.95, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore(); // End Ground

    // --- LAYER 2: The Dimensional Tear (Vertical Core) ---
    // A vertical "Wound" in the air, stabilizing into an Orb
    ctx.save();
    const tearHeight = 220 * baseScale;

    if (progress < 0.15) {
        // Initial Tear Animation (Line -> Oval)
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = '#fff';
        ctx.shadowColor = '#d8b4fe';
        ctx.shadowBlur = 20;

        const openWidth = (progress / 0.15) * 40;
        ctx.beginPath();
        ctx.ellipse(0, -tearHeight * 0.4, openWidth, tearHeight * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
    } else {
        // Stable Singularity Orb (Hovering)
        const hoverY = -80 + Math.sin(time * 0.05) * 10;

        ctx.translate(0, hoverY);

        // Orb Core (Black)
        ctx.globalCompositeOperation = 'source-over';
        const orbGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, 40);
        orbGrad.addColorStop(0, '#000');
        orbGrad.addColorStop(0.8, '#2e1065');
        orbGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = orbGrad;
        ctx.beginPath();
        ctx.arc(0, 0, 40, 0, Math.PI * 2);
        ctx.fill();

        // Accretion Disk (Swirling Rings around Orb)
        ctx.globalCompositeOperation = 'lighter';
        ctx.scale(1, 0.4); // Flat disk

        for (let i = 0; i < 3; i++) {
            const rot = time * 0.1 + (i * Math.PI * 2 / 3);
            ctx.rotate(rot);
            ctx.beginPath();
            ctx.arc(0, 0, 60 + Math.sin(time * 0.2 + i) * 10, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(192, 132, 252, ${0.6})`;
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.rotate(-rot); // reset
        }
    }
    ctx.restore();

    // --- LAYER 3: Volumetric Rising Particles (Void Energy) ---
    // Rising from ground pool upwards
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Procedural Particle System inside renderer
    const particleCount = 15;
    for (let i = 0; i < particleCount; i++) {
        const seed = i * 13.37;
        // Cycle 0..1
        const tP = (time * 0.01 * (1 + (seed % 2)) + seed) % 1;

        // Spawn positions (Cylinder)
        const pAng = seed * 10;
        const pRad = (seed % radius) * 0.8;

        const px = Math.cos(pAng) * pRad;
        const pz = Math.sin(pAng) * pRad;

        // Movement: Spiraling Up
        const riseHeight = 300;
        const currH = -tP * riseHeight;
        const currRad = pRad * (1 - tP * 0.5); // Narrowing at top
        const currAng = pAng + tP * Math.PI * 4; // Spin

        // Iso Projection
        const isoX = Math.cos(currAng) * currRad;
        const isoY = (Math.sin(currAng) * currRad * isoRatio) + currH;

        const size = (1 - tP) * 4 + 1;
        const alpha = Math.sin(tP * Math.PI) * 0.8;

        ctx.fillStyle = (i % 3 === 0) ? '#fef08a' : '#a855f7'; // Yellow/Purple mix
        ctx.globalAlpha = alpha;

        ctx.beginPath();
        ctx.arc(isoX, isoY, size, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();

    // --- LAYER 4: "Starfall" Debris (Large Chunks) ---
    // Occasional large debris rising slow
    if (!isCollapse) {
        ctx.save();
        ctx.fillStyle = '#000';
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 1;
        const chunkCount = 5;
        for (let i = 0; i < chunkCount; i++) {
            const seed = i * 99.9;
            const tC = (time * 0.005 + seed) % 1;
            const h = -tC * 150;
            const rC = radius * 0.5;
            const ang = seed + time * 0.02;

            const dx = Math.cos(ang) * rC;
            const dy = Math.sin(ang) * rC * isoRatio + h;

            ctx.translate(dx, dy);
            ctx.rotate(time * 0.1 + seed);

            ctx.globalAlpha = Math.min(1, tC * 4); // fade in
            ctx.fillRect(-6, -6, 12, 12);
            ctx.strokeRect(-6, -6, 12, 12);

            ctx.resetTransform();
            ctx.translate(p.pos.x, p.pos.y);
        }
        ctx.restore();
    }

    ctx.restore();
};
export const drawVoidRift = renderVoidRift;

// ============================================================
// 虚空灵剑 (S3 Evolution A)
// ============================================================

export const renderVoidSpiritSword = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    const angle = Math.atan2(p.velocity.y, p.velocity.x);
    ctx.rotate(angle);
    const length = 60;
    const width = 12;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const trailGrad = ctx.createLinearGradient(0, 0, -length * 1.5, 0);
    trailGrad.addColorStop(0, 'rgba(168, 85, 247, 0.8)');
    trailGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = trailGrad;
    ctx.beginPath();
    ctx.moveTo(0, width / 2);
    ctx.lineTo(-length * 1.5, 0);
    ctx.lineTo(0, -width / 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(length, 0);
    ctx.lineTo(0, width);
    ctx.lineTo(-20, 0);
    ctx.lineTo(0, -width);
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#d97706';
    ctx.beginPath();
    ctx.moveTo(length, 0);
    ctx.lineTo(0, width);
    ctx.lineTo(-10, 0);
    ctx.lineTo(0, -width);
    ctx.closePath();
    ctx.stroke();
    const pulse = Math.abs(Math.sin(time * 0.2));
    ctx.fillStyle = `rgba(255, 255, 255, ${pulse})`;
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
};

// ============================================================
// 次元跃迁斩 (S3 Evolution - Dimension Slash)
// ============================================================

export const renderMageDimensionSlash = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    ctx.rotate(p.rotation || 0);

    const progress = 1 - ((p.duration || 0) / (p.maxDuration || 15));
    const width = p.radius * 2;
    const height = 40 * (1 - progress);

    ctx.globalAlpha = 1 - progress;
    ctx.globalCompositeOperation = 'lighter';

    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.ellipse(0, 0, width / 2, height / 4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 20;
    ctx.shadowColor = '#a855f7';
    ctx.fillStyle = '#a855f7';
    ctx.beginPath();
    ctx.ellipse(0, 0, width / 2, height / 2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#581c87';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-width / 2, 0);
    ctx.bezierCurveTo(-width * 0.2, -height, width * 0.2, -height, width / 2, 0);
    ctx.stroke();

    ctx.restore();
};
export const drawMageDimensionSlash = renderMageDimensionSlash;
