/**
 * Projectile Effect Renderer - 投射物特效渲染模块
 * 
 * 职责: 渲染链闪、流星等投射物特效
 * 
 * 架构: Feature-Slice Design
 * 从 renderSystem.ts 迁移
 */

import { Entity } from '../../../../types';

// ============================================================
// 链闪
// ============================================================

/**
 * 绘制链闪效果 (符咒风暴进化)
 * 锯齿闪电 + 火花
 */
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

    // 基于持续时间的淡出
    const alpha = Math.min(1, (p.duration || 8) / 8);

    // 绘制锯齿闪电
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

    // 外层光晕 (紫色)
    ctx.strokeStyle = `rgba(167, 139, 250, ${alpha * 0.6})`;
    ctx.lineWidth = 8;
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#a78bfa';
    ctx.stroke();

    // 中层 (洋红)
    ctx.strokeStyle = `rgba(232, 121, 249, ${alpha * 0.8})`;
    ctx.lineWidth = 4;
    ctx.stroke();

    // 核心 (白色)
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.lineWidth = 2;
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#fff';
    ctx.stroke();

    // 两端火花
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

// 向后兼容导出
export const drawChainLightning = renderChainLightning;

// ============================================================
// 流星
// ============================================================

/**
 * 绘制流星效果 (天罚进化)
 * 火焰拖尾 + 熔岩核心
 */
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

    // 火焰拖尾
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // 长拖尾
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

    // 内层明亮拖尾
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

    // 流星核心
    ctx.rotate(-angle); // 重置旋转

    // 岩石纹理
    const coreGrad = ctx.createRadialGradient(r * 0.2, -r * 0.2, 0, 0, 0, r);
    coreGrad.addColorStop(0, '#fcd34d'); // 熔岩中心
    coreGrad.addColorStop(0.3, '#dc2626');
    coreGrad.addColorStop(0.7, '#7f1d1d');
    coreGrad.addColorStop(1, '#450a0a');

    ctx.shadowBlur = 30;
    ctx.shadowColor = '#f97316';
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // 裂纹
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

// 向后兼容导出
export const drawFallingMeteor = renderFallingMeteor;

// ============================================================
// 末日冲击波
// ============================================================

/**
 * 绘制末日冲击波效果 (Cataclysm Nova)
 * 色差波纹 + 尘土柱
 */
export const renderCataclysmNova = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    const maxDur = 120;
    const progress = 1 - ((p.duration || 0) / maxDur);
    const r = p.radius + (progress * 300); // 扩展到 300px + 基础半径

    // 1. 扭曲波（通过色差环模拟冲击波）
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.lineWidth = 15;

    // 红色通道
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 0, 0, ${1 - progress})`;
    ctx.stroke();

    // 蓝色通道 (偏移)
    ctx.beginPath();
    ctx.arc(5, 0, r - 5, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(0, 0, 255, ${1 - progress})`;
    ctx.stroke();

    // 绿色通道 (偏移)
    ctx.beginPath();
    ctx.arc(-5, 0, r + 5, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(0, 255, 0, ${1 - progress})`;
    ctx.stroke();
    ctx.restore();

    // 2. 尘土墙（上升柱）
    ctx.save();
    ctx.scale(1, 0.6); // 透视
    const segments = 24;
    const wallHeight = 80 * Math.sin(progress * 3); // 升降动画

    for (let i = 0; i < segments; i++) {
        // 高度随机化以产生锯齿效果
        const h = wallHeight * (0.8 + Math.random() * 0.4);
        const angle = (i / segments) * Math.PI * 2 + (time * 0.01);
        const px = Math.cos(angle) * r;
        const py = Math.sin(angle) * r;

        const alpha = 1 - progress;

        // 底座（尘土）
        ctx.fillStyle = `rgba(87, 83, 78, ${alpha})`;
        ctx.beginPath();
        ctx.ellipse(px, py, 20, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        // 柱子（能量 + 尘土）
        ctx.fillStyle = `rgba(34, 197, 94, ${alpha * 0.5})`; // 绿色调
        ctx.fillRect(px - 10, py - h, 20, h);

        // 顶部（烟雾）
        ctx.fillStyle = `rgba(100, 116, 139, ${alpha})`;
        ctx.beginPath();
        ctx.arc(px, py - h, 15, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();

    ctx.restore();
};

// 向后兼容导出
export const drawCataclysmNova = renderCataclysmNova;

// ============================================================
// 星云力场
// ============================================================

/**
 * 绘制星云力场效果 (法师 S4 进化)
 * 银河地面特效
 */
export const renderNebulaField = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    const r = p.radius || 300;

    // 淡入淡出
    const maxDur = p.maxDuration || 900;
    const curDur = p.duration || 0;
    const alpha = Math.min(1, curDur / 60, (maxDur - curDur) / 60);

    ctx.globalAlpha = Math.max(0, alpha);

    // 1. 基础暗空虚（地面污渍）
    ctx.save();
    ctx.scale(1, 0.5); // 透视
    const baseGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    baseGrad.addColorStop(0, 'rgba(15, 5, 40, 0.8)'); // 暗中心
    baseGrad.addColorStop(0.7, 'rgba(59, 7, 100, 0.4)'); // 紫边
    baseGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = baseGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // 2. 螺旋银河臂
    ctx.globalCompositeOperation = 'lighter';
    ctx.rotate(time * 0.02); // 缓慢旋转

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
            ctx.fillStyle = `rgba(167, 139, 250, ${pointAlpha})`; // 紫罗兰
            ctx.beginPath();
            ctx.arc(x, y, width, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    // 3. 星星（相对于力场静止）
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

// 向后兼容导出
export const drawNebulaField = renderNebulaField;

// ============================================================
// 流星撞击
// ============================================================

/**
 * 绘制流星撞击效果 (天罚进化)
 * 冲击波环 + 闪光
 */
export const renderMeteorImpact = (
    ctx: CanvasRenderingContext2D,
    p: Entity
): void => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    const maxDur = p.maxDuration || 15;
    const progress = 1 - ((p.duration || 0) / maxDur);
    const r = p.radius * (1 + progress * 10); // 快速扩展
    const alpha = 1 - progress;

    ctx.globalAlpha = alpha;
    ctx.globalCompositeOperation = 'lighter';

    // 冲击波环
    ctx.strokeStyle = `rgba(239, 68, 68, ${alpha})`;
    ctx.lineWidth = 8 * (1 - progress);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // 内层火环
    ctx.strokeStyle = `rgba(251, 191, 36, ${alpha * 0.8})`;
    ctx.lineWidth = 4 * (1 - progress);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.6, 0, Math.PI * 2);
    ctx.stroke();

    // 闪光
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

// 向后兼容导出
export const drawMeteorImpact = renderMeteorImpact;
