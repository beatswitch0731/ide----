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
    if (!s2RepulsionImg.complete || !s2RuneImg.complete) return;
    const maxDur = p.maxDuration || 150;
    const progress = 1 - (p.duration! / maxDur);
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    const size = p.radius * 2.5;
    if (progress < 0.25) {
        const t = progress / 0.25;
        const ease = 1 - Math.pow(1 - t, 3);
        ctx.save();
        ctx.scale(ease, ease);
        ctx.rotate(time * 0.005);
        ctx.globalAlpha = ease;
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(s2RuneImg, -size * 0.4, -size * 0.4, size * 0.8, size * 0.8);
        ctx.restore();
    } else {
        ctx.save();
        const runeScale = 1.0 + Math.sin(time * 0.1) * 0.05;
        ctx.scale(runeScale, runeScale);
        ctx.rotate(time * 0.01);
        ctx.globalAlpha = Math.max(0, 1 - progress);
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(s2RuneImg, -size * 0.4, -size * 0.4, size * 0.8, size * 0.8);
        ctx.restore();
        const burstT = (progress - 0.2) / 0.1;
        const burstEase = burstT < 1 ? (1 - Math.pow(1 - burstT, 4)) : 1;
        const sustainT = (progress - 0.3) / 0.7;
        const sustainScale = burstT >= 1 ? (1 + sustainT * 0.2) : burstEase;
        ctx.save();
        ctx.scale(sustainScale, sustainScale);
        ctx.rotate(time * 0.03 + (1 - progress) * 5);
        const alpha = progress > 0.85 ? (1 - progress) / 0.15 : 1.0;
        ctx.globalAlpha = alpha;
        ctx.globalCompositeOperation = 'multiply';
        ctx.drawImage(s2RepulsionImg, -size / 2, -size / 2, size, size);
        ctx.restore();
        if (progress > 0.2 && progress < 0.5) {
            const waveT = (progress - 0.2) / 0.3;
            ctx.save();
            ctx.beginPath();
            ctx.arc(0, 0, size * 0.3 + waveT * size * 0.5, 0, Math.PI * 2);
            ctx.lineWidth = 10 * (1 - waveT);
            ctx.strokeStyle = `rgba(251, 191, 36, ${1 - waveT})`;
            ctx.stroke();
            ctx.restore();
        }
        if (progress > 0.2 && progress < 0.9) {
            ctx.save();
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 2;
            ctx.shadowBlur = 5;
            ctx.shadowColor = '#f59e0b';
            const count = 4;
            for (let i = 0; i < count; i++) {
                if (Math.random() > 0.5) continue;
                const ang = (i / count) * Math.PI * 2 + time * 0.05;
                const rad = size * 0.45;
                ctx.beginPath();
                ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
                const endX = Math.cos(ang) * (rad + 30);
                const endY = Math.sin(ang) * (rad + 30);
                const midX = (Math.cos(ang) * rad + endX) / 2 + (Math.random() - 0.5) * 20;
                const midY = (Math.sin(ang) * rad + endY) / 2 + (Math.random() - 0.5) * 20;
                ctx.lineTo(midX, midY);
                ctx.lineTo(endX, endY);
                ctx.stroke();
            }
            ctx.restore();
        }
    }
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
export const renderVoidRift = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    // Safety Fallback (Procedural)
    const assetsReady = isImageReady(voidGalaxyImg) && isImageReady(voidRiftTearImg);

    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    const baseSize = p.radius * 3.8; // Larger scale for epic feel
    const maxDur = p.maxDuration || 300;
    const curDur = p.duration || 0;
    const progress = 1 - (curDur / maxDur); // 0 -> 1

    // ----------------------------------------------------------------
    // FALLBACK MODE (If assets missing)
    // ----------------------------------------------------------------
    if (!assetsReady) {
        ctx.beginPath();
        ctx.arc(0, 0, baseSize * 0.5, 0, Math.PI * 2);
        ctx.fillStyle = '#1a0b2e'; // Deep Void
        ctx.fill();
        ctx.strokeStyle = '#a855f7';
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.restore();
        return;
    }

    // ----------------------------------------------------------------
    // PHASE 1: PRE-CAST / CHARGE (0% - 15%)
    // ----------------------------------------------------------------
    if (progress < 0.15) {
        const t = progress / 0.15;
        const ease = 1 - Math.pow(1 - t, 3);

        ctx.scale(ease, ease);
        ctx.globalAlpha = ease;

        // Draw Kanji (Multiply for Ink look)
        if (isImageReady(voidKanjiImg)) {
            ctx.save();
            ctx.globalCompositeOperation = 'normal';
            // Black backing
            ctx.fillStyle = '#000';
            ctx.beginPath();
            ctx.arc(0, 0, baseSize * 0.4, 0, Math.PI * 2);
            ctx.fill();

            ctx.globalCompositeOperation = 'multiply';
            ctx.drawImage(voidKanjiImg, -baseSize * 0.3, -baseSize * 0.3, baseSize * 0.6, baseSize * 0.6);
            ctx.restore();
        }

        // Ink Particles Sucking In
        const gatherCount = 12;
        for (let i = 0; i < gatherCount; i++) {
            const partT = (time * 0.05 + i) % 1;
            const dist = baseSize * 0.8 * (1 - partT);
            const ang = i * (Math.PI * 2 / gatherCount) + time * 0.05;

            ctx.fillStyle = `rgba(168, 85, 247, ${partT})`;
            ctx.beginPath();
            ctx.arc(Math.cos(ang) * dist, Math.sin(ang) * dist, 3 + partT * 3, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    // ----------------------------------------------------------------
    // PHASE 2 & 3: BURST & SUSTAIN (15% - 90%)
    // The "Cosmic Cutout" Effect
    // ----------------------------------------------------------------
    else if (progress < 0.9) {
        // Entry transition (Pop)
        let openT = 1.0;
        if (progress < 0.25) {
            const subT = (progress - 0.15) / 0.1;
            openT = subT < 1 ? (1 - Math.pow(1 - subT, 4)) : 1;
        }

        const pulse = 1 + Math.sin(time * 0.05) * 0.05;
        const scale = openT * pulse;

        ctx.scale(scale, scale);

        // LAYER 1: The Dark Void Core (Blocks background)
        ctx.save();
        const voidGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, baseSize * 0.5);
        voidGrad.addColorStop(0, '#000');
        voidGrad.addColorStop(0.7, '#000');
        voidGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = voidGrad;
        ctx.beginPath();
        ctx.arc(0, 0, baseSize * 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // LAYER 2: The Cosmic Galaxy (Soft Masked)
        // Main Swirl
        drawSoftGalaxy(ctx, voidGalaxyImg, 0, 0, baseSize * 1.2, time * 0.015, 0.95);

        // Counter Swirl (Smaller, Fainter)
        drawSoftGalaxy(ctx, voidGalaxyImg, 0, 0, baseSize * 1.2 * 0.7, time * -0.03, 0.6);

        // LAYER 3: The Dimensional Tear (Initial Burst only)
        if (progress > 0.15 && progress < 0.3) {
            const burstT = (progress - 0.15) / 0.15;
            const burstAlpha = 1 - burstT;
            const burstScale = 1 + burstT * 0.5;

            ctx.save();
            ctx.globalCompositeOperation = 'lighter'; // Additive
            ctx.globalAlpha = burstAlpha;
            ctx.scale(burstScale, burstScale);
            ctx.rotate((Math.random() - 0.5) * 0.2);
            ctx.drawImage(voidRiftTearImg, -baseSize * 0.5, -baseSize * 1.0, baseSize, baseSize * 2);
            ctx.restore();
        }

        // LAYER 4: Event Horizon Particles
        ctx.save();
        ctx.rotate(time * 0.05);
        for (let i = 0; i < 8; i++) {
            const ang = (i / 8) * Math.PI * 2;
            const rad = baseSize * 0.45;
            ctx.fillStyle = '#fbbf24';
            ctx.beginPath();
            ctx.arc(Math.cos(ang) * rad, Math.sin(ang) * rad, 2, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }
    // ----------------------------------------------------------------
    // PHASE 4: IMPLOSION (90% - 100%)
    // ----------------------------------------------------------------
    else {
        const t = (progress - 0.9) / 0.1;
        const scale = 1 - t;

        ctx.scale(scale, scale * 2); // Stretch thin vertically
        ctx.globalAlpha = 1 - t;

        // [FIX] Flash of final energy - SOFT GRADIENT instead of hard arc
        const flashRadius = baseSize * 0.4;
        const flashGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, flashRadius);
        flashGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        flashGrad.addColorStop(0.4, 'rgba(216, 180, 254, 0.5)'); // #d8b4fe
        flashGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

        ctx.globalCompositeOperation = 'screen'; // Use screen for soft glow
        ctx.fillStyle = flashGrad;
        ctx.beginPath();
        // Draw a slightly larger circle to contain the gradient, but fill with gradient
        ctx.arc(0, 0, flashRadius, 0, Math.PI * 2);
        ctx.fill();

        // After-image of the Galaxy (Soft Masked)
        // Ensure it fades out too
        drawSoftGalaxy(ctx, voidGalaxyImg, 0, 0, baseSize * 0.6, 0, 1.0);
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
