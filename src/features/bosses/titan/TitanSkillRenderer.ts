/**
 * Toxic Effect Renderer - 毒系特效渲染模块
 * 
 * 职责: 渲染生化导弹、毒液炸弹等毒系特效
 * 
 * 架构: Feature-Slice Design
 * 从 renderSystem.ts 迁移
 */

import { Entity } from '@/types';

// ============================================================
// 生化导弹
// ============================================================

/**
 * 绘制生化导弹效果
 * DNA双螺旋拖尾 + 等离子头
 */
export const renderBioMissile = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    const angle = Math.atan2(p.velocity.y, p.velocity.x);
    ctx.rotate(angle);

    // Optimized "Neon Tadpole" Renderer
    // Single path instad of multiple arc calls
    const t = time * 0.2;
    const pulse = 1 + Math.sin(t * 2) * 0.2;

    // 1. HEAD (Glowing Orb)
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#39ff14'; // Neon Green Glow
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, 6 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0; // Reset expensive shadow

    // 2. TAIL (Sine Wave Trail - Single Path)
    // Much faster than drawing individual particles
    const trailLen = 40;

    ctx.globalCompositeOperation = 'lighter';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';

    // Core Tail (Bright)
    ctx.strokeStyle = '#39ff14';
    ctx.beginPath();
    ctx.moveTo(0, 0);

    for (let i = 0; i < trailLen; i += 2) {
        const x = -i;
        // Wiggle effect
        const y = Math.sin(t * 1.5 - i * 0.2) * (i * 0.15);
        ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Outer Glow / Secondary Tail (Fading)
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(57, 255, 20, 0.3)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let i = 0; i < trailLen; i += 4) {
        const x = -i;
        const y = Math.sin(t * 1.5 - i * 0.2) * (i * 0.15);
        ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.restore();
};

// 向后兼容导出
export const drawBioMissile = renderBioMissile;

// ============================================================
// 毒液炸弹
// ============================================================

/**
 * 绘制毒液炸弹效果
 * 不稳定有效载荷 + 滴落黏液
 */
export const renderVenomBomb = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    const angle = Math.atan2(p.velocity.y, p.velocity.x);
    ctx.rotate(angle);

    const t = time * 0.3;
    const pulse = 1 + Math.sin(t * 5) * 0.2;

    // 1. 核心（不稳定有效载荷）
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#a3e635'; // 青柠黄

    // 冒泡液体核心
    ctx.fillStyle = '#facc15'; // 毒黄
    ctx.beginPath();
    // 波动圆形
    for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + t;
        const r = 12 + Math.sin(a * 3 + t) * 3;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();

    // 2. 尾随黏液（滴落）
    const trailLen = 10;
    for (let i = 0; i < trailLen; i++) {
        const offset = -(i * 6) - 15;
        const size = (1 - i / trailLen) * 8;
        const wobble = Math.sin(t * 10 + i) * 3;

        ctx.fillStyle = `rgba(163, 230, 53, ${0.8 - i / trailLen})`; // 青柠
        ctx.beginPath();
        ctx.arc(offset, wobble, size, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.shadowBlur = 0;
    ctx.restore();
};

// 向后兼容导出
// 向后兼容导出
export const drawVenomBomb = renderVenomBomb;

// ============================================================
// [MIGRATED] Volumetric Spore
// ============================================================
export const drawVolumetricSpore = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, time: number) => {
    // 3D Spherical Illusion with Gradient
    const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    grad.addColorStop(0, '#a3e635'); // Lite Green
    grad.addColorStop(0.5, '#4d7c0f'); // Dark Green
    grad.addColorStop(1, '#1a2e05'); // Almost Black

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    // Pulsing Veins
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
        const angle = (i / 5) * Math.PI * 2 + time * 0.05;
        const vr = r * (0.6 + Math.sin(time * 0.1 + i) * 0.1);
        const vx = x + Math.cos(angle) * vr;
        const vy = y + Math.sin(angle) * vr;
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

// ============================================================
// [MIGRATED] Shockwave
// ============================================================
export const drawShockwave = (ctx: CanvasRenderingContext2D, p: Entity) => {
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
// ============================================================
// [NEW] Titan Smash Wave - High Fidelity AOE
// ============================================================
export const renderTitanSmashWave = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
) => {
    const maxDur = p.maxDuration || 40;
    const progress = 1 - (p.duration! / maxDur);
    const easedProgress = Math.pow(progress, 0.4); // Fast expansion
    const r = p.radius * easedProgress;
    const alpha = 1 - Math.pow(progress, 2);

    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    ctx.scale(1, 0.5); // 2.5D Perspective

    // 1. OUTER ENERGY RING (Chromatic Aberration)
    ctx.globalCompositeOperation = 'screen';

    const colors = ['#22c55e', '#a3e635', '#ffffff'];
    const offsets = [4, 0, -4];

    colors.forEach((col, i) => {
        ctx.strokeStyle = col;
        ctx.lineWidth = 15 * (1 - progress);
        ctx.globalAlpha = alpha * 0.6;

        ctx.beginPath();
        // Jagged Circle (Energy vibe)
        const segments = 24;
        for (let j = 0; j <= segments; j++) {
            const angle = (j / segments) * Math.PI * 2;
            const noise = Math.sin(angle * 8 + time * 0.1) * 5;
            const dr = r + offsets[i] + noise;
            const x = Math.cos(angle) * dr;
            const y = Math.sin(angle) * dr;
            if (j === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();
    });

    // 2. INTERNAL GLOW (Ring only, hollow center)
    const grad = ctx.createRadialGradient(0, 0, r * 0.7, 0, 0, r);
    grad.addColorStop(0, 'transparent');
    grad.addColorStop(0.8, `rgba(163, 230, 53, ${alpha * 0.3})`);
    grad.addColorStop(1, 'transparent');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // 3. EXPLOSIVE RADIATING CRACKS
    if (progress < 0.3) {
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2;
        ctx.globalAlpha = alpha * 0.8;
        for (let k = 0; k < 8; k++) {
            const angle = (k / 8) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(angle) * r * 1.2, Math.sin(angle) * r * 1.2);
            ctx.stroke();
        }
    }

    ctx.restore();
};

export const drawTitanSmashWave = renderTitanSmashWave;
