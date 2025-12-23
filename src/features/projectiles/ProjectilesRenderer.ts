/**
 * Projectiles Renderer - 投射物渲染模块
 * 
 * 职责: 渲染各类投射物（子弹、箭矢、法术弹等）
 */

/**
 * 渲染子弹
 */
export const renderBullet = (
    ctx: CanvasRenderingContext2D,
    pos: { x: number; y: number },
    angle: number,
    color: string = '#fcd34d'
): void => {
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(angle);

    // 子弹外壳
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;

    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // 尾焰
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(-6, 0, 4, 2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.restore();
};

/**
 * 渲染法术弹
 */
export const renderMagicProjectile = (
    ctx: CanvasRenderingContext2D,
    pos: { x: number; y: number },
    time: number,
    color: string = '#3b82f6',
    size: number = 12
): void => {
    ctx.save();
    ctx.translate(pos.x, pos.y);

    const t = time * 0.01;
    const pulse = 1 + Math.sin(t) * 0.2;

    // 外圈光环
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.shadowColor = color;
    ctx.shadowBlur = 15;

    ctx.beginPath();
    ctx.arc(0, 0, size * pulse, 0, Math.PI * 2);
    ctx.stroke();

    // 内核
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.restore();
};

/**
 * 渲染电击弹
 */
export const renderElectroBlast = (
    ctx: CanvasRenderingContext2D,
    pos: { x: number; y: number },
    time: number,
    size: number = 20
): void => {
    ctx.save();
    ctx.translate(pos.x, pos.y);

    const t = time * 0.02;

    // 电弧核心
    ctx.fillStyle = '#22d3ee';
    ctx.shadowColor = '#06b6d4';
    ctx.shadowBlur = 25;

    ctx.beginPath();
    ctx.arc(0, 0, size * 0.5, 0, Math.PI * 2);
    ctx.fill();

    // 电弧射线
    ctx.strokeStyle = '#a5f3fc';
    ctx.lineWidth = 2;

    for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2 + t;
        const len = size * (0.8 + Math.sin(t * 3 + i) * 0.3);

        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(angle) * len, Math.sin(angle) * len);
        ctx.stroke();
    }

    ctx.shadowBlur = 0;
    ctx.restore();
};

/**
 * 渲染龙卷风投射物
 */
export const renderTornado = (
    ctx: CanvasRenderingContext2D,
    pos: { x: number; y: number },
    time: number,
    height: number = 80
): void => {
    ctx.save();
    ctx.translate(pos.x, pos.y);

    const t = time * 0.003;
    const layers = 8;

    for (let i = 0; i < layers; i++) {
        const yOffset = (i / layers) * height - height * 0.8;
        const radius = 10 + (i / layers) * 30;
        const rotation = t * 5 + i * 0.5;
        const alpha = 0.3 + (i / layers) * 0.4;

        ctx.strokeStyle = `rgba(148, 163, 184, ${alpha})`;
        ctx.lineWidth = 3;

        ctx.beginPath();
        ctx.ellipse(
            Math.sin(rotation) * 5,
            yOffset,
            radius,
            radius * 0.3,
            rotation * 0.2,
            0,
            Math.PI * 2
        );
        ctx.stroke();
    }

    ctx.restore();
};

/**
 * 渲染雷击 (Lightning Strike) - High Fidelity "Abyssal Thunder"
 * Features:
 * 1. Warning Phase: Rotating electric ring + gathering charge.
 * 2. Strike Phase: Compound Lightning (Inner White + Outer Gold/Cyan).
 * 3. Impact: Expanding shockwave + Debris.
 */
// [OPTIMIZED] Cached Lightning Path (Pseudo-random based on time/pos to avoid jitter)
const getPseudoRandom = (seed: number) => {
    return Math.sin(seed) * 10000 - Math.floor(Math.sin(seed) * 10000);
};

export const renderLightningStrike = (
    ctx: CanvasRenderingContext2D,
    pos: { x: number; y: number },
    time: number,
    duration: number,
    color: string = '#facc15'
): void => {
    ctx.save();
    ctx.translate(pos.x, pos.y);

    const isWarning = duration > 20;

    // --- PHASE 1: WARNING (Overhead Icon - Vector Only) ---
    if (isWarning) {
        // [FIX] NO TEXT RENDERING - Pure Vector to prevent font/emoji lag
        const bob = Math.sin(time * 0.2) * 5;

        ctx.save();
        ctx.translate(0, -60 + bob);

        // Draw Lightning Bolt Shape (Simple Triangle Arrow)
        ctx.fillStyle = '#facc15';
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 8;

        ctx.beginPath();
        ctx.moveTo(0, -15);   // Top point
        ctx.lineTo(-8, 0);    // Left mid
        ctx.lineTo(-2, 0);    // Inner left
        ctx.lineTo(-5, 15);   // Bottom left tip
        ctx.lineTo(8, -2);    // Right mid
        ctx.lineTo(2, -2);    // Inner right
        ctx.closePath();
        ctx.fill();

        ctx.restore();

        // Simple ground spot (Circle)
        ctx.save();
        ctx.scale(1, 0.5);
        ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
        ctx.beginPath();
        ctx.arc(0, 0, 35, 0, Math.PI * 2);
        ctx.fill();

        // Collapse ring (Timing indicator)
        const progress = (80 - duration) / 60; // 0 to 1
        const r = 60 * (1 - progress);
        if (r > 0) {
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.restore();
    }
    // --- PHASE 2: STRIKE (Optimized) ---
    else {
        // [OPTIMIZED] Reduced complexity to prevent lag
        const alpha = Math.max(0, duration / 20);

        // Single Main Bolt (No inner/outer loop duplication to save draw calls)
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Optimization: Combined Glow + Core
        ctx.shadowColor = color;
        ctx.shadowBlur = 15; // Reduced from 20
        ctx.strokeStyle = '#fff'; // White core
        ctx.lineWidth = 4;

        ctx.beginPath();
        ctx.moveTo(0, -600); // Shorter height (was 800)

        // Simplified ZigZag (Fewer segments)
        // [Optimization] Use deterministic random based on position to prevent frame-jitter re-calc lag? 
        // Actually, just loop less. 600px / 50px = 12 steps.
        let currX = 0;
        for (let y = -600; y <= 0; y += 50) {
            currX += (Math.random() - 0.5) * 60; // Wider zigzag
            ctx.lineTo(currX, y);
        }
        ctx.stroke();

        // Impact Flash (Simple Radial)
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = color;
        ctx.globalAlpha = alpha * 0.8;
        ctx.beginPath();
        ctx.arc(0, 0, 60, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
};

/**
 * 渲染蘑菇孢子 (Mushroom Spore) - 2.5D Visual
 */
export const renderMushroomSpore = (
    ctx: CanvasRenderingContext2D,
    pos: { x: number; y: number },
    time: number,
    radius: number = 8
): void => {
    ctx.save();
    ctx.translate(pos.x, pos.y);

    // Rotate
    ctx.rotate(time * 0.005); // time is usually ms

    // Main Spore Body
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    grad.addColorStop(0, '#d9f99d'); // Light lime
    grad.addColorStop(0.6, '#84cc16'); // Lime
    grad.addColorStop(1, '#3f6212'); // Dark green border

    ctx.fillStyle = grad;
    ctx.beginPath();
    // Star/Spiky shape
    const spikes = 6;
    for (let i = 0; i < spikes * 2; i++) {
        const angle = (i / (spikes * 2)) * Math.PI * 2;
        const dist = i % 2 === 0 ? radius : radius * 0.6;
        const x = Math.cos(angle) * dist;
        const y = Math.sin(angle) * dist;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();

    // Toxic Trail Particles (Simple static visual for now)
    if (Math.sin(time * 0.1) > 0) {
        ctx.fillStyle = 'rgba(163, 230, 53, 0.5)';
        ctx.beginPath();
        ctx.arc(-radius, 0, radius * 0.4, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
};
