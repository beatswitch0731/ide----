/**
 * Screen Effects
 * 屏幕特效（水墨领域、破碎效果等）
 */

import { Entity } from '../../../types';

/**
 * Draw ink domain effect (时停领域)
 * 绘制墨流领域效果
 */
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

/**
 * Draw screen shatter effect
 * 绘制屏幕破碎效果
 */
export const drawScreenShatter = (ctx: CanvasRenderingContext2D, width: number, height: number, progress: number) => {
    if (progress <= 0) return;

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    const flashAlpha = Math.max(0, (progress - 0.8) * 5.0);
    if (flashAlpha > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${flashAlpha})`;
        ctx.fillRect(0, 0, width, height);
    }

    // Shatter lines
    ctx.strokeStyle = `rgba(255, 255, 255, ${progress * 0.7})`;
    ctx.lineWidth = 2;

    const centerX = width / 2;
    const centerY = height / 2;
    const lineCount = 12;

    for (let i = 0; i < lineCount; i++) {
        const angle = (i / lineCount) * Math.PI * 2;
        const len = Math.min(width, height) * 0.6 * progress;
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.lineTo(centerX + Math.cos(angle) * len, centerY + Math.sin(angle) * len);
        ctx.stroke();
    }

    ctx.restore();
};

/**
 * Draw death line effect
 * 绘制死线效果
 */
export const drawDeathLine = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    if (!(entity as any).deathLine) return;

    ctx.save();
    ctx.translate(entity.pos.x, entity.pos.y);

    const pulse = Math.sin(time * 0.01) * 0.3 + 0.7;

    // Outer glow
    ctx.strokeStyle = `rgba(239, 68, 68, ${pulse * 0.5})`;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, entity.radius + 10, 0, Math.PI * 2);
    ctx.stroke();

    // Inner line
    ctx.strokeStyle = `rgba(255, 255, 255, ${pulse})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, entity.radius + 5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
};

/**
 * Draw void presence effect
 * 绘制虚空存在效果
 */
export const drawVoidPresence = (ctx: CanvasRenderingContext2D, player: Entity, time: number) => {
    ctx.save();
    ctx.translate(player.pos.x, player.pos.y);

    const pulse = Math.sin(time * 0.005) * 0.3 + 0.5;

    // Dark aura
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 60);
    grad.addColorStop(0, `rgba(30, 27, 75, ${pulse * 0.3})`);
    grad.addColorStop(1, 'rgba(30, 27, 75, 0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 60, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
};

/**
 * Draw void dash trail
 * 绘制虚空冲刺轨迹
 */
export const drawVoidDash = (ctx: CanvasRenderingContext2D, player: Entity, time: number) => {
    if (!player.dashTimer || player.dashTimer <= 0) return;

    ctx.save();
    ctx.translate(player.pos.x, player.pos.y);

    const alpha = player.dashTimer / (player.maxDashTimer || 10);

    // Trail effect
    ctx.strokeStyle = `rgba(139, 92, 246, ${alpha * 0.5})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-(player.dashDir?.x || 0) * 3, -(player.dashDir?.y || 0) * 3);
    ctx.stroke();

    ctx.restore();
};
