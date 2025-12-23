/**
 * Water Renderer - 水面渲染模块
 * 
 * 职责: 渲染海洋、湖泊、河流等水面效果
 * 特性: 动态波浪、焦散、闪光、月光反射
 */

import { WeatherType } from '../../../types';

/**
 * 渲染高保真水面效果
 * @param ctx Canvas 2D 上下文
 * @param x 左上角 X 坐标
 * @param y 左上角 Y 坐标
 * @param w 宽度
 * @param h 高度
 * @param time 时间戳 (用于动画)
 * @param weather 天气类型
 */
export const renderWater = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    time: number,
    weather: WeatherType
): void => {
    ctx.save();

    // 1. 裁剪区域
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    // 2. 深海渐变底色
    const gradient = ctx.createLinearGradient(x, y, x, y + h);
    if (weather === WeatherType.NEON_NIGHT || weather === WeatherType.BLOOD_MOON) {
        gradient.addColorStop(0, '#0c4a6e');
        gradient.addColorStop(0.5, '#082f49');
        gradient.addColorStop(1, '#0c4a6e');
    } else {
        gradient.addColorStop(0, '#0ea5e9');
        gradient.addColorStop(0.5, '#0284c7');
        gradient.addColorStop(1, '#0ea5e9');
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(x, y, w, h);

    // 3. 焦散波纹效果
    ctx.globalCompositeOperation = 'overlay';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    const t = time * 0.02;
    for (let i = y; i < y + h; i += 80) {
        const offset = Math.sin((i - y) * 0.05 + t) * 15;
        ctx.fillRect(x + offset, i, w, 35);
    }

    // 4. 滚动波浪
    ctx.globalCompositeOperation = 'source-over';
    const waveCount = Math.max(2, Math.floor(w / 100));
    const spacing = w / waveCount;

    for (let i = 0; i < waveCount; i++) {
        const wx = x + i * spacing + (t * 20) % spacing;
        ctx.beginPath();
        for (let wy = y; wy <= y + h; wy += 30) {
            const waveX = wx + Math.sin((wy - y) * 0.03 + t + i) * 8;
            if (wy === y) ctx.moveTo(waveX, wy);
            else ctx.lineTo(waveX, wy);
        }
        ctx.lineWidth = 3 + Math.sin(i + t) * 1.5;
        const alpha = Math.max(0.03, 0.15 - (i / waveCount) * 0.12);
        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
        ctx.stroke();
    }

    // 5. 岸边泡沫
    const foamW = 8 + Math.abs(Math.sin(t * 0.5)) * 6;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';

    // 上边缘
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let fx = 0; fx <= w; fx += 16) {
        const fy = Math.sin((x + fx) * 0.1 + t * 2) * 3 + Math.sin((x + fx) * 0.05 + t) * 2;
        ctx.lineTo(x + fx, y + foamW + fy);
    }
    ctx.lineTo(x + w, y);
    ctx.closePath();
    ctx.fill();

    // 下边缘
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    for (let fx = 0; fx <= w; fx += 16) {
        const fy = Math.sin((x + fx) * 0.1 + t * 2) * 3;
        ctx.lineTo(x + fx, y + h - foamW + fy);
    }
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();

    // 左边缘
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let fy = 0; fy <= h; fy += 16) {
        const fx = Math.sin((y + fy) * 0.1 + t * 2) * 3 + Math.abs(Math.sin(t)) * 4;
        ctx.lineTo(x + foamW + fx, y + fy);
    }
    ctx.lineTo(x, y + h);
    ctx.closePath();
    ctx.fill();

    // 右边缘
    ctx.beginPath();
    ctx.moveTo(x + w, y);
    for (let fy = 0; fy <= h; fy += 16) {
        const fx = Math.sin((y + fy) * 0.1 + t * 2) * 3;
        ctx.lineTo(x + w - foamW - fx, y + fy);
    }
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();

    // 6. 闪光/水面反光 (晴天)
    if (weather === WeatherType.SUNNY) {
        const sparkleCount = Math.max(2, Math.floor((w * h) / 15000));
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        for (let i = 0; i < sparkleCount; i++) {
            const rx = (i * 137.5) % w;
            const ry = (i * 83.3) % h;
            const phase = (t * 0.3 + i * 0.8) % (Math.PI * 2);
            const alpha = (Math.sin(phase) + 1) * 0.3;
            if (alpha > 0.1) {
                ctx.globalAlpha = alpha;
                const size = 2 + Math.sin(phase * 0.5);
                ctx.beginPath();
                ctx.arc(x + rx, y + ry, size, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        ctx.globalAlpha = 1.0;
    }

    // 7. 夜间月光反射
    if (weather === WeatherType.NEON_NIGHT || weather === WeatherType.BLOOD_MOON) {
        ctx.globalCompositeOperation = 'screen';
        const moonColor = weather === WeatherType.BLOOD_MOON
            ? 'rgba(239, 68, 68, 0.08)'
            : 'rgba(100, 116, 139, 0.08)';
        ctx.fillStyle = moonColor;
        ctx.fillRect(x, y, w, h);

        // 反射带
        const refW = Math.min(80, w / 3);
        const refX = x + w / 2;
        const refGrad = ctx.createLinearGradient(refX - refW, 0, refX + refW, 0);
        refGrad.addColorStop(0, 'rgba(255,255,255,0)');
        refGrad.addColorStop(0.5, weather === WeatherType.BLOOD_MOON
            ? 'rgba(239, 68, 68, 0.2)'
            : 'rgba(203, 213, 225, 0.2)');
        refGrad.addColorStop(1, 'rgba(255,255,255,0)');

        ctx.fillStyle = refGrad;
        ctx.fillRect(refX - refW, y, refW * 2, h);
    }

    ctx.restore();
};

/**
 * 别名导出 (兼容旧代码)
 */
export const drawEastSea = renderWater;
