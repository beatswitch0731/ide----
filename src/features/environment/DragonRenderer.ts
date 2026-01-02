
import { INTERNAL_WIDTH, INTERNAL_HEIGHT, CAMERA_ZOOM } from '@/constants';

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
const DRAGON_BG_URL = '/assets/dragon_platform/bg.png';

const performLoad = (url: string) => {
    if (currentBgUrl === url && cachedDragonBg) return;
    if (bgLoadAttempted && currentBgUrl === url) return;

    bgLoadAttempted = true;
    currentBgUrl = url;

    // Use standard Image() loading - more robust for large files (15MB+)
    // fetch + createImageBitmap fails with ERR_FAILED on very large images
    const img = new Image();
    img.decoding = 'async';
    img.crossOrigin = 'anonymous'; // Needed if served from CDN
    img.src = url;

    img.onload = () => {
        cachedDragonBg = img;
        console.log('[RenderSystem] Dragon Platform BG Loaded:', url);
    };

    img.onerror = (err) => {
        console.error('[RenderSystem] Dragon BG load failed:', err, url);
    };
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
    // 3.0 HIGH FIDELITY PROCEDURAL TAI CHI (YIN YANG) - AWAKENING UPDATE
    // ==========================================

    // [HELPER] Generate Noise Texture (Lazy Load via Safe Helper)
    const noisePat = getNoisePattern(ctx);

    ctx.save();

    // [PHASE 3: BREACH] Chromatic Aberration Shake (Pre-transform)
    let shakeX = 0;
    let shakeY = 0;
    if (ascensionProgress > 0.8) {
        const intensity = (ascensionProgress - 0.8) * 50;
        shakeX = (Math.random() - 0.5) * intensity;
        shakeY = (Math.random() - 0.5) * intensity;
    }

    ctx.translate(CENTER_X + shakeX, CENTER_Y + 15 + shakeY);

    // Apply Isometric Perspective
    ctx.scale(1, 0.55);

    // --- DYNAMIC ROTATION PHYSICS ---
    // Calculate time delta
    const deltaTime = lastTaijiTime > 0 ? time - lastTaijiTime : 16;
    lastTaijiTime = time;

    // Base: Slow Idle -> Massive Acceleration
    const baseAngularVelocity = 0.0005; // Very slow breathe idle
    // Exponential Curve: 1.0 -> 300.0x speed
    const speedMultiplier = 1.0 + Math.pow(ascensionProgress, 3) * 300.0;

    taijiAccumulatedAngle += baseAngularVelocity * speedMultiplier * deltaTime;
    // Add "Wobble" during high speed to simulate unstable energy
    const wobble = ascensionProgress > 0.5 ? Math.sin(time * 0.05) * 0.05 * ascensionProgress : 0;
    const angle = taijiAccumulatedAngle + wobble;

    const R = 90; // Slightly larger for impact
    const THICKNESS = 12;

    // --- [PHASE 1: RESONANCE] Volumetric Floor Glow ---
    // Pulsing "Daoist Base"
    ctx.save();
    const pulse = Math.sin(time * 0.003) * 0.5 + 0.5; // 0 to 1
    const glowR = R * (1.5 + pulse * 0.1 + ascensionProgress * 1.0);
    const baseGlow = ctx.createRadialGradient(0, 0, R * 0.8, 0, 0, glowR);

    // Color Shift: Earthy -> Celestial
    if (ascensionProgress < 0.5) {
        baseGlow.addColorStop(0, 'rgba(100, 200, 150, 0.3)'); // Jade Green
        baseGlow.addColorStop(1, 'rgba(0,0,0,0)');
    } else {
        baseGlow.addColorStop(0, `rgba(34, 211, 238, ${0.3 + ascensionProgress * 0.4})`); // Cyan Celestial
        baseGlow.addColorStop(1, 'rgba(0,0,0,0)');
    }

    ctx.fillStyle = baseGlow;
    ctx.beginPath(); ctx.arc(0, 0, glowR, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // --- 1. Draw 3D Thickness (Golden Foundation) ---
    ctx.save();
    // Flash gold on beat
    const metalColor = ascensionProgress > 0 && Math.floor(time / 200) % 2 === 0 ? '#fbbf24' : '#b45309';
    for (let i = THICKNESS; i > 0; i--) {
        ctx.beginPath();
        const sideGrad = ctx.createLinearGradient(-R, 0, R, 0);
        sideGrad.addColorStop(0, '#451a03');
        sideGrad.addColorStop(0.5, ascensionProgress > 0.5 ? '#fcd34d' : metalColor);
        sideGrad.addColorStop(1, '#451a03');
        ctx.fillStyle = sideGrad;
        ctx.arc(0, i, R + 3, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();

    // --- ROTATING LAYER START ---
    ctx.save();
    ctx.rotate(angle);

    // --- 2. Outer Rim with [PHASE 2: BAGUA ACTIVATION] ---
    // Draw Rim
    const rimGrad = ctx.createRadialGradient(0, 0, R, 0, 0, R + 15);
    rimGrad.addColorStop(0, '#78350f');
    rimGrad.addColorStop(0.5, '#b45309');
    rimGrad.addColorStop(1, '#451a03');
    ctx.fillStyle = rimGrad;
    ctx.beginPath(); ctx.arc(0, 0, R + 15, 0, Math.PI * 2); ctx.fill();

    // Draw Bagua Runes (Procedural Lines)
    ctx.strokeStyle = '#fcd34d';
    ctx.lineCap = 'round';
    const runesActiveCount = Math.floor(ascensionProgress * 8.9); // 0 to 8

    // Overlay Subtle Grain
    if (noisePat) {
        ctx.save();
        ctx.fillStyle = noisePat;
        ctx.globalAlpha = 0.05; // Very subtle
        ctx.fillRect(-R - 20, -R - 20, (R + 20) * 2, (R + 20) * 2);
        ctx.restore();
    }

    for (let i = 0; i < 8; i++) {
        ctx.save();
        ctx.rotate((i / 8) * Math.PI * 2);
        ctx.translate(0, -R - 8); // Position on rim

        // Active State Glow
        const isActive = i < runesActiveCount;
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = isActive ? 15 : 0;
        ctx.strokeStyle = isActive ? '#fff' : 'rgba(251, 191, 36, 0.3)'; // White hot if active, dim gold if not
        ctx.lineWidth = 2;

        // Draw Trigram Component (Mock Trigram patterns)
        // Top line
        ctx.beginPath(); ctx.moveTo(-6, -4); ctx.lineTo(6, -4); ctx.stroke();
        // Mid line (Broken/Solid based on index parity for variety)
        ctx.beginPath();
        if (i % 2 === 0) { ctx.moveTo(-6, 0); ctx.lineTo(6, 0); }
        else { ctx.moveTo(-6, 0); ctx.lineTo(-2, 0); ctx.moveTo(2, 0); ctx.lineTo(6, 0); }
        ctx.stroke();
        // Bot line
        ctx.beginPath();
        if (i % 3 === 0) { ctx.moveTo(-6, 4); ctx.lineTo(-2, 4); ctx.moveTo(2, 4); ctx.lineTo(6, 4); }
        else { ctx.moveTo(-6, 4); ctx.lineTo(6, 4); }
        ctx.stroke();

        ctx.restore();
    }
    ctx.restore(); // End Rotation for Rim (Runes rotate with platform? Yes, typically)

    // Re-apply rotation for Taiji Core
    ctx.save();
    ctx.rotate(angle);

    // --- 3. Main Taiji Surface (Yin Yang) ---
    // Yang (White)
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath();
    ctx.arc(0, 0, R, -Math.PI / 2, Math.PI / 2);
    ctx.arc(0, R / 2, R / 2, Math.PI / 2, -Math.PI / 2);
    ctx.arc(0, -R / 2, R / 2, Math.PI / 2, -Math.PI / 2, true);
    ctx.fill();

    // Yin (Black)
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(0, 0, R, Math.PI / 2, -Math.PI / 2);
    ctx.arc(0, -R / 2, R / 2, -Math.PI / 2, Math.PI / 2);
    ctx.arc(0, R / 2, R / 2, -Math.PI / 2, Math.PI / 2, true);
    ctx.fill();

    // --- 4. The Eyes (Awakening Glow) ---
    const eyeBaseR = 12;
    // Breathing effect
    const eyeScale = 1.0 + Math.sin(time * 0.01) * 0.2 * (0.5 + ascensionProgress);

    // Yang Eye (Black on White)
    ctx.fillStyle = '#020617';
    ctx.beginPath(); ctx.arc(0, R / 2, eyeBaseR * eyeScale, 0, Math.PI * 2); ctx.fill();
    // Activation Glow
    if (ascensionProgress > 0) {
        ctx.shadowColor = '#22d3ee'; ctx.shadowBlur = 20 * ascensionProgress;
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(0, R / 2, eyeBaseR * 0.5, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
    }

    // Yin Eye (White on Black)
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath(); ctx.arc(0, -R / 2, eyeBaseR * eyeScale, 0, Math.PI * 2); ctx.fill();
    // Activation Glow
    if (ascensionProgress > 0) {
        ctx.shadowColor = '#fbbf24'; ctx.shadowBlur = 20 * ascensionProgress;
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(0, -R / 2, eyeBaseR * 0.5, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
    }

    ctx.restore(); // End Taiji Rotation

    // --- [PHASE 2: SPIRIT STREAMS]
    // Overlay Subtle Grain (Polished Stone)
    if (noisePat) {
        ctx.save();
        ctx.fillStyle = noisePat;
        ctx.globalAlpha = 0.03; // Very subtle
        ctx.fillRect(-R, -R, R * 2, R * 2);
        ctx.restore();
    }
    // Spirit Streams: Swirling lines accelerating into center
    // [REMOVED] Spirit Streams (Green Swirls) - User Request
    // if (ascensionProgress > 0.1) { ... }

    // --- [PHASE 3: NULL BREACH] (Polished God Ray - Rounded Base) ---
    if (ascensionProgress > 0.6) {
        const breachProgress = (ascensionProgress - 0.6) / 0.4; // 0 to 1
        // Stronger ease-out for impact
        const scaleProgress = 1 - Math.pow(1 - breachProgress, 3);

        ctx.save();

        // 1. IMPACT WAVE (The "Puddle" Source)
        // Make it a filled soft glow to hide the beam connection
        const waveR = R * (0.8 + breachProgress * 1.5) * scaleProgress;
        ctx.save();
        ctx.scale(1, 0.4); // Isometric flatten
        const puddleGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, waveR);
        puddleGrad.addColorStop(0, '#ffffff');
        puddleGrad.addColorStop(0.4, 'rgba(34, 211, 238, 0.6)'); // Cyan core
        puddleGrad.addColorStop(0.7, 'rgba(34, 211, 238, 0.2)');
        puddleGrad.addColorStop(1, 'rgba(0,0,0,0)');

        ctx.fillStyle = puddleGrad;
        ctx.globalCompositeOperation = 'lighter';
        ctx.beginPath(); ctx.arc(0, 0, waveR, 0, Math.PI * 2); ctx.fill();

        // Secondary expanding ring
        if (breachProgress < 0.6) {
            ctx.beginPath();
            ctx.arc(0, 0, waveR * 1.2, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(255, 255, 255, ${0.4 - breachProgress * 0.5})`;
            ctx.lineWidth = 2;
            ctx.stroke();
        }
        ctx.restore();

        // 2. THE BEAM (Soft cylinder feel)
        const beamW = (R * 1.5) * scaleProgress;
        const beamH = 3000;

        // Clip to beam shape but with a rounded bottom feel?
        // Actually, just fading the bottom makes it look round due to the puddle.
        // We'll use a rect clip but gradient opacity.
        ctx.beginPath();
        ctx.rect(-beamW / 2, -beamH, beamW, beamH);
        ctx.clip(); // <--- CLIP START

        // A. Core Glow
        const volGrad = ctx.createLinearGradient(0, 0, 0, -beamH);
        // Fade in from 0 opacity at bottom to blend with the puddle
        volGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');     // Transparent base (Key Change)
        volGrad.addColorStop(0.05, 'rgba(255, 255, 255, 0.8)'); // Quickly ramp up
        volGrad.addColorStop(0.2, 'rgba(34, 211, 238, 0.4)');
        volGrad.addColorStop(0.5, 'rgba(255, 255, 255, 1.0)');
        volGrad.addColorStop(1, 'rgba(34, 211, 238, 0)');

        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = volGrad;
        ctx.fillRect(-beamW / 2, -beamH, beamW, beamH);

        // B. Inner Rising Particles
        ctx.save();
        ctx.beginPath();
        const particleCount = 20;
        for (let i = 0; i < particleCount; i++) {
            const seed = i * 1337;
            const xOffset = Math.sin(seed) * beamW * 0.35; // Tighter spread
            const speed = 25 + (seed % 15);
            const yPos = -((time * speed + seed * 100) % beamH);
            const trailLen = 150 + (seed % 100);

            // Fade particles at the very bottom too
            if (yPos > -50) continue;

            ctx.moveTo(xOffset, yPos);
            ctx.lineTo(xOffset, yPos + trailLen);
        }
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();

        // C. Outer Atmosphere (Softer & Wider)
        const outerW = beamW * 2.5;
        const outerGrad = ctx.createLinearGradient(-outerW / 2, 0, outerW / 2, 0);
        outerGrad.addColorStop(0, 'rgba(0,0,0,0)');
        outerGrad.addColorStop(0.5, 'rgba(251, 191, 36, 0.15)'); // Warm glow
        outerGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = outerGrad;
        ctx.fillRect(-outerW / 2, -beamH, outerW, beamH);

        ctx.restore(); // End Clip
    }

    ctx.restore(); // End Tai Chi Transform Block (Restores Line 118)

    // Restore to clean state (Restores Line 65 - Critical Fix)
    ctx.restore();
};

// [HELPER] Noise Pattern (Module Level Single Instance)
let _noisePattern: CanvasPattern | null = null;
const getNoisePattern = (ctx: CanvasRenderingContext2D): CanvasPattern | null => {
    if (_noisePattern) return _noisePattern;
    if (typeof window === 'undefined') return null;

    const pCanvas = document.createElement('canvas');
    pCanvas.width = 64; pCanvas.height = 64;
    const pCtx = pCanvas.getContext('2d');
    if (!pCtx) return null;

    const idata = pCtx.createImageData(64, 64);
    const buffer = new Uint32Array(idata.data.buffer);
    for (let i = 0; i < buffer.length; i++) {
        const v = (Math.random() * 40) | 0;
        buffer[i] = (255 << 24) | (v << 16) | (v << 8) | v;
    }
    pCtx.putImageData(idata, 0, 0);
    _noisePattern = ctx.createPattern(pCanvas, 'repeat');
    return _noisePattern;
}

// Typescript Hack for Window Noise Pattern
declare global {
    interface Window {
        _noisePattern?: CanvasPattern | null;
    }
}
