/**
 * Dock Renderer - 码头渲染
 */

export const drawDock = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-20, -20, 40, 40);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(-18, -20, 4, 40);
    ctx.fillRect(-8, -20, 4, 40);
    ctx.fillRect(2, -20, 4, 40);
    ctx.fillRect(12, -20, 4, 40);
    ctx.fillStyle = '#451a03';
    ctx.beginPath(); ctx.arc(-20, -20, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(20, -20, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(-20, 20, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(20, 20, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
};
