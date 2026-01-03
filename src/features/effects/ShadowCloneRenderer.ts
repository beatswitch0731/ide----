
import { Entity } from '@/types';
import { drawHanLiSprite } from '@/src/features/player/PlayerRenderer';

// Shadow Clone Palette (Monochrome/Purple Tint)
const SHADOW_PALETTE = {
    SKIN: '#94a3b8',      // Slate 400
    HAIR: '#cbd5e1',      // Slate 300
    ROBE_BASE: '#475569', // Slate 600
    ROBE_INNER: '#334155',// Slate 700
    ROBE_DARK: '#1e293b', // Slate 800
    ACCENT: '#a855f7',    // Purple 500 (Ghostly Glow)
    GOURD: '#6b7280',     // Gray
    OUTLINE: '#ffffff'
};

export const drawShadowClone = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    ctx.save();

    // Ghostly Transparency
    ctx.globalAlpha = 0.7;

    // Pulse Effect
    const pulse = 1.0 + Math.sin(time * 0.1) * 0.05;
    ctx.scale(pulse, pulse);

    // Use Player Renderer with Shadow Palette
    drawHanLiSprite(ctx, entity, SHADOW_PALETTE, time);

    // Post-Render Glitch/Blur
    if (Math.random() > 0.9) {
        ctx.globalCompositeOperation = 'overlay';
        ctx.fillStyle = '#a855f7';
        ctx.fillRect(-20, -50, 40, 60);
    }

    ctx.restore();
};
