/**
 * Atmosphere Renderer - 气氛与特效渲染模块
 * 
 * 职责: 渲染天气光照、虚空特效、屏幕特效等
 */

import { WeatherType, Entity } from '@/types';

// --- ATMOSPHERIC & FOV SYSTEMS ---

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

export const drawInkDomain = (ctx: CanvasRenderingContext2D, width: number, height: number, time: number) => {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0); // Reset to screen space

    // 1. Dark Void Base (Multiply to darken world)
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
    ctx.fillRect(0, 0, width, height);

    // 2. Ethereal Mist (Screen to add atmosphere without washing out)
    ctx.globalCompositeOperation = 'screen';
    const pulse = Math.sin(time * 0.002) * 0.1 + 0.1;
    const grad = ctx.createRadialGradient(width / 2, height / 2, width * 0.2, width / 2, height / 2, width);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.0)');
    grad.addColorStop(1, `rgba(148, 163, 184, ${pulse})`);

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.restore();
};

export const drawScreenShatter = (ctx: CanvasRenderingContext2D, width: number, height: number, progress: number) => {
    if (progress <= 0) return;

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    const flashAlpha = Math.max(0, (progress - 0.8) * 5.0);
    if (flashAlpha > 0) {
        ctx.fillStyle = `rgba(255, 255, 255, ${flashAlpha})`;
        ctx.fillRect(0, 0, width, height);
    }

    if (progress < 0.95 && progress > 0.05) {
        ctx.beginPath();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = (1.0 - progress) * 150 * Math.sin(Math.PI * progress);
        ctx.moveTo(-50, height + 50);
        ctx.lineTo(width + 50, -50);
        ctx.stroke();
    }

    if (progress < 0.85) {
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = '#7f1d1d';
        for (let i = 0; i < 15; i++) {
            const seed = i * 1337;
            const size = (20 + (i * 5)) * progress;
            const t = (i / 15);
            const baseX = width * t;
            const baseY = height * (1 - t);
            const scatterX = Math.sin(seed) * 200;
            const scatterY = Math.cos(seed) * 200;
            ctx.beginPath();
            ctx.arc(baseX + scatterX, baseY + scatterY, size, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    ctx.restore();
};

export const drawDeathLine = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    ctx.save();
    ctx.translate(entity.pos.x, entity.pos.y);
    const scale = 1.0 + Math.sin(time * 0.2) * 0.1;
    ctx.scale(scale, scale);
    ctx.shadowColor = '#fff'; ctx.shadowBlur = 15;
    ctx.strokeStyle = '#fff'; ctx.lineCap = 'round';
    ctx.rotate(-Math.PI / 4);
    ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-25, 0); ctx.lineTo(25, 0); ctx.stroke();
    ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-35, 0); ctx.lineTo(35, 0); ctx.stroke();
    ctx.rotate(Math.PI / 2); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.stroke();
    ctx.restore();
};

export const drawVoidPresence = (ctx: CanvasRenderingContext2D, player: Entity, time: number) => {
    ctx.save();
    ctx.translate(player.pos.x, player.pos.y);
    const pulse = Math.sin(time * 0.1) * 2;
    ctx.fillStyle = '#000'; ctx.shadowBlur = 10; ctx.shadowColor = '#fff';
    ctx.beginPath(); ctx.arc(0, 0, 8 + pulse, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#000'; ctx.shadowBlur = 0;
    for (let i = 0; i < 3; i++) {
        const angle = (time * 0.05) + (i * (Math.PI * 2 / 3));
        const dist = 15 + Math.sin(time * 0.2 + i) * 5;
        ctx.beginPath(); ctx.arc(Math.cos(angle) * dist, Math.sin(angle) * dist, 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(0, 0, 20 + pulse * 0.5, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
};

export const drawVoidDash = (ctx: CanvasRenderingContext2D, player: Entity, time: number) => {
    ctx.save();
    ctx.translate(player.pos.x, player.pos.y);
    const angle = Math.atan2(player.velocity.y, player.velocity.x);
    ctx.rotate(angle);
    ctx.fillStyle = '#000'; ctx.shadowBlur = 10; ctx.shadowColor = '#fff';
    ctx.beginPath(); ctx.arc(0, 0, 10, Math.PI / 2, -Math.PI / 2);
    ctx.lineTo(-60, -2); ctx.lineTo(-60, 2); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 15; ctx.shadowColor = '#22d3ee'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-40, 0); ctx.stroke();
    ctx.fillStyle = '#000'; ctx.shadowBlur = 0;
    for (let i = 0; i < 5; i++) {
        const rX = -10 - Math.random() * 40; const rY = (Math.random() - 0.5) * 15;
        ctx.beginPath(); ctx.arc(rX, rY, Math.random() * 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
};

/**
 * 绘制极光效果 (Aurora)
 * @param ctx Context
 * @param width Map or Screen Width
 * @param height Map or Screen Height
 * @param time Time
 */
export const drawAurora = (ctx: CanvasRenderingContext2D, width: number, height: number, time: number) => {
    const t = time * 0.001;
    const gradient = ctx.createLinearGradient(0, 0, 0, height * 0.6);
    gradient.addColorStop(0, 'rgba(56, 189, 248, 0.0)');
    gradient.addColorStop(0.3, 'rgba(56, 189, 248, 0.15)');
    gradient.addColorStop(0.6, 'rgba(168, 85, 247, 0.15)');
    gradient.addColorStop(1, 'rgba(168, 85, 247, 0.0)');

    ctx.save();
    ctx.fillStyle = gradient;
    ctx.globalCompositeOperation = 'screen';

    ctx.beginPath();
    ctx.moveTo(0, height);
    // [PERF] Reduced sampling from 10px to 40px steps
    for (let x = 0; x <= width; x += 40) {
        const y = (height * 0.2) + Math.sin(x * 0.005 + t) * 50 + Math.sin(x * 0.01 + t * 2) * 30;
        ctx.lineTo(x, y);
    }
    ctx.lineTo(width, 0);
    ctx.lineTo(0, 0);
    ctx.fill();
    ctx.restore();
};
