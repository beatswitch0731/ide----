
import { INTERNAL_WIDTH, INTERNAL_HEIGHT, CAMERA_ZOOM } from '../../../constants';

// ============================================
// DRAGON PLATFORM RENDERING (TIAN LONG TAI)
// ============================================

let cachedDragonBg: ImageBitmap | HTMLImageElement | null = null;
let currentBgUrl: string | null = null;
let bgLoadAttempted = false;

// Accumulated rotation angle for smooth acceleration effect
let taijiAccumulatedAngle = 0;
let lastTaijiTime = 0;

// Center of the platform in World Space
const CENTER_X = 2016;
const CENTER_Y = 2016;

// Preload Dragon Platform BG immediately on module load
const DRAGON_BG_URL = '/assets/天龙台/unnamed_upscayl_5x_upscayl-standard-4x.png';

const performLoad = async (url: string) => {
    if (currentBgUrl === url && cachedDragonBg) return;
    if (bgLoadAttempted && currentBgUrl === url) return;

    bgLoadAttempted = true;
    currentBgUrl = url;

    try {
        const response = await fetch(url);
        const blob = await response.blob();
        // createImageBitmap is much more efficient for Canvas rendering as it prepares the texture on GPU
        // preventing main thread jank during large image decoding (15MB!)
        const bitmap = await createImageBitmap(blob);
        cachedDragonBg = bitmap;
        // console.log('[RenderSystem] Dragon Platform BG Loaded (Bitmap):', url);
    } catch (e) {
        console.error('[RenderSystem] Failed to load Dragon BG (Bitmap):', e);
        // Fallback to standard image if fetch/bitmap fails
        const img = new Image();
        img.decoding = 'async'; // Explicitly request async decoding
        img.src = url;
        img.onload = () => { cachedDragonBg = img; };
    }
};

if (typeof window !== 'undefined' && !cachedDragonBg && !bgLoadAttempted) {
    performLoad(DRAGON_BG_URL);
}

export const loadDragonBg = (url: string) => {
    performLoad(url);
};

/**
 * Draws the Dragon Platform background.
 * Context is assumed to be already in World Space (Camera transform applied).
 */
export const drawDragonPlatform = (
    ctx: CanvasRenderingContext2D,
    time: number,
    ascensionProgress: number = 0 // 0 to 1
) => {
    // Ensure we start with a clean state
    ctx.save();

    // Draw Background Image
    if (cachedDragonBg) {
        const bgW = cachedDragonBg.width;
        const bgH = cachedDragonBg.height;
        const scale = 0.5;
        const scaledW = bgW * scale;
        const scaledH = bgH * scale;

        ctx.drawImage(
            cachedDragonBg,
            CENTER_X - scaledW / 2,
            CENTER_Y - scaledH / 2,
            scaledW,
            scaledH
        );
    } else {
        // Fallback gradient - use atmospheric colors matching the Dragon Platform sky
        const bgGrad = ctx.createRadialGradient(CENTER_X, CENTER_Y, 100, CENTER_X, CENTER_Y, 2000);
        bgGrad.addColorStop(0, '#87CEEB'); // Sky blue center
        bgGrad.addColorStop(0.5, '#4a90a4'); // Misty blue-green
        bgGrad.addColorStop(1, '#2d5a6a'); // Deeper atmospheric blue
        ctx.fillStyle = bgGrad;
        ctx.fillRect(CENTER_X - 2000, CENTER_Y - 1500, 4000, 3000);

        // [UX] Loading Indicator for slow 15MB file
        ctx.fillStyle = '#ffffff';
        ctx.font = '20px Arial';
        ctx.fillText("Loading Environment...", CENTER_X - 60, CENTER_Y);
    }

    // ==========================================
    // 3.0 HIGH FIDELITY PROCEDURAL TAI CHI (YIN YANG)
    // ==========================================

    // [HELPER] Generate Noise Texture (Lazy Load)
    // In a real engine this would be a cached asset or generated once.
    // For simplicity we use a small dynamic canvas here if not cached.
    if (!window._noisePattern) {
        const pCanvas = document.createElement('canvas');
        pCanvas.width = 64;
        pCanvas.height = 64;
        const pCtx = pCanvas.getContext('2d');
        if (pCtx) {
            const idata = pCtx.createImageData(64, 64);
            const buffer = new Uint32Array(idata.data.buffer);
            for (let i = 0; i < buffer.length; i++) {
                // Noise with some variation
                const v = (Math.random() * 40) | 0;
                buffer[i] = (255 << 24) | (v << 16) | (v << 8) | v; // Alpha is high, but we use overlay blend
            }
            pCtx.putImageData(idata, 0, 0);
            window._noisePattern = ctx.createPattern(pCanvas, 'repeat');
        }
    }

    ctx.save();
    ctx.translate(CENTER_X, CENTER_Y + 15); // Shifted down to match background map

    // Apply Isometric Perspective (Match the background painted perspective)
    ctx.scale(1, 0.55);

    // Rotation Animation - Using accumulated angle for visible acceleration
    // Dynamic Speed: Linear acceleration from 100% to 1000% over 3 seconds (massive acceleration)
    // Calculate time delta for frame-independent rotation
    const deltaTime = lastTaijiTime > 0 ? time - lastTaijiTime : 16; // Assume 16ms if first frame
    lastTaijiTime = time;

    // Base angular velocity (rad/ms) - visible slow idle rotation (10x increased from 0.0003)
    const baseAngularVelocity = 0.003;
    // Speed multiplier: 1.0 (Idle) -> 200.0 (Max) - Requested 200x accel
    const speedMultiplier = 1.0 + ascensionProgress * 199.0;
    // Current angular velocity
    const currentAngularVelocity = baseAngularVelocity * speedMultiplier;
    // Accumulate rotation angle
    taijiAccumulatedAngle += currentAngularVelocity * deltaTime;
    const angle = taijiAccumulatedAngle;

    // REDUCED SIZE: R: 140 -> 95 (User Requested: "Small and Exquisite")
    const R = 80;
    const THICKNESS = 10; // Reduced thickness

    // --- 0. Volumetric Glow (Subtle) ---
    ctx.save();
    ctx.globalAlpha = 0.3 + Math.sin(time * 0.002) * 0.1;
    const baseGlow = ctx.createRadialGradient(0, 0, R * 0.8, 0, 0, R * 1.5);
    baseGlow.addColorStop(0, 'rgba(199, 160, 100, 0.2)'); // Pale Gold
    baseGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = baseGlow;
    ctx.beginPath(); ctx.arc(0, 0, R * 2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // --- 1. Draw 3D Thickness (Polished Bronze Side) ---
    ctx.save();
    for (let i = THICKNESS; i > 0; i--) {
        ctx.beginPath();
        const sideGrad = ctx.createLinearGradient(-R, 0, R, 0);
        sideGrad.addColorStop(0, '#451a03');
        sideGrad.addColorStop(0.3, '#b45309');
        sideGrad.addColorStop(0.5, '#fcd34d'); // Bright Gold Specular
        sideGrad.addColorStop(0.7, '#b45309');
        sideGrad.addColorStop(1, '#451a03');

        ctx.fillStyle = sideGrad;
        ctx.arc(0, i, R + 3, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();

    // --- 2. Rotate for Top Face ---
    ctx.rotate(angle);

    // --- 3. Outer Rim (Celestial Gold) ---
    const rimGrad = ctx.createRadialGradient(0, 0, R, 0, 0, R + 6);
    rimGrad.addColorStop(0, '#92400e');
    rimGrad.addColorStop(0.4, '#f59e0b');
    rimGrad.addColorStop(0.6, '#fef3c7'); // Sharp highlight
    rimGrad.addColorStop(1, '#78350f'); // Darker edge

    ctx.fillStyle = rimGrad;
    ctx.shadowColor = 'rgba(251, 191, 36, 0.5)'; // Gold glow
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 2;

    ctx.beginPath();
    ctx.arc(0, 0, R + 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;

    // --- 4. Main Surface (Polished Jade & Porcelain) ---

    // A. Yang (Polished White Jade / Porcelain)
    const yangGrad = ctx.createRadialGradient(-R / 2, -R / 2, 10, 0, 0, R);
    yangGrad.addColorStop(0, '#ffffff'); // Pure White Highlight
    yangGrad.addColorStop(0.2, '#f9fafb');
    yangGrad.addColorStop(1, '#e2e8f0'); // Cool Grey/White

    ctx.fillStyle = yangGrad;
    ctx.beginPath();
    ctx.arc(0, 0, R, -Math.PI / 2, Math.PI / 2);
    ctx.arc(0, R / 2, R / 2, Math.PI / 2, -Math.PI / 2);
    ctx.arc(0, -R / 2, R / 2, Math.PI / 2, -Math.PI / 2, true);
    ctx.fill();

    // Overlay Subtle Grain (Polished Stone)
    if (window._noisePattern) {
        ctx.save();
        ctx.fillStyle = window._noisePattern;
        ctx.globalAlpha = 0.03; // Very subtle
        ctx.globalCompositeOperation = 'multiply';
        ctx.beginPath();
        ctx.arc(0, 0, R, -Math.PI / 2, Math.PI / 2);
        ctx.arc(0, R / 2, R / 2, Math.PI / 2, -Math.PI / 2);
        ctx.arc(0, -R / 2, R / 2, Math.PI / 2, -Math.PI / 2, true);
        ctx.fill();
        ctx.restore();
    }

    // B. Yin (Polished Obsidian / Black Jade)
    const yinGrad = ctx.createRadialGradient(R / 2, R / 2, 10, 0, 0, R);
    yinGrad.addColorStop(0, '#374151'); // Dark Grey Highlight
    yinGrad.addColorStop(0.4, '#111827');
    yinGrad.addColorStop(1, '#020617'); // Pure Black

    ctx.fillStyle = yinGrad;
    ctx.beginPath();
    ctx.arc(0, 0, R, Math.PI / 2, -Math.PI / 2);
    ctx.arc(0, -R / 2, R / 2, -Math.PI / 2, Math.PI / 2);
    ctx.arc(0, R / 2, R / 2, -Math.PI / 2, Math.PI / 2, true);
    ctx.fill();

    // Overlay Subtle Grain
    if (window._noisePattern) {
        ctx.save();
        ctx.fillStyle = window._noisePattern;
        ctx.globalAlpha = 0.05;
        ctx.globalCompositeOperation = 'overlay';
        ctx.beginPath();
        ctx.arc(0, 0, R, Math.PI / 2, -Math.PI / 2);
        ctx.arc(0, -R / 2, R / 2, -Math.PI / 2, Math.PI / 2);
        ctx.arc(0, R / 2, R / 2, -Math.PI / 2, Math.PI / 2, true);
        ctx.fill();
        ctx.restore();
    }

    // --- 5. The Eyes (Gems) ---
    const eyeR = 12;

    // Yang Eye (Obsidian)
    ctx.fillStyle = '#020617';
    ctx.beginPath(); ctx.arc(0, R / 2, eyeR, 0, Math.PI * 2); ctx.fill();
    // Sharp Reflection
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath(); ctx.arc(0 - 4, R / 2 - 4, 3, 0, Math.PI * 2); ctx.fill();

    // Yin Eye (Pearl)
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.arc(0, -R / 2, eyeR, 0, Math.PI * 2); ctx.fill();
    // Sharp Reflection
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(0 - 4, -R / 2 - 4, 3, 0, Math.PI * 2); ctx.fill();

    // --- 6. Gloss / Luster (High Polish) ---
    ctx.save();
    ctx.rotate(-angle * 1.5);
    const sheenGrad = ctx.createLinearGradient(-R, -R, R, R);
    // Sharp, glass-like sheen
    sheenGrad.addColorStop(0.3, 'rgba(255,255,255,0)');
    sheenGrad.addColorStop(0.45, 'rgba(255,255,255,0.1)');
    sheenGrad.addColorStop(0.5, 'rgba(255,255,255,0.4)'); // Bright line
    sheenGrad.addColorStop(0.55, 'rgba(255,255,255,0.1)');
    sheenGrad.addColorStop(0.7, 'rgba(255,255,255,0)');

    ctx.fillStyle = sheenGrad;
    ctx.globalCompositeOperation = 'overlay'; // Makes colors pop
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // --- 7. ASCENSION EFFECTS (Overlay) ---
    if (ascensionProgress > 0) {
        ctx.save();
        ctx.translate(CENTER_X, CENTER_Y + 15);
        ctx.scale(1, 0.55); // Match perspective

        // A. Rising Light Pillars (Vertical Beams)
        ctx.globalCompositeOperation = 'lighter';
        const beamCount = 4 + Math.floor(ascensionProgress * 8);
        for (let i = 0; i < beamCount; i++) {
            const ba = (time * 0.001) + (i / beamCount) * Math.PI * 2;
            const bx = Math.cos(ba) * (R * 0.8);
            const by = Math.sin(ba) * (R * 0.8);
            const beamH = 200 * ascensionProgress + Math.sin(time * 0.01 + i) * 50;

            ctx.save();
            ctx.translate(bx, by);
            // Vertical stretch reverse to cancel perspective scale for height? 
            // No, let them be 3D pillars in this space
            ctx.scale(1, 2); // Make them tall
            const grad = ctx.createLinearGradient(0, 0, 0, -beamH);
            grad.addColorStop(0, 'rgba(251, 191, 36, 0.6)');
            grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
            ctx.fillStyle = grad;
            ctx.fillRect(-5, -beamH, 10, beamH);
            ctx.restore();
        }

        // B. Particle Swirl (Gathering energy)
        const pCount = 20 * ascensionProgress;
        for (let i = 0; i < pCount; i++) {
            const pa = (time * 0.005) + (i * 137.5); // Golden angle scatter
            const pr = R * (1.5 - ascensionProgress * 0.8) + Math.sin(time * 0.01 + i) * 10;
            const px = Math.cos(pa) * pr;
            const py = Math.sin(pa) * pr;
            ctx.fillStyle = Math.random() > 0.5 ? '#fef3c7' : '#fbbf24';
            ctx.beginPath(); ctx.arc(px, py, 2 + Math.random() * 2, 0, Math.PI * 2); ctx.fill();
        }

        // C. Screen Flash (Whiteout)
        // Handled by return value or global flash? 
        // We just draw local brightness here.
        if (ascensionProgress > 0.8) {
            ctx.globalAlpha = (ascensionProgress - 0.8) * 5; // 0 to 1
            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.arc(0, 0, R * 3, 0, Math.PI * 2); ctx.fill();
        }

        ctx.restore();
    }

    ctx.restore(); // End Tai Chi Transform

    // Restore to previous state (no side effects)
    ctx.restore();
};

// Typescript Hack for Window Noise Pattern
declare global {
    interface Window {
        _noisePattern?: CanvasPattern | null;
    }
}
