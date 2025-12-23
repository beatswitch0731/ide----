/**
 * Slash Effect Renderer - 斩击特效渲染模块
 * 
 * 职责: 渲染虚空斩、墨斩等斩击特效
 * 
 * 架构: Feature-Slice Design
 * 从 renderSystem.ts 迁移
 */

import { Entity } from '../../../types';

// ============================================================
// 虚空斩
// ============================================================

/**
 * 绘制虚空斩效果
 * 紫色拖尾 + 白色主斩
 */
export const renderVoidSlash = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    const maxDur = 15; // 与 combatSystem 同步
    const progress = 1 - (p.duration! / maxDur);
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    ctx.rotate(p.rotation || 0);

    const w = p.radius * (1 + progress);

    // 简化拖尾
    ctx.fillStyle = 'rgba(124, 58, 237, 0.3)';
    for (let i = 0; i < 3; i++) {
        const offset = -i * 10 * progress;
        const spread = ((i * 17) % 20 - 10) * progress;
        ctx.fillRect(-20 + offset, spread - 2, 40, 4);
    }

    // 主斩 - 用明亮描边替代 shadowBlur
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

// 向后兼容导出
export const drawVoidSlash = renderVoidSlash;
