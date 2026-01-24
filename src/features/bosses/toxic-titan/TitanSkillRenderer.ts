/**
 * Toxic Titan Skill Renderer
 * 剧毒领主技能渲染器 (Feature-Slice)
 * 
 * Includes:
 * 1. Meltdown (Radiation Ring based)
 * 2. Sludge Eruption (Bubble & Column sprites)
 */

import { Entity } from '@/types';
import { AssetManager } from '@/services/AssetManager';

// ============================================================
// Meltdown (核心熔毁)
// ============================================================

export const renderMeltdown = (ctx: CanvasRenderingContext2D, boss: Entity, time: number) => {
    const mods = (boss.modifiers || {}) as any;
    if (mods.aiState !== 'MELTDOWN') return;

    const ringAsset = AssetManager.get('VFX_TOXIC_RAD_RING');
    if (!ringAsset) return;

    ctx.save();
    ctx.translate(boss.pos.x, boss.pos.y);

    // Dynamic Pulsing Logic
    // Spin slowly, scale pulsates 0.8 -> 1.5
    const phase = (mods.stateTimer || 0) / 3000; // 0 to 1 over 3s
    const pulse = Math.sin(time * 0.01) * 0.2 + 1.2;

    // Scale up as ability channels
    const radius = 200 * pulse * (0.5 + phase * 0.5);

    ctx.rotate(time * 0.005);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.8;

    // Draw Ring - ISOMETRIC PROJECTION
    // Flatten Y to make it lie on the ground
    ctx.save();
    ctx.scale(1, 0.5);
    ctx.drawImage(ringAsset, -radius, -radius, radius * 2, radius * 2);
    ctx.restore();

    // Inner frantic ring (smaller, faster, counter-rotate)
    ctx.save();
    ctx.rotate(time * -0.02);
    ctx.scale(0.6, 0.6);
    ctx.globalAlpha = 0.5;
    ctx.drawImage(ringAsset, -radius, -radius, radius * 2, radius * 2);
    ctx.restore();

    // Screen tint overlay integration (simulated via large soft radial)
    const overlayR = radius * 3;
    const grad = ctx.createRadialGradient(0, 0, radius, 0, 0, overlayR);
    grad.addColorStop(0, 'rgba(190, 242, 100, 0.2)'); // Lime
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, overlayR, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
};

// ============================================================
// Sludge Eruption (淤泥喷发)
// ============================================================

// Telegraph Phase (Warning on ground)
// Telegraph Phase (Warning on ground)
export const renderSludgeTelegraph = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => {
    // REPLACED: User requested NO telegraph graphics. 
    // Just the sequence content (Geyser) will play after delay.
    return;
};

// Burst Phase (Active Damage Zone)
export const renderSludgeGeyser = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => {
    // Try V4 Sprite Sheet first
    const sheet = AssetManager.get('VFX_TOXIC_GEYSER_V3');

    // Note: chromaKey processed assets are HTMLCanvasElement, not HTMLImageElement
    if (sheet && (sheet instanceof HTMLImageElement || sheet instanceof HTMLCanvasElement)) {
        // === SPRITE SHEET ANIMATION (V6 Asset: 5 cols x 6 rows = 30 frames) ===
        ctx.save();
        ctx.translate(p.pos.x, p.pos.y);

        const maxDur = p.maxDuration || 500;
        const progress = 1 - (p.duration! / maxDur); // 0 -> 1

        // Frame Selection (V6 Asset: 5 cols x 6 rows = 30 frames)
        // Linear sampling for consistent 60fps/75fps playback without stalling end frames
        const totalFrames = 30;
        const cols = 5;
        const rows = 6;

        // Frame Selection (30 Frames)
        // CUSTOM TIMING CURVE: Fast Rise -> Hangtime at Peak -> Fast Collapse

        let curvedP = progress;

        // 1. Rise Phase (0 -> 0.25): Fast burst
        if (progress < 0.25) {
            curvedP = progress * 1.6; // Reach 0.4 at p=0.25
        }
        // 2. Hangtime Phase (0.25 -> 0.5): Slow motion at peak
        else if (progress < 0.5) {
            curvedP = 0.4 + (progress - 0.25) * 0.8;
        }
        // 3. Collapse Phase (0.5 -> 1.0): SLOW sinking, not abrupt
        else {
            // Map input [0.5, 1.0] to output [0.6, 1.0] -> SLOW (0.8x speed)
            curvedP = 0.6 + (progress - 0.5) * 0.8;
        }

        const frameIndex = Math.min(totalFrames - 1, Math.floor(curvedP * totalFrames));

        const col = frameIndex % cols;
        const row = Math.floor(frameIndex / cols);

        const fw = sheet.width / cols;
        const fh = sheet.height / rows;

        // Scale to match game world size
        const targetW = (p.radius || 60) * 3.0;
        let scale = targetW / fw;

        // Procedural Stretch (Squash & Stretch)
        // Adds sub-frame smoothness during the rapid burst phase
        if (progress < 0.3) {
            // Explosive stretch up
            const stretch = 1 + (progress / 0.3) * 0.2; // 1.0 -> 1.2
            ctx.scale(1, stretch);
            // Compensate Y position to keep base anchored
            // (Simplification: just stretching creates a nice pop effect)
        }

        // Rising animation: Removed. The sprite sheet v4 contains the full eruption motion.
        // We rely solely on frame updates for the physics feel.
        const yOffset = 0;

        // Smooth Fade In (First 20% of duration)
        // Prevents the "pop-in" feeling at frame 0
        let fadeAlpha = 1.0;
        if (progress < 0.2) {
            fadeAlpha = progress / 0.2;
        }
        // Smooth Fade Out (Last 10%)
        else if (progress > 0.9) {
            fadeAlpha = 1 - (progress - 0.9) / 0.1;
        }

        ctx.globalAlpha = fadeAlpha;
        ctx.globalCompositeOperation = 'lighter';

        // Draw sprite frame (anchored at bottom center)
        ctx.drawImage(
            sheet,
            col * fw, row * fh, fw, fh,
            -targetW / 2, -fh * scale + yOffset, targetW, fh * scale
        );

        ctx.restore();
    }

    // If V5 sprite sheet not available, skip rendering (no fallback)

    // Splash particles (shared for both paths)
    const dropAsset = AssetManager.get('VFX_SLUDGE_DROPLET');
    const maxDur = p.maxDuration || 500;
    const progress = 1 - (p.duration! / maxDur);

    if (progress < 0.4 && dropAsset) {
        ctx.save();
        ctx.translate(p.pos.x, p.pos.y);

        const w = (p.radius || 60) * 3.0;
        const h = w * 1.3;

        for (let i = 0; i < 6; i++) {
            const seed = (p.id ? parseInt(p.id.slice(-3)) : 0) + i * 123;
            const rand = (s: number) => ((Math.sin(s) * 43758.5453) % 1 + 1) % 1;

            const r1 = rand(seed);
            const r2 = rand(seed + 1);
            const r3 = rand(seed + 2);

            const limitT = 0.4;
            const t = progress / limitT;

            const vx = (r1 - 0.5) * w * 0.8;
            const vy = -h * (0.5 + r2 * 0.5);
            const gravity = h * 1.5;

            const currX = vx * t;
            const currY = vy * t + 0.5 * gravity * t * t;

            const pScale = (0.3 + r3 * 0.4) * (1 - t * 0.5);
            const pAlpha = 1 - t * t;

            ctx.save();
            ctx.translate(currX, currY - h * 0.2);
            ctx.rotate(t * (r1 > 0.5 ? 2 : -2) + r2 * 10);
            ctx.scale(pScale, pScale);
            ctx.globalAlpha = pAlpha;

            const dSize = 32;
            ctx.drawImage(dropAsset, -dSize / 2, -dSize / 2, dSize, dSize);
            ctx.restore();
        }

        ctx.restore();
    }
};
