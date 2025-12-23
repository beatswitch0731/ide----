/**
 * Particles Renderer - 粒子特效渲染模块
 * 
 * 职责: 渲染各类粒子效果（爆炸、光环、飘落等）
 */

/**
 * 绘制冲击爆发效果
 */
export const renderImpactBurst = (
    ctx: CanvasRenderingContext2D,
    pos: { x: number; y: number },
    radius: number,
    color: string = '#f97316'
): void => {
    ctx.save();
    ctx.translate(pos.x, pos.y);

    // 外圈光晕
    ctx.shadowColor = color;
    ctx.shadowBlur = 20;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();

    // 内圈白芯
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.restore();
};

/**
 * 绘制碎片效果
 */
export const renderDebris = (
    ctx: CanvasRenderingContext2D,
    pos: { x: number; y: number },
    velocity: { x: number; y: number },
    color: string = '#78350f'
): void => {
    ctx.save();
    ctx.translate(pos.x, pos.y);

    ctx.fillStyle = color;
    ctx.fillRect(-3, -3, 6, 6);

    ctx.restore();
};

/**
 * 绘制飘叶效果
 */
export const renderLeaf = (
    ctx: CanvasRenderingContext2D,
    pos: { x: number; y: number },
    rotation: number,
    time: number,
    color: string = '#22c55e'
): void => {
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(rotation + Math.sin(time * 0.005) * 0.3);

    // 叶片形状
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // 叶脉
    ctx.strokeStyle = '#166534';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(6, 0);
    ctx.stroke();

    ctx.restore();
};
