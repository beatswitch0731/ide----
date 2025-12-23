/**
 * Slash Renderer - 斩击特效渲染模块
 * 
 * 职责: 渲染各类斩击效果（普通斩、墨斩、虚空斩等）
 */

/**
 * 渲染基础斩击效果
 */
export const renderSlash = (
    ctx: CanvasRenderingContext2D,
    pos: { x: number; y: number },
    angle: number,
    progress: number,
    color: string = '#ffffff',
    length: number = 80
): void => {
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(angle);

    const alpha = 1 - progress;

    // 斩击弧线
    ctx.strokeStyle = color;
    ctx.lineWidth = 4 * alpha;
    ctx.lineCap = 'round';
    ctx.globalAlpha = alpha;

    ctx.beginPath();
    ctx.arc(0, 0, length, -Math.PI * 0.3, Math.PI * 0.3);
    ctx.stroke();

    // 拖尾效果
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.5})`;
    ctx.lineWidth = 8 * alpha;
    ctx.beginPath();
    ctx.arc(0, 0, length * 0.8, -Math.PI * 0.25, Math.PI * 0.25);
    ctx.stroke();

    ctx.globalAlpha = 1;
    ctx.restore();
};

/**
 * 渲染虚空斩击
 */
export const renderVoidSlash = (
    ctx: CanvasRenderingContext2D,
    pos: { x: number; y: number },
    angle: number,
    time: number
): void => {
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(angle);

    const t = time * 0.01;

    // 黑色虚空核心
    ctx.fillStyle = '#0f172a';
    ctx.shadowColor = '#6366f1';
    ctx.shadowBlur = 20;

    ctx.beginPath();
    ctx.ellipse(0, 0, 60, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // 紫色能量边缘
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 65 + Math.sin(t) * 5, 18, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.restore();
};

/**
 * 渲染墨斩 (书法风格)
 */
export const renderInkSlash = (
    ctx: CanvasRenderingContext2D,
    pos: { x: number; y: number },
    angle: number,
    progress: number
): void => {
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(angle);

    const alpha = 1 - progress;

    // 墨迹笔触
    ctx.strokeStyle = `rgba(15, 23, 42, ${alpha})`;
    ctx.lineWidth = 12 * alpha;
    ctx.lineCap = 'round';

    ctx.beginPath();
    ctx.moveTo(-50, 0);
    ctx.quadraticCurveTo(0, -20 * (1 - progress), 50, 0);
    ctx.stroke();

    // 飞溅墨点
    ctx.fillStyle = `rgba(15, 23, 42, ${alpha * 0.7})`;
    for (let i = 0; i < 5; i++) {
        const dx = Math.cos(i * 0.8) * 40 * progress;
        const dy = Math.sin(i * 1.2) * 20 * progress;
        ctx.beginPath();
        ctx.arc(dx, dy, 3 * (1 - progress), 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
};
