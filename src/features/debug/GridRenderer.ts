import { Vector2 } from "@/types";
import { MAP_WIDTH, MAP_HEIGHT, TILE_SIZE } from "@/constants";

/**
 * HIGH-PERFORMANCE Renders a high-tech "Virtual Simulation" grid background for Training Mode.
 * Optimized for minimal CPU/GPU overhead.
 */
let cachedGradient: CanvasGradient | null = null;
let lastWidth = 0;
let lastHeight = 0;

export const drawGridBackground = (ctx: CanvasRenderingContext2D, width: number, height: number, camera: Vector2, time: number) => {
    // 1. Ultra-Performance Solid Background
    ctx.fillStyle = '#0f172a'; // Slate-900 (Solid, no gradient)
    ctx.fillRect(0, 0, width, height);

    // 2. Sparse Grid (Major Only)
    const GRID_SIZE = 400; // Very large cells = fewer lines
    const offX = -camera.x % GRID_SIZE;
    const offY = -camera.y % GRID_SIZE;

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.1)';
    ctx.lineWidth = 2; // Thicker but fewer lines
    ctx.beginPath();

    // Only ~5 vertical lines at 1080p width
    for (let x = offX; x < width; x += GRID_SIZE) {
        ctx.moveTo(x, 0); ctx.lineTo(x, height);
    }
    // Only ~3 horizontal lines at 1080p height
    for (let y = offY; y < height; y += GRID_SIZE) {
        ctx.moveTo(0, y); ctx.lineTo(width, y);
    }
    ctx.stroke();

    // 3. Center Crosshair (Context-free)
    const cx = (MAP_WIDTH * TILE_SIZE) / 2 - camera.x;
    const cy = (MAP_HEIGHT * TILE_SIZE) / 2 - camera.y;

    if (cx > -50 && cx < width + 50 && cy > -50 && cy < height + 50) {
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - 20, cy); ctx.lineTo(cx + 20, cy);
        ctx.moveTo(cx, cy - 20); ctx.lineTo(cx, cy + 20);
        ctx.stroke();
    }
};
