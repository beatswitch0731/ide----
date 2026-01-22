/**
 * Devil Boy - Abyssal Dash Visuals
 * 恶魔小子 - 深渊冲撞高级特效
 * 
 * Design Philosophy: "Phantom Drift"
 * - Chromatic Aberration Silhouette
 * - Motion Blur Stretch
 * - Void Glitch Texturing
 */

import { Entity } from '@/types';
import { AssetManager } from '@/services/AssetManager';

export const drawAbyssalAfterimage = (ctx: CanvasRenderingContext2D, p: Entity) => {
    // 1. Setup & Asset
    const sprite = AssetManager.get('BOSS_DEVIL_BOY_P1');
    if (!sprite) return;

    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    const maxDur = p.maxDuration || 20;
    const progress = 1 - ((p.duration || maxDur) / maxDur); // 0 -> 1 (Fading out)
    const alpha = Math.max(0, (1 - progress) * 0.6);

    // 2. Transform (Match Boss)
    // Scale must match valid DevilBoy render scale (3.2)
    const scale = 3.2;
    const facing = p.facing || 1;

    // Stretch effect based on velocity (fake "smear")
    // We assume the particle is stationary but represents a past frame. 
    // However, we can stretch it slightly in the direction of movement (or opposite) for flair.
    // Let's just pulsate scale slightly.
    const pulse = 1 + progress * 0.2;

    ctx.scale(facing * scale * pulse, scale * pulse);

    // 3. Render Silhouette (Chromatic Aberration)
    // We draw the sprite multiple times with different composite operations

    const frameW = 64; // Approximated from render.ts
    const frameH = 64;
    // We use a specific frame for the dash (Run/Dash frame)
    // Row 1 (Walk) or Row 2 (Attack) look best. Let's use Row 1 Col 2 (Side)
    // Assuming 4x4 sheet.
    const totalW = 'naturalWidth' in sprite ? sprite.naturalWidth : sprite.width;
    const totalH = 'naturalHeight' in sprite ? sprite.naturalHeight : sprite.height;
    const fW = totalW / 4;
    const fH = totalH / 4;

    // Choose Frame: Side View Run
    const row = 1;
    const col = 2; // Side

    // A. CYAN LAYER (Glitch Offset)
    ctx.globalAlpha = alpha * 0.8;
    ctx.globalCompositeOperation = 'source-over';

    // We want a solid color silhouette, not the texture.
    // Efficient way: Set shadowColor equal to shape, offset largely, clip? 
    // Or check if we can use 'source-in' with a filled rect?
    // Let's stick to drawing the image with a filter if possible, or just the image with tint.

    // Filter method (Expensive but looks great):
    // ctx.filter = `drop-shadow(2px 0px 0px #0ff)`; 
    // Actually, let's just draw the sprite with high contrast or tint.

    // Better: Draw Image, enable 'source-in' composite with a Rect of color.
    // But we need to do this in a scratch canvas or very carefully to not clip screen.
    // Fallback: Draw Ghostly Sprite.

    // --- DRAW 1: The "Ghost" ---
    ctx.globalAlpha = alpha;
    // Tint Purple/Blue
    ctx.filter = 'hue-rotate(180deg) brightness(1.5) contrast(1.2)';

    // Jitter
    const jx = (Math.random() - 0.5) * 4 * progress;
    const jy = (Math.random() - 0.5) * 4 * progress;

    ctx.drawImage(
        sprite,
        col * fW, row * fH, fW, fH,
        -32 + jx, -32 - 10 + jy, 64, 64 // Match render.ts translation logic (-32, -32 base)
    );

    // B. CHROMATIC EDGES
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha * 0.5;
    ctx.filter = 'hue-rotate(90deg) opacity(0.5)';
    ctx.drawImage(
        sprite,
        col * fW, row * fH, fW, fH,
        -32 + 5, -32 - 10, 64, 64
    );

    ctx.filter = 'none';

    ctx.restore();
};
