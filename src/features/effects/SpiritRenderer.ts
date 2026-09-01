/**
 * Spirit Renderer - 守护灵渲染模块
 * 
 * 职责: 渲染五行守护灵（金、木、水、火、土）
 * 
 * 架构: Feature-Slice Design
 * 从 renderSystem.ts 迁移
 */

import { Entity } from '@/types';
import { renderMageFiveElementsToken } from '../characters/mage/MageUpgradeVfxRenderer';

// ============================================================
// 五行守护灵渲染
// ============================================================

/**
 * 绘制五行守护灵
 * @param phase 0=金, 1=木, 2=水, 3=火, 4=土
 */
export const drawFiveElementsSpirit = (
    ctx: CanvasRenderingContext2D,
    entity: Entity,
    time: number,
    phase: number
): void => {
    // The authored token is a rigid body whose orbit and view are controlled by
    // code. If the optional atlas is unavailable, preserve the complete legacy
    // guardian rather than mixing procedural and authored layers.
    if (renderMageFiveElementsToken(ctx, entity, time, phase)) return;

    ctx.save();

    // 在玩家后方渲染：向上偏移并应用幽灵效果
    const float = Math.sin(time * 0.05) * 5;
    ctx.translate(entity.pos.x, entity.pos.y - 45 + float);

    // 全局幽灵外观
    ctx.globalAlpha = 0.6; // 半透明幻影

    // 稍大于玩家的比例
    ctx.scale(1.2, 1.2);

    switch (phase) {
        case 0: // 金 (Gold - The Armored Warlord)
            drawMetalSpirit(ctx, time);
            break;
        case 1: // 木 (Green - The Forest Goddess)
            drawWoodSpirit(ctx, time);
            break;
        case 2: // 水 (Blue - The Dragon Nymph)
            drawWaterSpirit(ctx, time);
            break;
        case 3: // 火 (Red - The Flame Asura)
            drawFireSpirit(ctx, time);
            break;
        case 4: // 土 (Brown - The Stone Golem)
            drawEarthSpirit(ctx, time);
            break;
    }

    ctx.restore();
};

// ============================================================
// 金行守护灵 - 武将
// ============================================================

const drawMetalSpirit = (ctx: CanvasRenderingContext2D, time: number): void => {
    const t = time * 0.1;

    // 1. 刀刃光环
    ctx.save();
    ctx.rotate(t * 0.5);
    for (let i = 0; i < 6; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.fillStyle = `rgba(253, 224, 71, 0.4)`;
        ctx.beginPath();
        ctx.moveTo(0, -30);
        ctx.lineTo(4, -45);
        ctx.lineTo(0, -55);
        ctx.lineTo(-4, -45);
        ctx.fill();
    }
    ctx.restore();

    // 2. 身体 (铠甲躯干)
    ctx.fillStyle = '#fef08a'; // 淡金色
    ctx.beginPath();
    ctx.moveTo(-10, -15);
    ctx.lineTo(10, -15);
    ctx.lineTo(6, 10);
    ctx.lineTo(-6, 10);
    ctx.fill();

    // 3. 头部 (头盔)
    ctx.fillStyle = '#fbbf24'; // 深金色
    ctx.beginPath();
    ctx.moveTo(0, -25);
    ctx.lineTo(7, -15);
    ctx.lineTo(0, -12);
    ctx.lineTo(-7, -15);
    ctx.fill();

    // 羽翎
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -25);
    ctx.quadraticCurveTo(5, -30, 8, -22);
    ctx.stroke();

    // 4. 飘浮手臂 (分离护手)
    const armFloat = Math.cos(t) * 3;
    const drawGauntlet = (x: number) => {
        ctx.fillStyle = '#ecc94b';
        ctx.fillRect(x - 4, -5 + armFloat, 8, 12);
        ctx.fillStyle = '#fff'; // 能量拳
        ctx.beginPath();
        ctx.arc(x, 7 + armFloat, 4, 0, Math.PI * 2);
        ctx.fill();
    };
    drawGauntlet(-18);
    drawGauntlet(18);
};

// ============================================================
// 木行守护灵 - 森林女神
// ============================================================

const drawWoodSpirit = (ctx: CanvasRenderingContext2D, time: number): void => {
    const t = time * 0.05;
    const sway = Math.sin(t) * 3;

    // 1. 树叶光环
    for (let i = 0; i < 5; i++) {
        const angle = (i / 5) * Math.PI * 2 + t;
        const lx = Math.cos(angle) * 25;
        const ly = Math.sin(angle) * 5; // 扁平轨道
        ctx.fillStyle = '#86efac';
        ctx.beginPath();
        ctx.ellipse(lx, ly, 3, 2, angle, 0, Math.PI * 2);
        ctx.fill();
    }

    // 2. 身体 (连衣裙)
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.bezierCurveTo(-10, -5, -15 + sway, 15, -10, 20);
    ctx.lineTo(10, 20);
    ctx.bezierCurveTo(15 + sway, 15, 10, -5, 0, -15);
    ctx.fill();

    // 3. 头部 (花朵)
    ctx.fillStyle = '#fce7f3'; // 粉色皮肤
    ctx.beginPath();
    ctx.arc(0, -18, 5, 0, Math.PI * 2);
    ctx.fill();

    // 藤蔓发丝
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -23);
    ctx.bezierCurveTo(-10, -18, -10, -5, -5, 0);
    ctx.stroke();

    // 花朵发簪
    ctx.fillStyle = '#ec4899';
    ctx.beginPath();
    ctx.arc(-4, -20, 2, 0, Math.PI * 2);
    ctx.fill();
};

// ============================================================
// 水行守护灵 - 龙女
// ============================================================

const drawWaterSpirit = (ctx: CanvasRenderingContext2D, time: number): void => {
    const t = time * 0.06;
    const wave = Math.sin(t * 2) * 2;

    // 1. 水环 (泡泡)
    ctx.save();
    ctx.scale(1, 0.3);
    ctx.strokeStyle = 'rgba(147, 197, 253, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 40, 25, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 2. 尾巴 (美人鱼) - 曲线
    ctx.fillStyle = '#3b82f6';
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.quadraticCurveTo(-10 - wave, 15, 0, 25); // 尾尖
    ctx.quadraticCurveTo(10 - wave, 15, 6, 0);
    ctx.fill();

    // 鱼鳍
    ctx.fillStyle = '#60a5fa';
    ctx.beginPath();
    ctx.moveTo(0, 25);
    ctx.lineTo(-8, 32);
    ctx.lineTo(8, 32);
    ctx.fill();

    // 3. 躯干 & 头部
    ctx.fillStyle = '#bfdbfe'; // 淡蓝皮肤
    ctx.fillRect(-5, -15, 10, 15);
    ctx.beginPath();
    ctx.arc(0, -18, 5, 0, Math.PI * 2);
    ctx.fill();

    // 4. 飘逸发丝 (水流)
    ctx.fillStyle = 'rgba(37, 99, 235, 0.7)';
    ctx.beginPath();
    ctx.moveTo(0, -23);
    ctx.bezierCurveTo(12, -18, 15 + wave, 0, 10, 10);
    ctx.bezierCurveTo(-15 - wave, 0, -12, -18, 0, -23);
    ctx.fill();
};

// ============================================================
// 火行守护灵 - 阿修罗
// ============================================================

const drawFireSpirit = (ctx: CanvasRenderingContext2D, time: number): void => {
    const t = time * 0.2; // 快速闪烁

    // 1. 核心火焰
    ctx.globalCompositeOperation = 'lighter';
    const flick = (Math.random() - 0.5) * 2;
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(-8, 10);
    ctx.quadraticCurveTo(-12, -10, 0 + flick, -30); // 火焰尖端
    ctx.quadraticCurveTo(12, -10, 8, 10);
    ctx.fill();

    // 2. 阿修罗手臂 (4臂)
    ctx.strokeStyle = '#fca5a5';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';

    // 上臂
    ctx.beginPath();
    ctx.moveTo(-6, -5);
    ctx.lineTo(-18, -15 + Math.sin(t) * 3);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(6, -5);
    ctx.lineTo(18, -15 - Math.sin(t) * 3);
    ctx.stroke();
    // 下臂
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(-15, 10);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(15, 10);
    ctx.stroke();

    // 3. 面具
    ctx.fillStyle = '#7f1d1d';
    ctx.beginPath();
    ctx.moveTo(-4, -18);
    ctx.lineTo(4, -18);
    ctx.lineTo(0, -26);
    ctx.fill();

    // 眼睛
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(-2, -22, 1, 1);
    ctx.fillRect(1, -22, 1, 1);
};

// ============================================================
// 土行守护灵 - 石像
// ============================================================

const drawEarthSpirit = (ctx: CanvasRenderingContext2D, time: number): void => {
    const hover = Math.sin(time * 0.03) * 2;

    // 1. 环绕岩石
    for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + time * 0.02;
        const rx = Math.cos(a) * 22;
        const ry = Math.sin(a) * 8;
        ctx.fillStyle = '#78350f';
        ctx.fillRect(rx - 2, ry - 2, 4, 4);
    }

    // 2. 胸部方块
    ctx.translate(0, hover);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(-12, -15, 24, 20); // 大正方形胸部

    // 3. 肩部
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.arc(-14, -15, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(14, -15, 8, 0, Math.PI * 2);
    ctx.fill();

    // 4. 头部 (小方块)
    ctx.fillStyle = '#572e0d';
    ctx.fillRect(-5, -24, 10, 9);

    // 独眼
    ctx.fillStyle = '#fcd34d';
    ctx.fillRect(-1, -20, 2, 2);
};
