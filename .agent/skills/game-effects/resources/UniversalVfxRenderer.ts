// [TEMPLATE] Copy this logic into your renderer
// Note: This is a standalone template. Replace 'any' with your actual 'Entity' type.

interface Entity {
    pos: { x: number, y: number };
    radius?: number;
}

/**
 * Universal Renderer for 30-Frame VFX Assets
 * Implements the "Liquid Motion" Standard
 */
export const renderVfx30 = (
    ctx: CanvasRenderingContext2D,
    sheet: HTMLImageElement | HTMLCanvasElement,
    p: Entity,
    progress: number
) => {
    // LAYOUT CONSTANTS
    const COLS = 5;
    const ROWS = 6;
    const TOTAL_FRAMES = 30;

    // 1. Frame Selection (Linear for max speed sensation)
    const frameIndex = Math.min(TOTAL_FRAMES - 1, Math.floor(progress * TOTAL_FRAMES));

    const col = frameIndex % COLS;
    const row = Math.floor(frameIndex / COLS);

    const fw = sheet.width / COLS;
    const fh = sheet.height / ROWS;

    // 2. Procedural Polish
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    // Fade In (First 20%)
    if (progress < 0.2) {
        ctx.globalAlpha = progress / 0.2;
    }

    // Squash & Stretch (First 30%)
    const baseScale = p.radius ? (p.radius * 2) / fw : 1.0;
    let sy = baseScale;
    let sx = baseScale;

    if (progress < 0.3) {
        const str = 1 + (progress / 0.3) * 0.2; // Stretch Y
        sy *= str;
        sx *= (1 / Math.sqrt(str)); // Squash X to preserve volume
    }

    // Blend Mode
    ctx.globalCompositeOperation = 'lighter'; // or 'source-over'

    // Draw Anchored at Bottom Center
    ctx.drawImage(sheet, col * fw, row * fh, fw, fh, -fw * sx / 2, -fh * sy, fw * sx, fh * sy);

    ctx.restore();
};
