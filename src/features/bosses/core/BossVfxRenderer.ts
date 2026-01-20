import { Vector2 } from '@/types';

/**
 * Boss VFX Renderer
 * 
 * 包含 Boss 技能的高级视觉特效库
 * 遵循 "Mystic Craft" 管线：
 * 1. 程序化生成 (Procedural Generation)
 * 2. 运行时混合 (Runtime Blending)
 * 3. 动态演化 (Visual Evolution)
 */

// ==========================================
// 1. TOXIC TITAN - EARTH FISSURE
// ==========================================
export const drawFissure = (
    ctx: CanvasRenderingContext2D,
    start: Vector2,
    length: number,
    angle: number,
    progress: number, // 0 to 1
    color: string = '#22c55e',
    glowColor: string = '#4ade80'
) => {
    if (progress <= 0) return;

    ctx.save();
    ctx.translate(start.x, start.y);
    ctx.rotate(angle);

    const steps = 10;
    const stepLen = length / steps;
    const maxLen = length * progress;

    // Main Crack
    ctx.beginPath();
    ctx.moveTo(0, 0);

    let jaggedness = 20;
    let currentX = 0;

    for (let i = 1; i <= steps; i++) {
        const x = i * stepLen;
        if (x > maxLen) break;

        const yOffset = (Math.random() - 0.5) * jaggedness;
        ctx.lineTo(x, yOffset);
        currentX = x;
        jaggedness *= 0.8; // Taper off jitter
    }

    ctx.lineWidth = 4 * (1 - progress * 0.5) + 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Core (Dark)
    ctx.strokeStyle = '#14532d'; // Dark Green
    ctx.stroke();

    // Inner Glow
    ctx.globalCompositeOperation = 'lighter';
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 15;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Side Cracks (Branching)
    if (progress > 0.3) {
        ctx.beginPath();
        const branchCount = 3;
        for (let j = 0; j < branchCount; j++) {
            const bx = (j + 1) * (length / (branchCount + 1));
            if (bx > maxLen) break;
            const by = (Math.random() - 0.5) * 10;
            ctx.moveTo(bx, by);
            ctx.lineTo(bx + 30, by + (j % 2 === 0 ? 20 : -20));
        }
        ctx.lineWidth = 1;
        ctx.stroke();
    }

    ctx.restore();
};


// ==========================================
// 2. DEVIL BOY - VOID GLITCH
// ==========================================
export const drawGlitchAura = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    color: string
) => {
    ctx.save();
    ctx.translate(x, y);

    const time = Date.now() * 0.01;

    // RGB Split / Chromatic Aberration
    ctx.globalCompositeOperation = 'screen';

    // Red Channel Shift
    ctx.fillStyle = 'rgba(239, 68, 68, 0.4)'; // Red
    const rOffset = Math.sin(time * 5) * 4;
    ctx.beginPath();
    ctx.arc(rOffset, 0, radius, 0, Math.PI * 2);
    ctx.fill();

    // Blue Channel Shift
    ctx.fillStyle = 'rgba(59, 130, 246, 0.4)'; // Blue
    const bOffset = Math.cos(time * 4) * 4;
    ctx.beginPath();
    ctx.arc(0, bOffset, radius, 0, Math.PI * 2);
    ctx.fill();

    // [REMOVED] Digital Artifacts (Rectangles) - Was causing visual bugs

    // Scanlines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1;
    for (let i = -radius; i < radius; i += 4) {
        ctx.beginPath();
        ctx.moveTo(-radius, i);
        ctx.lineTo(radius, i);
        ctx.stroke();
    }

    ctx.restore();
};

export const drawPixelTrail = (
    ctx: CanvasRenderingContext2D,
    history: { x: number, y: number }[],
    color: string
) => {
    if (history.length < 2) return;

    ctx.fillStyle = color;
    for (let i = 0; i < history.length; i++) {
        const pos = history[i];
        const size = (i / history.length) * 8; // Tapering
        const alpha = (i / history.length) * 0.5;

        ctx.globalAlpha = alpha;
        // Draw pixelated squares instead of circles
        ctx.fillRect(pos.x - size / 2, pos.y - size / 2, size, size);
    }
    ctx.globalAlpha = 1.0;
};


// ==========================================
// 3. ROTTING SHOGUN - INK STROKES
// ==========================================
export const drawInkStroke = (
    ctx: CanvasRenderingContext2D,
    start: Vector2,
    end: Vector2,
    width: number,
    color: string
) => {
    const dist = Math.hypot(end.x - start.x, end.y - start.y);
    const angle = Math.atan2(end.y - start.y, end.x - start.x);

    ctx.save();
    ctx.translate(start.x, start.y);
    ctx.rotate(angle);

    const steps = Math.ceil(dist / 4);

    for (let i = 0; i < steps; i++) {
        const t = i / steps;
        const radius = width * (1 - Math.pow(t - 0.5, 2) * 2) * (0.8 + Math.random() * 0.4);

        const alpha = Math.random() * 0.5 + 0.5;
        ctx.fillStyle = color;
        ctx.globalAlpha = alpha;

        const noiseY = (Math.random() - 0.5) * width * 0.5;
        ctx.beginPath();
        ctx.arc(i * 4, noiseY, radius, 0, Math.PI * 2);
        ctx.fill();

        // Splatters
        if (Math.random() < 0.1) {
            const r = Math.random() * radius * 0.5;
            const d = (Math.random() - 0.5) * width * 2;
            ctx.beginPath();
            ctx.arc(i * 4, d, r, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    ctx.restore();
};
