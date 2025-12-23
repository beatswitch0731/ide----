/**
 * Render System Helpers
 * 渲染系统通用辅助函数
 */

/**
 * Helper for drawing filled rectangles
 * 快速绘制矩形
 */
export const r = (ctx: CanvasRenderingContext2D, c: string, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
};

/**
 * Isometric Perspective Arc (2.5D)
 * Transforms a circle into a ground-plane ellipse (Squash Y by 0.5)
 * 等距透视圆弧 - 将圆变换为地面平面椭圆
 */
export const isoArc = (ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, startAngle: number = 0, endAngle: number = Math.PI * 2) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.5); // 2.5D Perspective
    ctx.beginPath();
    ctx.arc(0, 0, radius, startAngle, endAngle);
    ctx.restore();
};

/**
 * Isometric Stroke
 * 等距描边
 */
export const isoStroke = (ctx: CanvasRenderingContext2D) => {
    ctx.save();
    ctx.scale(1, 0.5);
    ctx.stroke();
    ctx.restore();
};

/**
 * Isometric Fill
 * 等距填充
 */
export const isoFill = (ctx: CanvasRenderingContext2D, x: number, y: number, radius: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.5);
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
};

/**
 * Draw isometric ellipse
 * 绘制等距椭圆
 */
export const drawIsoEllipse = (ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.5);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    ctx.restore();
};

/**
 * Lerp color between two hex colors
 * 在两个十六进制颜色之间插值
 */
export const lerpColor = (c1: string, c2: string, t: number): string => {
    const hex = (c: string) => parseInt(c.slice(1), 16);
    const r1 = (hex(c1) >> 16) & 0xff;
    const g1 = (hex(c1) >> 8) & 0xff;
    const b1 = hex(c1) & 0xff;
    const r2 = (hex(c2) >> 16) & 0xff;
    const g2 = (hex(c2) >> 8) & 0xff;
    const b2 = hex(c2) & 0xff;
    const r = Math.round(r1 + (r2 - r1) * t);
    const g = Math.round(g1 + (g2 - g1) * t);
    const b = Math.round(b1 + (b2 - b1) * t);
    return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
};

/**
 * Clamp value between min and max
 */
export const clamp = (value: number, min: number, max: number): number => {
    return Math.max(min, Math.min(max, value));
};

/**
 * Random seeded number generator
 * 伪随机数生成器（基于种子）
 */
export const seededRandom = (seed: number): number => {
    const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
};
