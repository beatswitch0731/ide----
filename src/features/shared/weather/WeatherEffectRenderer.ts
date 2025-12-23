/**
 * Weather Effect Renderer - 天气特效渲染模块
 * 
 * 职责: 渲染龙卷风、暴风雪等天气特效
 * 
 * 架构: Feature-Slice Design
 * 从 renderSystem.ts 迁移
 */

import { Entity } from '../../../../types';

// ============================================================
// 龙卷风渲染
// ============================================================

/**
 * 绘制龙卷风效果
 * 包含落叶、风丝、3D深度排序
 */
export const renderTornado = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    const height = 180;
    const maxRadius = p.radius * 1.5;
    const minRadius = p.radius * 0.2;

    // 渲染列表，用于 Z 排序
    const renderList: {
        z: number,
        draw: (ctx: CanvasRenderingContext2D) => void
    }[] = [];

    const numLeaves = 80;
    const numWindStrands = 20;

    // 生成飞舞的落叶
    for (let i = 0; i < numLeaves; i++) {
        const speed = 0.002;
        const progress = (time * speed + (i / numLeaves)) % 1.0;

        // 计算当前半径（随高度增大）
        const currentRadius = minRadius + (maxRadius - minRadius) * Math.pow(progress, 2);

        // 螺旋角度
        const spiralFreq = 20.0;
        const angle = -time * 0.03 + progress * spiralFreq + (i * 10);

        // 3D 坐标
        const x = Math.cos(angle) * currentRadius;
        const y = -progress * height;
        const z = Math.sin(angle) * currentRadius;

        // 颜色随高度变化
        let color = '#facc15';
        if (progress < 0.2) color = '#451a03';
        else if (progress < 0.4) color = '#991b1b';
        else if (progress < 0.7) color = '#ea580c';

        renderList.push({
            z: z,
            draw: (c) => {
                c.save();
                c.translate(x, y);
                const scale = 0.6 + (z / maxRadius) * 0.4;
                c.scale(scale, scale);
                c.rotate(angle + time * 0.1);
                c.fillStyle = color;
                c.beginPath();
                c.ellipse(0, 0, 8, 4, Math.PI / 4, 0, Math.PI * 2);
                c.fill();
                // 叶脉纹理
                c.strokeStyle = 'rgba(0,0,0,0.2)';
                c.lineWidth = 1;
                c.beginPath();
                c.moveTo(-8, 0);
                c.lineTo(8, 0);
                c.stroke();
                c.restore();
            }
        });
    }

    // 生成风丝
    for (let i = 0; i < numWindStrands; i++) {
        const speed = 0.003;
        const progress = (time * speed + (i / numWindStrands)) % 1.0;
        const currentRadius = minRadius + (maxRadius - minRadius) * Math.pow(progress, 2);
        const currentHeight = -progress * height;
        const angle = -time * 0.04 + progress * 12.0 + (i * 5);
        const z = Math.sin(angle) * currentRadius;

        renderList.push({
            z: z,
            draw: (c) => {
                c.strokeStyle = `rgba(250, 204, 21, ${0.4 * Math.sin(progress * Math.PI)})`;
                c.lineWidth = 2 + progress * 3;
                c.beginPath();
                c.ellipse(0, currentHeight, currentRadius, currentRadius * 0.3, 0, angle, angle + 1.5);
                c.stroke();
            }
        });
    }

    // Z 排序
    renderList.sort((a, b) => a.z - b.z);

    // 绘制底部阴影
    ctx.fillStyle = 'rgba(69, 26, 3, 0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 0, minRadius * 2, minRadius, 0, 0, Math.PI * 2);
    ctx.fill();

    // 按顺序渲染
    renderList.forEach(item => item.draw(ctx));

    ctx.restore();
};

// 向后兼容导出
export const drawTornado = renderTornado;

// ============================================================
// 磁场渲染
// ============================================================

/**
 * 绘制磁场效果
 * 包含旋转环、电弧、脉冲核心
 */
export const renderMagneticField = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    const r = p.radius;
    const pulse = 0.5 + Math.sin(time * 0.2) * 0.2;

    // 径向渐变背景
    const grad = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r);
    grad.addColorStop(0, 'rgba(34, 211, 238, 0)');
    grad.addColorStop(0.7, `rgba(6, 182, 212, ${0.1 + pulse * 0.1})`);
    grad.addColorStop(1, `rgba(250, 204, 21, ${0.3 + pulse * 0.2})`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // 旋转虚线外环
    ctx.save();
    ctx.rotate(time * 0.05);
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#22d3ee';
    ctx.strokeStyle = '#0891b2';
    ctx.lineWidth = 6;
    ctx.setLineDash([15, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // 反向旋转内环
    ctx.rotate(time * -0.15);
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, r - 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 电弧
    const segments = 5;
    ctx.strokeStyle = 'rgba(165, 243, 252, 0.5)';
    ctx.lineWidth = 2;
    ctx.setLineDash([]);
    ctx.shadowBlur = 5;
    ctx.shadowColor = '#67e8f9';
    for (let i = 0; i < segments; i++) {
        const angle = (time * 0.1) + (i / segments) * Math.PI * 2;
        const startX = Math.cos(angle) * r;
        const startY = Math.sin(angle) * r;
        const jitterX = (Math.random() - 0.5) * 30;
        const jitterY = (Math.random() - 0.5) * 30;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        const midX = (startX + jitterX) / 2 + (Math.random() - 0.5) * 20;
        const midY = (startY + jitterY) / 2 + (Math.random() - 0.5) * 20;
        ctx.lineTo(midX, midY);
        ctx.lineTo(jitterX, jitterY);
        ctx.stroke();
    }

    // 脉冲核心
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.beginPath();
    ctx.arc(0, 0, 10 + Math.random() * 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
};

// 向后兼容导出
export const drawMagneticField = renderMagneticField;

// ============================================================
// 暴风雪渲染
// ============================================================

/**
 * 绘制暴风雪效果
 * 包含风线、粒子、虚线边界
 */
export const renderBlizzard = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    const t = time;
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    const lines = 12;
    const r = p.radius;
    ctx.rotate(t * 0.05);

    // 风线
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.15)';
    ctx.lineWidth = 40;
    ctx.beginPath();
    for (let i = 0; i < lines; i++) {
        const angle = (i / lines) * Math.PI * 2;
        const dist = r * 0.6 + Math.sin(t * 0.1 + i) * (r * 0.2);
        const x = Math.cos(angle) * dist;
        const y = Math.sin(angle) * dist;
        ctx.moveTo(x, y);
        ctx.arc(0, 0, dist, angle, angle + 0.5);
    }
    ctx.stroke();

    // 雪花粒子
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = '#fff';
    const particles = 20;
    for (let i = 0; i < particles; i++) {
        const pAngle = (i / particles) * Math.PI * 2 + (t * 0.1 * (i % 2 === 0 ? 1 : -0.5));
        const pDist = (r * 0.2) + ((t * 20 + i * 50) % (r * 0.8));
        const px = Math.cos(pAngle) * pDist;
        const py = Math.sin(pAngle) * pDist;
        const size = (Math.sin(t * 0.2 + i) + 1.5) * 2;
        ctx.beginPath();
        ctx.arc(px, py, size, 0, Math.PI * 2);
        ctx.fill();
    }

    // 虚线边界
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.6)';
    ctx.lineWidth = 2;
    ctx.setLineDash([10, 20]);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
};

// 向后兼容导出
export const drawBlizzard = renderBlizzard;
