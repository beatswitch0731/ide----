import { Entity } from '@/types';

/**
 * 墨·踏浪 (Ink Rider) - Visual Surf Effect & Render Logic
 * 
 * V19.5 REFACTOR: "No Highlight"
 * - Addressing "Elliptical Thing": Removed the Top Specular Highlight ellipse.
 * - Base: V19 Luminous Tide (Bright Cyan, Glow, Wet Edge).
 * - Removed: The 'elliptical thing' on top of the ink body.
 */
export const drawInkRider = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    // Dynamic Rotation
    const angle = (p.velocity && (Math.abs(p.velocity.x) > 0.1 || Math.abs(p.velocity.y) > 0.1))
        ? Math.atan2(p.velocity.y, p.velocity.x)
        : 0;
    ctx.rotate(angle);

    const t = time * 0.05;

    // --- LAYER 1: BASE OCEAN (The Canvas) ---
    ctx.scale(1.4, 1.4);
    const breath = 1 + Math.sin(t * 1.5) * 0.02;
    ctx.scale(breath, breath);

    // Dark Ink Pool
    ctx.shadowBlur = 35;
    ctx.shadowColor = '#06b6d4'; // Cyan 500 Glow
    ctx.fillStyle = 'rgba(2, 6, 23, 0.95)'; // Deepest Black

    ctx.beginPath();
    ctx.ellipse(0, 0, 54, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    // --- HELPER: WAVY PATH GENERATOR ---
    const createWavyPath = (radiusX: number, radiusY: number, offsetTime: number) => {
        const segments = 120;
        ctx.beginPath();
        for (let i = 0; i <= segments; i++) {
            const theta = (i / segments) * Math.PI * 2;

            // "Fusion Wave" Logic
            const wobble = Math.sin(theta * 3 + t * 2) * 1.5;
            const ripple = Math.sin(theta * 12 - t * 5) * 1.5;

            const rOffset = wobble + ripple;

            const x = (radiusX + rOffset) * Math.cos(theta);
            const y = (radiusY + rOffset * 0.5) * Math.sin(theta);

            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.closePath();
    };

    // --- LAYER 2: THE LUMINOUS RIPPLES (Bright & Textured) ---
    for (let j = 0; j < 3; j++) {
        const rX = 50 + j * 6;
        const rY = 22 + j * 3;

        const alpha = (1 - j / 3) * 0.8;

        ctx.shadowBlur = 8 + j * 4;
        ctx.shadowColor = '#22d3ee';
        ctx.strokeStyle = `rgba(165, 243, 252, ${alpha})`;

        ctx.lineWidth = 2.5 - j * 0.5;

        createWavyPath(rX, rY, t - j * 0.5);
        ctx.stroke();
    }

    // --- LAYER 3: THE INK BODY (Submerged & Wet) ---
    const bodyGrad = ctx.createLinearGradient(0, 20, 0, -20);
    bodyGrad.addColorStop(0, '#020617');   // Black
    bodyGrad.addColorStop(0.5, '#0f172a'); // Slate
    bodyGrad.addColorStop(1, '#334155');   // Reflection

    ctx.shadowBlur = 0;
    ctx.fillStyle = bodyGrad;
    createWavyPath(48, 20, t);
    ctx.fill();

    // Wet Edge Highlight (The Outline)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // --- LAYER 4: INTERNAL FLOW (Silky Wash) ---
    ctx.save();
    ctx.clip();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 1.5;

    for (let i = 0; i < 6; i++) {
        const xOff = (t * 15 + i * 25) % 150;
        const xPos = 60 - xOff;

        ctx.beginPath();
        const yWiggle = Math.sin(xPos * 0.1 + t * 3) * 4;
        ctx.moveTo(xPos, -20);
        ctx.quadraticCurveTo(xPos - 5, yWiggle, xPos, 20);
        ctx.stroke();
    }

    // [V19.5] Removed Top Specular Highlight (The "Elliptical Thing")

    ctx.restore();

    ctx.restore();
};
