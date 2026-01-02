import { ASCENSION_CONFIG, INTERNAL_HEIGHT } from '@/constants';
import { Entity } from '@/types';
import { LandingState } from './AscensionLogic';

/**
 * Renders the Cinematic Landing Visuals (Wind, Beam, Shockwave)
 */
export function renderLanding(
    ctx: CanvasRenderingContext2D,
    landingState: LandingState,
    player: Entity,
    props: Entity[], // Changed to Entity[]
    cameraY: number
) {
    if (!landingState.active) return;

    const ls = landingState;
    const { CYAN, GOLD } = ASCENSION_CONFIG.COLORS;

    // [FIX] Follow Player strictly (User Request)
    // Removed Altar locking to ensure visuals track character
    const visualCenter = { x: player.pos.x, y: player.pos.y };

    ctx.save();

    // 1. BEAM DOWN (During Descent)
    if (ls.timer < ls.duration) {
        const alpha = Math.min(1, ls.timer / 500); // Fade in
        ctx.globalCompositeOperation = 'lighter'; // Additive Glow

        // Outer Cyan
        ctx.fillStyle = `rgba(34, 211, 238, ${0.3 * alpha})`;
        ctx.fillRect(visualCenter.x - 70, cameraY, 140, INTERNAL_HEIGHT);

        // Core White
        ctx.fillStyle = `rgba(255, 255, 255, ${0.6 * alpha})`;
        ctx.fillRect(visualCenter.x - 30, cameraY, 60, INTERNAL_HEIGHT);

        ctx.globalCompositeOperation = 'source-over';
    }
    // 2. IMPACT SHOCKWAVE (High Fidelity Spirit Ripple)
    else if (ls.dustSpawned) {
        const impactTime = ls.timer - ls.duration;
        const waveAlpha = Math.max(0, 1 - impactTime / 800);
        // Reduced max radius as requested
        const waveR = 20 + impactTime * 0.8;

        if (waveAlpha > 0) {
            ctx.save();
            // Flatten perspective
            ctx.translate(visualCenter.x, visualCenter.y);
            ctx.scale(1, 0.5);

            // Main Ring Gradient
            const grad = ctx.createRadialGradient(0, 0, waveR * 0.8, 0, 0, waveR);
            grad.addColorStop(0, 'rgba(34, 211, 238, 0)');
            grad.addColorStop(0.5, `rgba(34, 211, 238, ${waveAlpha * 0.5})`);
            grad.addColorStop(1, `rgba(255, 255, 255, ${waveAlpha})`);

            ctx.beginPath();
            ctx.arc(0, 0, waveR, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(255, 255, 255, ${waveAlpha})`;
            ctx.lineWidth = 2 * waveAlpha;
            ctx.stroke();

            // Fill
            ctx.fillStyle = grad;
            ctx.fill();

            ctx.restore();
        }
    }

    // 3. WIND LINES (Gold/Cyan)
    ctx.translate(visualCenter.x, visualCenter.y);
    ls.windParticles.forEach(p => {
        const localY = p.y - 300;
        const alpha = Math.min(1, Math.max(0, 1 - Math.abs(localY) / 300));
        ctx.globalAlpha = alpha * 0.8;
        // Mix Cyan and Gold based on random index
        ctx.fillStyle = Math.random() > 0.5 ? GOLD : CYAN;
        ctx.fillRect(p.x, localY, 2 + Math.random(), p.len);
    });
    ctx.restore();
}
