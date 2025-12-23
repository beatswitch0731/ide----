/**
 * Toxic Effect Renderer - 毒系特效渲染模块
 * 
 * 职责: 渲染生化导弹、毒液炸弹等毒系特效
 * 
 * 架构: Feature-Slice Design
 * 从 renderSystem.ts 迁移
 */

import { Entity } from '../../../../types';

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

    const t = time * 0.2;
    // 1. 核心（等离子头）
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#39ff14'; // 霓虹绿
    const pulse = 1 + Math.sin(t * 2) * 0.2;

    // 内层白热
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, 0, 8 * pulse, 4 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    // 外层霓虹光晕
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = '#39ff14';
    ctx.beginPath();
    ctx.ellipse(-2, 0, 12 * pulse, 8 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. DNA双螺旋拖尾（程序化生成）
    const trailLen = 15;
    for (let i = 0; i < trailLen; i++) {
        const offset = -(i * 4) - 10; // 在头部后方的距离
        const phaseA = t + i * 0.5;
        const phaseB = t + i * 0.5 + Math.PI; // 180度相位偏移

        // 螺旋A
        const yA = Math.sin(phaseA) * 6 * (1 - i / trailLen); // 逐渐变细
        ctx.fillStyle = `rgba(57, 255, 20, ${1 - i / trailLen})`;
        ctx.beginPath();
        ctx.arc(offset, yA, 2, 0, Math.PI * 2);
        ctx.fill();

        // 螺旋B
        const yB = Math.sin(phaseB) * 6 * (1 - i / trailLen);
        ctx.fillStyle = `rgba(204, 255, 0, ${1 - i / trailLen})`; // 青柠变种
        ctx.beginPath();
        ctx.arc(offset, yB, 2, 0, Math.PI * 2);
        ctx.fill();

        // 连接器（DNA阶梯）- 偶尔
        if (i % 2 === 0) {
            ctx.strokeStyle = `rgba(255, 255, 255, ${0.2 * (1 - i / trailLen)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(offset, yA);
            ctx.lineTo(offset, yB);
            ctx.stroke();
        }
    }

    ctx.shadowBlur = 0;
    ctx.globalCompositeOperation = 'source-over';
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
export const drawVenomBomb = renderVenomBomb;
