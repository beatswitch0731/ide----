/**
 * Projectiles Renderer - 投射物渲染模块
 * 
 * 职责: 渲染各类投射物（子弹、箭矢、法术弹等）
 */

import { Entity } from '@/types';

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

// ============================================================
// [MIGRATED] GENERIC PROJECTILES & EFFECTS
// ============================================================

export const renderSlash = (ctx: CanvasRenderingContext2D, p: Entity, isProjectile: boolean = false) => {
    const maxDur = p.maxDuration || 15;
    const isBlood = p.color === '#ef4444';
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    ctx.rotate(p.rotation || 0);
    if (isProjectile) {
        const r = p.radius || 60;
        const arcLength = Math.PI / 3;
        const steps = 30;
        ctx.fillStyle = isBlood ? '#fca5a5' : '#fff';
        for (let i = 0; i < steps; i++) {
            const angle = -arcLength / 2 + (i / steps) * arcLength;
            const x = Math.cos(angle) * r;
            const y = Math.sin(angle) * r;
            ctx.fillRect(x, y, 4, 6);
        }
        ctx.fillStyle = isBlood ? '#7f1d1d' : '#000';
        for (let j = 0; j < 3; j++) {
            const layerR = r - (j * 5 + 5);
            for (let i = 0; i < steps; i++) {
                if (Math.random() > 0.8) continue;
                const angle = -arcLength / 2 + (i / steps) * arcLength;
                const x = Math.cos(angle) * layerR;
                const y = Math.sin(angle) * layerR;
                const size = 4 + Math.random() * 4;
                ctx.fillRect(x - size / 2, y - size / 2, size, size);
            }
        }
        if (Math.random() > 0.3) {
            const angle = -arcLength / 2 + Math.random() * arcLength;
            const dist = r - Math.random() * 30;
            const size = 2 + Math.random() * 3;
            ctx.fillStyle = isBlood ? '#ef4444' : (Math.random() > 0.6 ? '#000' : 'rgba(0,0,0,0.5)');
            ctx.fillRect(Math.cos(angle) * dist - 10 - Math.random() * 40, Math.sin(angle) * dist, size, size);
        }
    } else {
        if (p.alpha) ctx.globalAlpha = p.alpha;
        const progress = 1 - (p.duration! / maxDur);
        const swingProgress = 1 - Math.pow(1 - progress, 3);
        const totalArc = Math.PI / 2;
        const startAngle = -totalArc / 2;
        const endAngle = totalArc / 2;
        const currentEndAngle = startAngle + (endAngle - startAngle) * swingProgress;
        const r = p.radius;
        const drawKatana = (angle: number, alpha: number, type: 'SHADOW' | 'NORMAL' | 'GHOST') => {
            ctx.save();
            ctx.rotate(angle);
            ctx.globalAlpha = alpha;
            const handleOffset = 10;
            const hiltLen = 20;
            const guardPos = handleOffset + hiltLen;
            const bladeLen = r - guardPos - 15;
            if (type === 'SHADOW') {
                ctx.fillStyle = isBlood ? 'rgba(50, 0, 0, 0.8)' : 'rgba(0, 0, 0, 0.8)';
                ctx.fillRect(guardPos + 2, -2, bladeLen, 6);
                ctx.fillRect(handleOffset, -3, hiltLen, 6);
            } else if (type === 'GHOST') {
                const grad = ctx.createLinearGradient(guardPos, 0, guardPos + bladeLen, 0);
                if (isBlood) {
                    grad.addColorStop(0, 'rgba(239, 68, 68, 0)');
                    grad.addColorStop(0.1, 'rgba(239, 68, 68, 0.3)');
                    grad.addColorStop(0.5, 'rgba(255, 200, 200, 0.1)');
                    grad.addColorStop(1, 'rgba(239, 68, 68, 0)');
                } else {
                    grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
                    grad.addColorStop(0.1, 'rgba(186, 230, 253, 0.3)');
                    grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.1)');
                    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
                }
                ctx.fillStyle = grad;
                ctx.globalCompositeOperation = 'lighter';
                ctx.beginPath();
                ctx.moveTo(guardPos + 5, -2);
                ctx.lineTo(guardPos + bladeLen, -4);
                ctx.lineTo(guardPos + bladeLen + 15, 0);
                ctx.lineTo(guardPos + bladeLen, 4);
                ctx.lineTo(guardPos + 5, 2);
                ctx.fill();
            } else {
                ctx.fillStyle = '#e2e8f0';
                ctx.fillRect(handleOffset, -3, hiltLen, 6);
                ctx.fillStyle = '#0f172a';
                for (let k = 0; k < 4; k++) {
                    const hx = handleOffset + 2 + k * 5;
                    ctx.beginPath();
                    ctx.moveTo(hx, -3);
                    ctx.lineTo(hx + 2, 3);
                    ctx.lineTo(hx + 3, 3);
                    ctx.lineTo(hx + 1, -3);
                    ctx.fill();
                    ctx.beginPath();
                    ctx.moveTo(hx, 3);
                    ctx.lineTo(hx + 2, -3);
                    ctx.lineTo(hx + 3, -3);
                    ctx.lineTo(hx + 1, 3);
                    ctx.fill();
                }
                ctx.fillStyle = '#f59e0b';
                ctx.fillRect(handleOffset - 2, -3, 2, 6);
                ctx.fillStyle = '#d97706';
                ctx.beginPath();
                ctx.ellipse(guardPos, 0, 3, 8, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#fcd34d';
                ctx.beginPath();
                ctx.ellipse(guardPos, 0, 1.5, 6, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#b45309';
                ctx.fillRect(guardPos + 1, -2, 4, 4);
                const grad = ctx.createLinearGradient(0, -5, 0, 5);
                if (isBlood) {
                    grad.addColorStop(0, '#7f1d1d');
                    grad.addColorStop(0.5, '#ef4444');
                    grad.addColorStop(1, '#7f1d1d');
                } else {
                    grad.addColorStop(0, '#94a3b8');
                    grad.addColorStop(0.3, '#cbd5e1');
                    grad.addColorStop(0.5, '#f8fafc');
                    grad.addColorStop(0.6, '#e2e8f0');
                    grad.addColorStop(1, '#ffffff');
                }
                ctx.fillStyle = grad;
                const bStart = guardPos + 5;
                ctx.beginPath();
                ctx.moveTo(bStart, -2);
                ctx.lineTo(bStart + bladeLen, -1);
                ctx.lineTo(bStart + bladeLen + 8, 0);
                ctx.lineTo(bStart + bladeLen, 3);
                ctx.lineTo(bStart, 3);
                ctx.fill();
                ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
                for (let k = 0; k < bladeLen; k += 3) {
                    const wave = (k % 6 === 0) ? 1 : 0;
                    ctx.fillRect(bStart + k, 1 + wave, 2, 1);
                }
                const glintPos = (swingProgress * 2) % 1.5;
                if (glintPos < 1.0) {
                    const glintX = bStart + bladeLen * glintPos;
                    ctx.save();
                    ctx.beginPath();
                    ctx.rect(bStart, -3, bladeLen, 8);
                    ctx.clip();
                    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
                    ctx.lineWidth = 3;
                    ctx.shadowBlur = 5;
                    ctx.shadowColor = 'white';
                    ctx.beginPath();
                    ctx.moveTo(glintX, -5);
                    ctx.lineTo(glintX - 15, 5);
                    ctx.stroke();
                    ctx.restore();
                }
                if (swingProgress < 0.8) {
                    ctx.fillStyle = 'rgba(255,255,255,0.6)';
                    ctx.fillRect(bStart + 10, -12, bladeLen * 0.6, 1);
                    ctx.fillRect(bStart + 20, 10, bladeLen * 0.4, 1);
                }
            }
            ctx.restore();
        };
        for (let i = 1; i <= 5; i++) {
            const lag = i * 0.05;
            const shadowAngle = currentEndAngle - lag;
            if (shadowAngle < startAngle) continue;
            const shadowAlpha = (1 - swingProgress) * 0.3 * (1 - i / 6);
            drawKatana(shadowAngle, shadowAlpha, 'SHADOW');
        }
        if (swingProgress > 0.1 && swingProgress < 0.95) {
            for (let i = 1; i <= 3; i++) {
                const ghostAngle = currentEndAngle - (i * 0.06);
                if (ghostAngle > startAngle) {
                    drawKatana(ghostAngle, 0.4 - (i * 0.1), 'GHOST');
                }
            }
        }
        const steps = 120;
        const stepSize = (currentEndAngle - startAngle) / steps;
        for (let i = 0; i < steps; i++) {
            const angle = startAngle + i * stepSize;
            if (angle > currentEndAngle) continue;
            const globalPos = i / steps;
            const distFromTip = Math.abs(currentEndAngle - angle);
            let baseColor;
            if (isBlood) {
                if (distFromTip < 0.15) baseColor = '#fff';
                else if (distFromTip < 0.35) baseColor = '#ef4444';
                else baseColor = '#450a0a';
            } else {
                if (distFromTip < 0.15) {
                    baseColor = '#ffffff';
                } else if (distFromTip < 0.35) {
                    baseColor = Math.random() > 0.3 ? '#e2e8f0' : '#bae6fd';
                } else {
                    baseColor = '#000000';
                }
            }
            let thickness = Math.sin(globalPos * Math.PI) * 50;
            if (thickness < 2) thickness = 2;
            if (Math.random() > 0.92) continue;
            const cx = Math.cos(angle) * r;
            const cy = Math.sin(angle) * r;
            const px = Math.cos(angle + Math.PI / 2);
            const py = Math.sin(angle + Math.PI / 2);
            const bleedWidth = thickness + 20;
            ctx.fillStyle = baseColor;
            ctx.globalAlpha = p.alpha ?? 0.7;
            for (let j = 0; j < 6; j++) {
                const offset = (Math.random() - 0.5) * bleedWidth;
                const size = Math.random() * 4 + 1;
                const jitterX = (Math.random() - 0.5) * 4;
                const jitterY = (Math.random() - 0.5) * 4;
                ctx.fillRect(cx + px * offset + jitterX, cy + py * offset + jitterY, size, size);
            }
            if (distFromTip < 0.3) ctx.fillStyle = isBlood ? '#fca5a5' : '#ffffff';
            else ctx.fillStyle = baseColor;
            ctx.globalAlpha = 1.0;
            for (let j = 0; j < 3; j++) {
                const offset = (Math.random() - 0.5) * thickness;
                ctx.fillRect(cx + px * offset, cy + py * offset, 2, 2);
            }
            if (Math.random() > 0.9) {
                const sprayDist = bleedWidth * 0.8 + Math.random() * 20;
                const sprayOffset = (Math.random() > 0.5 ? 1 : -1) * sprayDist;
                ctx.fillStyle = isBlood ? '#7f1d1d' : '#000000';
                ctx.globalAlpha = 0.6;
                ctx.fillRect(cx + px * sprayOffset, cy + py * sprayOffset, 2, 2);
            }
        }
        let mainSwordAlpha = 1.0;
        if (swingProgress > 0.4) {
            mainSwordAlpha = Math.max(0, 1.0 - Math.pow((swingProgress - 0.4) * 1.6, 2));
        }
        drawKatana(currentEndAngle, mainSwordAlpha, 'NORMAL');
        if (swingProgress > 0.1 && swingProgress < 0.8) {
            const speedFactor = Math.sin(swingProgress * Math.PI);
            const shakeCount = Math.floor(speedFactor * 12) + 3;
            for (let k = 0; k < shakeCount; k++) {
                const distAlongBlade = 20 + Math.random() * (r - 20);
                const particleX = Math.cos(currentEndAngle) * distAlongBlade;
                const particleY = Math.sin(currentEndAngle) * distAlongBlade;
                const tangent = currentEndAngle + Math.PI / 2;
                const jitterAmt = (Math.random() - 0.5) * 40 * speedFactor;
                const lagAmt = -Math.random() * 30 * speedFactor;
                const px = particleX + Math.cos(tangent) * jitterAmt + Math.cos(currentEndAngle) * lagAmt;
                const py = particleY + Math.sin(tangent) * jitterAmt + Math.sin(currentEndAngle) * lagAmt;
                const size = Math.random() * 3 + 1;
                let pColor = Math.random() > 0.6 ? '#000000' : '#ffffff';
                if (isBlood) pColor = Math.random() > 0.6 ? '#7f1d1d' : '#ef4444';
                ctx.fillStyle = pColor;
                ctx.globalAlpha = Math.random() * 0.8 + 0.2;
                ctx.fillRect(px, py, size, size);
            }
        }
        if (swingProgress < 0.9) {
            const tipAngle = currentEndAngle;
            const tipX = Math.cos(tipAngle) * r;
            const tipY = Math.sin(tipAngle) * r;
            ctx.fillStyle = isBlood ? '#450a0a' : '#000';
            for (let k = 0; k < 4; k++) {
                if (Math.random() > 0.4) {
                    const scatterD = Math.random() * 60;
                    const scatterA = tipAngle + (Math.random() - 0.5) * 0.8;
                    const sx = tipX + Math.cos(scatterA) * scatterD;
                    const sy = tipY + Math.sin(scatterA) * scatterD;
                    const s = Math.random() * 4 + 1;
                    ctx.fillRect(sx, sy, s, s);
                }
            }
            if (swingProgress > 0.1 && swingProgress < 0.6) {
                ctx.fillStyle = isBlood ? '#fca5a5' : '#fff';
                const sx = Math.cos(tipAngle) * (r * 0.8);
                const sy = Math.sin(tipAngle) * (r * 0.8);
                ctx.fillRect(sx + (Math.random() - 0.5) * 20, sy + (Math.random() - 0.5) * 20, 2, 2);
            }
        }
    }
    ctx.restore();
};

export const renderBloodRitual = (ctx: CanvasRenderingContext2D, p: Entity) => {
    const maxDur = 40;
    const progress = 1 - (p.duration! / maxDur);
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    ctx.globalAlpha = 1 - progress;
    ctx.fillStyle = '#ef4444';
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 3;
    const r = progress * 100;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 10; i++) {
        const yOff = -progress * 80 - Math.random() * 20;
        const xOff = (Math.random() - 0.5) * 60;
        ctx.fillRect(xOff, yOff, 4, 4);
    }
    ctx.restore();
};

export const renderSimpleDragon = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    const angle = Math.atan2(p.velocity.y, p.velocity.x);
    ctx.rotate(angle);
    ctx.fillStyle = '#10b981';
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#10b981';
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-10, -15);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-10, 15);
    ctx.fill();
    ctx.fillStyle = 'rgba(16, 185, 129, 0.5)';
    ctx.beginPath();
    ctx.arc(-15, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(5, -5, 2, 0, Math.PI * 2);
    ctx.arc(5, 5, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
};

export const renderLeaf = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    const rotation = (p.rotation || 0) + time * 0.05 + (p.id ? parseFloat(p.id.substring(2)) || 0 : 0);
    ctx.rotate(rotation);
    ctx.fillStyle = p.color || '#22c55e';
    ctx.beginPath();
    ctx.ellipse(0, 0, p.radius, p.radius * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
};

export const renderImpactBurst = (ctx: CanvasRenderingContext2D, p: Entity) => {
    const maxDur = p.maxDuration || 20;
    const progress = 1 - (p.duration! / maxDur);
    const r = p.radius + progress * 20;
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 2 * (1 - progress);
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r, 0);
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
};

export const renderDebris = (ctx: CanvasRenderingContext2D, p: Entity) => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    ctx.rotate(p.rotation || 0);
    ctx.fillStyle = p.color;
    ctx.globalAlpha = p.alpha ?? 1;
    ctx.fillRect(-p.radius, -p.radius, p.radius * 2, p.radius * 2);
    ctx.restore();
};

// Aliases for compatibility
export const drawSlash = renderSlash;
export const drawBloodRitual = renderBloodRitual;
export const drawDragon = renderSimpleDragon;
export const drawLeaf = renderLeaf;
export const drawImpactBurst = renderImpactBurst;
export const drawDebris = renderDebris;
