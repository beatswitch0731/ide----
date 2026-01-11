
/**
 * Jiu Qi (Nine Breaths) Finisher - Procedural Chinese Aesthetic Renderer
 * "The Array of Heaven"
 */
export const renderJiuQi = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    // Phase calculation
    const maxDur = p.maxDuration || 80;
    const progress = 1 - ((p.duration || 0) / maxDur); // 0 -> 1
    const fadeOut = p.duration! < 20 ? p.duration! / 20 : 1.0;

    // Scale pulsation: 1.0 -> 1.2 -> 0.0 (impact)
    const pulse = 1 + Math.sin(time / 10) * 0.05;
    const expand = progress < 0.2 ? progress * 5 : 1.0; // Quick pop in
    const radius = (p.radius || 200) * pulse * expand;

    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    ctx.globalAlpha = fadeOut;

    // --- Layer 1: Ink Wash Background (Watery, Dark) ---
    ctx.save();
    ctx.rotate(-time / 200);
    ctx.globalAlpha = 0.4 * fadeOut;
    // Simulate ink stroke with multiple offset circles
    for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        const deformation = Math.sin(i * 30 + time / 50) * 10;
        ctx.arc(0, 0, radius * 0.9 + deformation, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(10, 10, 10, ${0.2 - i * 0.03})`;
        ctx.lineWidth = 15 + i * 5;
        ctx.stroke();
    }
    ctx.restore();

    // --- Layer 2: Cinnabar Bagua Array (The Trigrams) ---
    ctx.save();
    ctx.rotate(time / 150); // Slow rotation
    const trigramCount = 8;
    const trigramRadius = radius * 0.75;

    ctx.strokeStyle = '#ef4444'; // Cinnabar Red (Tailwind red-500)
    ctx.lineWidth = 4;
    ctx.shadowColor = '#b91c1c'; // Darker Red Glow
    ctx.shadowBlur = 10;

    for (let i = 0; i < trigramCount; i++) {
        ctx.save();
        ctx.rotate((i / trigramCount) * Math.PI * 2);
        ctx.translate(0, -trigramRadius);

        // Draw Trigram Lines (Simplified representation - alternating solid/broken)
        // Solid: ───
        // Broken: ─ ─
        const isBroken = i % 2 === 0; // Alternate patterning
        const w = 24;
        const h = 5;
        const gap = 8;

        // Top Line
        if (i % 3 === 0) renderBrokenLine(ctx, w, h); else renderSolidLine(ctx, w, h);
        ctx.translate(0, gap);
        // Mid Line
        if (i % 3 === 1) renderBrokenLine(ctx, w, h); else renderSolidLine(ctx, w, h);
        ctx.translate(0, gap);
        // Bot Line
        if (i % 3 === 2) renderBrokenLine(ctx, w, h); else renderSolidLine(ctx, w, h);

        ctx.restore();
    }

    // Inner Ring
    ctx.beginPath();
    ctx.arc(0, 0, trigramRadius - 40, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#fbbf24'; // Gilded Gold
    ctx.stroke();

    ctx.restore();

    // --- Layer 3: The "Qi" Core (Golden/Red Gradient) ---
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 0.5);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 0.9)'); // Bright Center
    gradient.addColorStop(0.3, 'rgba(251, 191, 36, 0.6)'); // Gold
    gradient.addColorStop(0.7, 'rgba(239, 68, 68, 0.2)'); // Red Fade
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.5, 0, Math.PI * 2);
    ctx.fill();

    // --- Layer 4: Floating Runes/Particles ---
    // Floating "Chi" particles ascending
    ctx.globalCompositeOperation = 'source-over';
    const pTime = Math.floor(time / 5);
    for (let i = 0; i < 8; i++) {
        const offset = (i / 8) * Math.PI * 2;
        const particleR = 100 * Math.sin(time / 100 + offset); // Spiraling in/out
        const angle = time / 50 + offset;
        const px = Math.cos(angle) * particleR;
        const py = Math.sin(angle) * particleR;

        ctx.fillStyle = '#fcd34d'; // Gold
        ctx.globalAlpha = 0.8 * fadeOut;
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
};

// Helper: Draw Solid Trigram Line
const renderSolidLine = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.beginPath();
    ctx.rect(-w / 2, -h / 2, w, h);
    ctx.fill();
    ctx.stroke();
};

// Helper: Draw Broken Trigram Line
const renderBrokenLine = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const halfW = (w - 6) / 2; // 6px gap
    ctx.beginPath();
    ctx.rect(-w / 2, -h / 2, halfW, h);
    ctx.rect(6 / 2, -h / 2, halfW, h);
    ctx.fill();
    ctx.stroke();
};
