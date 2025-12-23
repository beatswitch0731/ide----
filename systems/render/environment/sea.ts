/**
 * Sea Rendering
 * 海洋渲染效果
 */

import { WeatherType } from '../../../types';

/**
 * Renders the East Sea with dynamic shader-like effects.
 * Includes gradients, rolling waves, shoreline foam, and specular highlights.
 * 渲染东海动态着色器效果，包含渐变、滚动波浪、海岸线泡沫和反射高光。
 */
export const drawEastSea = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, time: number, weather: WeatherType) => {
    ctx.save();

    // 1. Clip Area
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    // 2. Gradient Base
    const gradient = ctx.createLinearGradient(x, y, x, y + h);
    if (weather === WeatherType.NEON_NIGHT || weather === WeatherType.BLOOD_MOON) {
        gradient.addColorStop(0, '#0c4a6e');
        gradient.addColorStop(0.5, '#082f49');
        gradient.addColorStop(1, '#020617');
    } else {
        gradient.addColorStop(0, '#0ea5e9');
        gradient.addColorStop(0.5, '#0284c7');
        gradient.addColorStop(1, '#0c4a6e');
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(x, y, w, h);

    // 3. Caustics / Wave Pattern (Overlay)
    ctx.globalCompositeOperation = 'overlay';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';

    // Draw some static or slow moving background caustics to support the look
    const t = time * 0.05;
    for (let i = y; i < y + h; i += 20) {
        const offset = Math.sin((i - y) * 0.05 + t) * 10;
        ctx.fillRect(x + offset, i, w, 2);
    }

    // 4. Rolling Waves (Vertical Noise Lines) - DYNAMIC COUNT FIX
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)'; // Increased visibility
    ctx.lineWidth = 2;

    // FIX: Fixed count of 10 is too sparse for large lakes. Use density based count.
    const spacing = 60; // Fixed spacing approx 60px
    const waveCount = Math.ceil(w / spacing);

    for (let i = 0; i < waveCount; i++) {
        const wx = x + i * spacing + (time * 0.02 * 20) % spacing;

        ctx.beginPath();
        let first = true;
        for (let wy = y; wy <= y + h; wy += 20) {
            const waveX = wx + Math.sin((wy - y) * 0.02 + t + i) * 10;
            if (first) {
                ctx.moveTo(waveX, wy);
                first = false;
            } else {
                ctx.lineTo(waveX, wy);
            }
        }
        ctx.stroke();
    }

    // 5. Shoreline Foam (Dynamic X Foam)
    // Simulating foam near the "vertical waves" or just edges
    // User text: "岸边泡沫 : 在 x 位置绘制动态泡沫"
    // We will draw it at the left/right edges
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    const foamSize = 10 + Math.sin(t * 2) * 5;

    // Left foam
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let fy = y; fy <= y + h; fy += 10) {
        ctx.lineTo(x + foamSize + Math.sin(fy * 0.1 + t) * 5, fy);
    }
    ctx.lineTo(x, y + h);
    ctx.fill();

    // 6. Sparkles (Sunny Only - Cross Shape)
    if (weather === WeatherType.SUNNY) {
        ctx.fillStyle = '#ffffff';
        const sparkleCount = Math.floor((w * h) / 1000);
        for (let i = 0; i < sparkleCount; i++) {
            // Random position based on time + index to sparkle
            const seed = i * 123.45;
            const phase = t * 3 + seed;
            if (Math.sin(phase) > 0.95) { // Only flash briefly
                const rx = (Math.sin(seed) * 0.5 + 0.5) * w;
                const ry = (Math.cos(seed) * 0.5 + 0.5) * h;

                // Draw Cross
                const cx = x + rx;
                const cy = y + ry;
                const size = 4;
                ctx.fillRect(cx - size, cy, size * 2, 1); // Horizontal
                ctx.fillRect(cx, cy - size, 1, size * 2); // Vertical
            }
        }
    }

    // 7. Moon Reflection (Neon/Blood Moon)
    if (weather === WeatherType.NEON_NIGHT || weather === WeatherType.BLOOD_MOON) {
        ctx.globalCompositeOperation = 'screen';
        const moonColor = weather === WeatherType.BLOOD_MOON ? 'rgba(239, 68, 68, 0.3)' : 'rgba(148, 163, 184, 0.3)';

        const refX = x + w / 2;
        const refW = 60;

        // Reflection Strip
        const refGrad = ctx.createLinearGradient(refX - refW, y, refX + refW, y);
        refGrad.addColorStop(0, 'rgba(0,0,0,0)');
        refGrad.addColorStop(0.5, moonColor);
        refGrad.addColorStop(1, 'rgba(0,0,0,0)');

        ctx.fillStyle = refGrad;
        ctx.fillRect(refX - refW, y, refW * 2, h);

        // Horizontal cuts in reflection
        ctx.fillStyle = 'rgba(0,0,0,0.5)'; // Dark cuts
        for (let ly = y; ly < y + h; ly += 10 + Math.random() * 20) {
            ctx.fillRect(refX - refW, ly, refW * 2, 2 + Math.sin(ly) * 2);
        }
    }

    ctx.restore();
};
