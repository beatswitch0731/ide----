/**
 * Atmosphere Rendering
 * 大气效果渲染
 */

import { WeatherType } from '../../../types';

/**
 * Draw atmospheric lighting effects
 * 绘制大气光效
 */
export const drawAtmosphericLight = (ctx: CanvasRenderingContext2D, width: number, height: number, time: number, weather: WeatherType) => {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0); // Reset to UI/Screen space

    // 1. Base Ambient Tint (Subtle contrast boost)
    if (weather === WeatherType.FOG) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.15)';
        ctx.fillRect(0, 0, width, height);
    }

    // 2. The Vignette / Focus Glow (Radial Mask)
    const centerX = width / 2;
    const centerY = height / 2;
    // Breathing focus radius
    const focusRadius = (Math.min(width, height) * 0.45) + Math.sin(time * 0.002) * 20;

    const grad = ctx.createRadialGradient(centerX, centerY, 50, centerX, centerY, focusRadius * 1.8);
    grad.addColorStop(0, 'rgba(0,0,0,0)'); // Perfectly clear center
    grad.addColorStop(0.4, 'rgba(0,0,0,0.02)'); // Very soft falloff
    grad.addColorStop(1, 'rgba(0,0,10,0.3)'); // Soft blue/dark vignette

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // 3. Central Bloom (Very subtle amber glow to warm up characters)
    ctx.globalCompositeOperation = 'screen';
    const bloomGrad = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 80);
    bloomGrad.addColorStop(0, 'rgba(253, 224, 71, 0.05)');
    bloomGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bloomGrad;
    ctx.beginPath(); ctx.arc(centerX, centerY, 80, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
};

/**
 * Draw background image
 * 绘制背景图
 */
export const drawBackgroundImage = (ctx: CanvasRenderingContext2D, img: HTMLImageElement, width: number, height: number) => {
    ctx.drawImage(img, 0, 0, width, height);
};
