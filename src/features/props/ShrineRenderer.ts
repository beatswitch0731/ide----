/**
 * Shrine Renderer - 神龛渲染模块
 * 
 * 职责: 渲染各类神龛（传说、血祭、治愈、冷却等）
 * 
 * 架构: Feature-Slice Design
 * 从 renderSystem.ts 迁移
 */

import { Entity, ShrineType } from '../../../types';

// ============================================================
// 神龛渲染
// ============================================================

/**
 * 绘制神龛
 * @param s.shrineType - 神龛类型
 * @param s.color - 神龛颜色
 */
export const renderShrine = (
    ctx: CanvasRenderingContext2D,
    s: Entity,
    time: number
): void => {
    ctx.save();
    ctx.translate(s.pos.x, s.pos.y);

    // 发光效果
    const glow = Math.sin(time * 0.1) * 5;
    ctx.shadowBlur = 15 + glow;
    ctx.shadowColor = s.color;

    // 底座
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.ellipse(0, 10, 25, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // 柱子
    ctx.fillStyle = '#334155';
    ctx.fillRect(-10, -30, 20, 40);

    // 悬浮图标
    ctx.fillStyle = s.color;
    const hover = Math.sin(time * 0.05) * 4;
    ctx.translate(0, hover);

    if (s.shrineType === ShrineType.LEGENDARY) {
        // 传说神龛 - 三角星
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(0, -50);
        ctx.lineTo(15, -20);
        ctx.lineTo(-15, -20);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(0, -35, 5, 0, Math.PI * 2);
        ctx.fill();
    } else if (s.shrineType === ShrineType.BLOOD) {
        // 血祭神龛 - 菱形
        ctx.beginPath();
        ctx.moveTo(0, -50);
        ctx.lineTo(10, -40);
        ctx.lineTo(0, -30);
        ctx.lineTo(-10, -40);
        ctx.fill();
    } else if (s.shrineType === ShrineType.HEAL) {
        // 治愈神龛 - 十字
        ctx.fillRect(-4, -50, 8, 20);
        ctx.fillRect(-10, -44, 20, 8);
    } else if (s.shrineType === ShrineType.COOLDOWN) {
        // 冷却神龛 - 菱形
        ctx.beginPath();
        ctx.moveTo(0, -50);
        ctx.lineTo(8, -35);
        ctx.lineTo(0, -20);
        ctx.lineTo(-8, -35);
        ctx.fill();
    } else {
        // 默认神龛 - 圆环
        ctx.beginPath();
        ctx.arc(0, -40, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -40, 12, 0, Math.PI * 2);
        ctx.stroke();
    }

    ctx.restore();
};

// 向后兼容导出
export const drawShrine = renderShrine;
