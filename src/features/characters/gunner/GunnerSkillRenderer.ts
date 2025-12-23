/**
 * Gunner Skill Renderer - 枪手技能特效渲染模块
 * 
 * 职责: 渲染枪手角色的技能特效（高午决斗、子弹、枪口火焰等）
 * 
 * 架构: Feature-Slice Design
 * 归属: characters/gunner/ (枪手专属)
 */

import { Entity } from '../../../../types';

// ============================================================
// 子弹渲染
// ============================================================

/**
 * 绘制精细子弹
 * 包含弹壳、弹头、高光
 */
export const renderDetailedBullet = (
    ctx: CanvasRenderingContext2D,
    p: Entity
): void => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    const angle = Math.atan2(p.velocity.y, p.velocity.x);
    ctx.rotate(angle);

    const casingColor = '#facc15';
    const rimColor = '#854d0e';
    const warheadColor = '#cbd5e1';
    const highlight = 'rgba(255,255,255,0.7)';
    const glowColor = p.color;

    ctx.shadowBlur = 10;
    ctx.shadowColor = glowColor;
    ctx.fillStyle = casingColor;
    ctx.fillRect(-6, -3, 8, 6);
    ctx.fillStyle = rimColor;
    ctx.fillRect(-8, -3, 2, 6);
    ctx.fillStyle = warheadColor;
    ctx.beginPath();
    ctx.moveTo(2, -3);
    ctx.lineTo(6, -2);
    ctx.lineTo(8, 0);
    ctx.lineTo(6, 2);
    ctx.lineTo(2, 3);
    ctx.fill();
    ctx.fillStyle = highlight;
    ctx.fillRect(-6, -1, 10, 1);
    ctx.shadowBlur = 0;
    ctx.restore();
};

// 向后兼容导出
export const drawDetailedBullet = renderDetailedBullet;

// ============================================================
// 枪口火焰
// ============================================================

/**
 * 绘制枪口火焰
 * 五角星状闪光
 */
export const renderMuzzleFlash = (
    ctx: CanvasRenderingContext2D,
    p: Entity
): void => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    const size = p.radius;

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#facc15';
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ef4444';
    ctx.globalAlpha = 0.6;
    const spikes = 5;
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
        const a = (i / (spikes * 2)) * Math.PI * 2;
        const r = (i % 2 === 0) ? size : size * 0.5;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.fill();
    ctx.restore();
};

// 向后兼容导出
export const drawMuzzleFlash = renderMuzzleFlash;

// ============================================================
// 高午决斗 - 目标锁定
// ============================================================

/**
 * 绘制高午决斗目标锁定
 * 红色十字准心
 */
export const renderHighNoonTarget = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y - p.radius - 20);
    const scale = 1.0 + Math.sin(time * 0.2) * 0.2;
    ctx.scale(scale, scale);

    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#ef4444';
    ctx.shadowBlur = 10;

    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-4, -2);
    ctx.lineTo(-4, 2);
    ctx.moveTo(4, -2);
    ctx.lineTo(4, 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(0, -5);
    ctx.moveTo(0, 5);
    ctx.lineTo(0, 15);
    ctx.moveTo(-15, 0);
    ctx.lineTo(-5, 0);
    ctx.moveTo(5, 0);
    ctx.lineTo(15, 0);
    ctx.stroke();

    ctx.restore();
};

// 向后兼容导出
export const drawHighNoonTarget = renderHighNoonTarget;

// ============================================================
// 高午决斗 - 命中效果
// ============================================================

/**
 * 绘制高午决斗命中效果
 * 金色爆炸 + 裂纹
 */
export const renderHighNoonImpact = (
    ctx: CanvasRenderingContext2D,
    p: Entity
): void => {
    const maxDur = 10;
    const progress = 1 - (p.duration! / maxDur);

    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    ctx.fillStyle = '#facc15';
    ctx.globalAlpha = Math.max(0, 1 - progress * 1.5);
    ctx.beginPath();
    ctx.arc(0, 0, 60 * progress, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = Math.max(0, 1 - progress);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    const cracks = 8;
    for (let i = 0; i < cracks; i++) {
        const angle = (i / cracks) * Math.PI * 2;
        const dist = 30 + progress * 20;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(
            Math.cos(angle) * dist * 0.5 + (Math.random() - 0.5) * 10,
            Math.sin(angle) * dist * 0.5 + (Math.random() - 0.5) * 10
        );
        ctx.lineTo(Math.cos(angle) * dist, Math.sin(angle) * dist);
        ctx.stroke();
    }

    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 4 * (1 - progress);
    ctx.beginPath();
    ctx.arc(0, 0, 40 + progress * 40, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
};

// 向后兼容导出
export const drawHighNoonImpact = renderHighNoonImpact;

// ============================================================
// TNT 炸弹桶
// ============================================================

/**
 * 绘制 TNT 炸弹桶
 * 旋转木桶 + 闪烁引信
 */
export const renderTNTBarrel = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    const distTraveled = Math.hypot(p.velocity.x, p.velocity.y) * time;
    ctx.rotate(distTraveled * 0.05);

    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-16, 0);
    ctx.lineTo(16, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(0, 16);
    ctx.stroke();

    ctx.translate(0, -16);
    ctx.fillStyle = Math.random() > 0.5 ? '#ef4444' : '#facc15';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
};

// 向后兼容导出
export const drawTNTBarrel = renderTNTBarrel;

// ============================================================
// 电击冲击波 (特斯拉系)
// ============================================================

/**
 * 绘制电击冲击波
 * 蓝色电弧扩散
 */
export const renderElectroBlast = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    const maxDur = 25;
    const progress = 1 - (p.duration! / maxDur);
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    const r = Math.min(250, p.radius + (progress * 80));

    ctx.lineWidth = 4 * (1 - progress);
    ctx.strokeStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2 * (1 - progress);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2);
    ctx.stroke();

    if (progress < 0.3) {
        ctx.fillStyle = '#bae6fd';
        ctx.globalAlpha = 0.8 * (1 - progress * 3);
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 2;
    ctx.globalAlpha = 1.0 - progress;
    const arcs = 6;
    for (let i = 0; i < arcs; i++) {
        const angle = (i / arcs) * Math.PI * 2 + time * 0.5;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        const midX = Math.cos(angle) * r * 0.5 + (Math.random() - 0.5) * 10;
        const midY = Math.sin(angle) * r * 0.5 + (Math.random() - 0.5) * 10;
        const endX = Math.cos(angle) * r;
        const endY = Math.sin(angle) * r;
        ctx.lineTo(midX, midY);
        ctx.lineTo(endX, endY);
        ctx.stroke();
    }
    ctx.restore();
};

// 向后兼容导出
export const drawElectroBlast = renderElectroBlast;

// ============================================================
// 特斯拉引爆
// ============================================================

/**
 * 绘制特斯拉引爆效果
 * 紫色大爆炸 + 金色电火花
 */
export const renderTeslaDetonation = (
    ctx: CanvasRenderingContext2D,
    p: Entity
): void => {
    const maxDur = 30;
    const progress = 1 - (p.duration! / maxDur);
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    const r = Math.min(300, p.radius + (progress * 150));

    ctx.globalAlpha = 1 - progress;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 10 * (1 - progress);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 3;
    const sparks = 12;
    for (let i = 0; i < sparks; i++) {
        const angle = (i / sparks) * Math.PI * 2 + Math.random();
        const dist = r * 0.8;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(angle) * dist, Math.sin(angle) * dist);
        ctx.stroke();
    }
    ctx.restore();
};

// 向后兼容导出
export const drawTeslaDetonation = renderTeslaDetonation;

// ============================================================
// 电索套圈
// ============================================================

/**
 * 绘制电索套圈
 * 旋转十字电光
 */
export const renderElectroLasso = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    const t = time;
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    ctx.fillStyle = '#0ea5e9';
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#0ea5e9';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(t * 0.5);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-4, -15, 8, 30);
    ctx.fillRect(-15, -4, 30, 8);
    ctx.restore();
};

// 向后兼容导出
export const drawElectroLasso = renderElectroLasso;
