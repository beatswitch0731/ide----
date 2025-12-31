
import { Entity, BuildingType, DecorationType } from '../../../types';
import { TILE_SIZE } from '../../../constants';

// --- VISUAL CONSTANTS ---
const PALETTE = {
    WALL_WHITE: '#fdfbf7', // Warm white plaster
    WALL_SHADOW: '#e7e5e4',
    TIMBER_DARK: '#451a03', // Dark wood columns
    TIMBER_RED: '#991b1b', // Red lacquered wood (Brighter)
    ROOF_DARK: '#1e293b', // Dark slate tiles
    ROOF_HIGHLIGHT: '#334155',
    ROOF_RIDGE: '#0f172a',
    GOLD: '#f59e0b',
    LANTERN_RED: '#dc2626',
    LANTERN_GLOW: '#fef08a'
};

// Helper: Deterministic Random to prevent flickering during render loop
const pseudoRand = (co: number) => {
    return Math.abs(Math.sin(co * 12.9898) * 43758.5453) % 1;
};

// --- ELEMENTAL STYLES CONFIGURATION ---
const ELEMENT_CONFIG = [
    // 0: Metal (金) - Sharp, Lightning, White/Gold
    {
        id: 'METAL',
        colors: {
            core: '#ffffff', glow: '#facc15', trail: '#fbbf24',
            dark: '#854d0e', hilt: '#e2e8f0'
        },
        bladeShape: 'SHARP',
        particleType: 'LIGHTNING'
    },
    // 1: Wood (木) - Vitality, Leaves, Emerald/Teal
    {
        id: 'WOOD',
        colors: {
            core: '#d1fae5', glow: '#34d399', trail: '#10b981',
            dark: '#064e3b', hilt: '#78350f'
        },
        bladeShape: 'SLENDER',
        particleType: 'LEAF'
    },
    // 2: Water (水) - Fluid, Bubbles, Cyan/Blue
    {
        id: 'WATER',
        colors: {
            core: '#cffafe', glow: '#38bdf8', trail: '#0ea5e9',
            dark: '#1e3a8a', hilt: '#0c4a6e'
        },
        bladeShape: 'WAVY',
        particleType: 'BUBBLE'
    },
    // 3: Fire (火) - Intense, Embers, Red/Orange
    {
        id: 'FIRE',
        colors: {
            core: '#fef3c7', glow: '#ef4444', trail: '#f97316',
            dark: '#7f1d1d', hilt: '#450a0a'
        },
        bladeShape: 'BROAD',
        particleType: 'EMBER'
    },
    // 4: Earth (土) - Heavy, Rocks, Amber/Brown
    {
        id: 'EARTH',
        colors: {
            core: '#fffbeb', glow: '#d97706', trail: '#b45309',
            dark: '#451a03', hilt: '#78350f'
        },
        bladeShape: 'HEAVY',
        particleType: 'ROCK'
    }
];

// --- PRIMITIVE HELPERS ---

const drawShadow = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number) => {
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath();
    ctx.ellipse(x, y, w / 2 + 4, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
};

const drawWaterRipple = (ctx: CanvasRenderingContext2D, x: number, y: number, t: number, size: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.3); // Perspective
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
    ctx.lineWidth = 2;
    const r = size + Math.sin(t) * 2;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
};

const drawCrateStack = (ctx: CanvasRenderingContext2D, x: number, y: number, height: number) => {
    ctx.save();
    ctx.translate(x, y);
    const w = 24;
    const h = 24;

    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(0, 8, 20, 8, 0, 0, Math.PI * 2); ctx.fill();

    for (let i = 0; i < height; i++) {
        const offset = (i % 2 === 0) ? 0 : 5;
        const cy = -i * 20;

        ctx.fillStyle = '#b45309';
        ctx.fillRect(-w / 2 + offset, cy - h, w, h);

        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 2;
        ctx.strokeRect(-w / 2 + offset, cy - h, w, h);

        ctx.beginPath();
        ctx.moveTo(-w / 2 + offset, cy - h); ctx.lineTo(-w / 2 + offset + w, cy);
        ctx.moveTo(-w / 2 + offset + w, cy - h); ctx.lineTo(-w / 2 + offset, cy);
        ctx.stroke();

        // Top highlight
        ctx.fillStyle = '#d97706';
        ctx.beginPath();
        ctx.moveTo(-w / 2 + offset, cy - h);
        ctx.lineTo(-w / 2 + offset + 5, cy - h - 8);
        ctx.lineTo(-w / 2 + offset + w + 5, cy - h - 8);
        ctx.lineTo(-w / 2 + offset + w, cy - h);
        ctx.fill();
        ctx.stroke();
    }
    ctx.restore();
};

const drawStairs = (ctx: CanvasRenderingContext2D, centerX: number, topY: number, width: number, steps: number = 3) => {
    const stepH = 4;
    for (let i = 0; i < steps; i++) {
        const currentW = width + (i * 8);
        const currentY = topY + (i * stepH);
        ctx.fillStyle = i % 2 === 0 ? '#334155' : '#1e293b';
        ctx.fillRect(centerX - currentW / 2, currentY, currentW, stepH);
    }
};

const drawLantern = (ctx: CanvasRenderingContext2D, x: number, y: number, time: number, seed: number) => {
    ctx.save();
    ctx.translate(x, y);

    const sway = Math.sin(time * 0.003 + seed) * 0.15;
    ctx.rotate(sway);

    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 10); ctx.stroke();

    ctx.translate(0, 10);
    const pulse = 1.0 + Math.sin(time * 0.005 + seed) * 0.1;

    ctx.shadowBlur = 10;
    ctx.shadowColor = PALETTE.LANTERN_RED;

    ctx.fillStyle = PALETTE.LANTERN_RED;
    ctx.beginPath();
    ctx.ellipse(0, 8, 10, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 5;
    ctx.shadowColor = PALETTE.LANTERN_GLOW;
    ctx.fillStyle = `rgba(254, 240, 138, ${0.3 * pulse})`;
    ctx.beginPath();
    ctx.ellipse(0, 8, 6, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#451a03';
    ctx.fillRect(-6, -4, 12, 3);
    ctx.fillRect(-6, 18, 12, 3);

    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2;
    const wind = Math.sin(time * 0.005 + seed * 2) * 3;
    ctx.beginPath(); ctx.moveTo(0, 21); ctx.quadraticCurveTo(wind, 28, wind * 1.5, 35); ctx.stroke();

    ctx.restore();
};

const drawBanner = (ctx: CanvasRenderingContext2D, x: number, y: number, label: string, color: string, time: number) => {
    ctx.save();
    ctx.translate(x, y);
    const wave = Math.sin(time * 0.002) * 2;

    ctx.fillStyle = '#57534e';
    ctx.fillRect(0, 0, 4, 60);

    ctx.translate(2, 5);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(28, 2);
    ctx.lineTo(28 + wave, 45);
    ctx.lineTo(0, 42);
    ctx.fill();

    ctx.strokeStyle = PALETTE.GOLD;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = PALETTE.GOLD;
    ctx.font = 'bold 18px serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, 14, 28);

    ctx.restore();
};

const drawChineseRoof = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, type: 'HIP' | 'GABLE', roofColor?: string) => {
    ctx.save();
    ctx.translate(x, y);

    const eaveW = w * 0.1;

    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 5, 5);
    ctx.lineTo(w / 2 - 5, 5);
    ctx.lineTo(w / 2, 15);
    ctx.lineTo(-w / 2, 15);
    ctx.fill();

    const baseColor = roofColor || PALETTE.ROOF_DARK;
    const grad = ctx.createLinearGradient(0, -h, 0, 0);
    grad.addColorStop(0, PALETTE.ROOF_HIGHLIGHT);
    grad.addColorStop(1, baseColor);
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.moveTo(-w / 2 + eaveW, -h);
    ctx.lineTo(w / 2 - eaveW, -h);
    ctx.quadraticCurveTo(w / 2, -h * 0.5, w / 2 + eaveW, 0);
    ctx.lineTo(-w / 2 - eaveW, 0);
    ctx.quadraticCurveTo(-w / 2, -h * 0.5, -w / 2 + eaveW, -h);
    ctx.fill();

    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.lineWidth = 2;
    const tileCount = Math.floor(w / 12);
    for (let i = 0; i <= tileCount; i++) {
        const tx = (-w / 2 - eaveW) + (i * ((w + eaveW * 2) / tileCount));
        ctx.beginPath();
        ctx.moveTo(tx * 0.7, -h + 2);
        ctx.lineTo(tx, 0);
        ctx.stroke();
    }

    ctx.fillStyle = PALETTE.ROOF_RIDGE;
    ctx.fillRect(-w / 2 + eaveW - 2, -h - 4, w - eaveW * 2 + 4, 6);

    ctx.fillStyle = PALETTE.GOLD;
    ctx.beginPath();
    ctx.arc(-w / 2 + eaveW - 2, -h - 2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(w / 2 - eaveW + 2, -h - 2, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = baseColor;
    ctx.beginPath();
    ctx.moveTo(w / 2 + eaveW, 0);
    ctx.quadraticCurveTo(w / 2 + eaveW + 5, -5, w / 2 + eaveW + 10, -8);
    ctx.lineTo(w / 2 + eaveW + 2, 5);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-w / 2 - eaveW, 0);
    ctx.quadraticCurveTo(-w / 2 - eaveW - 5, -5, -w / 2 - eaveW - 10, -8);
    ctx.lineTo(-w / 2 - eaveW - 2, 5);
    ctx.fill();

    ctx.restore();
};

const drawTimberWall = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, hasDoor: boolean = false) => {
    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = PALETTE.WALL_WHITE;
    ctx.fillRect(-w / 2, 0, w, h);

    ctx.fillStyle = PALETTE.WALL_SHADOW;
    ctx.fillRect(-w / 2, h - 5, w, 5);

    ctx.fillStyle = PALETTE.TIMBER_DARK;
    const colWidth = 6;
    const cols = Math.ceil(w / 40) + 1;
    const spacing = w / (cols - 1);

    for (let i = 0; i < cols; i++) {
        const cx = -w / 2 + i * spacing - (i === cols - 1 ? colWidth : 0);
        ctx.fillRect(cx, 0, colWidth, h);

        ctx.fillStyle = '#57534e';
        ctx.fillRect(cx - 1, h - 4, colWidth + 2, 4);
        ctx.fillStyle = PALETTE.TIMBER_DARK;
    }

    ctx.fillStyle = PALETTE.TIMBER_RED;
    ctx.fillRect(-w / 2, 0, w, 6);

    if (!hasDoor) {
        ctx.fillStyle = '#78350f';
        for (let i = 0; i < cols - 1; i++) {
            const cx = -w / 2 + i * spacing + colWidth;
            const cw = spacing - colWidth;
            const winH = h * 0.4;
            const winY = h * 0.2;

            ctx.fillRect(cx + 4, winY, cw - 8, winH);
            ctx.fillStyle = '#fef3c7';
            ctx.fillRect(cx + 6, winY + 2, cw - 12, winH - 4);

            ctx.fillStyle = '#78350f';
            ctx.fillRect(cx + cw / 2 - 1, winY, 2, winH);
            ctx.fillRect(cx + 4, winY + winH / 2 - 1, cw - 8, 2);
        }
    }

    if (hasDoor) {
        const doorW = 40;
        const doorH = h * 0.8;
        ctx.fillStyle = '#2a0a0a';
        ctx.fillRect(-doorW / 2, h - doorH, doorW, doorH);

        ctx.fillStyle = PALETTE.TIMBER_RED;
        ctx.fillRect(-doorW / 2 - 4, h - doorH - 2, doorW + 8, 4);
        ctx.fillRect(-doorW / 2 - 4, h - doorH, 4, doorH);
        ctx.fillRect(doorW / 2, h - doorH, 4, doorH);
    }

    ctx.restore();
};

const drawMasonryWall = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, style: 'DARK' | 'WARM' | 'TEAL' | 'DARK_TEAL' = 'DARK') => {
    // Palette Config
    let colors;
    if (style === 'DARK') {
        colors = {
            bg: '#1c1917',      // Stone 900
            brickA: '#44403c',  // Stone 700
            brickB: '#292524',  // Stone 800
            base: '#0c0a09'     // Stone 950
        };
    } else if (style === 'WARM') {
        colors = {
            bg: '#451a03',      // Dark Brown Base
            brickA: '#78350f',  // Reddish Brown
            brickB: '#57534e',  // Stone Grey
            base: '#292524'     // Dark Grey Base
        };
    } else if (style === 'DARK_TEAL') {
        colors = {
            bg: '#000000',      // Pure Black Grout
            brickA: '#0f172a',  // Slate 900 (Very Dark Blue)
            brickB: '#020617',  // Slate 950
            base: '#000000'     // Black Anchor
        };
    } else { // TEAL / CYAN STONE (Qingzhuan)
        colors = {
            bg: '#1e293b',      // Slate 800 (Grout)
            brickA: '#475569',  // Slate 600
            brickB: '#334155',  // Slate 700
            base: '#0f172a'     // Slate 900
        };
    }

    ctx.fillStyle = colors.bg;
    ctx.fillRect(x, y, w, h);

    const brickH = 10;
    const brickW = 24;
    const rows = Math.ceil(h / brickH);

    for (let r = 0; r < rows; r++) {
        const rowY = y + r * brickH;
        const offset = (r % 2) * (brickW / 2);

        for (let bx = -brickW; bx < w; bx += brickW) {
            const tx = x + bx + offset;
            const leftEdge = Math.max(x, tx);
            const rightEdge = Math.min(x + w, tx + brickW);
            const drawW = rightEdge - leftEdge - 2;

            if (drawW > 0) {
                const seed = Math.sin(r * 123 + bx * 456) * 1000;
                const isDark = (seed - Math.floor(seed)) > 0.5;
                ctx.fillStyle = isDark ? colors.brickB : colors.brickA;
                ctx.fillRect(leftEdge, rowY + 1, drawW, brickH - 2);
            }
        }
    }

    if (h > 6) {
        ctx.fillStyle = colors.base;
        ctx.fillRect(x - 2, y + h - 4, w + 4, 6);
    }
};

const drawTiledFloor = (ctx: CanvasRenderingContext2D, leftX: number, topY: number, width: number, height: number, seedOffset: number = 0, variant: 'STONE_TILE' | 'TEAL_BRICK' = 'STONE_TILE', paletteMode: 'LIGHT' | 'DARK' = 'LIGHT') => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(leftX, topY, width, height);
    ctx.clip();

    if (variant === 'TEAL_BRICK') {
        let colorBase, colorDark, colorLight, colorGrout;

        if (paletteMode === 'DARK') {
            colorGrout = '#000000';
            colorBase = '#0f172a';
            colorDark = '#020617';
            colorLight = '#1e293b';
        } else {
            colorGrout = '#0f172a';
            colorBase = '#334155';
            colorDark = '#1e293b';
            colorLight = '#475569';
        }

        ctx.fillStyle = colorGrout;
        ctx.fillRect(leftX, topY, width, height);

        const brickW = 36;
        const brickH = 18;

        const startY = Math.floor(topY / brickH) * brickH;
        const startX = Math.floor(leftX / brickW) * brickW;

        for (let py = startY; py < topY + height; py += brickH) {
            const row = Math.floor(py / brickH);
            const offset = (row % 2) * (brickW / 2);

            for (let px = startX - brickW; px < leftX + width; px += brickW) {
                const seed = Math.sin(px * 12.9898 + py * 78.233 + seedOffset) * 43758.5453;
                const rand = seed - Math.floor(seed);

                let color = colorBase;
                if (rand > 0.4) color = colorDark;
                if (rand > 0.8) color = colorLight;

                const tx = px + offset;
                const gap = 2;

                const drawX = Math.max(leftX, tx + gap);
                const drawY = Math.max(topY, py + gap);
                const drawW = Math.min(leftX + width, tx + brickW - gap) - drawX;
                const drawH = Math.min(topY + height, py + brickH - gap) - drawY;

                if (drawW > 0 && drawH > 0) {
                    ctx.fillStyle = color;
                    ctx.fillRect(drawX, drawY, drawW, drawH);

                    if (paletteMode === 'LIGHT') {
                        ctx.fillStyle = 'rgba(255,255,255,0.05)';
                        ctx.fillRect(drawX, drawY, drawW, 2);
                    }
                }
            }
        }

    } else {
        ctx.fillStyle = '#1c1917';
        ctx.fillRect(leftX, topY, width, height);

        const tileSize = 48;
        const startX = Math.floor(leftX / tileSize) * tileSize;
        const startY = Math.floor(topY / tileSize) * tileSize;

        for (let py = startY; py < topY + height; py += tileSize) {
            for (let px = startX; px < leftX + width; px += tileSize) {
                const seed = Math.sin(px * 12.9898 + py * 78.233 + seedOffset) * 43758.5453;
                const rand = seed - Math.floor(seed);

                const gap = 2;
                const dw = tileSize - gap;
                const dh = tileSize - gap;

                let tileColor;
                if (rand < 0.5) tileColor = '#57534e';
                else if (rand < 0.8) tileColor = '#52525b';
                else tileColor = '#44403c';

                const drawX = Math.max(leftX, px);
                const drawY = Math.max(topY, py);
                const drawW = Math.min(leftX + width, px + dw) - drawX;
                const drawH = Math.min(topY + height, py + dh) - drawY;

                if (drawW > 0 && drawH > 0) {
                    ctx.fillStyle = tileColor;
                    ctx.fillRect(drawX, drawY, drawW, drawH);

                    const grad = ctx.createLinearGradient(drawX, drawY, drawX + drawW, drawY + drawH);
                    grad.addColorStop(0, 'rgba(255, 255, 255, 0.05)');
                    grad.addColorStop(1, 'rgba(0, 0, 0, 0.1)');
                    ctx.fillStyle = grad;
                    ctx.fillRect(drawX, drawY, drawW, drawH);

                    if (rand > 0.85) {
                        ctx.strokeStyle = 'rgba(0,0,0,0.3)';
                        ctx.lineWidth = 1;
                        ctx.beginPath();
                        ctx.moveTo(drawX + drawW * 0.2, drawY + drawH * 0.2);
                        ctx.lineTo(drawX + drawW * 0.5, drawY + drawH * 0.5);
                        ctx.stroke();
                    }
                }
            }
        }
    }
    ctx.restore();
};

const drawStoneLion = (ctx: CanvasRenderingContext2D, x: number, y: number, facing: 1 | -1) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(facing, 1);

    ctx.fillStyle = '#57534e';
    ctx.fillRect(-14, 0, 28, 16);
    ctx.fillStyle = '#44403c';
    ctx.fillRect(-15, 0, 30, 4);
    ctx.fillRect(-15, 12, 30, 4);

    ctx.translate(0, -10);
    ctx.fillStyle = '#9ca3af';

    ctx.beginPath();
    ctx.arc(-8, 2, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillRect(4, -8, 6, 18);
    ctx.beginPath(); ctx.arc(7, 10, 4, 0, Math.PI, false); ctx.fill();

    ctx.fillStyle = '#d1d5db';
    ctx.beginPath(); ctx.arc(2, -10, 9, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#9ca3af';
    ctx.beginPath(); ctx.arc(4, -18, 8, 0, Math.PI * 2); ctx.fill();

    ctx.beginPath(); ctx.moveTo(4, -26); ctx.lineTo(-2, -22); ctx.lineTo(10, -22); ctx.fill();

    ctx.fillStyle = '#374151';
    ctx.beginPath(); ctx.arc(7, -20, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(8, -16, 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(6, -14, 4, 1);

    ctx.fillStyle = '#ef4444';
    ctx.fillRect(0, -12, 8, 3);
    ctx.fillStyle = PALETTE.GOLD;
    ctx.beginPath(); ctx.arc(4, -10, 2, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
};

const drawMegaCrane = (ctx: CanvasRenderingContext2D, x: number, y: number, time: number) => {
    // 2.5D Wooden Port Crane
    ctx.save();
    ctx.translate(x, y);

    // 1. Base (Rotary Platform)
    ctx.fillStyle = '#292524';
    ctx.beginPath(); ctx.ellipse(0, 0, 40, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#44403c'; // Top of base
    ctx.beginPath(); ctx.ellipse(0, -5, 30, 10, 0, 0, Math.PI * 2); ctx.fill();

    // 2. Vertical Mast
    const mastH = 140;
    ctx.fillStyle = '#451a03'; // Heavy timber
    ctx.fillRect(-15, -mastH, 30, mastH);
    ctx.fillStyle = '#5d4037'; // Highlight
    ctx.fillRect(-5, -mastH, 10, mastH);

    // Cross bracing
    ctx.fillStyle = '#525252'; // Iron bands
    ctx.fillRect(-16, -100, 32, 8);
    ctx.fillRect(-16, -60, 32, 8);
    ctx.fillRect(-16, -20, 32, 8);

    // 3. Boom Arm (Rotating part)
    ctx.save();
    ctx.translate(0, -100); // Pivot point high up
    const armAngle = -0.2 + Math.sin(time * 0.001) * 0.05; // Idle sway
    ctx.rotate(armAngle);

    // Counterweight (Back)
    ctx.fillStyle = '#451a03';
    ctx.fillRect(-60, -10, 60, 20);
    ctx.fillStyle = '#171717'; // Stone weight box
    ctx.fillRect(-70, -15, 20, 30);

    // Main Boom (Forward)
    const boomLen = 180;
    ctx.fillStyle = '#78350f';
    ctx.fillRect(0, -10, boomLen, 20);
    // Truss structure detail
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    for (let i = 0; i < boomLen - 20; i += 20) {
        ctx.beginPath();
        ctx.moveTo(i, 10); ctx.lineTo(i + 10, -10); ctx.lineTo(i + 20, 10);
        ctx.fill();
    }

    // Rope
    ctx.strokeStyle = '#d4d4d8'; // Rope color
    ctx.lineWidth = 3;
    const ropeLen = 80 + Math.sin(time * 0.002) * 20; // Hoisting animation

    ctx.translate(boomLen - 10, 0); // End of boom
    ctx.rotate(-armAngle); // Counter rotate to keep rope vertical

    // Pulley
    ctx.fillStyle = '#262626';
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();

    // Rope Line
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, ropeLen); ctx.stroke();

    // Hook Block
    ctx.translate(0, ropeLen);
    ctx.fillStyle = '#525252';
    ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI, false); ctx.stroke();

    // Load (Suspended Crate net)
    ctx.translate(0, 10);
    const swing = Math.sin(time * 0.003) * 0.1;
    ctx.rotate(swing);

    ctx.fillStyle = 'rgba(250, 204, 21, 0.2)'; // Net fill
    ctx.strokeStyle = '#a16207'; // Net rope
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-20, 30);
    ctx.lineTo(20, 30);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Cross hatch
    ctx.beginPath(); ctx.moveTo(-10, 15); ctx.lineTo(10, 15); ctx.stroke();

    // Crate inside net
    ctx.fillStyle = '#b45309';
    ctx.fillRect(-10, 10, 20, 20);
    ctx.strokeStyle = '#78350f';
    ctx.strokeRect(-10, 10, 20, 20);

    ctx.restore();
    ctx.restore();
};

const drawSpiritSword = (ctx: CanvasRenderingContext2D, x: number, y: number, time: number, index: number, isActive: boolean, orbitAngle: number) => {
    const config = ELEMENT_CONFIG[index % 5];
    const t = time * 0.05;

    const hoverFreq = isActive ? 0.2 : 0.05;
    const hoverAmp = isActive ? 10 : 5;
    const hoverY = Math.sin(t * hoverFreq + index) * hoverAmp;
    const drawY = y - 60 + hoverY;

    ctx.save();
    ctx.translate(x, drawY);

    const baseRotation = isActive ? 0.3 : 0.1;
    const wobble = Math.sin(t * 0.1 + index) * 0.05;
    ctx.rotate(baseRotation + wobble);

    if (isActive) {
        ctx.globalCompositeOperation = 'lighter';
        const trailLen = 15;
        const tFlow = time * 0.02;

        for (let i = 0; i < trailLen; i++) {
            const progress = i / trailLen;
            const pulse = Math.sin(tFlow * 10 - i * 0.8);
            const brightness = 0.4 + (pulse * 0.5 + 0.5) * 0.6;
            const baseAlpha = (1 - progress) * 0.6;
            ctx.globalAlpha = baseAlpha * brightness;

            ctx.fillStyle = config.colors.trail;

            const flutter = Math.sin(tFlow * 25 + i) * (i * 0.5);
            const tx = -i * 5 - 5 + flutter;
            const ty = i * 4 + 5;
            const w = (12 - i * 0.7) * (1 + Math.sin(tFlow * 15 + i) * 0.1);
            const h = 45 - i * 2;
            const rot = baseRotation - (i * 0.08);

            ctx.beginPath();
            ctx.ellipse(tx, ty, w, h, rot, 0, Math.PI * 2);
            ctx.fill();

            if (Math.random() > 0.85) {
                ctx.fillStyle = '#fff';
                ctx.globalAlpha = baseAlpha * 0.9;
                const sx = tx + (Math.random() - 0.5) * 10;
                const sy = ty + (Math.random() - 0.5) * 20;
                ctx.beginPath(); ctx.arc(sx, sy, Math.random() * 2, 0, Math.PI * 2); ctx.fill();
            }
        }
        ctx.globalAlpha = 1.0;

        const pCount = 5;
        for (let i = 0; i < pCount; i++) {
            const seed = (Math.floor(t) + i * 1327) % 100;
            const px = Math.sin(seed) * 20;
            const py = Math.cos(seed * 3.3) * 40;
            const pSize = (Math.sin(t * 0.5 + i) + 1.5) * 2;

            ctx.fillStyle = config.colors.glow;

            if (config.particleType === 'LIGHTNING') {
                if (Math.random() > 0.7) {
                    ctx.strokeStyle = '#fff';
                    ctx.lineWidth = 1.5;
                    ctx.beginPath();
                    ctx.moveTo(px, py);
                    ctx.lineTo(px + (Math.random() - 0.5) * 10, py + (Math.random() - 0.5) * 10);
                    ctx.stroke();
                }
            } else if (config.particleType === 'EMBER') {
                const rise = (t * 5 + i * 20) % 50;
                ctx.globalAlpha = 1 - rise / 50;
                ctx.beginPath(); ctx.arc(px * 0.5, 20 - rise, pSize, 0, Math.PI * 2); ctx.fill();
            } else if (config.particleType === 'BUBBLE') {
                const rise = (t * 2 + i * 15) % 60;
                ctx.strokeStyle = config.colors.core;
                ctx.lineWidth = 1;
                ctx.beginPath(); ctx.arc(px, 30 - rise, pSize, 0, Math.PI * 2); ctx.stroke();
            } else if (config.particleType === 'LEAF') {
                const fall = (t * 2 + i * 20) % 60;
                ctx.beginPath(); ctx.ellipse(px, -30 + fall, pSize, pSize / 2, t * 0.1, 0, Math.PI * 2); ctx.fill();
            } else if (config.particleType === 'ROCK') {
                const float = Math.sin(t * 0.2 + i) * 10;
                ctx.fillRect(px, py + float, pSize, pSize);
            }
        }
        ctx.globalAlpha = 1.0;
        ctx.globalCompositeOperation = 'source-over';
    }

    if (isActive) {
        ctx.shadowBlur = 20;
        ctx.shadowColor = config.colors.glow;
    } else {
        ctx.shadowBlur = 0;
    }

    const bladeH = 70;
    const bladeW = config.bladeShape === 'BROAD' ? 14 : (config.bladeShape === 'SLENDER' ? 8 : 11);

    const grad = ctx.createLinearGradient(0, -bladeH, 0, 10);
    if (isActive) {
        grad.addColorStop(0, config.colors.core);
        grad.addColorStop(0.3, config.colors.glow);
        grad.addColorStop(1, 'rgba(255,255,255,0.8)');
    } else {
        grad.addColorStop(0, '#cbd5e1');
        grad.addColorStop(1, '#64748b');
    }

    ctx.fillStyle = grad;

    ctx.beginPath();

    if (config.bladeShape === 'WAVY') {
        ctx.moveTo(0, -bladeH);
        for (let i = 0; i <= 4; i++) {
            const yPos = -bladeH + (bladeH / 4) * i;
            const xOff = (i % 2 === 0 ? 1 : -1) * 3;
            ctx.lineTo(bladeW / 2 + xOff, yPos);
        }
        ctx.lineTo(0, 5);
        for (let i = 4; i >= 0; i--) {
            const yPos = -bladeH + (bladeH / 4) * i;
            const xOff = (i % 2 === 0 ? 1 : -1) * 3;
            ctx.lineTo(-bladeW / 2 + xOff, yPos);
        }
    }
    else if (config.bladeShape === 'HEAVY') {
        ctx.moveTo(-bladeW / 2, -bladeH);
        ctx.lineTo(bladeW, -bladeH + 10);
        ctx.lineTo(bladeW, 5);
        ctx.lineTo(-bladeW / 2, 5);
    }
    else {
        ctx.moveTo(0, -bladeH);
        ctx.lineTo(bladeW / 2, -bladeH * 0.85);
        ctx.lineTo(bladeW / 2, 5);
        ctx.lineTo(0, 10);
        ctx.lineTo(-bladeW / 2, 5);
        ctx.lineTo(-bladeW / 2, -bladeH * 0.85);
    }
    ctx.closePath();
    ctx.fill();

    if (isActive) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = '#fff';
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#fff';
        ctx.beginPath();
        if (config.bladeShape === 'WAVY') {
            ctx.moveTo(0, -bladeH + 5);
            ctx.lineTo(0, 0);
        } else {
            ctx.moveTo(0, -bladeH + 5);
            ctx.lineTo(1.5, 0);
            ctx.lineTo(0, 2);
            ctx.lineTo(-1.5, 0);
        }
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.globalCompositeOperation = 'source-over';
    } else {
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.fillRect(-1, -bladeH + 10, 2, bladeH - 20);
    }

    ctx.shadowBlur = 0;

    ctx.fillStyle = isActive ? config.colors.dark : '#475569';
    ctx.beginPath();
    if (config.id === 'METAL') {
        ctx.moveTo(-12, -5); ctx.lineTo(12, -5); ctx.lineTo(0, 5);
    } else if (config.id === 'WOOD') {
        ctx.ellipse(0, 0, 12, 4, 0, 0, Math.PI * 2);
    } else if (config.id === 'FIRE') {
        ctx.moveTo(0, 5); ctx.lineTo(12, -5); ctx.lineTo(0, -2); ctx.lineTo(-12, -5);
    } else {
        ctx.rect(-10, -2, 20, 6);
    }
    ctx.fill();

    ctx.fillStyle = isActive ? config.colors.trail : '#94a3b8';
    ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = config.colors.hilt;
    ctx.fillRect(-2, 2, 4, 14);

    ctx.fillStyle = config.colors.dark;
    ctx.beginPath(); ctx.arc(0, 18, 4, 0, Math.PI * 2); ctx.fill();

    const tasselSway = Math.sin(t * 0.2 + index) * 5;
    ctx.strokeStyle = config.colors.trail;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.quadraticCurveTo(tasselSway, 25, tasselSway * 1.5, 35);
    ctx.stroke();

    ctx.restore();
};

const drawSpiritConsole = (ctx: CanvasRenderingContext2D, x: number, y: number, time: number, isActive: boolean) => {
    ctx.save();
    ctx.translate(x, y);

    const w = 24;
    const h = 40;

    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath(); ctx.ellipse(0, 5, 18, 6, 0, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-w / 2, -h, w, h);

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(w / 2, -h + 2, 4, h - 2);

    const pulse = Math.sin(time * 0.1) * 0.5 + 0.5;
    ctx.fillStyle = isActive ? `rgba(250, 204, 21, ${0.5 + pulse * 0.5})` : `rgba(34, 211, 238, ${0.3 + pulse * 0.3})`;
    ctx.fillRect(-w / 2 + 6, -h + 5, 2, h - 10);
    ctx.fillRect(w / 2 - 8, -h + 5, 2, h - 10);

    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(-w / 2 - 4, -h);
    ctx.lineTo(w / 2 + 4, -h);
    ctx.lineTo(w / 2 + 8, -h + 5);
    ctx.lineTo(-w / 2 - 4 + w + 8, -h + 5);
    ctx.lineTo(-w / 2 - 4, -h + 5);
    ctx.fill();

    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(-w / 2 - 4, -h);
    ctx.lineTo(w / 2 + 4, -h);
    ctx.lineTo(w / 2, -h - 4);
    ctx.lineTo(-w / 2, -h - 4);
    ctx.fill();

    const orbY = -h - 25 + Math.sin(time * 0.05) * 4;
    const orbSize = 10;

    const coreColor = isActive ? '#fef08a' : '#cffafe';
    const glowColor = isActive ? '#eab308' : '#06b6d4';

    ctx.shadowBlur = 20;
    ctx.shadowColor = glowColor;
    ctx.fillStyle = glowColor;
    ctx.beginPath(); ctx.arc(0, orbY, orbSize, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;

    const grad = ctx.createRadialGradient(-3, orbY - 3, 1, 0, orbY, orbSize);
    grad.addColorStop(0, '#fff');
    grad.addColorStop(0.5, coreColor);
    grad.addColorStop(1, glowColor);
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(0, orbY, orbSize, 0, Math.PI * 2); ctx.fill();

    const drawRing = (radius: number, speed: number, tilt: number, color: string) => {
        ctx.save();
        ctx.translate(0, orbY);
        ctx.scale(1, tilt);
        ctx.rotate(time * speed);

        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;

        ctx.setLineDash([5, 10]);
        ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2); ctx.stroke();

        ctx.setLineDash([]);
        ctx.fillStyle = '#fff';
        const dotAngle = time * -speed * 2;
        ctx.beginPath(); ctx.arc(Math.cos(dotAngle) * radius, Math.sin(dotAngle) * radius, 2, 0, Math.PI * 2); ctx.fill();

        ctx.restore();
    };

    drawRing(16, isActive ? 0.15 : 0.02, 0.4, isActive ? 'rgba(250, 204, 21, 0.8)' : 'rgba(34, 211, 238, 0.6)');
    drawRing(24, isActive ? -0.1 : -0.01, 0.3, isActive ? 'rgba(239, 68, 68, 0.6)' : 'rgba(165, 243, 252, 0.4)');

    if (isActive) {
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = `rgba(250, 204, 21, ${0.2 + Math.random() * 0.1})`;
        ctx.fillRect(-2, orbY + 10, 4, -orbY - h);
        ctx.globalCompositeOperation = 'source-over';
    }

    ctx.restore();
};

const drawGrandStairs = (ctx: CanvasRenderingContext2D, centerX: number, topY: number, width: number, height: number, steps: number = 6, style: 'STONE' | 'TEAL' = 'STONE') => {
    const stepDepth = 14;
    const stepRise = height / steps;
    const totalRun = steps * stepDepth;
    const bottomY = topY + totalRun;

    let railColorTop, railColorSide, railColorFront, riserColor, treadColor, treadHighlight;

    if (style === 'TEAL') {
        railColorTop = '#64748b';
        railColorSide = '#1e293b';
        railColorFront = '#334155';
        riserColor = '#0f172a';
        treadColor = '#334155';
        treadHighlight = '#94a3b8';
    } else {
        railColorTop = '#57534e';
        railColorSide = '#292524';
        railColorFront = '#44403c';
        riserColor = '#1c1917';
        treadColor = '#57534e';
        treadHighlight = '#78716c';
    }

    const railW = 40;

    const drawRail = (x: number) => {
        const slopeTopY = topY;
        const slopeBottomY = bottomY;

        ctx.fillStyle = railColorSide;
        ctx.beginPath();
        const leftX = x + (x > centerX ? railW / 2 : -railW / 2);
        const rightX = x + (x > centerX ? -railW / 2 : railW / 2);

        ctx.moveTo(Math.floor(leftX), Math.floor(slopeTopY - 10));
        ctx.lineTo(Math.floor(leftX), Math.floor(slopeBottomY + 10));
        ctx.lineTo(Math.floor(rightX), Math.floor(slopeBottomY + 10));
        ctx.lineTo(Math.floor(rightX), Math.floor(slopeBottomY + 20));
        ctx.lineTo(Math.floor(leftX), Math.floor(slopeBottomY + 12));
        ctx.fill();

        ctx.fillStyle = railColorTop;
        ctx.beginPath();
        ctx.moveTo(Math.floor(x - railW / 2), Math.floor(slopeTopY - 10));
        ctx.lineTo(Math.floor(x + railW / 2), Math.floor(slopeTopY - 10));
        ctx.lineTo(Math.floor(x + railW / 2), Math.floor(slopeBottomY + 10));
        ctx.lineTo(Math.floor(x - railW / 2), Math.floor(slopeBottomY + 10));
        ctx.fill();

        ctx.fillStyle = railColorFront;
        ctx.fillRect(Math.floor(x - railW / 2), Math.floor(slopeBottomY + 10), railW, 10);

        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.fillRect(Math.floor(x - railW / 4), Math.floor(slopeTopY - 10), railW / 2, slopeBottomY - slopeTopY + 20);
    };

    drawRail(centerX - width / 2 - railW / 2);
    drawRail(centerX + width / 2 + railW / 2);

    for (let i = 0; i < steps; i++) {
        const y = topY + i * stepDepth;
        const w = width;
        const sx = centerX - w / 2;

        ctx.fillStyle = riserColor;
        ctx.fillRect(Math.floor(sx), Math.floor(y + stepDepth), w, Math.ceil(stepRise + 4));

        ctx.fillStyle = treadColor;
        ctx.fillRect(Math.floor(sx), Math.floor(y), w, stepDepth);

        const blockSize = 32;
        for (let bx = 0; bx < w; bx += blockSize) {
            const worldX = sx + bx;
            const rand = Math.sin(worldX * 0.1 + y) * 1000 - Math.floor(Math.sin(worldX * 0.1 + y) * 1000);

            if (rand > 0.5) {
                ctx.fillStyle = style === 'TEAL' ? '#3b4c63' : '#605d59';
                ctx.fillRect(Math.floor(sx + bx), Math.floor(y), blockSize, stepDepth);
            }

            ctx.fillStyle = 'rgba(0,0,0,0.2)';
            ctx.fillRect(Math.floor(sx + bx), Math.floor(y), 1, stepDepth);
        }

        ctx.fillStyle = treadHighlight;
        ctx.fillRect(Math.floor(sx), Math.floor(y), w, 2);

        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(Math.floor(sx), Math.floor(y + stepDepth - 3), w, 3);
    }

    const foundationY = bottomY + stepRise;
    ctx.fillStyle = railColorSide;
    ctx.fillRect(Math.floor(centerX - width / 2 - 20), Math.floor(foundationY), width + 40, 12);
    ctx.fillStyle = railColorTop;
    ctx.fillRect(Math.floor(centerX - width / 2 - 20), Math.floor(foundationY), width + 40, 3);
};

// --- PROP DRAW FUNCTIONS ---

const drawRectTable = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
    ctx.save();
    ctx.translate(x, y);
    const w = 28;
    const d = 18;
    const h = 12;
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fillRect(-w / 2 + 2, -d / 2 + 2, w - 4, d - 4);
    ctx.fillStyle = '#3f2c22';
    ctx.fillRect(-w / 2 + 2, -d / 2, 2, h);
    ctx.fillRect(w / 2 - 4, -d / 2, 2, h);
    ctx.fillRect(-w / 2 + 2, d / 2 - 2, 2, h);
    ctx.fillRect(w / 2 - 4, d / 2 - 2, 2, h);
    ctx.translate(0, -h);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-w / 2, -d / 2, w, d + 3);
    ctx.fillStyle = '#9a3412';
    ctx.fillRect(-w / 2, -d / 2, w, d);
    ctx.fillStyle = '#c2410c';
    ctx.fillRect(-w / 2, d / 2 - 1, w, 1);
    ctx.restore();
}

const drawChair = (ctx: CanvasRenderingContext2D, x: number, y: number, facing: 1 | -1) => {
    ctx.save();
    ctx.translate(x, y);
    const w = 10;
    const d = 10;
    const hSeat = 8;
    const hBack = 14;
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fillRect(-w / 2 + 1, -d / 2 + 1, w - 2, d - 2);
    ctx.fillStyle = '#3f2c22';
    ctx.fillRect(-w / 2, -d / 2, 2, hSeat);
    ctx.fillRect(w / 2 - 2, -d / 2, 2, hSeat);
    ctx.fillRect(-w / 2, d / 2 - 2, 2, hSeat);
    ctx.fillRect(w / 2 - 2, d / 2 - 2, 2, hSeat);
    ctx.translate(0, -hSeat);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-w / 2, -d / 2, w, d + 2);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(-w / 2, -d / 2, w, d);
    ctx.fillStyle = '#5d4037';
    const backX = facing === 1 ? -w / 2 : w / 2 - 2;
    ctx.fillRect(backX, -d / 2 - hBack, 2, hBack);
    ctx.fillRect(backX, d / 2 - 2 - hBack, 2, hBack);
    ctx.fillRect(backX, -d / 2 - hBack, 2, d);
    ctx.fillRect(backX, -d / 2 - hBack / 2, 2, d);
    ctx.restore();
}

const drawWeaponRack = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(1.5, 1.5); const h = 20; const w = 30; const d = 8; ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(0, 0, w / 2 + 4, d / 2 + 2, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#573010'; ctx.beginPath(); ctx.moveTo(-w / 2 - d / 2, d / 2); ctx.lineTo(-w / 2 + d / 2, -d / 2); ctx.lineTo(-w / 2, -h); ctx.fill(); ctx.beginPath(); ctx.moveTo(w / 2 - d / 2, d / 2); ctx.lineTo(w / 2 + d / 2, -d / 2); ctx.lineTo(w / 2, -h); ctx.fill(); ctx.fillStyle = '#78350f'; ctx.fillRect(-w / 2, -h + 5, w, 2); ctx.fillRect(-w / 2 - 2, -5, w + 4, 3); ctx.save(); ctx.translate(-8, -2); ctx.rotate(-0.2); ctx.fillStyle = '#64748b'; ctx.fillRect(-1, -18, 3, 20); ctx.fillStyle = '#1e293b'; ctx.fillRect(-1.5, -24, 4, 6); ctx.fillStyle = '#facc15'; ctx.fillRect(-3, -18, 7, 2); ctx.restore(); ctx.save(); ctx.translate(5, -2); ctx.rotate(0.1); ctx.fillStyle = '#854d0e'; ctx.fillRect(-1, -28, 2, 32); ctx.fillStyle = '#9ca3af'; ctx.beginPath(); ctx.moveTo(-2, -28); ctx.lineTo(2, -28); ctx.lineTo(0, -36); ctx.fill(); ctx.fillStyle = '#b91c1c'; ctx.beginPath(); ctx.arc(0, -26, 2, 0, Math.PI * 2); ctx.fill(); ctx.restore(); ctx.save(); ctx.translate(12, 0); ctx.rotate(-0.1); ctx.fillStyle = '#94a3b8'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -20); ctx.lineTo(4, -22); ctx.quadraticCurveTo(6, -10, 0, 0); ctx.fill(); ctx.fillStyle = '#3f2c22'; ctx.fillRect(-1, -26, 3, 6); ctx.restore(); ctx.restore();
};

const drawCoalPile = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(1.5, 1.5); ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(0, 5, 14, 6, 0, 0, Math.PI * 2); ctx.fill(); const drawLump = (lx: number, ly: number, size: number) => { const grad = ctx.createRadialGradient(lx - size * 0.3, ly - size * 0.3, 0, lx, ly, size); grad.addColorStop(0, '#404040'); grad.addColorStop(1, '#0a0a0a'); ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(lx, ly, size, 0, Math.PI * 2); ctx.fill(); }; drawLump(-8, 3, 6); drawLump(0, 4, 7); drawLump(8, 2, 6); drawLump(-4, -2, 6); drawLump(5, -1, 5); drawLump(0, -6, 5); ctx.fillStyle = '#171717'; ctx.fillRect(-2, -7, 2, 2); ctx.fillRect(4, 0, 3, 2); ctx.fillRect(-6, 2, 2, 2); ctx.restore();
}

const drawGrindstone = (ctx: CanvasRenderingContext2D, x: number, y: number, time: number) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(1.5, 1.5); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(0, 10, 12, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#78350f'; ctx.fillRect(-12, 0, 4, 10); ctx.fillRect(8, 0, 4, 10); ctx.fillStyle = '#92400e'; ctx.fillRect(-12, 0, 24, 6); ctx.fillStyle = '#3f2c22'; ctx.fillRect(-10, 1, 20, 4); ctx.translate(0, -5); const spin = time * 0.05; const wheelR = 10; const wheelW = 4; ctx.fillStyle = '#57534e'; ctx.beginPath(); ctx.arc(0, 0, wheelR, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#78716c'; ctx.beginPath(); ctx.ellipse(0, 0, wheelW, wheelR, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#451a03'; ctx.fillRect(-14, -1, 28, 2); ctx.strokeStyle = 'rgba(0,0,0,0.2)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -wheelR); ctx.lineTo(0, wheelR); ctx.stroke(); if (Math.random() > 0.8) { ctx.fillStyle = '#facc15'; ctx.fillRect(-2, -wheelR, 2, 2); } ctx.restore();
}

const drawTrainingDummy = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(1.3, 1.3); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(0, 5, 10, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#573010'; ctx.fillRect(-10, 0, 20, 4); ctx.fillRect(-8, 0, 2, -10); ctx.fillRect(6, 0, 2, -10); ctx.fillStyle = '#92400e'; ctx.fillRect(-4, -40, 8, 40); ctx.fillStyle = '#b45309'; ctx.fillRect(-2, -40, 2, 40); ctx.fillStyle = '#d97706'; ctx.beginPath(); ctx.moveTo(-4, -30); ctx.lineTo(-12, -25); ctx.lineTo(-12, -22); ctx.lineTo(-4, -27); ctx.fill(); ctx.beginPath(); ctx.moveTo(4, -30); ctx.lineTo(12, -25); ctx.lineTo(12, -22); ctx.lineTo(4, -27); ctx.fill(); ctx.beginPath(); ctx.arc(0, -18, 2.5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#92400e'; ctx.beginPath(); ctx.moveTo(0, -10); ctx.quadraticCurveTo(5, -5, 0, 0); ctx.lineTo(-3, 0); ctx.quadraticCurveTo(2, -5, -3, -10); ctx.fill(); ctx.fillStyle = '#78350f'; ctx.fillRect(-5, -42, 10, 2); ctx.restore();
};

const drawStoneBench = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(-12, 2, 24, 6); ctx.fillStyle = '#57534e'; ctx.fillRect(-10, -5, 6, 10); ctx.fillRect(4, -5, 6, 10); ctx.fillStyle = '#a8a29e'; ctx.fillRect(-14, -8, 28, 4); ctx.fillStyle = '#d6d3d1'; ctx.fillRect(-14, -10, 28, 2); ctx.restore();
};

const drawDecorPlant = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#44403c'; ctx.beginPath(); ctx.moveTo(-6, 8); ctx.lineTo(6, 8); ctx.lineTo(8, 0); ctx.lineTo(-8, 0); ctx.fill(); ctx.fillStyle = '#166534'; ctx.beginPath(); ctx.arc(0, -2, 8, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#15803d'; ctx.beginPath(); ctx.arc(-3, -5, 6, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(3, -5, 6, 0, Math.PI * 2); ctx.fill(); ctx.restore();
};

const drawScrollRack = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(0, 5, w / 2 + 4, 8, 0, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#451a03';
    ctx.fillRect(-w / 2, -h, w, h);

    ctx.fillStyle = '#5d4037';
    ctx.fillRect(-w / 2, -h - 4, w, 4);

    ctx.fillStyle = '#292524';
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h - 4);
    ctx.lineTo(-w / 2 - 4, -h);
    ctx.lineTo(-w / 2 - 4, 0);
    ctx.lineTo(-w / 2, h);
    ctx.fill();

    const shelfCount = 4;
    const shelfH = h / shelfCount;

    for (let i = 0; i < shelfCount; i++) {
        const sy = -h + i * shelfH;
        ctx.fillStyle = '#5d4037';
        ctx.fillRect(-w / 2 + 2, sy + shelfH - 2, w - 4, 2);

        ctx.fillStyle = '#271c19';
        ctx.fillRect(-w / 2 + 2, sy + 2, w - 4, shelfH - 4);

        const scrollW = 6;
        const spacing = 8;
        const maxScrolls = Math.floor((w - 8) / spacing);

        for (let j = 0; j < maxScrolls; j++) {
            const seed = x * 0.1 + y * 0.1 + i * 13 + j * 7.1;
            if (pseudoRand(seed) > 0.8) continue;

            const sx = -w / 2 + 6 + j * spacing;
            const sH = 12 + pseudoRand(seed + 1) * 6;

            const roll = pseudoRand(seed + 2);
            let color = '#fef3c7';
            if (roll > 0.7) color = '#fcd34d';
            else if (roll > 0.9) color = '#bfdbfe';

            ctx.fillStyle = color;
            ctx.fillRect(sx, sy + shelfH - 2 - sH, scrollW, sH);

            ctx.fillStyle = 'rgba(0,0,0,0.1)';
            ctx.fillRect(sx + scrollW - 1, sy + shelfH - 2 - sH, 1, sH);
        }
    }

    ctx.strokeStyle = '#5d4037';
    ctx.lineWidth = 2;
    ctx.strokeRect(-w / 2, -h, w, h);

    ctx.restore();
};

const drawStudyDesk = (ctx: CanvasRenderingContext2D, x: number, y: number, time: number) => {
    ctx.save();
    ctx.translate(x, y);

    const w = 24;
    const d = 14;
    const h = 10;

    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fillRect(-w / 2 + 2, -d / 2 + 2, w - 4, d - 4);

    ctx.fillStyle = '#3f2c22';
    ctx.fillRect(-w / 2, -d / 2, 3, h);
    ctx.fillRect(w / 2 - 3, -d / 2, 3, h);
    ctx.fillRect(-w / 2, d / 2 - 3, 3, h);
    ctx.fillRect(w / 2 - 3, d / 2 - 3, 3, h);

    ctx.translate(0, -h);

    ctx.fillStyle = '#78350f';
    ctx.fillRect(-w / 2, -d / 2, w, d);
    ctx.fillStyle = '#92400e';
    ctx.fillRect(-w / 2, d / 2 - 2, w, 2);

    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.moveTo(-6, 0); ctx.lineTo(0, 2); ctx.lineTo(6, 0);
    ctx.lineTo(6, -8); ctx.lineTo(0, -6); ctx.lineTo(-6, -8);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.1)';
    ctx.fillRect(-0.5, -6, 1, 8);

    const cx = 8; const cy = -6;
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(cx, cy, 3, 6);

    const flicker = Math.sin(time * 0.2) * 0.3 + 0.9;
    ctx.fillStyle = `rgba(253, 224, 71, ${0.8 * flicker})`;
    ctx.beginPath(); ctx.ellipse(cx + 1.5, cy - 2, 1.5, 3, 0, 0, Math.PI * 2); ctx.fill();

    ctx.translate(0, h);
    ctx.fillStyle = '#1e3a8a';
    ctx.beginPath(); ctx.ellipse(0, 12, 8, 5, 0, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
};

const drawArmillarySphere = (ctx: CanvasRenderingContext2D, x: number, y: number, time: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1.5, 1.5);

    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(0, 5, 16, 6, 0, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#44403c';
    ctx.fillRect(-10, -5, 20, 10);
    ctx.fillStyle = '#57534e';
    ctx.fillRect(-8, -15, 16, 10);

    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.moveTo(-12, -10); ctx.quadraticCurveTo(-15, -25, -12, -40);
    ctx.lineTo(-8, -40); ctx.quadraticCurveTo(-11, -25, -8, -10);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(12, -10); ctx.quadraticCurveTo(15, -25, 12, -40);
    ctx.lineTo(8, -40); ctx.quadraticCurveTo(11, -25, 8, -10);
    ctx.fill();

    const centerY = -40;
    const r = 14;
    const t = time * 0.02;

    ctx.translate(0, centerY);

    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();

    const drawRing = (radius: number, angleX: number, angleY: number, color: string) => {
        ctx.save();
        ctx.rotate(angleX);
        ctx.scale(1, Math.cos(angleY));
        ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.strokeStyle = color;
        ctx.stroke();
        ctx.restore();
    };

    drawRing(r - 2, t, t * 0.5, '#f59e0b');
    drawRing(r - 4, t * 1.5, t + 1, '#fcd34d');
    drawRing(r - 6, -t, t * 0.8, '#fef3c7');

    ctx.fillStyle = '#fef08a';
    ctx.shadowColor = '#facc15'; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;

    ctx.restore();
};

const drawGrandAltar = (ctx: CanvasRenderingContext2D, x: number, y: number, time: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(2.5, 2.5);

    ctx.fillStyle = '#44403c';
    ctx.fillRect(-45, 10, 90, 10);
    ctx.fillStyle = '#57534e';
    ctx.fillRect(-40, 5, 80, 10);
    ctx.fillStyle = '#78716c';
    ctx.fillRect(-35, 0, 70, 10);

    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(0, 20, 50, 8, 0, 0, Math.PI * 2); ctx.fill();

    ctx.translate(0, 0);
    ctx.fillStyle = '#450a0a';
    ctx.fillRect(-30, -5, 4, 15);
    ctx.fillRect(26, -5, 4, 15);
    ctx.fillRect(-25, -8, 4, 10);
    ctx.fillRect(21, -8, 4, 10);

    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(-32, -5); ctx.lineTo(32, -5);
    ctx.lineTo(32, 5); ctx.lineTo(0, 10); ctx.lineTo(-32, 5);
    ctx.fill();

    ctx.save();
    ctx.translate(0, 2);
    ctx.scale(1, 0.6);
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 4, -Math.PI / 2, Math.PI / 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -2, 2, 0, Math.PI * 2); ctx.fillStyle = '#000'; ctx.fill();
    ctx.beginPath(); ctx.arc(0, 2, 2, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(-32, -8, 64, 3);

    ctx.translate(0, -12);
    ctx.fillStyle = '#451a03';
    ctx.fillRect(-6, 0, 3, 5); ctx.fillRect(3, 0, 3, 5);
    ctx.fillStyle = '#78350f';
    ctx.beginPath(); ctx.arc(0, -4, 8, 0, Math.PI, false); ctx.fill();
    ctx.fillStyle = '#b45309';
    ctx.fillRect(-8, -6, 16, 2);
    ctx.fillRect(-9, -10, 2, 6); ctx.fillRect(7, -10, 2, 6);

    ctx.fillStyle = 'rgba(229, 231, 235, 0.4)';
    const t = time * 0.05;
    for (let i = 0; i < 5; i++) {
        const offset = i * 1.5;
        const sy = -10 - (t + offset) % 30;
        const sx = Math.sin(sy * 0.15 + i) * 5;
        const size = 3 + Math.abs(sy) * 0.15;
        ctx.beginPath(); ctx.arc(sx, sy, size, 0, Math.PI * 2); ctx.fill();
    }

    const drawCandle = (cx: number) => {
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(cx, 0, 4, 10);
        const flicker = Math.sin(time * 0.2 + cx) * 0.3 + 0.9;
        ctx.fillStyle = `rgba(253, 224, 71, ${0.8 * flicker})`;
        ctx.shadowColor = '#facc15'; ctx.shadowBlur = 5;
        ctx.beginPath(); ctx.ellipse(cx + 2, -2, 2, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
    };
    drawCandle(-20);
    drawCandle(16);

    ctx.translate(0, 2);
    ctx.fillStyle = '#e5e7eb';
    ctx.beginPath(); ctx.ellipse(0, 0, 6, 2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fca5a5';
    ctx.beginPath(); ctx.arc(-2, -2, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(2, -2, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -4, 2, 0, Math.PI * 2); ctx.fill();

    ctx.translate(0, 25);
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath(); ctx.ellipse(0, 0, 10, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#b45309'; ctx.lineWidth = 1; ctx.stroke();

    ctx.restore();
};

const drawSidePavilion = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = '#57534e';
    ctx.fillRect(-25, 0, 50, 10);

    ctx.fillStyle = '#451a03';
    ctx.fillRect(-20, -40, 4, 40);
    ctx.fillRect(16, -40, 4, 40);

    drawChineseRoof(ctx, 0, -40, 60, 25, 'HIP');

    ctx.restore();
};

// --- CROWD SYSTEM UPGRADE ---

const drawSpeechBubble = (ctx: CanvasRenderingContext2D, x: number, y: number, text: string) => {
    ctx.save();
    ctx.translate(x, y);
    // Bubble shape
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;

    ctx.font = '10px "Microsoft YaHei", sans-serif';
    const metrics = ctx.measureText(text);
    const w = metrics.width + 8;
    const h = 14;

    // Draw rounded rect
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h - 5, w, h, 4);
    ctx.fill();
    ctx.stroke();

    // Tail
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(-3, -h / 2 - 5);
    ctx.lineTo(0, 0);
    ctx.lineTo(3, -h / 2 - 5);
    ctx.fill();
    ctx.stroke();

    // Text
    ctx.fillStyle = '#000';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, -h / 2 - 5);

    ctx.restore();
}

const drawPersonSprite = (ctx: CanvasRenderingContext2D, x: number, y: number, color: string, time: number, seed: number) => {
    ctx.save();

    // Behavior Cycle: Use time + seed to determine state
    const activityNoise = Math.sin(time * 0.1 + seed * 10);
    let pose = 'IDLE';
    if (activityNoise > 0.5) pose = 'CHEER';
    else if (activityNoise < -0.5) pose = 'LOSE';

    // Bounce/Bob calculation
    let bob = 0;
    if (pose === 'CHEER') bob = Math.abs(Math.sin(time * 0.5)) * 3;

    ctx.translate(Math.floor(x), Math.floor(y - bob));

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(0, 0, 8, 3, 0, 0, Math.PI * 2); ctx.fill();

    // -- BODY (Robe) --
    ctx.fillStyle = color;

    // Skirt part
    ctx.beginPath();
    ctx.moveTo(-6, -10);
    ctx.lineTo(-8, 0); // Hem L
    ctx.lineTo(8, 0);  // Hem R
    ctx.lineTo(6, -10);
    ctx.fill();

    // Torso part (Hanfu Cross Collar)
    ctx.fillStyle = color;
    ctx.fillRect(-6, -28, 12, 18);

    // Collar Detail (Y-shape)
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-6, -28); ctx.lineTo(0, -20); ctx.lineTo(0, -10); // Left lapel
    ctx.stroke();

    // Belt/Sash
    ctx.fillStyle = '#171717'; // Black sash usually
    ctx.fillRect(-6, -12, 12, 3);

    // -- HEAD --
    const headY = -30;
    // Neck
    ctx.fillStyle = '#f3e8ff';
    ctx.fillRect(-2, -30, 4, 4);

    // Face
    ctx.beginPath(); ctx.ellipse(0, headY, 5, 6, 0, 0, Math.PI * 2); ctx.fill();

    // Hair (Topknot)
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.arc(0, headY - 3, 5, Math.PI, 0); ctx.fill(); // Cap
    ctx.beginPath(); ctx.arc(0, headY - 6, 2.5, 0, Math.PI * 2); ctx.fill(); // Bun

    // Head Animation (Lose = Shake)
    if (pose === 'LOSE') {
        const shake = Math.sin(time * 0.8) * 1;
        ctx.translate(shake, 0);
    }

    // -- ARMS --
    ctx.lineCap = 'round';
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;

    if (pose === 'CHEER') {
        // Arms Up
        ctx.beginPath(); ctx.moveTo(-6, -24); ctx.lineTo(-10, -35); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(6, -24); ctx.lineTo(10, -35); ctx.stroke();
        // Hands
        ctx.fillStyle = '#f3e8ff';
        ctx.beginPath(); ctx.arc(-10, -35, 2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(10, -35, 2, 0, Math.PI * 2); ctx.fill();
    } else if (pose === 'LOSE') {
        // Folded Arms
        ctx.beginPath(); ctx.moveTo(-6, -24); ctx.lineTo(0, -20); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(6, -24); ctx.lineTo(0, -20); ctx.stroke();
    } else {
        // Idle - Sleeves down
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.ellipse(-7, -20, 2, 6, 0.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(7, -20, 2, 6, -0.2, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
}

const drawCrowd = (ctx: CanvasRenderingContext2D, centerX: number, centerY: number, count: number, radius: number, time: number) => {
    // 1. Generate Deterministic Gamblers
    const gamblers = [];
    const sx = Math.floor(centerX);
    const sy = Math.floor(centerY);
    const seedBase = sx * 17 + sy * 13;
    const colors = ['#b91c1c', '#1e3a8a', '#047857', '#b45309', '#7e22ce', '#374151']; // Robe colors

    for (let i = 0; i < count; i++) {
        const pRand1 = pseudoRand(seedBase + i * 7.1);
        const pRand2 = pseudoRand(seedBase + i * 3.3);

        const angle = (i / count) * Math.PI * 2 + pRand1 * 0.5;
        const dist = radius * (0.85 + pRand2 * 0.3);

        const px = centerX + Math.cos(angle) * dist;
        const py = centerY + Math.sin(angle) * dist * 0.6; // Isometric

        const color = colors[Math.floor(pRand1 * colors.length)];

        gamblers.push({
            x: px,
            y: py,
            color: color,
            seed: pRand2 * 100,
            id: i
        });
    }

    // 2. Sort by Y
    gamblers.sort((a, b) => a.y - b.y);

    // 3. Render Sprites
    gamblers.forEach(g => {
        drawPersonSprite(ctx, g.x, g.y, g.color, time, g.seed);
    });

    // 4. Render Speech Bubbles (Randomly)
    const shouts = ["大！", "小！", "通吃！", "开！", "天王盖地虎", "输了...", "赢了！", "豹子！"];

    gamblers.forEach(g => {
        // Slow random cycle for shouting
        const shoutCycle = (time * 0.02 + g.seed) % 20; // 0 to 20
        // Shout if cycle is between 19.5 and 20 (brief window)
        if (shoutCycle > 19.5) {
            const shoutIdx = Math.floor(g.seed * shouts.length) % shouts.length;
            // Draw bubble above head
            drawSpeechBubble(ctx, g.x, g.y - 45, shouts[shoutIdx]);
        }
    });
}

const drawDiceBowl = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
    ctx.save();
    ctx.translate(x, y);
    // Plate
    ctx.fillStyle = '#171717';
    ctx.beginPath(); ctx.ellipse(0, 5, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
    // Dome (Glass)
    ctx.fillStyle = 'rgba(200, 230, 255, 0.3)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(0, 0, 10, Math.PI, 0);
    ctx.bezierCurveTo(10, 5, -10, 5, -10, 0);
    ctx.fill(); ctx.stroke();

    // Dice inside
    ctx.fillStyle = '#f8fafc';
    for (let i = 0; i < 3; i++) {
        const dx = (i - 1) * 6;
        const dy = 2;
        ctx.fillRect(dx - 2, dy - 2, 4, 4);
        ctx.fillStyle = i === 1 ? '#ef4444' : '#000'; // Middle red dot
        ctx.fillRect(dx - 0.5, dy - 0.5, 1, 1);
        ctx.fillStyle = '#f8fafc';
    }
    ctx.restore();
};

const drawDiceCup = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#78350f'; // Leather/Bamboo
    ctx.beginPath();
    ctx.moveTo(-4, -8); ctx.lineTo(4, -8);
    ctx.lineTo(5, 0); ctx.lineTo(-5, 0);
    ctx.fill();
    ctx.strokeStyle = '#451a03'; ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
};

const drawGoldenToad = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
    ctx.save();
    ctx.translate(x, y);

    // Pedestal
    ctx.fillStyle = '#450a0a';
    ctx.beginPath(); ctx.ellipse(0, 5, 20, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#292524';
    ctx.fillRect(-15, 0, 30, 5);

    // Toad Body (Gold)
    const grad = ctx.createRadialGradient(-5, -10, 2, 0, -5, 25);
    grad.addColorStop(0, '#fef08a');
    grad.addColorStop(0.5, '#facc15');
    grad.addColorStop(1, '#b45309');
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.arc(0, -10, 18, 0, Math.PI * 2); // Body
    ctx.fill();

    // Legs
    ctx.beginPath(); ctx.arc(-15, -5, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(15, -5, 6, 0, Math.PI * 2); ctx.fill();

    // Eyes (Ruby)
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(-8, -18, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(8, -18, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; // Glint
    ctx.fillRect(-9, -19, 1, 1); ctx.fillRect(7, -19, 1, 1);

    // Coin in mouth
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath(); ctx.ellipse(0, -5, 8, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#000'; // Square hole
    ctx.fillRect(-2, -6, 4, 2);

    ctx.restore();
};

const drawRefinedCasinoTable = (ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, type: 'SICBO' | 'CARDS') => {
    ctx.save();
    ctx.translate(x, y);

    // 1. Heavy Pedestal
    const baseW = radius * 0.5;
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; // Shadow
    ctx.beginPath(); ctx.ellipse(0, 25, baseW + 10, 10, 0, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#271c19'; // Dark Wood Base
    ctx.beginPath(); ctx.ellipse(0, 20, baseW, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#451a03'; // Pillar
    ctx.fillRect(-baseW / 2, 0, baseW, 20);
    // Gold banding on pillar
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-baseW / 2 - 2, 5, baseW + 4, 4);

    // 2. Table Top Structure (Thick Mahogany Rim)
    const rimThick = 10;
    const height = 15;

    // Bottom of rim
    ctx.fillStyle = '#450a0a';
    ctx.beginPath();
    ctx.ellipse(0, height, radius + rimThick, (radius + rimThick) * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Side of rim
    const rOuter = radius + rimThick;
    ctx.fillStyle = '#2a0a0a'; // Darker side
    ctx.beginPath();
    ctx.ellipse(0, 0, rOuter, rOuter * 0.6, 0, 0, Math.PI, false);
    ctx.lineTo(rOuter, height);
    ctx.ellipse(0, height, rOuter, rOuter * 0.6, 0, 0, Math.PI, false);
    ctx.lineTo(-rOuter, 0);
    ctx.fill();

    // Gold Inlay on Side
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-rOuter, height / 2 - 2, rOuter * 2, 4);

    // Top Rim Surface
    const gradRim = ctx.createLinearGradient(-rOuter, 0, rOuter, 0);
    gradRim.addColorStop(0, '#7f1d1d'); gradRim.addColorStop(0.5, '#991b1b'); gradRim.addColorStop(1, '#7f1d1d');
    ctx.fillStyle = gradRim;
    ctx.beginPath(); ctx.ellipse(0, 0, rOuter, rOuter * 0.6, 0, 0, Math.PI * 2); ctx.fill();

    // 3. Felt Surface
    const rInner = radius;
    const gradFelt = ctx.createRadialGradient(0, 0, rInner * 0.2, 0, 0, rInner);
    gradFelt.addColorStop(0, '#10b981'); // Emerald
    gradFelt.addColorStop(1, '#064e3b'); // Dark Green
    ctx.fillStyle = gradFelt;
    ctx.beginPath(); ctx.ellipse(0, 0, rInner, rInner * 0.6, 0, 0, Math.PI * 2); ctx.fill();

    // 4. Betting Grid (White Lines)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(0, 0, rInner * 0.7, 0, Math.PI * 2); ctx.stroke(); // Inner circle
    ctx.beginPath(); ctx.moveTo(-rInner * 0.7, 0); ctx.lineTo(rInner * 0.7, 0); ctx.stroke(); // Cross line

    // 5. Props
    // Centerpiece
    if (type === 'SICBO') {
        drawDiceBowl(ctx, 0, -5);
    } else {
        // Cards Deck
        ctx.fillStyle = '#ef4444'; ctx.fillRect(-5, -5, 10, 8);
        ctx.fillStyle = '#fff'; ctx.fillRect(-5, -5, 8, 7);
    }

    // Scattered Chips & Cards
    const seed = Math.floor(x + y);
    const count = 6;
    for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + seed;
        const d = rInner * (0.5 + pseudoRand(seed + i) * 0.3);
        const px = Math.cos(a) * d;
        const py = Math.sin(a) * d * 0.6;

        ctx.save();
        ctx.translate(px, py);
        if (i % 2 === 0) {
            // Chip Stack
            const h = 2 + Math.floor(pseudoRand(seed * i) * 4);
            const color = i % 3 === 0 ? '#ef4444' : (i % 3 === 1 ? '#3b82f6' : '#facc15');
            ctx.fillStyle = color;
            for (let c = 0; c < h; c++) {
                ctx.beginPath(); ctx.ellipse(0, -c * 2, 4, 2, 0, 0, Math.PI * 2); ctx.fill();
            }
        } else {
            // Card
            ctx.rotate(a);
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(-3, -4, 6, 8);
            ctx.fillStyle = '#000';
            ctx.fillRect(-1, -1, 2, 2);
        }
        ctx.restore();
    }

    // Side cup for Card tables
    if (type === 'CARDS') {
        drawDiceCup(ctx, 20, 10);
    }

    ctx.restore();
};

const drawRedPillar = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
    ctx.save();
    ctx.translate(x, y);
    // Base
    ctx.fillStyle = '#374151'; // Grey Stone
    ctx.beginPath(); ctx.ellipse(0, 0, 10, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-8, -10, 16, 10);
    // Shaft
    ctx.fillStyle = '#991b1b'; // Red
    ctx.fillRect(-6, -120, 12, 110);
    // Highlight
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(-2, -120, 4, 110);
    // Gold Band
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-7, -20, 14, 4);
    ctx.fillRect(-7, -100, 14, 4);
    ctx.restore();
};

const drawVerticalBanner = (ctx: CanvasRenderingContext2D, x: number, y: number, text: string, time: number) => {
    ctx.save();
    ctx.translate(x, y);
    const sway = Math.sin(time * 0.002 + x) * 2;
    ctx.rotate(sway * 0.05);

    // Cloth
    ctx.fillStyle = '#0f172a'; // Deep Navy
    ctx.fillRect(-10, 0, 20, 80);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.strokeRect(-10, 0, 20, 80);

    // Text
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 16px serif';
    ctx.textAlign = 'center';
    ctx.fillText(text, 0, 45);

    ctx.restore();
};

const drawWineJarCluster = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
    ctx.save();
    ctx.translate(x, y);

    const drawJar = (jx: number, jy: number) => {
        ctx.fillStyle = '#78350f';
        ctx.beginPath(); ctx.arc(jx, jy, 12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ef4444'; // Red lid
        ctx.beginPath(); ctx.arc(jx, jy - 8, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#facc15'; // Label
        ctx.fillRect(jx - 4, jy - 2, 8, 8);
    };

    drawJar(0, 0);
    drawJar(15, 5);
    drawJar(-10, 8);

    ctx.restore();
};

const drawOpenGoldChest = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
    ctx.save();
    ctx.translate(x, y);
    // Chest Body
    ctx.fillStyle = '#78350f';
    ctx.fillRect(-15, -10, 30, 20);
    // Gold Heap
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(0, -10, 12, Math.PI, 0);
    ctx.fill();
    // Lid (Open)
    ctx.fillStyle = '#92400e';
    ctx.save();
    ctx.translate(0, -10);
    ctx.rotate(-0.5);
    ctx.fillRect(-15, -20, 30, 20);
    ctx.restore();
    ctx.restore();
};

// --- BUILDING RENDERERS ---

const drawTavern = (ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, time: number, renderPass?: string) => {
    const floorH = h * 0.65;
    const groundY = cy + h / 2;
    const floorTop = groundY - floorH;

    if (!renderPass || renderPass === 'FLOOR') {
        drawShadow(ctx, cx, groundY, w + 20);
        const floorL = cx - w / 2;
        const floorR = cx + w / 2;

        ctx.save();
        ctx.beginPath();
        ctx.rect(floorL, floorTop, w, floorH);
        ctx.clip();

        ctx.fillStyle = '#451a03';
        ctx.fillRect(floorL, floorTop, w, floorH);

        const plankW = 14;
        for (let i = floorL; i < floorR; i += plankW) {
            ctx.fillStyle = (Math.floor(i / plankW) % 2 === 0) ? '#5d4037' : '#4e342e';
            ctx.fillRect(i, floorTop, plankW, floorH);
            ctx.fillStyle = 'rgba(0,0,0,0.2)';
            ctx.fillRect(i + plankW - 1, floorTop, 1, floorH);
        }
        ctx.restore();
    }

    if (!renderPass || renderPass === 'OBJECTS') {
        const floorL = cx - w / 2;
        const floorR = cx + w / 2;
        const counterY = floorTop + 30;
        const counterW = 70;

        ctx.fillStyle = '#3f2c22';
        ctx.fillRect(floorL + 15, counterY, counterW, 18);

        ctx.fillStyle = '#78350f';
        ctx.fillRect(floorL + 13, counterY - 6, counterW + 4, 6);

        ctx.fillStyle = '#292524';
        ctx.fillRect(floorL + 15, floorTop + 5, counterW, 10);
        ctx.fillStyle = '#b45309'; ctx.beginPath(); ctx.arc(floorL + 25, floorTop + 10, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#9ca3af'; ctx.beginPath(); ctx.arc(floorL + 40, floorTop + 10, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#b45309'; ctx.beginPath(); ctx.arc(floorL + 55, floorTop + 10, 5, 0, Math.PI * 2); ctx.fill();

        const gridW = w - 40;
        const colSpacing = gridW / 2;
        const rowSpacing = (floorH - 60) / 3;

        const startX = cx - colSpacing / 2;
        const startY = counterY + 40;

        for (let row = 0; row < 3; row++) {
            for (let col = 0; col < 2; col++) {
                const tx = startX + col * colSpacing;
                const ty = startY + row * rowSpacing;

                if (ty > groundY - 15) continue;

                drawChair(ctx, tx - 22, ty + 2, 1);
                drawChair(ctx, tx + 22, ty + 2, -1);
                drawRectTable(ctx, tx, ty);
            }
        }

        ctx.fillStyle = '#a8a29e';
        ctx.fillRect(floorL, floorTop, 6, floorH);
        ctx.fillRect(floorR - 6, floorTop, 6, floorH);

        drawStairs(ctx, cx, groundY, 50, 2);
    }

    if (!renderPass || renderPass === 'ROOF') {
        const floorTop = groundY - floorH;
        const roofY = floorTop - 20;

        drawTimberWall(ctx, cx, roofY - 20, w, 40);
        drawChineseRoof(ctx, cx, roofY - 20, w + 20, 45, 'HIP');
        drawBanner(ctx, cx + w / 2 + 2, roofY - 10, '酒', '#1e3a8a', time);

        const eaveY = roofY + 15;
        drawLantern(ctx, cx - w / 2 + 5, eaveY, time, 0);
        drawLantern(ctx, cx + w / 2 - 5, eaveY, time, 100);
    }
};

const drawGate = (ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, renderPass?: string) => {
    const groundY = cy + 20;
    const topY = groundY - h;
    const pW = 14;

    if (!renderPass || renderPass === 'FLOOR') {
        drawShadow(ctx, cx, groundY, w + 60);
    }

    if (!renderPass || renderPass === 'OBJECTS') {
        ctx.fillStyle = PALETTE.TIMBER_RED;
        ctx.fillRect(cx - w / 2, topY, pW, h);
        ctx.fillRect(cx + w / 2 - pW, topY, pW, h);

        ctx.fillStyle = '#57534e';
        ctx.fillRect(cx - w / 2 - 2, groundY - 10, pW + 4, 10);
        ctx.fillRect(cx + w / 2 - pW - 2, groundY - 10, pW + 4, 10);

        drawStoneLion(ctx, cx - w / 2 - 30, groundY, 1);
        drawStoneLion(ctx, cx + w / 2 + 30, groundY, -1);
    }

    if (!renderPass || renderPass === 'ROOF') {
        ctx.fillStyle = '#1e3a8a';
        ctx.fillRect(cx - w / 2 - 5, topY + 15, w + 10, 14);

        const plaqueW = 40;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(cx - plaqueW / 2, topY + 18, plaqueW, 14);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 2;
        ctx.strokeRect(cx - plaqueW / 2, topY + 18, plaqueW, 14);

        const doorH = h - 30;
        const doorY = topY + 30;
        ctx.fillStyle = '#991b1b';
        ctx.beginPath();
        ctx.moveTo(cx - w / 2 + pW, doorY);
        ctx.lineTo(cx - w / 2 + pW + 10, doorY + 5);
        ctx.lineTo(cx - w / 2 + pW + 10, groundY);
        ctx.lineTo(cx - w / 2 + pW, groundY);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(cx + w / 2 - pW, doorY);
        ctx.lineTo(cx + w / 2 - pW - 10, doorY + 5);
        ctx.lineTo(cx + w / 2 - pW - 10, groundY);
        ctx.lineTo(cx + w / 2 - pW, groundY);
        ctx.fill();

        drawChineseRoof(ctx, cx, topY, w + 40, 30, 'HIP');
    }
};

const drawElderHall = (ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, time: number, renderPass?: string) => {
    const wallThickness = 20;
    const wallHeight = 50;
    const podiumHeight = 24;
    const courtyardPad = 2;

    const topY = cy - h / 2;
    const bottomY = cy + h / 2;
    const leftX = cx - w / 2;
    const rightX = cx + w / 2;

    const hallW = w * 0.7;
    const hallH = 60;
    const hallX = cx;
    const hallY = topY + h * 0.35;

    const pathWidth = 60;
    const pathTopY = hallY + 16;
    const pathBottomY = bottomY;

    if (!renderPass || renderPass === 'FLOOR') {
        drawStoneFloor(ctx, cx / TILE_SIZE, cy / TILE_SIZE, 0);
        drawTiledFloor(ctx, leftX + courtyardPad, topY + wallThickness, w - courtyardPad * 2, h - wallThickness - courtyardPad, 0);
    }

    if (!renderPass || renderPass === 'OBJECTS') {
        const altarY = (pathTopY + pathBottomY) / 2;
        drawGrandAltar(ctx, cx, altarY, time);

        ctx.save(); ctx.translate(cx - 180, altarY); drawWeaponRack(ctx, 0, 0); ctx.restore();
        ctx.save(); ctx.translate(cx + 180, altarY); drawWeaponRack(ctx, 0, 0); ctx.restore();

        drawDecorPlant(ctx, cx - pathWidth / 2 - 5, hallY + 20);
        drawDecorPlant(ctx, cx + pathWidth / 2 + 5, hallY + 20);

        drawShadow(ctx, hallX, hallY + podiumHeight + 5, hallW + 20);
        ctx.fillStyle = '#020617';
        ctx.fillRect(hallX - hallW / 2 - 5, hallY, hallW + 10, podiumHeight);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(hallX - hallW / 2 - 5, hallY - 5, hallW + 10, 5);
        drawStairs(ctx, hallX, hallY, 60, 4);

        ctx.fillStyle = PALETTE.WALL_WHITE;
        ctx.fillRect(hallX - hallW / 2, hallY - hallH, hallW, hallH);
        ctx.fillStyle = PALETTE.TIMBER_DARK;
        const colW = 6;
        ctx.fillRect(hallX - hallW / 2, hallY - hallH, colW, hallH);
        ctx.fillRect(hallX + hallW / 2 - colW, hallY - hallH, colW, hallH);
        ctx.fillRect(hallX - hallW / 4, hallY - hallH, colW, hallH);
        ctx.fillRect(hallX + hallW / 4, hallY - hallH, colW, hallH);
        ctx.fillStyle = PALETTE.TIMBER_RED;
        ctx.fillRect(hallX - hallW / 2, hallY - hallH, hallW, 8);

        const doorW = 90;
        const doorH = 55;
        const doorX = hallX;
        const doorY = hallY;

        const innerGrad = ctx.createLinearGradient(0, doorY - doorH, 0, doorY);
        innerGrad.addColorStop(0, '#0f0505');
        innerGrad.addColorStop(1, '#2d1b1b');
        ctx.fillStyle = innerGrad;
        ctx.fillRect(doorX - doorW / 2, doorY - doorH, doorW, doorH);

        ctx.fillStyle = PALETTE.TIMBER_RED;
        ctx.fillRect(doorX - doorW / 2 - 4, doorY - doorH - 2, doorW + 8, doorH + 2);

        const openAngle = 15;
        ctx.fillStyle = '#b91c1c';
        ctx.beginPath();
        ctx.moveTo(doorX - doorW / 2, doorY - doorH);
        ctx.lineTo(doorX - doorW / 2 + openAngle, doorY - doorH + 4);
        ctx.lineTo(doorX - doorW / 2 + openAngle, doorY + 4);
        ctx.lineTo(doorX - doorW / 2, doorY);
        ctx.fill();
        ctx.fillStyle = '#b91c1c';
        ctx.beginPath();
        ctx.moveTo(doorX + doorW / 2, doorY - doorH);
        ctx.lineTo(doorX + doorW / 2 - openAngle, doorY - doorH + 4);
        ctx.lineTo(doorX + doorW / 2 - openAngle, doorY + 4);
        ctx.lineTo(doorX + doorW / 2, doorY);
        ctx.fill();

        const drawSideWall = (wx: number, isLeft: boolean) => {
            ctx.save();
            ctx.fillStyle = '#d4d4d4';
            const faceWidth = 8;
            const faceX = isLeft ? wx + wallThickness / 2 : wx - wallThickness / 2 - faceWidth;
            ctx.fillRect(faceX, topY, faceWidth, h);
            ctx.translate(wx, cy);
            ctx.fillStyle = PALETTE.ROOF_DARK;
            ctx.fillRect(-wallThickness / 2, -h / 2, wallThickness, h);
            ctx.fillStyle = PALETTE.ROOF_HIGHLIGHT;
            ctx.fillRect(isLeft ? wallThickness / 2 - 4 : -wallThickness / 2, -h / 2, 4, h);
            ctx.strokeStyle = 'rgba(0,0,0,0.5)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (let y = -h / 2; y < h / 2; y += 10) {
                ctx.moveTo(-wallThickness / 2, y);
                ctx.lineTo(wallThickness / 2, y);
            }
            ctx.stroke();
            ctx.restore();
        };
        drawSideWall(leftX, true);
        drawSideWall(rightX, false);
    }

    if (!renderPass || renderPass === 'ROOF') {
        drawChineseRoof(ctx, hallX, hallY - hallH, hallW + 24, 45, 'HIP');
        drawLantern(ctx, hallX - hallW / 2, hallY - hallH, time, 0);
        drawLantern(ctx, hallX + hallW / 2, hallY - hallH, time, 100);

        const nWallY = topY;
        ctx.fillStyle = '#e5e5e5';
        ctx.fillRect(leftX, nWallY - wallHeight, w, wallHeight);
        ctx.fillStyle = '#334155';
        ctx.fillRect(leftX, nWallY - 5, w, 5);
        ctx.fillStyle = PALETTE.TIMBER_RED;
        for (let px = leftX + 15; px < rightX; px += 50) {
            ctx.fillRect(px, nWallY - wallHeight, 6, wallHeight);
        }
        drawChineseRoof(ctx, cx, nWallY - wallHeight, w + 10, 25, 'GABLE');

        const gateW = 120;
        const sideW = (w - gateW) / 2;
        drawChineseRoof(ctx, leftX + sideW / 2, bottomY, sideW + 10, 20, 'GABLE');
        drawChineseRoof(ctx, rightX - sideW / 2, bottomY, sideW + 10, 20, 'GABLE');

        drawGate(ctx, cx, bottomY + 10, gateW, 60, 'ROOF');
    }
};

const drawSmithy = (ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, time: number, renderPass?: string) => {
    const wallH = 70;
    const wallThickness = 12;
    const groundY = cy + h / 2;
    const backY = cy - h / 2;
    const leftX = cx - w / 2;
    const rightX = cx + w / 2;
    const furnaceX = cx + w / 3;

    if (!renderPass || renderPass === 'FLOOR') {
        drawShadow(ctx, cx, groundY, w + 30);

        ctx.save();
        ctx.beginPath(); ctx.rect(leftX, backY, w, h); ctx.clip();
        ctx.fillStyle = '#292524'; ctx.fillRect(leftX, backY, w, h);
        const stoneSize = 32;

        for (let i = leftX; i < rightX; i += stoneSize) {
            for (let j = backY; j < groundY; j += stoneSize) {
                const seed = Math.sin(i * 12.98 + j * 78.23) * 43758.54;
                const rand = seed - Math.floor(seed);

                let pColor;
                if (rand < 0.4) pColor = '#44403c';
                else if (rand < 0.7) pColor = '#292524';
                else pColor = '#1c1917';

                const gap = 1;
                ctx.fillStyle = pColor;
                ctx.fillRect(i + gap, j + gap, stoneSize - gap * 2, stoneSize - gap * 2);

                if (rand > 0.5) {
                    ctx.fillStyle = 'rgba(0,0,0,0.3)';
                    ctx.fillRect(i + 5, j + 5, stoneSize / 2, stoneSize / 2);
                }
            }
        }
        ctx.restore();
    }

    if (!renderPass || renderPass === 'OBJECTS') {
        drawStairs(ctx, cx, groundY, 50, 2);

        drawMasonryWall(ctx, leftX, backY - wallH, w, wallH, 'WARM');
        ctx.fillStyle = '#292524';
        ctx.fillRect(leftX, backY - wallH, w, 10);

        ctx.fillStyle = '#78350f';
        ctx.fillRect(leftX, backY - wallH, wallThickness, wallH + h);
        ctx.fillStyle = '#451a03';
        ctx.fillRect(leftX + wallThickness, backY - wallH, 4, wallH + h);

        ctx.fillStyle = '#78350f';
        ctx.fillRect(rightX - wallThickness, backY - wallH, wallThickness, wallH + h);
        ctx.fillStyle = '#451a03';
        ctx.fillRect(rightX - wallThickness - 4, backY - wallH, 4, wallH + h);

        const furnaceW = 60; const furnaceH = 60;
        ctx.save(); ctx.translate(furnaceX, backY);
        ctx.fillStyle = '#7f1d1d';
        ctx.fillRect(-furnaceW / 2, -furnaceH, furnaceW, furnaceH);

        ctx.beginPath();
        ctx.moveTo(-furnaceW / 2, -furnaceH);
        ctx.lineTo(furnaceW / 2, -furnaceH);
        ctx.lineTo(furnaceW / 2 - 10, -furnaceH - 30);
        ctx.lineTo(-furnaceW / 2 + 10, -furnaceH - 30);
        ctx.fillStyle = '#991b1b';
        ctx.fill();

        ctx.fillStyle = '#991b1b';
        for (let y = 0; y < furnaceH; y += 10) { const offset = (y / 10 % 2) * 10; for (let x = -furnaceW / 2 + offset; x < furnaceW / 2; x += 20) { ctx.fillRect(x + 1, -furnaceH + y + 1, 18, 8); } }
        ctx.fillStyle = '#1c1917'; ctx.fillRect(-furnaceW / 2, -furnaceH, furnaceW, 7); ctx.fillRect(-furnaceW / 2, -15, furnaceW, 7);
        ctx.beginPath(); ctx.arc(0, -22, 18, Math.PI, 0); ctx.lineTo(18, -22); ctx.lineTo(-18, -22); ctx.fillStyle = '#0f0505'; ctx.fill();
        const glow = Math.sin(time * 0.2) * 4 + 15;
        ctx.fillStyle = '#ea580c'; ctx.beginPath(); ctx.arc(0, -22, glow, Math.PI, 0); ctx.fill();
        ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(0, -22, glow * 0.6, Math.PI, 0); ctx.fill();
        ctx.restore();

        drawWeaponRack(ctx, cx - w / 3, backY + 15);

        ctx.save(); ctx.translate(cx, cy);
        ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.ellipse(0, 10, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#3f2c22'; ctx.fillRect(-12, -5, 24, 15);
        ctx.fillStyle = '#291e17'; ctx.fillRect(-8, -2, 2, 10); ctx.fillRect(0, 0, 2, 8); ctx.fillRect(6, -3, 2, 12);
        ctx.fillStyle = '#5d4037'; ctx.beginPath(); ctx.ellipse(0, -5, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#3f2c22'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(0, -5, 8, 2.5, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.translate(0, -5); ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.moveTo(-15, -10); ctx.quadraticCurveTo(-5, -10, -5, -20); ctx.lineTo(5, -20); ctx.lineTo(5, -5); ctx.lineTo(12, -5); ctx.lineTo(12, 0); ctx.lineTo(-5, 0); ctx.lineTo(-5, 5); ctx.lineTo(15, 5); ctx.lineTo(15, -2); ctx.fill();
        ctx.fillStyle = '#475569'; ctx.beginPath(); ctx.moveTo(-15, -20); ctx.lineTo(15, -20); ctx.lineTo(18, -18); ctx.lineTo(-12, -18); ctx.fill();
        ctx.strokeStyle = '#94a3b8'; ctx.beginPath(); ctx.moveTo(-5, -19); ctx.lineTo(5, -19); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(8, -19); ctx.stroke();
        ctx.restore();

        drawCoalPile(ctx, cx - w / 2 + 35, groundY - 35);
        drawGrindstone(ctx, cx + w / 2 - 35, groundY - 35, time);
    }

    if (!renderPass || renderPass === 'ROOF') {
        drawChineseRoof(ctx, cx, backY - wallH, w + 30, 40, 'GABLE');
        ctx.fillStyle = 'rgba(50, 50, 50, 0.4)'; const smokeY = (time * 0.05) % 100; ctx.beginPath(); ctx.arc(furnaceX, backY - wallH - 40 - smokeY, 8 + smokeY * 0.15, 0, Math.PI * 2); ctx.fill();
    }
};

const draw3DWarehouse = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, time: number, renderPass?: string) => {
    ctx.save();
    ctx.translate(x, y);

    const wallH = h;
    const roofH = h * 0.55;
    const depth = 80;
    const pX = depth * 0.6;
    const pY = -depth * 0.4;

    if (!renderPass || renderPass === 'FLOOR') {
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath();
        ctx.moveTo(-w / 2, 0);
        ctx.lineTo(w / 2, 0);
        ctx.lineTo(w / 2 + pX, pY + 10);
        ctx.lineTo(-w / 2 + pX, pY + 10);
        ctx.closePath();
        ctx.fill();
        ctx.shadowBlur = 10;
        ctx.shadowColor = 'rgba(0,0,0,0.5)';
        ctx.fillRect(-w / 2 + 10, -5, w - 20, 10);
        ctx.shadowBlur = 0;
    }

    if (!renderPass || renderPass === 'OBJECTS') {
        const frX = w / 2; const frY = 0;
        const brX = w / 2 + pX; const brY = pY;
        const frTopX = w / 2; const frTopY = -wallH;
        const brTopX = w / 2 + pX; const brTopY = -wallH + pY;

        ctx.fillStyle = '#78716c';
        ctx.beginPath();
        ctx.moveTo(frX, frY);
        ctx.lineTo(brX, brY);
        ctx.lineTo(brTopX, brTopY);
        ctx.lineTo(frTopX, frTopY);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#451a03'; ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(frX, frY); ctx.lineTo(frTopX, frTopY);
        ctx.moveTo(brX, brY); ctx.lineTo(brTopX, brTopY);
        ctx.stroke();
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(frX, frY - wallH / 2); ctx.lineTo(brX, brY - wallH / 2);
        ctx.stroke();

        ctx.fillStyle = '#fdfbf7';
        ctx.fillRect(-w / 2, -wallH, w, wallH);

        ctx.fillStyle = '#451a03';
        const cols = 4;
        const colW = 6;
        for (let i = 0; i <= cols; i++) {
            const cx = -w / 2 + (i / cols) * w - (i === cols ? colW : 0);
            ctx.fillRect(cx, -wallH, colW, wallH);
        }
        ctx.fillStyle = '#991b1b';
        ctx.fillRect(-w / 2, -wallH, w, 8);

        const doorW = 140;
        const doorH = 160;
        ctx.fillStyle = '#292524';
        const frameThick = 6;
        ctx.fillRect(-doorW / 2 - frameThick, -doorH - frameThick, doorW + frameThick * 2, doorH + frameThick);

        ctx.fillStyle = '#991b1b';
        ctx.fillRect(-doorW / 2, -doorH, doorW / 2 - 1, doorH);

        ctx.fillRect(1, -doorH, doorW / 2 - 1, doorH);

        ctx.fillStyle = '#facc15';
        for (let r = 0; r < 5; r++) {
            const studY = -doorH + 20 + r * 30;
            ctx.beginPath(); ctx.arc(-doorW / 4, studY, 3, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(-doorW / 2 + 10, studY, 3, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(doorW / 4, studY, 3, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(doorW / 2 - 10, studY, 3, 0, Math.PI * 2); ctx.fill();
        }

        const ringY = -doorH / 2 + 10;
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(-doorW / 4, ringY, 8, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(doorW / 4, ringY, 8, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.beginPath(); ctx.arc(-doorW / 4, ringY - 6, 4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(doorW / 4, ringY - 6, 4, 0, Math.PI * 2); ctx.fill();
    }

    if (!renderPass || renderPass === 'ROOF') {
        const eave = 35;
        const rfX = w / 2 + eave;
        const lfX = -w / 2 - eave;
        const roofY = -wallH;

        const rbX = rfX + pX;
        const lbX = lfX + pX;
        const backY = roofY + pY;

        const peakH = roofH;
        const peakFX = 0;
        const peakFY = roofY - peakH;
        const peakBX = pX;
        const peakBY = backY - peakH;

        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.moveTo(rfX, roofY);
        ctx.lineTo(peakFX, peakFY);
        ctx.lineTo(peakBX, peakBY);
        ctx.lineTo(rbX, backY);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.2)'; ctx.lineWidth = 1;
        for (let i = 0; i < 5; i++) {
            const t = i / 5;
            ctx.beginPath();
            ctx.moveTo(rfX + (peakFX - rfX) * t, roofY + (peakFY - roofY) * t);
            ctx.lineTo(rbX + (peakBX - rbX) * t, backY + (peakBY - backY) * t);
            ctx.stroke();
        }

        const grad = ctx.createLinearGradient(0, peakFY, 0, roofY);
        grad.addColorStop(0, '#475569'); grad.addColorStop(1, '#1e293b');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(lfX, roofY);
        ctx.lineTo(peakFX, peakFY);
        ctx.lineTo(rfX, roofY);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(0,0,0,0.3)';
        for (let i = 0; i <= 8; i++) {
            const t = i / 8;
            const tx = lfX + t * (rfX - lfX);
            ctx.beginPath(); ctx.moveTo(tx * 0.6, peakFY); ctx.lineTo(tx, roofY); ctx.stroke();
        }

        ctx.lineWidth = 4; ctx.strokeStyle = '#0f172a';
        ctx.beginPath(); ctx.moveTo(peakFX, peakFY); ctx.lineTo(peakBX, peakBY); ctx.stroke();

        drawBanner(ctx, w / 2 - 5, -wallH - 25, '库', '#7f1d1d', time);
    }

    ctx.restore();
};

const drawCasino = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, time: number, renderPass?: string) => {
    // Dimensions
    const left = x - w / 2;
    const right = x + w / 2;
    const top = y - h / 2;
    const bottom = y + h / 2;

    // Make room slightly narrower for density (visual only)
    const effectiveW = w - 40;
    const effLeft = x - effectiveW / 2;
    const effRight = x + effectiveW / 2;

    if (!renderPass || renderPass === 'FLOOR') {
        drawShadow(ctx, x, bottom, w + 40);

        ctx.save();
        ctx.beginPath();
        ctx.roundRect(left, top, w, h, 10);
        ctx.clip();

        // 1. Dark Wood Floor
        ctx.fillStyle = '#2a1810'; // Darker redwood
        ctx.fillRect(left, top, w, h);

        // 2. Red Carpet (Vertical Center)
        const carpetW = 100;
        ctx.fillStyle = '#991b1b'; // Deep Red
        ctx.fillRect(x - carpetW / 2, top, carpetW, h);

        // 3. Gold Trim
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(x - carpetW / 2, top, 4, h);
        ctx.fillRect(x + carpetW / 2 - 4, top, 4, h);

        // 4. Gold Flakes (Scattered loot)
        for (let i = 0; i < 30; i++) {
            const seed = x + i * 13;
            const rx = (pseudoRand(seed) - 0.5) * effectiveW;
            const ry = (pseudoRand(seed + 1) - 0.5) * h;
            // Only draw if not on carpet
            if (Math.abs(rx) > carpetW / 2 + 10) {
                ctx.fillStyle = pseudoRand(seed + 2) > 0.5 ? '#facc15' : '#eab308';
                ctx.fillRect(x + rx, y + ry, 3, 2);
            }
        }

        ctx.restore();

        // Steps
        ctx.fillStyle = '#78350f';
        ctx.fillRect(left, bottom, w, 6);
    }

    if (!renderPass || renderPass === 'OBJECTS') {
        const mainTableY = top + h * 0.35;
        const mainTableRadius = 120;

        // 1. PILLARS (Draw first so they are behind tables if overlapping)
        // Rows along the carpet edge
        const pillarGapX = 140; // Spacing from center X
        const pillarStepY = 120;
        const startPillarY = top + 60;

        for (let py = startPillarY; py < bottom - 40; py += pillarStepY) {
            drawRedPillar(ctx, x - pillarGapX, py);
            drawRedPillar(ctx, x + pillarGapX, py);
        }

        // 2. CLUTTER
        // Wine Jars in corners
        drawWineJarCluster(ctx, effLeft + 40, bottom - 40);
        drawWineJarCluster(ctx, effRight - 40, bottom - 40);
        drawWineJarCluster(ctx, effLeft + 40, top + 100);

        // Open Gold Chest near Boss table
        drawOpenGoldChest(ctx, x + 80, mainTableY + 80);

        // Golden Toad at Entrance
        drawGoldenToad(ctx, x, bottom - 20);

        // 3. TABLES & CROWD
        drawRefinedCasinoTable(ctx, x, mainTableY, mainTableRadius, 'SICBO');
        drawCrowd(ctx, x, mainTableY, 20, mainTableRadius + 30, time);

        // Side Tables
        const sideOffset = 250;
        const verticalOffset = 150;
        const smallRadius = 70;

        drawRefinedCasinoTable(ctx, x - sideOffset, mainTableY + 50, smallRadius, 'CARDS');
        drawCrowd(ctx, x - sideOffset, mainTableY + 50, 10, smallRadius + 20, time + 1);

        drawRefinedCasinoTable(ctx, x + sideOffset, mainTableY + 50, smallRadius, 'CARDS');
        drawCrowd(ctx, x + sideOffset, mainTableY + 50, 10, smallRadius + 20, time + 2);

        drawRefinedCasinoTable(ctx, x - sideOffset * 0.6, mainTableY + verticalOffset * 1.5, smallRadius, 'CARDS');
        drawCrowd(ctx, x - sideOffset * 0.6, mainTableY + verticalOffset * 1.5, 10, smallRadius + 20, time + 3);

        drawRefinedCasinoTable(ctx, x + sideOffset * 0.6, mainTableY + verticalOffset * 1.5, smallRadius, 'CARDS');
        drawCrowd(ctx, x + sideOffset * 0.6, mainTableY + verticalOffset * 1.5, 10, smallRadius + 20, time + 4);
    }

    if (!renderPass || renderPass === 'ROOF') {
        // LIGHTING OVERLAY (Warm Spotlights)
        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        // Darken Room
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(left, top, w, h);

        // Add "Holes" for spotlights (Screen blend mode to brighten)
        ctx.globalCompositeOperation = 'screen';

        const drawSpotlight = (sx: number, sy: number, r: number) => {
            // Natural Sway logic for hanging lights
            const t = time * 0.002;
            const swayX = Math.sin(t + sx * 0.01) * 15;
            const swayY = Math.sin(t * 1.3 + sy * 0.01) * 10;

            const cx = sx + swayX;
            const cy = sy + swayY;

            const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
            grad.addColorStop(0, 'rgba(255, 200, 100, 0.4)'); // Warm center
            grad.addColorStop(0.5, 'rgba(200, 100, 50, 0.1)');
            grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
        };

        const mainTableY = top + h * 0.35;
        // Main Table Spot
        drawSpotlight(x, mainTableY, 250);

        // Side spots
        const sideOffset = 250;
        const verticalOffset = 150;
        drawSpotlight(x - sideOffset, mainTableY + 50, 150);
        drawSpotlight(x + sideOffset, mainTableY + 50, 150);
        drawSpotlight(x - sideOffset * 0.6, mainTableY + verticalOffset * 1.5, 150);
        drawSpotlight(x + sideOffset * 0.6, mainTableY + verticalOffset * 1.5, 150);

        ctx.restore();

        // Roof structure on top
        const roofY = top - 40;
        const roofH = 50;

        ctx.fillStyle = '#7f1d1d';
        ctx.fillRect(left, roofY, w, 40);
        ctx.fillStyle = '#b91c1c';
        ctx.fillRect(left, roofY, w, 5);

        // Banners
        // Back Wall Banners
        drawBanner(ctx, x - 60, roofY + 60, '赌', '#b45309', time);
        drawBanner(ctx, x + 60, roofY + 60, '运', '#b45309', time + 100);

        // Side Banners
        drawBanner(ctx, left + 40, roofY + 60, '财', '#1e3a8a', time + 200);
        drawBanner(ctx, right - 40, roofY + 60, '命', '#1e3a8a', time + 300);

        drawChineseRoof(ctx, x, roofY, w + 30, roofH, 'HIP', '#7f1d1d');

        ctx.fillStyle = '#facc15';
        ctx.fillRect(x - 30, roofY - 20, 60, 20);
    }
};

const drawGrandDock = (ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, time: number, renderPass?: string) => {
    const shoreX = 112 * TILE_SIZE;
    const bridgeW = 160;
    const bridgeY = cy;
    const dockLeft = cx - w / 2;

    if (!renderPass || renderPass === 'FLOOR') {
        const bridgeLen = dockLeft - shoreX + 20;
        if (bridgeLen > 0) {
            const bridgeX = shoreX;
            const bridgeTopY = bridgeY - bridgeW / 2;

            const sideDepth = 40;
            ctx.fillStyle = '#44403c';
            ctx.fillRect(bridgeX, bridgeTopY + bridgeW, bridgeLen, sideDepth);

            const pillarSpacing = 150;
            const numPillars = Math.floor(bridgeLen / pillarSpacing);
            for (let i = 0; i <= numPillars; i++) {
                const px = bridgeX + i * pillarSpacing;

                ctx.fillStyle = '#292524';
                ctx.fillRect(px, bridgeTopY + bridgeW, 20, sideDepth + 40);

                const rippleY = bridgeTopY + bridgeW + sideDepth + 30;
                drawWaterRipple(ctx, px + 10, rippleY, time + i, 15);
            }

            const grad = ctx.createLinearGradient(0, bridgeTopY, 0, bridgeTopY + bridgeW);
            grad.addColorStop(0, '#78716c');
            grad.addColorStop(1, '#57534e');
            ctx.fillStyle = grad;
            ctx.fillRect(bridgeX, bridgeTopY, bridgeLen, bridgeW);

            ctx.strokeStyle = 'rgba(0,0,0,0.2)';
            ctx.lineWidth = 1;
            for (let bx = bridgeX; bx < bridgeX + bridgeLen; bx += 30) {
                ctx.beginPath();
                ctx.moveTo(bx, bridgeTopY);
                ctx.lineTo(bx, bridgeTopY + bridgeW);
                ctx.stroke();
            }
        }
    }

    if (!renderPass || renderPass === 'OBJECTS') {
        const bridgeLen = dockLeft - shoreX;
        const bridgeX = shoreX;
        const bridgeTopY = bridgeY - bridgeW / 2;

        if (bridgeLen > 0) {
            const railH = 15;
            ctx.fillStyle = '#d6d3d1';
            ctx.fillRect(bridgeX, bridgeTopY - railH, bridgeLen, 4);

            ctx.fillRect(bridgeX, bridgeTopY + bridgeW - 4, bridgeLen, 4);

            const postSpacing = 60;
            for (let px = bridgeX; px < bridgeX + bridgeLen; px += postSpacing) {
                ctx.fillStyle = '#a8a29e';
                ctx.fillRect(px, bridgeTopY - railH, 6, railH);
                ctx.beginPath(); ctx.arc(px + 3, bridgeTopY - railH, 4, 0, Math.PI * 2); ctx.fill();

                ctx.fillRect(px, bridgeTopY + bridgeW - railH, 6, railH);
                ctx.beginPath(); ctx.arc(px + 3, bridgeTopY + bridgeW - railH, 4, 0, Math.PI * 2); ctx.fill();
            }
        }
    }

    const mainDockW = w + 40;
    const pileDepth = 120;

    if (!renderPass || renderPass === 'FLOOR') {
        const pileCols = Math.floor(mainDockW / 40);
        const pileRows = 3;
        const startX = cx - mainDockW / 2 + 20;
        const startY = cy - h / 2 + 10;
        const rowSpacing = (h - 20) / (pileRows - 1);

        ctx.fillStyle = '#271c19';
        for (let r = 0; r < pileRows; r++) {
            for (let c = 0; c < pileCols; c++) {
                const px = startX + c * 40;
                const py = startY + r * rowSpacing;

                ctx.fillRect(px - 6, py, 12, pileDepth);

                if (Math.random() > 0.3) {
                    const rippleY = py + pileDepth - 10;
                    drawWaterRipple(ctx, px, rippleY, time * 0.05 + c * r * 10, 12 + Math.sin(time * 0.05) * 4);
                }
            }
        }

        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(cx - mainDockW / 2 + 20, cy - h / 2 + pileDepth + 20, mainDockW, h);

        ctx.fillStyle = '#3f2c22';
        ctx.fillRect(cx - mainDockW / 2, cy - h / 2, mainDockW, h + 15);

        ctx.fillStyle = '#78350f';
        ctx.fillRect(cx - mainDockW / 2, cy - h / 2, mainDockW, h);

        const plankH = 12;
        for (let y = -h / 2; y < h / 2; y += plankH) {
            ctx.fillStyle = (Math.floor(y / plankH) % 2 === 0) ? '#92400e' : '#78350f';
            ctx.fillRect(cx - mainDockW / 2, cy + y, mainDockW, plankH);
            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ctx.fillRect(cx - mainDockW / 2, cy + y + plankH - 1, mainDockW, 1);
        }

        ctx.fillStyle = '#271c19';
        for (let i = 0; i < mainDockW; i += 80) {
            const tx = cx - mainDockW / 2 + i;
            const tyTop = cy - h / 2 - 5;
            ctx.fillRect(tx, tyTop, 12, 20);
            ctx.beginPath(); ctx.arc(tx + 6, tyTop - 2, 7, 0, Math.PI * 2); ctx.fill();

            const tyBot = cy + h / 2 - 10;
            ctx.fillRect(tx, tyBot, 12, 20);
            ctx.beginPath(); ctx.arc(tx + 6, tyBot - 2, 7, 0, Math.PI * 2); ctx.fill();
        }
    }

    const whW = 350;
    const whH = 250;
    const whX = cx - mainDockW / 2 + whW / 2;
    const whY = cy - h / 2 + 60;

    ctx.save();
    if (renderPass === 'ROOF') {
        ctx.globalAlpha = 1.0;
    }
    draw3DWarehouse(ctx, whX, whY, whW, whH, time, renderPass);
    ctx.restore();

    // --- EXPANDED CASINO LOGIC ---
    // 1. Calculate dimensions: ~80% width, 50% height
    const casinoW = mainDockW * 0.80;
    const casinoH = h * 0.50;

    // 2. Position: Bottom Right corner with small padding (20px)
    const padding = 20;
    const casinoX = cx + (mainDockW / 2) - (casinoW / 2) - padding;
    const casinoY = cy + (h / 2) - (casinoH / 2) - padding;

    drawCasino(ctx, casinoX, casinoY, casinoW, casinoH, time, renderPass);

    if (!renderPass || renderPass === 'OBJECTS') {
        // --- THE CRANE (Top Right Corner) ---
        const craneX = cx + mainDockW / 2 - 60; // Offset from right edge
        const craneY = cy - h / 2 + 40; // Offset from top edge
        drawMegaCrane(ctx, craneX, craneY, time);

        // --- CARGO SCATTER ---
        // Stack 1 (Loading Zone near Crane)
        drawCrateStack(ctx, craneX - 30, craneY + 50, 3);
        // Stack 2 (Near Warehouse Entrance)
        drawCrateStack(ctx, whX + 160, whY + 60, 2);
        // Stack 3 (Mid-Dock staging area)
        drawCrateStack(ctx, cx + 50, cy, 1);

        const lX = cx + mainDockW / 2 - 10;
        drawLantern(ctx, lX, cy - h / 2 - 20, time, 123);
        drawLantern(ctx, lX, cy + h / 2 + 10, time, 456);
    }
};

const drawGrandPlaza = (ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, time: number, isActive: boolean, renderPass?: string) => {
    const t = time * 0.05;

    const baseY = cy + h / 2;

    const t1w = w;
    const t1h = h;

    const t2w = w * 0.85;
    const t2h = h * 0.7;
    const t2depth = 20;
    const t2yOffset = -30;

    const t3r = 70;
    const t3depth = 15;
    const t3yOffset = t2yOffset - 30;

    if (!renderPass || renderPass === 'FLOOR') {

        const stepCount = 6;
        const startW = w;
        const startH = h;
        const endW = t2w + 12;
        const endH = t2h + 12;
        const stepHeight = 6;

        for (let i = 0; i < stepCount; i++) {
            const progress = i / stepCount;

            const currentW = startW - (startW - endW) * progress;
            const currentH = startH - (startH - endH) * progress;

            const yOffset = -i * stepHeight;

            const drawX = cx - currentW / 2;
            const drawY = cy - currentH / 2 + yOffset;

            ctx.fillStyle = '#334155';
            ctx.fillRect(drawX, drawY, currentW, currentH + stepHeight);

            ctx.fillStyle = (i % 2 === 0) ? '#64748b' : '#475569';
            ctx.fillRect(drawX, drawY, currentW, currentH);

            ctx.fillStyle = '#cbd5e1';
            ctx.fillRect(drawX, drawY, currentW, 2);
            ctx.fillRect(drawX, drawY, 2, currentH);
            ctx.fillRect(drawX + currentW - 2, drawY, 2, currentH);
            ctx.fillRect(drawX, drawY + currentH - 2, currentW, 2);
        }

        const t2Left = cx - t2w / 2;
        const t2Top = cy - t2h / 2 + t2yOffset;

        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(t2Left + 10, t2Top + t2h + 10, t2w - 20, 10);

        drawMasonryWall(ctx, t2Left, t2Top + t2h, t2w, t2depth, 'TEAL');

        drawTiledFloor(ctx, t2Left, t2Top, t2w, t2h, 1000, 'TEAL_BRICK', 'LIGHT');

        const qingSize = 6 * TILE_SIZE;
        const qingX = cx - qingSize / 2;
        const qingY = t2Top + (t2h - qingSize) / 2;

        ctx.fillStyle = '#0f172a';
        ctx.fillRect(qingX, qingY, qingSize, qingSize);

        const tileCount = 6;
        const jadeSize = TILE_SIZE;

        for (let iy = 0; iy < tileCount; iy++) {
            for (let ix = 0; ix < tileCount; ix++) {
                const tx = qingX + ix * TILE_SIZE;
                const ty = qingY + iy * TILE_SIZE;

                const cxTile = tx + jadeSize / 2;
                const cyTile = ty + jadeSize / 2;

                const grad = ctx.createRadialGradient(cxTile - 10, cyTile - 10, 5, cxTile, cyTile, jadeSize * 0.8);
                grad.addColorStop(0, '#14b8a6');
                grad.addColorStop(0.4, '#0f766e');
                grad.addColorStop(1, '#042f2e');

                ctx.fillStyle = grad;
                ctx.fillRect(tx, ty, jadeSize, jadeSize);

                ctx.strokeStyle = 'rgba(0,0,0,0.3)';
                ctx.lineWidth = 1;
                ctx.strokeRect(tx, ty, jadeSize, jadeSize);

                ctx.save();
                ctx.beginPath(); ctx.rect(tx, ty, jadeSize, jadeSize); ctx.clip();
                const seed = Math.sin(ix * 45 + iy * 89);
                if ((seed - Math.floor(seed)) > 0.3) {
                    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
                    ctx.lineWidth = 1.5;
                    ctx.beginPath();
                    ctx.moveTo(tx + jadeSize * 0.2, ty + jadeSize * 0.9);
                    ctx.quadraticCurveTo(cxTile + seed * 15, cyTile - seed * 15, tx + jadeSize * 0.9, ty + jadeSize * 0.2);
                    ctx.stroke();
                }
                ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
                ctx.beginPath();
                ctx.ellipse(tx + jadeSize * 0.25, ty + jadeSize * 0.25, jadeSize * 0.15, jadeSize * 0.1, Math.PI / 4, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        }

        drawGrandStairs(ctx, cx, t2Top + t2h, 280, t2depth + 10, 5, 'TEAL');

        const t3cy = cy + t3yOffset;

        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath(); ctx.ellipse(cx, t3cy + t3depth + 5, t3r, t3r * 0.6, 0, 0, Math.PI * 2); ctx.fill();

        const sideGrad = ctx.createLinearGradient(cx - t3r, t3cy, cx + t3r, t3cy);
        sideGrad.addColorStop(0, '#115e59');
        sideGrad.addColorStop(0.2, '#5eead4');
        sideGrad.addColorStop(0.5, '#14b8a6');
        sideGrad.addColorStop(0.8, '#5eead4');
        sideGrad.addColorStop(1, '#115e59');
        ctx.fillStyle = sideGrad;

        ctx.beginPath();
        ctx.ellipse(cx, t3cy + t3depth, t3r, t3r * 0.6, 0, 0, Math.PI, false);
        ctx.lineTo(cx + t3r, t3cy);
        ctx.ellipse(cx, t3cy, t3r, t3r * 0.6, 0, 0, Math.PI, true);
        ctx.lineTo(cx - t3r, t3cy + t3depth);
        ctx.fill();

        const topGrad = ctx.createRadialGradient(cx, t3cy, 0, cx, t3cy, t3r);
        topGrad.addColorStop(0, '#ecfeff');
        topGrad.addColorStop(0.6, '#ccfbf1');
        topGrad.addColorStop(0.9, '#99f6e4');
        topGrad.addColorStop(1, '#5eead4');
        ctx.fillStyle = topGrad;
        ctx.beginPath(); ctx.ellipse(cx, t3cy, t3r, t3r * 0.6, 0, 0, Math.PI * 2); ctx.fill();

        ctx.save();
        ctx.clip();
        const highlightGrad = ctx.createRadialGradient(cx - 30, t3cy - 20, 5, cx - 30, t3cy - 20, 60);
        highlightGrad.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
        highlightGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = highlightGrad;
        ctx.fillRect(cx - t3r, t3cy - t3r, t3r * 2, t3r * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.ellipse(cx, t3cy, t3r - 2, (t3r - 2) * 0.6, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();

        const tr = t3r * 0.8;
        ctx.save();
        ctx.translate(cx, t3cy);
        ctx.scale(1, 0.6);

        const yinGrad = ctx.createRadialGradient(-tr / 2, 0, 0, -tr / 2, 0, tr);
        yinGrad.addColorStop(0, '#3f3f46');
        yinGrad.addColorStop(1, '#09090b');
        ctx.fillStyle = yinGrad;
        ctx.beginPath(); ctx.arc(0, 0, tr, 0, Math.PI * 2); ctx.fill();

        const yangGrad = ctx.createRadialGradient(tr / 2, 0, 0, tr / 2, 0, tr);
        yangGrad.addColorStop(0, '#ffffff');
        yangGrad.addColorStop(1, '#e2e8f0');
        ctx.fillStyle = yangGrad;
        ctx.beginPath(); ctx.arc(0, 0, tr, -Math.PI / 2, Math.PI / 2); ctx.fill();

        ctx.beginPath(); ctx.arc(0, -tr / 2, tr / 2, 0, Math.PI * 2); ctx.fillStyle = yinGrad; ctx.fill();
        ctx.beginPath(); ctx.arc(0, tr / 2, tr / 2, 0, Math.PI * 2); ctx.fillStyle = yangGrad; ctx.fill();

        const pearlGrad = ctx.createRadialGradient(0, -tr / 2 - 2, 1, 0, -tr / 2, 8);
        pearlGrad.addColorStop(0, '#fff');
        pearlGrad.addColorStop(1, '#cbd5e1');
        ctx.beginPath(); ctx.arc(0, -tr / 2, 8, 0, Math.PI * 2); ctx.fillStyle = pearlGrad; ctx.fill();

        const pulseSpeed = isActive ? 0.3 : 0.1;
        const pPulse = Math.sin(t * pulseSpeed) * 0.3 + 0.7;

        ctx.shadowBlur = isActive ? 25 : 15;
        ctx.shadowColor = isActive ? '#facc15' : '#60a5fa';
        ctx.fillStyle = isActive ? `rgba(254, 240, 138, ${0.6 * pPulse})` : `rgba(186, 230, 253, ${0.4 * pPulse})`;
        ctx.fill();
        ctx.shadowBlur = 0;

        const obsidianGrad = ctx.createRadialGradient(0, tr / 2 - 2, 1, 0, tr / 2, 8);
        obsidianGrad.addColorStop(0, '#52525b');
        obsidianGrad.addColorStop(1, '#000');
        ctx.beginPath(); ctx.arc(0, tr / 2, 8, 0, Math.PI * 2); ctx.fillStyle = obsidianGrad; ctx.fill();

        const sheenGrad = ctx.createLinearGradient(-tr, -tr, tr, tr);
        sheenGrad.addColorStop(0, 'rgba(255,255,255,0)');
        sheenGrad.addColorStop(0.4, 'rgba(255,255,255,0)');
        sheenGrad.addColorStop(0.5, 'rgba(255,255,255,0.15)');
        sheenGrad.addColorStop(0.6, 'rgba(255,255,255,0)');
        sheenGrad.addColorStop(1, 'rgba(255,255,255,0)');

        ctx.fillStyle = sheenGrad;
        ctx.beginPath(); ctx.arc(0, 0, tr, 0, Math.PI * 2); ctx.fill();

        ctx.restore();
    }

    if (!renderPass || renderPass === 'OBJECTS') {
        const t2Top = cy - t2h / 2 + t2yOffset;
        const courtyardY = t2Top + t2h / 2;
        const altarY = cy + t3yOffset;

        if (isActive) {
            ctx.save();
            ctx.translate(cx, altarY);
            ctx.scale(1, 0.6);
            ctx.rotate(time * -0.02);
            const ringR = 120;
            ctx.strokeStyle = 'rgba(250, 204, 21, 0.4)';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(0, 0, ringR, 0, Math.PI * 2); ctx.stroke();
            ctx.beginPath(); ctx.arc(0, 0, ringR - 10, 0, Math.PI * 2); ctx.stroke();
            const lines = 8;
            for (let i = 0; i < lines; i++) {
                const a = (i / lines) * Math.PI * 2;
                ctx.beginPath(); ctx.moveTo(Math.cos(a) * (ringR - 10), Math.sin(a) * (ringR - 10));
                ctx.lineTo(Math.cos(a) * ringR, Math.sin(a) * ringR);
                ctx.stroke();
            }
            ctx.restore();
        }

        const r = isActive ? 120 : 100;
        const speed = isActive ? 0.4 : 0.013;
        for (let i = 0; i < 5; i++) {
            const angle = (i / 5) * Math.PI * 2 + (t * speed);
            const px = cx + Math.cos(angle) * r;
            const py = altarY + Math.sin(angle) * (r * 0.6);
            drawSpiritSword(ctx, px, py, time, i, isActive, angle);
        }

        const westX = cx - w * 0.35;
        for (let i = 0; i < 3; i++) {
            drawTrainingDummy(ctx, westX - 30, courtyardY - 40 + i * 50);
            drawTrainingDummy(ctx, westX + 10, courtyardY - 40 + i * 50);
        }
        drawWeaponRack(ctx, westX - 60, courtyardY + 80);

        const eastX = cx + w * 0.35;
        drawRectTable(ctx, eastX, courtyardY);
        drawStoneBench(ctx, eastX, courtyardY + 20);
        drawStoneBench(ctx, eastX, courtyardY - 20);

        drawLantern(ctx, cx - 60, altarY + 120, time, 0);
        drawLantern(ctx, cx + 60, altarY + 120, time, 100);

        drawSidePavilion(ctx, cx - t2w / 2 + 40, t2Top - 20);
        drawSidePavilion(ctx, cx + t2w / 2 - 40, t2Top - 20);
    }
};

const drawLibrary = (ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, time: number, renderPass?: string) => {
    const floorH = h * 0.7;
    const groundY = cy + h / 2;
    const floorTop = groundY - floorH;

    const centerW = w * 0.4;
    const wingW = w * 0.3;

    if (!renderPass || renderPass === 'FLOOR') {
        drawShadow(ctx, cx, groundY, w + 60);

        ctx.save();
        ctx.beginPath();
        ctx.rect(cx - w / 2, floorTop, w, floorH);
        ctx.clip();

        ctx.fillStyle = '#271c19';
        ctx.fillRect(cx - w / 2, floorTop, w, floorH);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
        for (let i = cx - w / 2; i < cx + w / 2; i += 40) {
            ctx.fillRect(i, floorTop, 2, floorH);
        }

        const carpetW = 120;
        ctx.fillStyle = '#7f1d1d';
        ctx.fillRect(cx - carpetW / 2, floorTop, carpetW, floorH);
        ctx.fillStyle = '#b45309';
        ctx.fillRect(cx - carpetW / 2, floorTop, 10, floorH);
        ctx.fillRect(cx + carpetW / 2 - 10, floorTop, 10, floorH);

        ctx.fillStyle = '#f59e0b';
        ctx.globalAlpha = 0.2;
        ctx.beginPath(); ctx.arc(cx, floorTop + floorH / 2, 40, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1.0;

        ctx.restore();

        const wallH = 140;
        const shelfY = floorTop - wallH;

        ctx.fillStyle = '#451a03';
        ctx.fillRect(cx - w / 2, shelfY, w, wallH);

        const shadowGrad = ctx.createLinearGradient(0, shelfY, 0, shelfY + 20);
        shadowGrad.addColorStop(0, 'rgba(0,0,0,0.6)');
        shadowGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = shadowGrad;
        ctx.fillRect(cx - w / 2, shelfY, w, 20);

        const aoGrad = ctx.createLinearGradient(0, floorTop - 20, 0, floorTop);
        aoGrad.addColorStop(0, 'rgba(0,0,0,0)');
        aoGrad.addColorStop(1, 'rgba(0,0,0,0.5)');
        ctx.fillStyle = aoGrad;
        ctx.fillRect(cx - w / 2, floorTop - 20, w, 20);

        const drawBookshelfBlock = (bx: number, bw: number) => {
            const cabinetH = wallH - 20;
            const cabinetY = shelfY + 10;

            ctx.fillStyle = '#3f2c22';
            ctx.fillRect(bx, cabinetY, bw, cabinetH);

            ctx.fillStyle = '#292524';
            ctx.fillRect(bx + bw, cabinetY, 4, cabinetH);

            const rows = 6;
            const rowH = cabinetH / rows;

            for (let r = 0; r < rows; r++) {
                const ry = cabinetY + r * rowH;

                ctx.fillStyle = '#5d4037';
                ctx.fillRect(bx, ry + rowH - 4, bw, 4);

                const cols = Math.floor(bw / 12);
                for (let c = 0; c < cols; c++) {
                    const bookSeed = bx * 0.1 + r * 13 + c * 7.1;
                    if (pseudoRand(bookSeed) > 0.85) continue;

                    const bW = 6 + pseudoRand(bookSeed + 1) * 4;
                    const bH = rowH * 0.7 + pseudoRand(bookSeed + 2) * (rowH * 0.2);

                    const colorSeed = pseudoRand(bookSeed + 3);
                    let bColor = '#94a3b8';
                    if (colorSeed > 0.7) bColor = '#475569';
                    else if (colorSeed < 0.3) bColor = '#78350f';
                    else bColor = '#57534e';

                    ctx.fillStyle = bColor;
                    ctx.fillRect(bx + 4 + c * 12, ry + rowH - 4 - bH, bW, bH);
                }
            }
        };

        drawBookshelfBlock(cx - w / 2 + 10, wingW - 20);
        drawBookshelfBlock(cx + w / 2 - wingW + 10, wingW - 20);
        const centerGap = 200;
        drawBookshelfBlock(cx - w / 2 + wingW + 10, (centerW - centerGap) / 2 - 20);
        drawBookshelfBlock(cx + centerGap / 2 + 10, (centerW - centerGap) / 2 - 20);

        const muralX = cx - centerGap / 2;
        const muralW = centerGap;

        ctx.fillStyle = '#451a03';
        ctx.fillRect(muralX, shelfY, muralW, wallH);

        const mountW = 8;
        ctx.fillStyle = '#a8a29e';
        ctx.fillRect(muralX + mountW, shelfY + mountW, muralW - mountW * 2, wallH - mountW * 2);

        const paperX = muralX + mountW + 4;
        const paperY = shelfY + mountW + 4;
        const paperW = muralW - (mountW * 2 + 8);
        const paperH = wallH - (mountW * 2 + 8);

        ctx.save();
        ctx.beginPath();
        ctx.rect(paperX, paperY, paperW, paperH);
        ctx.clip();

        const paperGrad = ctx.createLinearGradient(paperX, paperY, paperX, paperY + paperH);
        paperGrad.addColorStop(0, '#fdfbf7');
        paperGrad.addColorStop(1, '#f5f5f4');
        ctx.fillStyle = paperGrad;
        ctx.fillRect(paperX, paperY, paperW, paperH);

        const drawMountainLayer = (yBase: number, amplitude: number, color: string, phase: number, roughness: number) => {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.moveTo(paperX, paperY + paperH);
            ctx.lineTo(paperX, yBase);
            for (let x = 0; x <= paperW; x += 5) {
                const nx = x * 0.03;
                const h = Math.sin(nx + phase) * amplitude +
                    Math.sin(nx * 2.5 + phase) * (amplitude * 0.4) +
                    Math.abs(Math.sin(nx * 8 + phase)) * (amplitude * roughness);
                ctx.lineTo(paperX + x, yBase - h);
            }
            ctx.lineTo(paperX + paperW, paperY + paperH);
            ctx.closePath();
            ctx.fill();
        };

        drawMountainLayer(paperY + paperH * 0.7, 25, '#e5e5e5', 100, 0.1);
        drawMountainLayer(paperY + paperH * 0.85, 35, '#a3a3a3', 200, 0.2);
        drawMountainLayer(paperY + paperH + 10, 50, '#262626', 50, 0.5);

        ctx.fillStyle = '#ef4444';
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(paperX + paperW * 0.75, paperY + paperH * 0.25, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1.0;

        ctx.restore();

        const drawColumn = (px: number) => {
            ctx.fillStyle = '#451a03';
            ctx.fillRect(px - 10, shelfY - 10, 20, wallH + floorH);

            ctx.fillStyle = '#292524';
            ctx.fillRect(px + 6, shelfY - 10, 4, wallH + floorH);

            ctx.fillStyle = '#57534e';
            ctx.fillRect(px - 12, floorTop + floorH - 10, 24, 10);
        };

        drawColumn(cx - centerW / 2);
        drawColumn(cx + centerW / 2);

        ctx.fillStyle = '#5d4037';
        ctx.fillRect(cx - w / 2 - 10, floorTop - wallH, 10, floorH + wallH);
        ctx.fillStyle = '#292524';
        ctx.fillRect(cx - w / 2, floorTop - wallH, 4, floorH + wallH);

        ctx.fillStyle = '#5d4037';
        ctx.fillRect(cx + w / 2, floorTop - wallH, 10, floorH + wallH);
        ctx.fillStyle = '#292524';
        ctx.fillRect(cx + w / 2 - 4, floorTop - wallH, 4, floorH + wallH);
    }

    if (!renderPass || renderPass === 'OBJECTS') {
        const leftWingStart = cx - w / 2 + 40;
        const leftWingEnd = cx - centerW / 2 - 40;
        const rackW = 80;

        for (let rowY = floorTop + 60; rowY < groundY - 60; rowY += 100) {
            for (let rackX = leftWingStart; rackX < leftWingEnd; rackX += 120) {
                drawScrollRack(ctx, rackX, rowY, rackW, 80);
            }
        }

        const rightWingStart = cx + centerW / 2 + 60;
        const rightWingEnd = cx + w / 2 - 60;

        for (let rowY = floorTop + 80; rowY < groundY - 60; rowY += 80) {
            for (let deskX = rightWingStart; deskX < rightWingEnd; deskX += 80) {
                drawStudyDesk(ctx, deskX, rowY, time + deskX);
            }
        }

        const deskY = floorTop + 80;
        const deskW = 100;
        const deskH = 30;

        ctx.fillStyle = '#2a0a0a';
        ctx.fillRect(cx - deskW / 2, deskY, deskW, deskH);
        ctx.fillStyle = '#171717';
        ctx.fillRect(cx - deskW / 2, deskY + deskH, 8, 20);
        ctx.fillRect(cx + deskW / 2 - 8, deskY + deskH, 8, 20);

        ctx.shadowColor = '#60a5fa'; ctx.shadowBlur = 10;
        ctx.fillStyle = '#bfdbfe';
        ctx.fillRect(cx - 20, deskY + 5, 40, 15);
        ctx.shadowBlur = 0;

        const t = time * 0.05;
        const scrollCount = 5;
        for (let i = 0; i < scrollCount; i++) {
            const angle = t * 0.3 + (i / scrollCount) * Math.PI * 2;
            const sx = cx + Math.cos(angle) * 50;
            const sy = deskY - 60 + Math.sin(t + i) * 15;

            ctx.save();
            ctx.translate(sx, sy);
            ctx.shadowBlur = 15;
            ctx.shadowColor = '#facc15';
            ctx.globalCompositeOperation = 'lighter';
            ctx.fillStyle = '#fef3c7';
            ctx.fillRect(-5, -15, 10, 30);
            ctx.fillStyle = '#d97706';
            ctx.fillRect(-2, -10, 4, 20);
            ctx.shadowBlur = 0;
            ctx.globalCompositeOperation = 'source-over';
            ctx.restore();
        }

        drawArmillarySphere(ctx, cx, groundY - 100, time);
        drawGrandStairs(ctx, cx, groundY, 120, 60, 4, 'STONE');
        drawStoneLion(ctx, cx - 80, groundY + 20, 1);
        drawStoneLion(ctx, cx + 80, groundY + 20, -1);
    }

    if (!renderPass || renderPass === 'ROOF') {
        const wallH = 140;
        const roofY = floorTop - wallH;

        drawChineseRoof(ctx, cx, roofY, w + 40, 60, 'HIP', '#1e3a8a');

        drawChineseRoof(ctx, cx - w / 3, roofY + 20, w / 3 + 20, 40, 'GABLE', '#1e3a8a');
        drawChineseRoof(ctx, cx + w / 3, roofY + 20, w / 3 + 20, 40, 'GABLE', '#1e3a8a');

        drawBanner(ctx, cx + w / 2 + 5, roofY - 10, '藏', '#1e3a8a', time);
        drawBanner(ctx, cx + w / 2 + 25, roofY - 10, '经', '#1e3a8a', time + 100);
        drawBanner(ctx, cx + w / 2 + 45, roofY - 10, '阁', '#1e3a8a', time + 200);
    }
};

const drawMarketStall = (ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, time: number, id: string, renderPass?: string) => {
    const typeLabel = id.split('_')[2] || 'Food';
    const groundY = cy + 10;
    const platformH = 12;
    const tableH = 14;
    const tableY = groundY - platformH - tableH;

    let canopyColor = '#b91c1c';
    if (typeLabel === 'Weapons') canopyColor = '#1e3a8a';
    if (typeLabel === 'Pottery') canopyColor = '#0f766e';
    if (typeLabel === 'Cloth') canopyColor = '#c026d3';
    if (typeLabel === 'Scrolls') canopyColor = '#d97706';
    if (typeLabel === 'Herbs') canopyColor = '#15803d';

    if (!renderPass || renderPass === 'FLOOR') {
        drawShadow(ctx, cx, groundY, w + 20);

        ctx.fillStyle = '#3f2c22';
        ctx.fillRect(cx - w / 2, groundY - platformH, w, platformH);

        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.moveTo(cx - w / 2, groundY - platformH);
        ctx.lineTo(cx + w / 2, groundY - platformH);
        ctx.lineTo(cx + w / 2 + 8, groundY - platformH - 12);
        ctx.lineTo(cx - w / 2 + 8, groundY - platformH - 12);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(0,0,0,0.15)';
        for (let i = 0; i < w; i += 15) {
            ctx.beginPath();
            ctx.moveTo(cx - w / 2 + i, groundY - platformH);
            ctx.lineTo(cx - w / 2 + i + 8, groundY - platformH - 12);
            ctx.lineTo(cx - w / 2 + i + 8 + 1, groundY - platformH - 12);
            ctx.lineTo(cx - w / 2 + i + 1, groundY - platformH);
            ctx.fill();
        }

        drawStairs(ctx, cx, groundY, 40, 2);
    }

    if (!renderPass || renderPass === 'OBJECTS') {
        ctx.fillStyle = '#451a03';
        ctx.fillRect(cx - w / 2 + 10, tableY, w - 20, tableH);
        ctx.fillStyle = '#92400e';
        ctx.fillRect(cx - w / 2 + 5, tableY, w - 10, 6);
        ctx.fillStyle = '#b45309';
        ctx.beginPath();
        ctx.moveTo(cx - w / 2 + 5, tableY);
        ctx.lineTo(cx + w / 2 - 5, tableY);
        ctx.lineTo(cx + w / 2, tableY - 10);
        ctx.lineTo(cx - w / 2 + 10, tableY - 10);
        ctx.fill();

        if (typeLabel === 'Food') {
            const drawSteamer = (sx: number, sy: number) => {
                ctx.fillStyle = '#fde68a';
                ctx.fillRect(sx - 6, sy - 8, 12, 8);
                ctx.strokeStyle = '#d97706'; ctx.lineWidth = 1;
                ctx.strokeRect(sx - 6, sy - 8, 12, 8);
                ctx.beginPath(); ctx.moveTo(sx - 7, sy - 8); ctx.quadraticCurveTo(sx, sy - 14, sx + 7, sy - 8); ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#d97706'; ctx.beginPath(); ctx.arc(sx, sy - 11, 1.5, 0, Math.PI * 2); ctx.fill();
            };
            drawSteamer(cx, tableY - 10);
            drawSteamer(cx, tableY - 18);
            drawSteamer(cx - 20, tableY - 10);
            drawSteamer(cx + 20, tableY - 10);

            ctx.fillStyle = 'rgba(255,255,255,0.5)';
            const t = time * 0.05;
            for (let i = 0; i < 3; i++) {
                const sy = (t + i * 10) % 30;
                ctx.beginPath(); ctx.arc(cx, tableY - 20 - sy, 3 + sy * 0.1, 0, Math.PI * 2); ctx.fill();
            }
        }
        else if (typeLabel === 'Weapons') {
            ctx.save(); ctx.translate(cx + 40, groundY - platformH - 20); ctx.scale(0.8, 0.8); drawWeaponRack(ctx, 0, 0); ctx.restore();
            ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(cx - 20, tableY - 5); ctx.lineTo(cx + 10, tableY - 8); ctx.stroke();
            ctx.fillStyle = '#64748b';
            ctx.fillRect(cx - 25, tableY - 6, 6, 3);
            ctx.strokeStyle = '#854d0e'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(cx - w / 2 + 5, groundY - platformH); ctx.lineTo(cx - w / 2 + 10, groundY - platformH - 50); ctx.stroke();
            ctx.fillStyle = '#94a3b8';
            ctx.beginPath(); ctx.moveTo(cx - w / 2 + 10, groundY - platformH - 50); ctx.lineTo(cx - w / 2 + 8, groundY - platformH - 45); ctx.lineTo(cx - w / 2 + 12, groundY - platformH - 45); ctx.fill();
        }
        else if (typeLabel === 'Pottery') {
            const drawVase = (vx: number, vy: number, color: string, w: number, h: number) => {
                const grad = ctx.createLinearGradient(vx - w, vy, vx + w, vy);
                grad.addColorStop(0, color); grad.addColorStop(0.5, '#fff'); grad.addColorStop(1, color);
                ctx.fillStyle = grad;
                ctx.beginPath(); ctx.ellipse(vx, vy - h / 2, w, h, 0, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = color; ctx.fillRect(vx - w / 2, vy - h - 4, w, 4);
                ctx.fillRect(vx - w / 2 - 1, vy - h - 5, w + 2, 2);
            };
            drawVase(cx - 15, tableY - 5, '#1e40af', 6, 8);
            drawVase(cx + 5, tableY - 5, '#b91c1c', 5, 7);
            drawVase(cx + 25, tableY - 5, '#047857', 4, 6);
            drawVase(cx - w / 2 + 20, groundY - platformH - 5, '#854d0e', 10, 12);
        }
        else if (typeLabel === 'Cloth') {
            const drawBolt = (bx: number, by: number, color: string) => {
                ctx.fillStyle = color;
                ctx.fillRect(bx, by - 4, 20, 8);
                ctx.fillStyle = '#fff';
                ctx.beginPath(); ctx.ellipse(bx, by, 3, 4, 0, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
            };
            drawBolt(cx - 20, tableY - 8, '#f472b6');
            drawBolt(cx - 20, tableY - 16, '#60a5fa');
            drawBolt(cx + 5, tableY - 8, '#c084fc');

            ctx.fillStyle = '#facc15';
            ctx.beginPath(); ctx.moveTo(cx + 30, tableY - 10); ctx.lineTo(cx + 40, tableY - 10); ctx.lineTo(cx + 35, groundY - platformH); ctx.fill();
        }
        else if (typeLabel === 'Scrolls') {
            const drawBookStack = (bx: number, by: number, count: number) => {
                const bookW = 16;
                const bookH = 4;
                const p = 5;

                for (let i = 0; i < count; i++) {
                    const y = by - (i * bookH);
                    ctx.fillStyle = '#fef3c7';
                    ctx.fillRect(bx, y - bookH, bookW, bookH);
                    ctx.fillStyle = 'rgba(0,0,0,0.1)';
                    ctx.fillRect(bx, y - bookH / 2, bookW, 1);

                    ctx.fillStyle = (i % 2 === 0) ? '#1e3a8a' : '#312e81';
                    ctx.beginPath();
                    ctx.moveTo(bx, y - bookH);
                    ctx.lineTo(bx + bookW, y - bookH);
                    ctx.lineTo(bx + bookW + p, y - bookH - 6);
                    ctx.lineTo(bx + p, y - bookH - 6);
                    ctx.closePath();
                    ctx.fill();

                    ctx.fillStyle = '#172554';
                    ctx.beginPath();
                    ctx.moveTo(bx, y);
                    ctx.lineTo(bx, y - bookH);
                    ctx.lineTo(bx + p, y - bookH - 6);
                    ctx.lineTo(bx + p, y - 6);
                    ctx.fill();

                    ctx.fillStyle = '#fff';
                    ctx.fillRect(bx + 1, y - bookH + 1, 2, bookH - 2);
                }
            };

            drawBookStack(cx - 28, tableY, 3);
            drawBookStack(cx - 10, tableY - 2, 2);

            ctx.save();
            ctx.translate(cx + 10, tableY - 3);
            ctx.fillStyle = '#fffbeb';
            ctx.shadowColor = 'rgba(0,0,0,0.2)'; ctx.shadowBlur = 3;
            ctx.beginPath();
            ctx.moveTo(-12, 0); ctx.lineTo(12, 0);
            ctx.lineTo(16, -10); ctx.lineTo(-8, -10);
            ctx.fill();
            ctx.shadowBlur = 0;

            ctx.fillStyle = '#0f172a';
            ctx.globalAlpha = 0.6;
            for (let i = -6; i < 8; i += 3) {
                ctx.fillRect(i, -8, 1, 6);
            }
            ctx.globalAlpha = 1.0;

            ctx.fillStyle = '#dc2626';
            ctx.fillRect(6, -6, 4, 4);
            ctx.restore();

            ctx.fillStyle = '#57534e';
            ctx.fillRect(cx + 32, tableY - 12, 8, 12);
            ctx.fillStyle = '#fcd34d';
            ctx.fillRect(cx + 33, tableY - 18, 2, 6);
            ctx.fillStyle = '#fbbf24';
            ctx.fillRect(cx + 36, tableY - 16, 2, 4);
            ctx.fillStyle = '#000';
            ctx.fillRect(cx + 33, tableY - 19, 2, 1);
            ctx.fillRect(cx + 36, tableY - 17, 2, 1);
        }
        else if (typeLabel === 'Herbs') {
            ctx.fillStyle = '#d97706';
            ctx.beginPath(); ctx.arc(cx - 10, tableY - 8, 6, 0, Math.PI, false); ctx.fill();
            ctx.fillStyle = '#166534';
            ctx.beginPath(); ctx.arc(cx - 10, tableY - 8, 4, Math.PI, 0, false); ctx.fill();

            ctx.fillStyle = '#d97706';
            ctx.beginPath(); ctx.arc(cx + 20, tableY - 25, 4, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(cx + 20, tableY - 30, 2.5, 0, Math.PI * 2); ctx.fill();

            ctx.strokeStyle = '#a16207'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(cx + 5, tableY - 5); ctx.lineTo(cx + 15, tableY - 8); ctx.stroke();
        }

        drawChair(ctx, cx + w / 2 + 10, groundY, -1);
    }

    if (!renderPass || renderPass === 'ROOF') {
        const topY = cy - h / 2 - 10;

        ctx.fillStyle = '#451a03';
        ctx.fillRect(cx - w / 2, topY, 4, h + 10);
        ctx.fillRect(cx + w / 2 - 4, topY, 4, h + 10);

        const sway = Math.sin(time * 0.002) * 2;
        ctx.fillStyle = canopyColor;

        ctx.beginPath();
        ctx.moveTo(cx - w / 2 - 5, topY);
        ctx.lineTo(cx + w / 2 + 5, topY);
        ctx.lineTo(cx + w / 2 + 5 + sway, topY + 30);
        const segments = 4;
        const segW = (w + 10) / segments;
        for (let i = 0; i < segments; i++) {
            const sx = (cx + w / 2 + 5 + sway) - (i) * segW;
            const ex = (cx + w / 2 + 5 + sway) - (i + 1) * segW;
            const cy_scallop = topY + 30;
            ctx.quadraticCurveTo((sx + ex) / 2, cy_scallop - 8, ex, cy_scallop);
        }
        ctx.lineTo(cx - w / 2 - 5, topY);
        ctx.fill();

        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        for (let i = 5; i < w + 10; i += 15) {
            ctx.beginPath();
            ctx.moveTo(cx - w / 2 - 5 + i, topY);
            ctx.lineTo(cx - w / 2 - 5 + i + sway, topY + 30);
            ctx.lineTo(cx - w / 2 - 5 + i + 5 + sway, topY + 30);
            ctx.lineTo(cx - w / 2 - 5 + i + 5, topY);
            ctx.fill();
        }

        const labels: Record<string, string> = { 'Food': '食', 'Weapons': '兵', 'Pottery': '瓷', 'Cloth': '布', 'Scrolls': '书', 'Herbs': '药' };
        drawBanner(ctx, cx - w / 2 - 8, topY + 5, labels[typeLabel] || '摊', canopyColor, time);

        if (typeLabel === 'Scrolls') {
            const drawHangingScroll = (sx: number, sy: number, len: number) => {
                ctx.strokeStyle = '#92400e'; ctx.lineWidth = 1;
                ctx.beginPath(); ctx.moveTo(sx, topY + 28); ctx.lineTo(sx, sy); ctx.stroke();

                ctx.fillStyle = '#fef3c7';
                ctx.fillRect(sx - 4, sy, 8, len);

                ctx.fillStyle = '#451a03';
                ctx.fillRect(sx - 5, sy, 10, 2);
                ctx.fillRect(sx - 5, sy + len, 10, 2);

                ctx.fillStyle = '#000';
                ctx.globalAlpha = 0.5;
                ctx.fillRect(sx - 1, sy + 4, 2, len - 8);
                ctx.globalAlpha = 1.0;
            };

            drawHangingScroll(cx - w / 2 + 8, topY + 35, 20);
            drawHangingScroll(cx + w / 2 - 8, topY + 38, 16);
        }
    }
};

const drawFishermanHut = (ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, time: number, renderPass?: string) => {
    // 2.5D Stilt Hut on Water/Sand
    // Palette: Weathered Wood, Straw, Nets

    if (!renderPass || renderPass === 'FLOOR') {
        const platformH = 40;
        const groundY = cy + 10;

        ctx.fillStyle = 'rgba(0,0,0,0.2)'; // Shadow on ground/water
        ctx.beginPath(); ctx.ellipse(cx, groundY, w / 2 + 10, 15, 0, 0, Math.PI * 2); ctx.fill();

        // Stilts
        ctx.fillStyle = '#451a03'; // Dark wood
        const stiltW = 6;
        const pts = [-w / 2 + 5, w / 2 - 5];
        pts.forEach(ox => {
            // Front Stilts
            ctx.fillRect(cx + ox, groundY - platformH, stiltW, platformH);
            // Back Stilts (Perspective)
            ctx.fillStyle = '#292524';
            ctx.fillRect(cx + ox * 0.8, groundY - platformH - 10, stiltW, platformH);
        });

        // Deck
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.moveTo(cx - w / 2, groundY - platformH);
        ctx.lineTo(cx + w / 2, groundY - platformH);
        ctx.lineTo(cx + w / 2 + 10, groundY - platformH - 20);
        ctx.lineTo(cx - w / 2 + 10, groundY - platformH - 20);
        ctx.fill();

        // Deck Planks details
        ctx.strokeStyle = 'rgba(0,0,0,0.2)'; ctx.lineWidth = 1;
        for (let i = 0; i < w; i += 8) {
            ctx.beginPath(); ctx.moveTo(cx - w / 2 + i, groundY - platformH); ctx.lineTo(cx - w / 2 + i + 10, groundY - platformH - 20); ctx.stroke();
        }
    }

    if (!renderPass || renderPass === 'OBJECTS') {
        const platformH = 40;
        const deckY = cy + 10 - platformH;

        // Hut Body
        const hutW = w * 0.8;
        const hutH = 50;
        const hutY = deckY - hutH;

        drawTimberWall(ctx, cx, hutY + hutH, hutW, hutH, true);

        // Props on Deck
        drawCrateStack(ctx, cx - w / 2 + 10, deckY, 2);

        // Drying Net
        const netSwing = Math.sin(time * 0.002) * 2;
        ctx.save();
        ctx.translate(cx + w / 2 + 5, deckY - 40);
        ctx.rotate(0.1 + netSwing * 0.05);
        ctx.fillStyle = 'rgba(250, 204, 21, 0.3)';
        ctx.strokeStyle = '#a16207';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(10, 30, 0, 60); ctx.quadraticCurveTo(-10, 30, 0, 0); ctx.fill(); ctx.stroke();
        // Cross hatch
        ctx.beginPath(); ctx.moveTo(-5, 10); ctx.lineTo(5, 10); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-5, 30); ctx.lineTo(5, 30); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-2, 50); ctx.lineTo(2, 50); ctx.stroke();
        ctx.restore();
    }

    if (!renderPass || renderPass === 'ROOF') {
        const platformH = 40;
        const deckY = cy + 10 - platformH;
        const hutH = 50;
        const roofY = deckY - hutH;

        // Straw Roof
        const roofW = w + 20;
        const roofH = 40;

        ctx.fillStyle = '#eab308'; // Straw base
        ctx.beginPath();
        ctx.moveTo(cx - roofW / 2, roofY);
        ctx.lineTo(cx + roofW / 2, roofY);
        ctx.lineTo(cx, roofY - roofH);
        ctx.fill();

        // Straw Texture
        ctx.strokeStyle = '#ca8a04';
        ctx.lineWidth = 1;
        for (let i = 0; i < 15; i++) {
            const rx = (Math.random() - 0.5) * roofW;
            const ry = (Math.random()) * roofH;
            ctx.beginPath(); ctx.moveTo(cx + rx, roofY - ry); ctx.lineTo(cx + rx + (Math.random() - 0.5) * 10, roofY - ry + 10); ctx.stroke();
        }

        // Chimney with smoke
        ctx.fillStyle = '#57534e';
        ctx.fillRect(cx + 10, roofY - 30, 8, 20);

        const smokeY = (time * 0.02) % 50;
        ctx.fillStyle = `rgba(255,255,255,${0.6 - smokeY / 50})`;
        ctx.beginPath(); ctx.arc(cx + 14 + Math.sin(time * 0.01) * 5, roofY - 35 - smokeY, 4 + smokeY * 0.2, 0, Math.PI * 2); ctx.fill();
    }
};

const drawGuardianStatue = (ctx: CanvasRenderingContext2D, cx: number, cy: number, time: number, renderPass?: string) => {
    // Ancient Stone Guardian
    if (!renderPass || renderPass === 'OBJECTS') {
        const scale = 1.2;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(scale, scale);

        drawShadow(ctx, 0, 10, 60);

        // Pedestal
        ctx.fillStyle = '#44403c';
        ctx.fillRect(-25, 0, 50, 10);
        ctx.fillStyle = '#292524';
        ctx.fillRect(-20, -10, 40, 10);

        // Statue Body (Abstract blocky warrior)
        ctx.fillStyle = '#57534e'; // Base stone

        // Legs
        ctx.fillRect(-15, -40, 12, 30);
        ctx.fillRect(3, -40, 12, 30);

        // Torso
        ctx.fillRect(-20, -70, 40, 35);
        // Chest Armor Detail
        ctx.fillStyle = '#78716c';
        ctx.fillRect(-15, -65, 30, 20);

        // Shoulders
        ctx.fillStyle = '#44403c';
        ctx.beginPath(); ctx.arc(-22, -65, 10, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(22, -65, 10, 0, Math.PI * 2); ctx.fill();

        // Head
        ctx.translate(0, -75);
        ctx.fillStyle = '#57534e';
        ctx.fillRect(-10, -15, 20, 20);
        // Horns/Helm
        ctx.fillStyle = '#292524';
        ctx.beginPath(); ctx.moveTo(-10, -5); ctx.lineTo(-18, -20); ctx.lineTo(-5, -15); ctx.fill();
        ctx.beginPath(); ctx.moveTo(10, -5); ctx.lineTo(18, -20); ctx.lineTo(5, -15); ctx.fill();

        // Glowing Eyes
        const glow = 0.5 + Math.sin(time * 0.005) * 0.5;
        ctx.shadowBlur = 10 * glow;
        ctx.shadowColor = '#06b6d4';
        ctx.fillStyle = '#22d3ee';
        ctx.fillRect(-6, -8, 4, 2);
        ctx.fillRect(2, -8, 4, 2);
        ctx.shadowBlur = 0;

        // Staff/Weapon
        ctx.fillStyle = '#451a03';
        ctx.fillRect(25, -40, 4, 120); // Staff pole

        // Magic orb on staff
        const orbY = -45 + Math.sin(time * 0.003) * 5;
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#06b6d4';
        ctx.fillStyle = '#67e8f9';
        ctx.beginPath(); ctx.arc(27, orbY, 6, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;

        // Moss Overlays
        ctx.fillStyle = '#166534';
        ctx.globalAlpha = 0.6;
        ctx.beginPath(); ctx.arc(-10, 10, 5, 0, Math.PI * 2); ctx.fill(); // Shoulder moss
        ctx.beginPath(); ctx.arc(5, 40, 4, 0, Math.PI * 2); ctx.fill();   // Leg moss
        ctx.globalAlpha = 1.0;

        ctx.restore();
    }
};

const drawAncientRuins = (ctx: CanvasRenderingContext2D, cx: number, cy: number, time: number, renderPass?: string) => {
    // Broken Pillars and Arches
    if (!renderPass || renderPass === 'OBJECTS') {
        const drawPillar = (px: number, py: number, h: number, broken: boolean) => {
            drawShadow(ctx, px, py + 5, 20);

            ctx.fillStyle = '#d6d3d1'; // Marble-ish
            ctx.fillRect(px - 8, py - h, 16, h);

            // Fluting
            ctx.fillStyle = '#a8a29e';
            ctx.fillRect(px - 4, py - h, 2, h);
            ctx.fillRect(px + 2, py - h, 2, h);

            // Base
            ctx.fillStyle = '#78716c';
            ctx.fillRect(px - 10, py - 4, 20, 6);

            if (broken) {
                // Jagged top
                ctx.fillStyle = '#d6d3d1';
                ctx.beginPath();
                ctx.moveTo(px - 8, py - h);
                ctx.lineTo(px - 4, py - h + 5);
                ctx.lineTo(px, py - h - 2);
                ctx.lineTo(px + 4, py - h + 4);
                ctx.lineTo(px + 8, py - h);
                ctx.fill();
            } else {
                // Capital
                ctx.fillStyle = '#78716c';
                ctx.fillRect(px - 10, py - h - 4, 20, 6);
            }

            // Vines
            if (Math.random() > 0.5) {
                ctx.strokeStyle = '#15803d';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(px - 8, py);
                ctx.quadraticCurveTo(px, py - h / 2, px + 8, py - h);
                ctx.stroke();
            }
        };

        drawPillar(cx - 20, cy, 60, false);
        drawPillar(cx + 25, cy + 10, 30, true);

        // Fallen block
        ctx.fillStyle = '#d6d3d1';
        ctx.save();
        ctx.translate(cx, cy + 10);
        ctx.rotate(0.5);
        ctx.fillRect(-10, -5, 20, 10);
        ctx.restore();
    }

    // Floating Particles (Magic)
    if (!renderPass) {
        const pCount = 3;
        ctx.fillStyle = '#facc15';
        for (let i = 0; i < pCount; i++) {
            const px = cx + Math.sin(time * 0.001 + i) * 30;
            const py = cy - 30 + Math.cos(time * 0.002 + i) * 10;
            const s = (Math.sin(time * 0.01 + i) + 2);
            ctx.globalAlpha = 0.6;
            ctx.beginPath(); ctx.arc(px, py, s, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1.0;
    }
};

const drawWindmill = (ctx: CanvasRenderingContext2D, cx: number, cy: number, time: number, renderPass?: string) => {
    const w = 60;
    const h = 80;

    if (!renderPass || renderPass === 'OBJECTS') {
        drawShadow(ctx, cx, cy + 10, w);

        // Base (Stone)
        ctx.fillStyle = '#57534e';
        ctx.beginPath();
        ctx.moveTo(cx - w / 2, cy); // Bottom Left
        ctx.lineTo(cx + w / 2, cy); // Bottom Right
        ctx.lineTo(cx + w / 3, cy - h); // Top Right
        ctx.lineTo(cx - w / 3, cy - h); // Top Left
        ctx.fill();

        // Wood detailing
        ctx.fillStyle = '#451a03';
        ctx.fillRect(cx - w / 3, cy - h, w * 0.66, 10);

        // Door
        ctx.fillStyle = '#292524';
        ctx.beginPath(); ctx.arc(cx, cy, 12, Math.PI, 0, false); ctx.fill();

        // Blades
        ctx.save();
        ctx.translate(cx, cy - h + 20); // Pivot
        const angle = time * 0.001; // Rotation speed
        ctx.rotate(angle);

        ctx.fillStyle = '#fef3c7'; // Cloth blades
        ctx.strokeStyle = '#451a03'; // Wood frame
        ctx.lineWidth = 2;

        for (let i = 0; i < 4; i++) {
            ctx.rotate(Math.PI / 2);
            // Blade Arm
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -60); ctx.stroke();
            // Cloth
            ctx.fillRect(2, -60, 15, 50);
            ctx.strokeRect(2, -60, 15, 50);
        }

        // Center hub
        ctx.fillStyle = '#171717';
        ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();

        ctx.restore();
    }
};

/**
 * Main Entry Point
 */
export const drawBuilding = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    // Handling for Special Non-Building Decorations that use this system (e.g., SPIRIT_CONSOLE)
    if (entity.subtype === DecorationType.SPIRIT_CONSOLE) {
        drawSpiritConsole(ctx, entity.pos.x, entity.pos.y, time, !!entity.swordArrayActive);
        return;
    }

    if (!entity.buildingType || !entity.width || !entity.height) return;

    const pixelW = entity.width * TILE_SIZE;
    const pixelH = entity.height * TILE_SIZE;

    // entity.pos is the Center (from map generation)
    const cx = entity.pos.x;
    const cy = entity.pos.y;
    const renderPass = entity.renderPass;

    ctx.save();
    if (entity.alpha !== undefined) ctx.globalAlpha = entity.alpha;

    switch (entity.buildingType) {
        case BuildingType.TAVERN:
            drawTavern(ctx, cx, cy, pixelW, pixelH, time, renderPass);
            break;
        case BuildingType.SMITHY:
            drawSmithy(ctx, cx, cy, pixelW, pixelH, time, renderPass);
            break;
        case BuildingType.ELDER_HALL:
            drawElderHall(ctx, cx, cy, pixelW, pixelH, time, renderPass);
            break;
        case BuildingType.GATE:
            drawGate(ctx, cx, cy, pixelW, pixelH, renderPass);
            break;
        case BuildingType.MARKET_STALL:
            drawMarketStall(ctx, cx, cy, pixelW, pixelH, time, entity.id, renderPass);
            break;
        case BuildingType.GRAND_DOCK:
            drawGrandDock(ctx, cx, cy, pixelW, pixelH, time, renderPass);
            break;
        case BuildingType.GRAND_PLAZA:
            drawGrandPlaza(ctx, cx, cy, pixelW, pixelH, time, !!entity.swordArrayActive, renderPass);
            break;
        case BuildingType.LIBRARY:
            drawLibrary(ctx, cx, cy, pixelW, pixelH, time, renderPass);
            break;
        case BuildingType.FISHERMAN_HUT:
            drawFishermanHut(ctx, cx, cy, pixelW, pixelH, time, renderPass);
            break;
        case BuildingType.GUARDIAN_STATUE:
            drawGuardianStatue(ctx, cx, cy, time, renderPass);
            break;
        case BuildingType.ANCIENT_RUINS:
            drawAncientRuins(ctx, cx, cy, time, renderPass);
            break;
        case BuildingType.WINDMILL:
            drawWindmill(ctx, cx, cy, time, renderPass);
            break;
    }
    ctx.restore();
};

/**
 * Renders the "Ancient Official Road" (Somber Official Road) style floor.
 * Used for Story Mode streets and plazas.
 */
export const drawStoneFloor = (ctx: CanvasRenderingContext2D, x: number, y: number, seed: number) => {
    const px = x * TILE_SIZE;
    const py = y * TILE_SIZE;

    const pseudoRandom = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
    const rand = pseudoRandom - Math.floor(pseudoRandom);

    // 1. Dark Grout (Background)
    ctx.fillStyle = '#1c1917'; // Stone 900 (Deep dark grout)
    ctx.fillRect(px, py, TILE_SIZE + 1, TILE_SIZE + 1); // +1 to prevent subpixel gaps

    // 2. Slab Geometry
    const gap = 1;
    const w = TILE_SIZE - gap;
    const h = TILE_SIZE - gap;

    // 3. Base Color Palette (Somber & Natural)
    let baseColor;
    if (rand < 0.5) baseColor = '#57534e';      // Stone 600 (Neutral Warm)
    else if (rand < 0.8) baseColor = '#52525b'; // Zinc 600 (Cool)
    else baseColor = '#44403c';                 // Stone 700 (Darker)

    ctx.fillStyle = baseColor;
    ctx.fillRect(px, py, w, h);

    // 4. Subtle Gradient Surface
    const grad = ctx.createLinearGradient(px, py, px + w, py + h);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.07)'); // Top-Left Highlight
    grad.addColorStop(0.5, 'rgba(0, 0, 0, 0.0)');      // Middle Neutral
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.15)');       // Bottom-Right Shadow
    ctx.fillStyle = grad;
    ctx.fillRect(px, py, w, h);

    // 5. 2.5D Edge Highlights (Bevels)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.fillRect(px, py, w, 2); // Top
    ctx.fillRect(px, py, 2, h); // Left

    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.fillRect(px + w - 2, py + 2, 2, h - 2);
    ctx.fillRect(px + 2, py + h - 2, w - 2, 2);

    // 6. Surface Details (Grit & Weathering)
    if (rand > 0.3 && rand < 0.6) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        const count = 1 + Math.floor(rand * 3);
        for (let i = 0; i < count; i++) {
            const lx = (rand * 100 * (i + 1)) % (w - 10);
            const ly = (rand * 50 * (i + 1)) % (h - 10);
            ctx.fillRect(px + 5 + lx, py + 5 + ly, 2, 2);
        }
    }

    if (rand > 0.9) {
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        const cx = px + w / 2;
        const cy = py + h / 2;
        ctx.moveTo(cx - 5, cy - 5);
        ctx.lineTo(cx + (rand * 10), cy + (rand * 5));
        ctx.lineTo(cx + 5, cy + 8);
        ctx.stroke();
    }

    if (rand < 0.15) {
        ctx.fillStyle = 'rgba(65, 80, 50, 0.15)';
        ctx.beginPath();
        ctx.arc(px + w * rand, py + h * rand, 12, 0, Math.PI * 2);
        ctx.fill();
    }
};