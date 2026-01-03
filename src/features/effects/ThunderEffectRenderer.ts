/**
 * Thunder Effect Renderer - 雷电特效渲染模块
 * 
 * 职责: 渲染雷神冲刺轨迹、雷爆、麻痹电弧等雷电特效
 * 
 * 设计原则: 参考 WeatherEffectRenderer 的龙卷风渲染，采用粒子系统 + 3D 深度排序
 */

import { Entity, Vector2 } from '@/types';

// ============================================================
// 雷电轨迹渲染 (Lightning Trail)
// ============================================================

/**
 * 绘制雷神冲刺轨迹
 * 使用锯齿线 + 分支电弧 + Z排序粒子
 */
export const renderLightningTrail = (
    ctx: CanvasRenderingContext2D,
    trailPoints: Vector2[],
    time: number
): void => {
    if (!trailPoints || trailPoints.length < 2) return;

    ctx.save();

    // 主干闪电轨迹 (Jagged Main Line)
    ctx.globalCompositeOperation = 'lighter'; // 发光效果

    // 白色核心
    ctx.strokeStyle = '#fffbeb';
    ctx.lineWidth = 4;
    ctx.shadowColor = '#fbbf24';
    ctx.shadowBlur = 20;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    trailPoints.forEach((pt, i) => {
        // 添加锯齿抖动
        const jitterX = (Math.random() - 0.5) * 8;
        const jitterY = (Math.random() - 0.5) * 8;
        if (i === 0) ctx.moveTo(pt.x + jitterX, pt.y + jitterY);
        else ctx.lineTo(pt.x + jitterX, pt.y + jitterY);
    });
    ctx.stroke();

    // 金色外发光层
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.6)';
    ctx.lineWidth = 10;
    ctx.shadowBlur = 30;
    ctx.stroke();

    // 分支电弧 (渲染列表 + Z排序)
    const renderList: { z: number; draw: () => void }[] = [];
    const numBranches = Math.min(trailPoints.length * 2, 40);

    for (let i = 0; i < numBranches; i++) {
        const baseIndex = Math.floor(Math.random() * (trailPoints.length - 1));
        const basePt = trailPoints[baseIndex];
        const angle = Math.random() * Math.PI * 2;
        const len = 20 + Math.random() * 40;

        // 模拟 3D 深度
        const z = Math.sin(angle) * 50;
        const endX = basePt.x + Math.cos(angle) * len;
        const endY = basePt.y + Math.sin(angle) * len * 0.5; // 压扁模拟透视

        // 颜色渐变: 白 -> 金 -> 紫
        const colorProgress = i / numBranches;
        let color = '#fef3c7';
        if (colorProgress > 0.7) color = '#a855f7'; // 紫色末端
        else if (colorProgress > 0.4) color = '#fbbf24'; // 金色中段

        renderList.push({
            z: z,
            draw: () => {
                ctx.strokeStyle = color;
                ctx.lineWidth = 2;
                ctx.shadowBlur = 10;
                ctx.beginPath();
                ctx.moveTo(basePt.x, basePt.y);

                // 锯齿分支
                const midX = basePt.x + (endX - basePt.x) * 0.5 + (Math.random() - 0.5) * 15;
                const midY = basePt.y + (endY - basePt.y) * 0.5 + (Math.random() - 0.5) * 10;
                ctx.lineTo(midX, midY);
                ctx.lineTo(endX, endY);
                ctx.stroke();
            }
        });
    }

    // Z 排序并渲染
    renderList.sort((a, b) => a.z - b.z);
    renderList.forEach(item => item.draw());

    // 电火花粒子 (沿轨迹分布)
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < trailPoints.length; i += 3) {
        const pt = trailPoints[i];
        const sparkSize = 3 + Math.random() * 4;
        const sparkAlpha = 0.5 + Math.random() * 0.5;

        ctx.fillStyle = `rgba(255, 255, 255, ${sparkAlpha})`;
        ctx.beginPath();
        ctx.arc(pt.x + (Math.random() - 0.5) * 10, pt.y + (Math.random() - 0.5) * 10, sparkSize, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
};

// ============================================================
// 雷爆渲染 (Thunder Burst)
// ============================================================

/**
 * 绘制雷爆效果
 * 使用径向渐变 + 扩散环 + 电弧粒子
 */
export const renderThunderBurst = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    const progress = 1 - ((p.duration || 20) / 20); // 0 -> 1
    const radius = p.radius * (0.5 + progress * 1.5); // 扩张效果
    const alpha = 1 - progress; // 淡出
    const isResonance = (p as any).isResonance;

    ctx.globalCompositeOperation = 'lighter';

    // 核心光球
    const coreGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 0.6);
    coreGrad.addColorStop(0, `rgba(255, 251, 235, ${alpha})`);
    coreGrad.addColorStop(0.5, `rgba(251, 191, 36, ${alpha * 0.8})`);
    coreGrad.addColorStop(1, `rgba(251, 191, 36, 0)`);

    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.6, 0, Math.PI * 2);
    ctx.fill();

    // 扩散环
    ctx.strokeStyle = `rgba(168, 85, 247, ${alpha * 0.7})`;
    ctx.lineWidth = 3 + (1 - progress) * 5;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    // 共鸣增强: 第二层光环
    if (isResonance) {
        ctx.strokeStyle = `rgba(251, 191, 36, ${alpha * 0.5})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, radius * 1.3, 0, Math.PI * 2);
        ctx.stroke();
    }

    // 8条放射电弧
    for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2 + time * 0.1;
        const len = radius * (0.8 + Math.random() * 0.4);

        ctx.strokeStyle = `rgba(255, 251, 235, ${alpha * 0.8})`;
        ctx.lineWidth = 2;
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(0, 0);

        // 锯齿路径
        let x = 0, y = 0;
        for (let j = 0; j < 4; j++) {
            const segLen = len / 4;
            const segAngle = angle + (Math.random() - 0.5) * 0.5;
            x += Math.cos(segAngle) * segLen;
            y += Math.sin(segAngle) * segLen;
            ctx.lineTo(x, y);
        }
        ctx.stroke();
    }

    ctx.restore();
};

// ============================================================
// 雷光柱渲染 (Thunder Pillar - Resonance Enhanced)
// ============================================================

/**
 * 绘制雷光柱效果 (共鸣增强版)
 * 从天顶到角色脚下的垂直光柱
 */
export const renderThunderPillar = (
    ctx: CanvasRenderingContext2D,
    pos: Vector2,
    time: number,
    duration: number
): void => {
    ctx.save();
    ctx.translate(pos.x, pos.y);

    const progress = 1 - (duration / 30); // 假设最大持续 30 帧
    const alpha = Math.min(1, (1 - progress) * 2); // 快速淡入淡出
    const pillarHeight = 500;
    const pillarWidth = 80 + Math.sin(time * 0.3) * 10;

    ctx.globalCompositeOperation = 'lighter';

    // 主光柱
    const pillarGrad = ctx.createLinearGradient(0, -pillarHeight, 0, 0);
    pillarGrad.addColorStop(0, `rgba(251, 191, 36, 0)`);
    pillarGrad.addColorStop(0.3, `rgba(251, 191, 36, ${alpha * 0.5})`);
    pillarGrad.addColorStop(0.7, `rgba(255, 251, 235, ${alpha * 0.8})`);
    pillarGrad.addColorStop(1, `rgba(251, 191, 36, ${alpha * 0.6})`);

    ctx.fillStyle = pillarGrad;
    ctx.beginPath();
    ctx.moveTo(-pillarWidth / 2, -pillarHeight);
    ctx.lineTo(pillarWidth / 2, -pillarHeight);
    ctx.lineTo(pillarWidth * 0.7, 0);
    ctx.lineTo(-pillarWidth * 0.7, 0);
    ctx.closePath();
    ctx.fill();

    // 内部上升电弧
    for (let i = 0; i < 5; i++) {
        const yOffset = (-time * 20 + i * 100) % pillarHeight;
        const xJitter = (Math.random() - 0.5) * pillarWidth * 0.6;

        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.7})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(xJitter, -yOffset);
        ctx.lineTo(xJitter + (Math.random() - 0.5) * 20, -yOffset - 30);
        ctx.stroke();
    }

    ctx.restore();
};
