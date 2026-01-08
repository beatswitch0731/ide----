/**
 * Thunder Effect Renderer - 雷电特效渲染模块
 * 
 * 职责: 渲染雷神冲刺轨迹、雷爆、麻痹电弧等雷电特效
 * 
 * 设计原则: 
 * - High Fidelity: 使用多层叠加、高光、辉光
 * - Dynamic: 每一帧都带有随机抖动，模拟电流的不稳定性
 * - Impact: 强调爆发瞬间的视觉冲击力
 */

import { Entity, Vector2 } from '@/types';

// ============================================================
// 工具函数 (Helpers)
// ============================================================

const randomRange = (min: number, max: number) => Math.random() * (max - min) + min;

// 生成两点之间的闪电折线点集
const generateLightningPoints = (start: Vector2, end: Vector2, segments: number, amplitude: number): Vector2[] => {
    const points: Vector2[] = [start];
    for (let i = 1; i < segments; i++) {
        const t = i / segments;
        const x = start.x + (end.x - start.x) * t;
        const y = start.y + (end.y - start.y) * t;

        // 垂直于路径方向的偏移
        const angle = Math.atan2(end.y - start.y, end.x - start.x);
        const normal = angle + Math.PI / 2;

        // 越靠近两端偏移越小 (Parabolic envelope)
        const envelope = Math.sin(t * Math.PI);
        const offset = (Math.random() - 0.5) * amplitude * envelope;

        points.push({
            x: x + Math.cos(normal) * offset,
            y: y + Math.sin(normal) * offset
        });
    }
    points.push(end);
    return points;
};

// ============================================================
// 雷电轨迹渲染 (Lightning Trail)
// ============================================================

/**
 * 绘制雷神冲刺轨迹
 * 风格: 极速、撕裂空气、高能残留
 */
export const renderLightningTrail = (
    ctx: CanvasRenderingContext2D,
    trailPoints: Vector2[],
    time: number
): void => {
    if (!trailPoints || trailPoints.length < 2) return;

    ctx.save();
    // 轨迹越新，透明度越高
    // 我们假设 trailPoints[last] 是最新的位置

    // 优化：只渲染最近的 N 个点，避免过长
    const maxRenderPoints = 15;
    const startIndex = Math.max(0, trailPoints.length - maxRenderPoints);
    const activePoints = trailPoints.slice(startIndex);

    if (activePoints.length < 2) {
        ctx.restore();
        return;
    }

    // 1. 基础辉光 (Outer Glow)
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#a855f7'; // Purple Glow
    ctx.strokeStyle = 'rgba(168, 85, 247, 0.4)';
    ctx.lineWidth = 12;

    ctx.beginPath();
    ctx.moveTo(activePoints[0].x, activePoints[0].y);
    for (let i = 1; i < activePoints.length; i++) {
        ctx.lineTo(activePoints[i].x, activePoints[i].y);
    }
    ctx.stroke();

    // 2. 核心电流 (Core Arc) - 带有强烈的随机抖动
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#fbbf24'; // Gold
    ctx.strokeStyle = '#fffbeb'; // Almost White
    ctx.lineWidth = 4;

    ctx.beginPath();
    // 不直接连线，而是在两点之间生成锯齿
    for (let i = 0; i < activePoints.length - 1; i++) {
        const p1 = activePoints[i];
        const p2 = activePoints[i + 1];

        // 生成 3 段微小折线
        const subPoints = generateLightningPoints(p1, p2, 3, 10);

        if (i === 0) ctx.moveTo(subPoints[0].x, subPoints[0].y);
        for (let j = 1; j < subPoints.length; j++) {
            ctx.lineTo(subPoints[j].x, subPoints[j].y);
        }
    }
    ctx.stroke();

    // 3. 散射电火花 (Sparks)
    ctx.fillStyle = '#fef3c7';
    activePoints.forEach((pt, i) => {
        if (Math.random() > 0.6) return; // 并非每个点都有火花

        const size = randomRange(2, 5);
        // 随机偏移
        const ox = randomRange(-10, 10);
        const oy = randomRange(-10, 10);

        ctx.globalAlpha = 0.8;
        ctx.beginPath();
        ctx.arc(pt.x + ox, pt.y + oy, size, 0, Math.PI * 2);
        ctx.fill();
    });

    // 4. 头部高亮 (Head Flare) - 模拟角色位置
    const head = activePoints[activePoints.length - 1];
    ctx.globalCompositeOperation = 'lighter';
    const headGrad = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, 40);
    headGrad.addColorStop(0, '#ffffff');
    headGrad.addColorStop(0.3, '#facc15');
    headGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');

    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.arc(head.x, head.y, 40, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
};

// ============================================================
// 雷爆渲染 (Thunder Burst)
// ============================================================

/**
 * 绘制雷爆效果
 * 风格: 瞬间爆发、空气扭曲、残留电网
 */
export const renderThunderBurst = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    const maxDur = p.duration || 20;
    // p.duration 也是倒计时，通常 logic 里 duration=20
    // 我们假设 maxHp 没被用到，或者我们需要一个可靠的 progress
    // 如果没有 maxDuration 字段，我们假设 maxDur=20
    const currentDur = p.hp !== undefined ? (p.hp > 0 ? p.hp : p.duration) : p.duration;
    // Logic 中: duration = 20, 每一帧 duration--. 所以 progress = 1 - duration/20
    // 但 logic 里 duration 会变。
    // 为了更平滑，最好使用 projectile 的创建时间，但这里简化使用 p.duration
    // 注意: p.duration 是剩余时间
    const totalDuration = 20;
    const remaining = p.duration || 0;
    const progress = 1 - (remaining / totalDuration); // 0 -> 1

    const radius = p.radius || 120;
    const isResonance = (p as any).isResonance;

    // 颜色定义
    const cCore = '#ffffff';
    const cMain = '#fbbf24'; // Amber 400
    const cGlow = isResonance ? '#22d3ee' : '#a855f7'; // Blue/Purple based on mode

    // 1. 冲击波环 (Shockwave Ring) - 快速扩散
    if (progress < 0.8) {
        const ringProgress = Math.pow(progress, 0.5); // Fast start
        const r = radius * 1.5 * ringProgress;

        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.lineWidth = 20 * (1 - ringProgress);
        ctx.strokeStyle = `rgba(251, 191, 36, ${0.5 * (1 - ringProgress)})`;
        ctx.stroke();

        // 内圈硬边
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2);
        ctx.lineWidth = 2;
        ctx.strokeStyle = `rgba(255, 255, 255, ${1 - ringProgress})`;
        ctx.stroke();
    }

    // 2. 核心爆发 (Core Blast)
    if (progress < 0.5) {
        ctx.globalCompositeOperation = 'lighter';
        const blastAlpha = 1 - (progress / 0.5);
        const blastR = radius * (0.2 + progress * 0.5);

        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, blastR);
        grad.addColorStop(0, cCore);
        grad.addColorStop(0.4, cMain);
        grad.addColorStop(1, 'rgba(0,0,0,0)');

        ctx.fillStyle = grad;
        ctx.globalAlpha = blastAlpha;
        ctx.beginPath();
        ctx.arc(0, 0, blastR, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1.0;
    }

    // 3. 随机电弧 (Lightning Arcs) - 持续存在但逐渐减弱
    const arcCount = 6;
    const arcAlpha = Math.max(0, 1 - progress);

    ctx.globalCompositeOperation = 'lighter';
    ctx.shadowBlur = 10;
    ctx.shadowColor = cGlow;

    for (let i = 0; i < arcCount; i++) {
        const angleBase = (i / arcCount) * Math.PI * 2 + time * 0.1;
        const angle = angleBase + (Math.random() - 0.5) * 0.5;
        const len = radius * (0.5 + Math.random() * 0.7);

        // 只有前几帧才画强电弧
        if (progress > 0.6 && Math.random() > 0.3) continue;

        ctx.strokeStyle = isResonance ? '#67e8f9' : '#e9d5ff';
        ctx.lineWidth = 2 + Math.random() * 2;
        ctx.globalAlpha = arcAlpha;

        ctx.beginPath();
        ctx.moveTo(0, 0);

        // 生成锯齿路径
        let currR = 0;
        let currA = angle;
        const steps = 4;
        for (let j = 0; j < steps; j++) {
            currR += len / steps;
            currA += (Math.random() - 0.5) * 0.8;
            ctx.lineTo(Math.cos(currA) * currR, Math.sin(currA) * currR);
        }
        ctx.stroke();
    }

    // 4. 共鸣特效 (Resonance Special)
    if (isResonance) {
        ctx.save();
        ctx.rotate(time * 0.2);
        const r2 = radius * (0.8 + Math.sin(time * 0.5) * 0.1);

        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2;
        ctx.globalAlpha = Math.max(0, 1 - progress);

        // 绘制六边形阵列
        ctx.beginPath();
        for (let i = 0; i <= 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            const x = Math.cos(a) * r2;
            const y = Math.sin(a) * r2;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
    }

    // 5. 地面焦痕 (Ground Scorch) - 底层
    ctx.globalCompositeOperation = 'source-over'; // Normal blending
    ctx.save();
    ctx.scale(1, 0.5); // Flatten
    const scorchAlpha = Math.max(0, (1 - progress) * 0.8);

    const scorchGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 0.8);
    scorchGrad.addColorStop(0, `rgba(0,0,0,${scorchAlpha})`);
    scorchGrad.addColorStop(1, 'rgba(0,0,0,0)');

    ctx.fillStyle = scorchGrad;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
};

/**
 * 绘制雷光柱效果 (复用并增强)
 */
export const renderThunderPillar = (
    ctx: CanvasRenderingContext2D,
    pos: Vector2,
    time: number,
    duration: number
): void => {
    // 保持原有逻辑，稍作增强
    renderLightningTrail(ctx, [{ x: pos.x, y: pos.y - 1000 }, pos], time);
    // ... 原有逻辑太简单了，这里直接复用 RenderTrail 来画一个巨大的垂直闪电

    // 增加落地点的爆炸圈
    const flareSize = 100 + Math.random() * 50;
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.globalCompositeOperation = 'lighter';
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, flareSize);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.5, '#facc15');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, flareSize, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
};
