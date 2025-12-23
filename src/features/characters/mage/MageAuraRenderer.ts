/**
 * Aura Effect Renderer - 光环特效渲染模块
 * 
 * 职责: 渲染灵魂收割光环、混沌屏障等玩家光环
 * 
 * 架构: Feature-Slice Design
 * 从 renderSystem.ts 迁移
 */

import { Entity } from '../../../../types';

// ============================================================
// 灵魂收割光环
// ============================================================

/**
 * 绘制灵魂收割光环 (被动进化)
 * 环绕玩家飞舞的灵魂粒子
 */
export const renderSoulHarvestAura = (
    ctx: CanvasRenderingContext2D,
    player: Entity,
    time: number,
    soulCount: number
): void => {
    if (soulCount <= 0) return;
    ctx.save();
    ctx.translate(player.pos.x, player.pos.y);

    const maxVisibleSouls = Math.min(soulCount, 20); // 限制显示灵魂数
    const orbitRadius = 50 + Math.sin(time * 0.02) * 5;

    ctx.globalCompositeOperation = 'lighter';

    // 绘制环绕灵魂
    for (let i = 0; i < maxVisibleSouls; i++) {
        const angle = (i / maxVisibleSouls) * Math.PI * 2 + time * 0.03;
        const layerOffset = (i % 3) * 0.3; // 多层轨道
        const r = orbitRadius * (0.8 + layerOffset);
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r * 0.6; // 2.5D 压扁

        // 灵魂光点
        const soulGrad = ctx.createRadialGradient(x, y, 0, x, y, 8);
        soulGrad.addColorStop(0, 'rgba(168, 85, 247, 0.9)'); // 紫色核心
        soulGrad.addColorStop(0.5, 'rgba(139, 92, 246, 0.5)');
        soulGrad.addColorStop(1, 'rgba(88, 28, 135, 0)');

        ctx.fillStyle = soulGrad;
        ctx.beginPath();
        ctx.arc(x, y, 8, 0, Math.PI * 2);
        ctx.fill();

        // 拖尾
        ctx.strokeStyle = 'rgba(139, 92, 246, 0.3)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 5, angle - 0.5, angle);
        ctx.stroke();
    }

    // 中心光晕
    const centralGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, 60);
    centralGrad.addColorStop(0, 'rgba(139, 92, 246, 0.1)');
    centralGrad.addColorStop(0.5, 'rgba(88, 28, 135, 0.05)');
    centralGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = centralGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 60, 0, Math.PI * 2);
    ctx.fill();

    // 灵魂计数文字
    if (soulCount >= 10) {
        ctx.fillStyle = '#a855f7';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        const dmgBonus = Math.min(50, Math.floor(soulCount / 10));
        ctx.fillText(`+${dmgBonus}%`, 0, -70);
    }

    ctx.restore();
};

// 向后兼容导出
export const drawSoulHarvestAura = renderSoulHarvestAura;

// ============================================================
// 混沌屏障
// ============================================================

/**
 * 绘制混沌屏障 (被动进化)
 * 六边形保护屏障
 */
export const renderChaosBarrier = (
    ctx: CanvasRenderingContext2D,
    player: Entity,
    time: number,
    active: boolean
): void => {
    if (!active) return;
    ctx.save();
    ctx.translate(player.pos.x, player.pos.y);

    const radius = 45;
    const pulse = 1 + Math.sin(time * 0.15) * 0.1;

    ctx.globalCompositeOperation = 'lighter';

    // 六边形屏障分段
    const segments = 6;
    for (let i = 0; i < segments; i++) {
        const angle = (i / segments) * Math.PI * 2 + time * 0.02;
        const nextAngle = ((i + 1) / segments) * Math.PI * 2 + time * 0.02;

        const x1 = Math.cos(angle) * radius * pulse;
        const y1 = Math.sin(angle) * radius * pulse * 0.6;
        const x2 = Math.cos(nextAngle) * radius * pulse;
        const y2 = Math.sin(nextAngle) * radius * pulse * 0.6;

        // 分段渐变
        const segGrad = ctx.createLinearGradient(x1, y1, x2, y2);
        segGrad.addColorStop(0, 'rgba(236, 72, 153, 0.8)'); // 粉色
        segGrad.addColorStop(0.5, 'rgba(168, 85, 247, 0.9)'); // 紫色
        segGrad.addColorStop(1, 'rgba(59, 130, 246, 0.8)'); // 蓝色

        ctx.strokeStyle = segGrad;
        ctx.lineWidth = 4;
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#a855f7';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
    }

    // 内层微光
    ctx.shadowBlur = 0;
    const shimmerGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 0.8);
    shimmerGrad.addColorStop(0, 'rgba(255, 255, 255, 0.1)');
    shimmerGrad.addColorStop(0.5, 'rgba(168, 85, 247, 0.05)');
    shimmerGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shimmerGrad;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.8, 0, Math.PI * 2);
    ctx.fill();

    // 漂浮符文
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.font = '12px serif';
    ctx.textAlign = 'center';
    const runes = ['☯', '卍', '☆'];
    for (let i = 0; i < 3; i++) {
        const runeAngle = (i / 3) * Math.PI * 2 + time * 0.05;
        const rx = Math.cos(runeAngle) * radius * 0.5;
        const ry = Math.sin(runeAngle) * radius * 0.3 - 5;
        ctx.fillText(runes[i], rx, ry);
    }

    ctx.restore();
};

// 向后兼容导出
export const drawChaosBarrier = renderChaosBarrier;
