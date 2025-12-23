/**
 * Decor Renderer - 装饰物渲染模块
 * 
 * 职责: 渲染环境装饰物（废墟石柱、腐化之心等）
 * 
 * 架构: Feature-Slice Design
 * 从 renderSystem.ts 迁移
 */

import { Entity, BossTriggerState } from '../../../types';

// ============================================================
// 石柱废墟
// ============================================================

/**
 * 绘制废墟石柱
 */
export const renderRuinPillar = (
    ctx: CanvasRenderingContext2D,
    pos: { x: number; y: number },
    scale: number = 1.0
): void => {
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.scale(scale, scale);

    // 阴影
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 5, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 柱身 (破损)
    ctx.fillStyle = '#57534e'; // Stone 600
    ctx.fillRect(-10, -35, 20, 35);

    // 侧面阴影
    ctx.fillStyle = '#44403c'; // 深色侧面
    ctx.fillRect(5, -35, 5, 35);

    // 裂纹
    ctx.strokeStyle = '#292524';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-5, -30);
    ctx.lineTo(0, -25);
    ctx.lineTo(-2, -20);
    ctx.stroke();

    // 顶部霜/苔藓
    ctx.fillStyle = '#e5e7eb'; // 霜白
    ctx.beginPath();
    ctx.moveTo(-10, -35);
    ctx.lineTo(10, -35);
    ctx.lineTo(10, -30);
    ctx.lineTo(5, -25);
    ctx.lineTo(0, -30);
    ctx.lineTo(-5, -28);
    ctx.lineTo(-10, -30);
    ctx.fill();

    ctx.restore();
};

// ============================================================
// 腐化之心
// ============================================================

/**
 * 绘制腐化之心 (BOSS 触发器)
 */
export const renderCorruptedHeart = (
    ctx: CanvasRenderingContext2D,
    t: Entity,
    time: number
): void => {
    ctx.save();
    ctx.translate(t.pos.x, t.pos.y);

    // 增强版：放大基础比例 (2x) + 心跳动画
    const baseScale = 2.0;
    const scale = (t.scale || 1.0) * baseScale * (1 + Math.sin(time * 0.005) * 0.15);
    ctx.scale(scale, scale);

    // 增强版：多层光晕效果
    // Layer 1: 外层光环 (大，柔和)
    ctx.shadowBlur = 50 + Math.sin(time * 0.008) * 20;
    ctx.shadowColor = '#ef4444';

    // 绘制外层光环
    const ringPulse = 1 + Math.sin(time * 0.01) * 0.2;
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.3)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -8, 35 * ringPulse, 0, Math.PI * 2);
    ctx.stroke();

    // Layer 2: 内层光环 (更亮)
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -8, 25 * ringPulse, 0, Math.PI * 2);
    ctx.stroke();

    // 心形主体 (深红色)
    ctx.shadowBlur = 30 + Math.sin(time * 0.01) * 15;
    ctx.shadowColor = '#dc2626';
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.bezierCurveTo(15, 10, 25, -15, 0, -25);
    ctx.bezierCurveTo(-25, -15, -15, 10, 0, 10);
    ctx.fill();

    // 脉动内光 (呼吸发光)
    const pulse = Math.abs(Math.sin(time * 0.005));
    ctx.fillStyle = `rgba(239, 68, 68, ${pulse * 0.6})`;
    ctx.fill();

    // 增强版：核心亮点
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#fca5a5';
    ctx.fillStyle = `rgba(252, 165, 165, ${0.3 + pulse * 0.4})`;
    ctx.beginPath();
    ctx.arc(0, -8, 8, 0, Math.PI * 2);
    ctx.fill();

    // 血管/裂纹
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.quadraticCurveTo(5, -10, 10, -5);
    ctx.moveTo(0, -15);
    ctx.quadraticCurveTo(-5, -5, -8, 0);
    ctx.stroke();

    // 危急状态视觉效果 (激活/扰动时)
    if (t.bossTriggerState && t.bossTriggerState !== BossTriggerState.IDLE) {
        // 增强警告效果
        ctx.shadowBlur = 25;
        ctx.shadowColor = '#facc15';
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 10);
        ctx.bezierCurveTo(15, 10, 25, -15, 0, -25);
        ctx.bezierCurveTo(-25, -15, -15, 10, 0, 10);
        ctx.stroke();

        // 抖动效果
        if (Math.random() > 0.7) {
            const jx = (Math.random() - 0.5) * 8;
            const jy = (Math.random() - 0.5) * 8;
            ctx.translate(jx, jy);
        }
    }

    ctx.restore();
};
