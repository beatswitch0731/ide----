/**
 * Vehicle Renderer - 载具渲染模块
 * 
 * 职责: 渲染船只和其他载具
 * 
 * 架构: Feature-Slice Design
 * 从 renderSystem.ts 迁移
 */

import { Entity } from '../../../types';

// 辅助函数：绘制矩形
const r = (ctx: CanvasRenderingContext2D, c: string, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
};

// ============================================================
// 船只渲染
// ============================================================

/**
 * 绘制船只精灵
 * @param entity.isSpecial - 是否为异界渡船
 */
export const renderBoatSprite = (
    ctx: CanvasRenderingContext2D,
    entity: Entity,
    time: number
): void => {
    ctx.save();
    const rotation = entity.rotation || 0;
    ctx.rotate(rotation);

    if (entity.isSpecial) {
        // 异界渡船视觉效果
        const pulse = Math.sin(time * 0.1) * 5 + 10;
        ctx.shadowBlur = pulse;
        ctx.shadowColor = '#3b82f6';

        // 船身 (深红色)
        r(ctx, '#450a0a', -28, -12, 56, 24);
        r(ctx, '#7f1d1d', -28, -22, 56, 10);

        // 金色边框
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-28, -24, 56, 2);
        ctx.fillRect(-28, 12, 56, 2);

        // 桅杆
        r(ctx, '#e2e8f0', -5, -50, 10, 35);
        r(ctx, '#1e293b', 0, -50, 2, 35);

        // 船头三角形
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(28, -12);
        ctx.lineTo(45, 0);
        ctx.lineTo(28, 12);
        ctx.fill();

        // 传送门光点
        ctx.fillStyle = '#3b82f6';
        ctx.beginPath();
        ctx.arc(32, -5, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(32, 5, 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;
    } else {
        // 标准船只
        r(ctx, '#3f2c22', -25, -10, 50, 20);  // 船身深色
        r(ctx, '#8b4513', -25, -20, 50, 10);  // 船身主色
        r(ctx, '#fff', -5, -45, 10, 30);       // 白帆
        r(ctx, '#5d4037', 0, -45, 2, 30);      // 桅杆

        // 船头三角形
        ctx.fillStyle = '#8b4513';
        ctx.beginPath();
        ctx.moveTo(25, -10);
        ctx.lineTo(35, 0);
        ctx.lineTo(25, 10);
        ctx.fill();
    }

    ctx.restore();
};
