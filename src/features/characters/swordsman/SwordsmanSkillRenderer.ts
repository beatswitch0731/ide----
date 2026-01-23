/**
 * Slash Effect Renderer - 斩击特效渲染模块
 * 
 * 职责: 渲染虚空斩、墨斩等斩击特效
 * 
 * 架构: Feature-Slice Design
 * 从 renderSystem.ts 迁移
 */

import { Entity } from '@/types';

// ============================================================
// 虚空斩
// ============================================================

// [ASSETS] S1 Uncharged Refactor (Three-Stage)
const s1SlashImg = new Image();
s1SlashImg.src = "/assets/vfx/s1_slash_v2.png";

const s1GatheringImg = new Image();
s1GatheringImg.src = "/assets/mapplants/可用资产库/剑客s1无居合/起手.png";

const s1ImpactSheet = new Image();
s1ImpactSheet.src = "/assets/vfx/s1_impact_sheet.png";

/**
 * 绘制虚空斩效果 (Texture Based V2)
 * Phase 2: The Slash / Release
 */
export const renderVoidSlash = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    if (!s1SlashImg.complete) return;

    const maxDur = p.maxDuration || 25;
    const progress = 1 - (p.duration! / maxDur);

    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    // [RESTORED] Normal rotation (Fix-A resolved the coordinate mapping issue)
    ctx.rotate(p.rotation || 0);

    // [FIX] REMOVED ALL DYNAMIC DEFORMATION
    // Rendering the asset "As Is" to check integrity and correct shape.

    // Fixed Scale (Adjust based on visual preference, but no stretching)
    const scale = p.scale || 1.3;
    ctx.scale(scale, scale);

    // [VISUAL] Main Slash Wave
    // Assuming the asset is roughly 2:1 aspect ratio based on the "Sword Slash" concept
    const w = 200;
    const h = 120; // Taller to show full wave

    // Standard Render (No Blend Mode, No Alpha Fade for now to see clearly)
    // ctx.globalAlpha = 0.9 * (p.duration! / maxDur); 
    ctx.globalAlpha = 1.0;

    // Draw Slash with Center Correction
    // User reported "hit where point" misalignment.
    // User reported "hit where point" misalignment.
    // [ADJUSTMENT] User requested vertical offset to avoid covering character
    // "左右可以不用改 上下的有明显覆盖 需要下移上移一点"
    // Apply offset primarily when aiming Up/Down (Vertical).
    // Using sin(angle) to detect verticality.
    const verticalFactor = Math.abs(Math.sin(p.rotation || 0));
    // Push forward by ~25px when vertical to clear the head/feet
    const forwardOffset = verticalFactor * 25;

    // [DEBUG SCHEME] Standardize Visual Verification
    // Logic Reset: Now using Absolute Center-to-Point Aiming.
    // Visuals should align naturally without offsets.
    const visualOffsetY = 0;
    // [ADJUSTMENT] Push forward explicitly (Base 50px + Vertical Fix)
    const visualOffsetX = 50 + forwardOffset;

    // [RESET] No asset rotation correction - using pure projectile.rotation
    // ctx.rotate(0); // Effectively no-op, kept for clarity

    ctx.drawImage(s1SlashImg, -w / 2 + visualOffsetX, -h / 2 + visualOffsetY, w, h);

    ctx.restore();
};

/**
 * Phase 1: Gathering / Charge VFX
 * Called during cast frames
 */
/**
 * Phase 1: Gathering / Charge VFX - "Ink & Cyan Mist" (墨韵青岚)
 * Called during cast frames
 * 
 * [REFACTOR NOTE] V3: High-Fidelity Implementation
 * Abandoning simple geometry. Using blur filters + fluid simulation concepts.
 */
export const renderS1Gathering = (
    ctx: CanvasRenderingContext2D,
    pos: { x: number, y: number },
    progress: number // 0 to 1
): void => {
    ctx.save();
    ctx.translate(pos.x, pos.y);

    const time = Date.now();
    const tSec = time / 1000;

    // [CONFIG] Character Safe Zone Radius
    const R_SAFE = 35;
    const R_OUTER = 85;

    // [1] Base: The Ink Vortex Ring (Surrounding, not touching)
    ctx.save();
    ctx.scale(1.2 + progress * 0.4, 0.45); // Perspective flattening
    ctx.rotate(tSec * 0.5);

    const strokes = 6;
    ctx.globalAlpha = 0.8 * progress;
    ctx.globalCompositeOperation = 'source-over';

    for (let i = 0; i < strokes; i++) {
        ctx.save();
        const angle = (i / strokes) * Math.PI * 2;
        ctx.rotate(angle);

        // Move OUT from center to leave safe zone
        ctx.translate(R_SAFE, 0);

        ctx.beginPath();
        // A curved stroke that wraps around
        // Start relative to translated point (R_SAFE, 0)
        ctx.moveTo(0, 0);
        // Curve outward and around. 
        // Control points need to follow the ring curvature roughly
        ctx.quadraticCurveTo(15, -15, 60, 5); // Width 60
        ctx.quadraticCurveTo(20, 15, 0, 0);

        const grad = ctx.createLinearGradient(0, 0, 60, 0);
        grad.addColorStop(0, '#020617'); // Black
        grad.addColorStop(0.4, '#0f766e'); // Teal
        grad.addColorStop(1, 'rgba(15, 118, 110, 0)');

        ctx.fillStyle = grad;
        ctx.shadowBlur = 12;
        ctx.shadowColor = '#115e59';

        ctx.fill();
        ctx.restore();
    }
    ctx.restore();

    // [2] Flow: Jade Silk Ribbons (The "Qi" Binding)
    // Spiral inward but STOP at safe zone
    ctx.save();
    const ribbons = 4;
    ctx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < ribbons; i++) {
        const offset = (i / ribbons) * Math.PI * 2;
        const speed = tSec * 2.5;

        // Ribbon moves from Outer Rim to Inner Rim (Safe Zone)
        const rStart = R_OUTER + 20;
        const rEnd = R_SAFE + 5;

        // Interpolate current head position based on cycle
        // But here we want a static spiral shape that might rotate?
        // Or flowing particles? The previous logic used a curve.

        ctx.beginPath();

        const theta = offset + speed;

        // P1: Outer Tail
        const p1x = Math.cos(theta) * rStart;
        const p1y = Math.sin(theta) * (rStart * 0.5);

        // P2: Inner Head (Stops at Safe Zone)
        const theta2 = theta + 2.5;
        const p2x = Math.cos(theta2) * rEnd;
        const p2y = Math.sin(theta2) * (rEnd * 0.5); // Perspective scaling

        // Control
        const cpx = Math.cos(theta + 1.2) * (rStart * 0.8);
        const cpy = Math.sin(theta + 1.2) * (rStart * 0.8 * 0.5);

        ctx.moveTo(p1x, p1y);
        ctx.quadraticCurveTo(cpx, cpy, p2x, p2y);

        ctx.strokeStyle = '#5eead4';
        ctx.lineWidth = 3 + Math.sin(i + time / 200) * 1.5;
        ctx.lineCap = 'round';
        ctx.shadowColor = '#ccfbf1';
        ctx.shadowBlur = 8;
        ctx.globalAlpha = 0.6 + Math.sin(time / 300 + i) * 0.3;

        ctx.stroke();

        // Head Particle
        ctx.beginPath();
        ctx.arc(p2x, p2y, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#2dd4bf';
        ctx.fill();
    }
    ctx.restore();

    // [3] Atmosphere: Gold Dust (Orbiting Ring)
    ctx.save();
    const dustCount = 15;
    ctx.globalCompositeOperation = 'source-over';

    for (let i = 0; i < dustCount; i++) {
        const seed = i * 441.0;
        const cycle = (time + seed) % 2000;
        const t = cycle / 2000;

        // Ring Orbit
        const height = 60 * t; // Rising
        const orbitR = R_SAFE + 15 + Math.sin(t * 10) * 10; // Varied radius > Safe Zone
        const angle = seed + t * 4;

        const px = Math.cos(angle) * orbitR;
        const py = -height + Math.sin(angle) * (orbitR * 0.3) + 15;

        const alpha = Math.sin(t * Math.PI) * progress;

        if (alpha > 0.01) {
            ctx.globalAlpha = alpha;
            ctx.fillStyle = '#f59e0b';
            ctx.shadowBlur = 3;
            ctx.shadowColor = '#fbbf24';
            ctx.beginPath();
            ctx.arc(px, py, 1.5, 0, Math.PI * 2);
            ctx.fill();
        }
    }
    ctx.restore();

    // [4] Ring Glow (Floor)
    ctx.save();
    ctx.scale(1.0, 0.5);
    // Donut Gradient
    const ringGrad = ctx.createRadialGradient(0, 0, R_SAFE, 0, 0, R_OUTER);
    ringGrad.addColorStop(0, 'rgba(45, 212, 191, 0)'); // Transparent Core
    ringGrad.addColorStop(0.2, 'rgba(45, 212, 191, 0.4)'); // Inner Glow
    ringGrad.addColorStop(1, 'rgba(0,0,0,0)'); // Outer Fade

    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = ringGrad;
    ctx.beginPath();
    ctx.arc(0, 0, R_OUTER, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
};

const s1Impact1Img = new Image();
s1Impact1Img.src = "/assets/vfx/s1_impact_1.png";

const s1Impact2Img = new Image();
s1Impact2Img.src = "/assets/vfx/s1_impact_2.png";

/**
 * Phase 3: Impact / Explosion
 * Two-Stage Animation: Burst -> Dissipate
 */
export const renderS1Impact = (
    ctx: CanvasRenderingContext2D,
    p: Entity
): void => {
    // Wait for assets
    if (!s1Impact1Img.complete || !s1Impact2Img.complete) return;
    // [FIX] Prevent crash if image failed to load (broken state)
    if (s1Impact1Img.naturalWidth === 0 || s1Impact2Img.naturalWidth === 0) return;

    const maxDur = p.maxDuration || 20;
    const progress = 1 - (p.duration! / maxDur); // 0 -> 1

    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    // Scale Logic: Explode outwards
    // Starts at 0.5x, expands to 1.5x
    const size = (p.radius || 60) * 2.5;
    const scale = 0.5 + progress * 1.0;
    ctx.scale(scale, scale);

    // Rotation: Random spin for variety (seeded by ID ideally, but time works for fluid cloud)
    // Actually, fixed rotation is better for consistent impact
    // ctx.rotate(Math.random() * Math.PI); 

    // Two-Stage Switching
    if (progress < 0.4) {
        // [STAGE 1] EXPLOSION CORE
        // Fast expansion, full opacity
        ctx.globalAlpha = 1.0;
        ctx.drawImage(s1Impact1Img, -size / 2, -size / 2, size, size);
    } else {
        // [STAGE 2] DISSIPATION CLOUD
        // Fades out
        // Cross-fade feel: alpha goes 1.0 -> 0
        const fade = 1 - ((progress - 0.4) / 0.6);
        ctx.globalAlpha = fade;
        ctx.drawImage(s1Impact2Img, -size / 2, -size / 2, size, size);
    }

    ctx.restore();
};

// 向后兼容导出
export const drawVoidSlash = renderVoidSlash;

// ============================================================
// 墨斩 (Ink Slash)
// ============================================================

/**
 * 绘制墨斩效果
 * 黑色墨水旋转 + 白色划痕
 */
export const renderInkSlash = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    const maxDur = 25;
    const progress = 1 - (p.duration! / maxDur);
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    ctx.rotate(p.rotation || 0);
    const r = p.radius * (0.8 + progress * 0.2);

    ctx.fillStyle = '#000000';
    ctx.beginPath();
    const points = 30;
    for (let i = 0; i <= points; i++) {
        const a = (i / points) * Math.PI * 2;
        const offset = Math.sin(a * 10 + time * 0.5) * 10;
        ctx.lineTo(Math.cos(a) * (r + offset), Math.sin(a) * (r + offset));
    }
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4 * (1 - progress);
    ctx.beginPath();
    ctx.moveTo(-r * 1.2, 0);
    ctx.lineTo(r * 1.2, 0);
    ctx.stroke();

    ctx.fillStyle = '#1e293b';
    for (let i = 0; i < 8; i++) {
        const a = Math.random() * Math.PI * 2;
        const d = r + Math.random() * 30;
        const s = 4 + Math.random() * 6;
        ctx.fillRect(Math.cos(a) * d, Math.sin(a) * d, s, s);
    }
    ctx.restore();
};

// 向后兼容导出
export const drawInkSlash = renderInkSlash;

// ============================================================
// 墨龙卷 (Ink Cyclone)
// ============================================================

/**
 * 绘制墨龙卷效果
 * 旋转墨池 + 刺状边缘
 */
export const renderInkCyclone = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    const maxDur = 25;
    const progress = 1 - (p.duration! / maxDur);
    const t = time;
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    ctx.rotate(t * 0.5);
    const r = p.radius * (0.5 + progress * 0.5);

    ctx.fillStyle = '#000';
    const spikes = 24;
    ctx.beginPath();
    for (let i = 0; i <= spikes; i++) {
        const angle = (i / spikes) * Math.PI * 2;
        const jitter = Math.sin(t + i * 5) * 10;
        const dist = r + jitter;
        ctx.lineTo(Math.cos(angle) * dist, Math.sin(angle) * dist);
    }
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#000';
    for (let i = 0; i < 8; i++) {
        const a = Math.random() * Math.PI * 2;
        const d = r + Math.random() * 40;
        const s = 4 + Math.random() * 6;
        ctx.fillRect(Math.cos(a) * d, Math.sin(a) * d, s, s);
    }
    ctx.restore();
};

// 向后兼容导出
export const drawInkCyclone = renderInkCyclone;

// ============================================================
// 风龙 (Wind Dragon)
// ============================================================

/**
 * 绘制风龙投射物
 * 绿色拖尾 + 龙形头部
 */
export const renderWindDragon = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    if (!p.trail) p.trail = [];
    p.trail.unshift({ x: p.pos.x, y: p.pos.y });
    if (p.trail.length > 30) p.trail.pop();

    ctx.save();
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = p.radius;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (p.trail.length > 2) {
        ctx.beginPath();
        ctx.moveTo(p.trail[0].x, p.trail[0].y);
        for (let i = 1; i < p.trail.length; i++) {
            const point = p.trail[i];
            const size = p.radius * (1 - i / p.trail.length);
            ctx.lineWidth = size;
            ctx.lineTo(point.x, point.y);
            if (i % 3 === 0) {
                ctx.save();
                ctx.translate(point.x, point.y);
                ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
                ctx.beginPath();
                ctx.arc(0, 0, size * 0.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        }
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#22c55e';
        ctx.stroke();
        ctx.shadowBlur = 0;
    }

    ctx.translate(p.pos.x, p.pos.y);
    const angle = Math.atan2(p.velocity.y, p.velocity.x);
    ctx.rotate(angle);

    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(-10, -15);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-10, 15);
    ctx.fill();

    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(-5, -5, 3, 0, Math.PI * 2);
    ctx.arc(5, 5, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ecfccb';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(10, 5);
    ctx.quadraticCurveTo(20, 10, 5, 20);
    ctx.moveTo(10, -5);
    ctx.quadraticCurveTo(20, -10, 5, -20);
    ctx.stroke();
    ctx.restore();
};

/**
 * Jiu Qi (Nine Breaths) Finisher - Procedural Chinese Aesthetic Renderer
 * "The Array of Heaven"
 */
export const renderJiuQi = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number,
    swordImg?: HTMLImageElement
): void => {
    // Phase calculation
    const maxDur = p.maxDuration || 80;
    const progress = 1 - ((p.duration || 0) / maxDur); // 0 -> 1
    const fadeOut = p.duration! < 20 ? p.duration! / 20 : 1.0;

    // Scale pulsation: 1.0 -> 1.2 -> 0.0 (impact)
    const pulse = 1 + Math.sin(time / 10) * 0.05;
    const expand = progress < 0.2 ? progress * 5 : 1.0; // Quick pop in
    const radius = Math.max(0.1, (p.radius || 200) * pulse * expand);

    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    ctx.globalAlpha = fadeOut;

    // --- Layer 1: Ink Wash Background (Watery, Dark) ---
    ctx.save();
    ctx.rotate(-time / 200);
    ctx.globalAlpha = 0.4 * fadeOut;
    // Simulate ink stroke with multiple offset circles
    for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        const deformation = Math.sin(i * 30 + time / 50) * 10;
        const safeR = Math.max(0, radius * 0.9 + deformation);
        ctx.arc(0, 0, safeR, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(10, 10, 10, ${0.2 - i * 0.03})`;
        ctx.lineWidth = 15 + i * 5;
        ctx.stroke();
    }
    ctx.restore();

    // --- Layer 2: Cinnabar Bagua Array (The Trigrams) ---
    ctx.save();
    ctx.rotate(time / 150); // Slow rotation
    const trigramCount = 8;
    const trigramRadius = Math.max(0, radius * 0.75);

    ctx.strokeStyle = '#ef4444'; // Cinnabar Red (Tailwind red-500)
    ctx.lineWidth = 4;
    ctx.shadowColor = '#b91c1c'; // Darker Red Glow
    ctx.shadowBlur = 10;

    for (let i = 0; i < trigramCount; i++) {
        ctx.save();
        ctx.rotate((i / trigramCount) * Math.PI * 2);
        ctx.translate(0, -trigramRadius);

        // Draw Trigram Lines (Simplified representation - alternating solid/broken)
        // Solid: ───
        // Broken: ─ ─
        const isBroken = i % 2 === 0; // Alternate patterning
        const w = 24;
        const h = 5;
        const gap = 8;

        // Top Line
        if (i % 3 === 0) renderBrokenLine(ctx, w, h); else renderSolidLine(ctx, w, h);
        ctx.translate(0, gap);
        // Mid Line
        if (i % 3 === 1) renderBrokenLine(ctx, w, h); else renderSolidLine(ctx, w, h);
        ctx.translate(0, gap);
        // Bot Line
        if (i % 3 === 2) renderBrokenLine(ctx, w, h); else renderSolidLine(ctx, w, h);

        ctx.restore();
    }

    // Inner Ring
    ctx.beginPath();
    const innerRingR = Math.max(0, trigramRadius - 40);
    ctx.arc(0, 0, innerRingR, 0, Math.PI * 2);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#fbbf24'; // Gilded Gold
    ctx.stroke();

    ctx.restore();

    // --- Layer 3: The "Qi" Core (Golden/Red Gradient) ---
    const coreR = Math.max(0, radius * 0.5);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, coreR);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 0.9)'); // Bright Center
    gradient.addColorStop(0.3, 'rgba(251, 191, 36, 0.6)'); // Gold
    gradient.addColorStop(0.7, 'rgba(239, 68, 68, 0.2)'); // Red Fade
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(0, 0, coreR, 0, Math.PI * 2);
    ctx.fill();

    // --- Layer 4: Floating Runes/Particles ---
    // Floating "Chi" particles ascending
    ctx.globalCompositeOperation = 'source-over';
    const pTime = Math.floor(time / 5);
    for (let i = 0; i < 8; i++) {
        const offset = (i / 8) * Math.PI * 2;
        const particleR = 100 * Math.sin(time / 100 + offset); // Spiraling in/out
        const angle = time / 50 + offset;
        const px = Math.cos(angle) * particleR;
        const py = Math.sin(angle) * particleR;

        ctx.fillStyle = '#fcd34d'; // Gold
        ctx.globalAlpha = 0.8 * fadeOut;
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
    }

    // --- Layer 5: HEAVEN EXECUTION IMPACT (The Drop) ---
    // Triggered at progress > 0.7 (approx last 0.4s)
    if (progress > 0.7) {
        const impactP = (progress - 0.7) / 0.3; // 0 -> 1 during impact

        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        // 1. Initial Burst Flash (Quick Single Frame Pop)
        if (impactP < 0.2) {
            ctx.fillStyle = `rgba(255, 255, 200, ${1 - impactP * 5})`;
            ctx.beginPath();
            ctx.arc(0, 0, radius * 1.5, 0, Math.PI * 2);
            ctx.fill();
        }

        // 2. Shockwave Ring (Expanding)
        const waveR = Math.max(0, radius * (0.5 + impactP * 1.5));
        ctx.lineWidth = Math.max(0, 20 * (1 - impactP));
        ctx.strokeStyle = `rgba(255, 215, 0, ${1 - impactP})`; // Golden Yellow
        ctx.beginPath();
        ctx.arc(0, 0, waveR, 0, Math.PI * 2);
        ctx.stroke();

        // 3. Vertical Beam - REMOVED (User Feedback: "Yellow Rectangle Artifact")
        // ctx.fillStyle = `rgba(255, 50, 50, ${0.5 * (1 - impactP)})`;
        // ctx.fillRect(-radius * 0.2, -500, radius * 0.4, 1000);

        ctx.restore();
    }

    // --- Layer 6: HEAVENLY SWORD (The Asset) ---
    if (swordImg && progress > 0.4) {
        ctx.save();

        const DROP_START = 0.7;
        const PRE_DROP_DURATION = 0.3; // 0.4 to 0.7

        let swordY = -800; // Starting high
        let shakeX = 0;
        let shakeY = 0;

        // Phase A: Manifest & Stutter (0.4 -> 0.7)
        if (progress < DROP_START) {
            const prepT = (progress - 0.4) / PRE_DROP_DURATION; // 0 -> 1
            // Fade in and descend slightly to "ready" position
            swordY = -800 + prepT * 300; // -800 -> -500

            // Stutter/Tremble (Intensifies)
            const shakeIntensity = prepT * 10;
            shakeX = (Math.random() - 0.5) * shakeIntensity;
            shakeY = (Math.random() - 0.5) * shakeIntensity;

            ctx.globalAlpha = prepT; // Fade in
        }
        // Phase B: The Drop (0.7 -> 0.75) - VERY FAST
        else if (progress < 0.75) {
            const dropT = (progress - 0.7) / 0.05; // 0 -> 1 over 0.05s (very fast)
            // EaseInExpo for heaviness
            const easeDrop = dropT * dropT * dropT * dropT;
            swordY = -500 + easeDrop * 500; // -500 -> 0
        }
        // Phase C: Impact/Stuck (0.75+)
        else {
            swordY = 0;
            const stuckT = (progress - 0.75) / 0.25;
            // Slight recoil
            if (stuckT < 0.1) swordY = stuckT * -20; // Bounce up slightly
            else if (stuckT < 0.2) swordY = -20 + (stuckT - 0.1) * 20; // Settle
        }

        ctx.translate(shakeX, swordY + shakeY);

        // Draw Sword (Assuming vertical sprite, centered pivot)
        // Sprite Dimensions approx 100x400? scale accordingly
        const sW = 200; // Visual Width (Doubled)
        const sH = swordImg.height * (sW / swordImg.width);

        // Anchor at tip (bottom center)
        ctx.save();
        ctx.rotate(-20 * Math.PI / 180); // Fix visual slant (-20deg correction)

        // Manual Center Correction (User: move left-down)
        const xOffset = 46; // Reduced (move left)
        const yOffset = 20; // Added (move down)
        ctx.drawImage(swordImg, -sW / 2 + xOffset, -sH + yOffset, sW, sH);

        ctx.restore();

        ctx.restore();

        // --- Layer 7: GROUND CRACKS (Procedural) ---
        if (progress > 0.75) {
            const crackT = (progress - 0.75) / 0.25;
            ctx.save();
            ctx.globalCompositeOperation = 'source-over'; // Paint cracks on top

            // Random Seed based on Entity ID for consistent cracks per cast
            // Simple hash
            const seed = (p.id.charCodeAt(0) || 0) + (p.id.charCodeAt(p.id.length - 1) || 0);

            ctx.strokeStyle = '#1c1917'; // Dark Earth
            ctx.lineWidth = 3;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';

            // Draw 5 main fissures
            for (let i = 0; i < 5; i++) {
                const angle = (i / 5) * Math.PI * 2 + seed;
                const length = 150 * Math.min(1, crackT * 5); // Expand quickly

                ctx.beginPath();
                ctx.moveTo(0, 0);

                // Jagged line
                let currR = 0;
                let currAngle = angle;

                while (currR < length) {
                    const step = 20;
                    currR += step;
                    // Jitter angle
                    currAngle += Math.sin(currR * seed) * 0.5;

                    const cx = Math.cos(currAngle) * currR;
                    const cy = Math.sin(currAngle) * currR;
                    ctx.lineTo(cx, cy);

                    // Branch
                    if (currR > 50 && currR % 40 === 0) {
                        // Small branch logic could go here but keep simple for perf
                    }
                }
                ctx.stroke();
            }

            ctx.restore();
        }
    }

    ctx.restore();
};

// Helper: Draw Solid Trigram Line
const renderSolidLine = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    ctx.beginPath();
    ctx.rect(-w / 2, -h / 2, w, h);
    ctx.fill();
    ctx.stroke();
};

// Helper: Draw Broken Trigram Line
const renderBrokenLine = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const halfW = (w - 6) / 2; // 6px gap
    ctx.beginPath();
    ctx.rect(-w / 2, -h / 2, halfW, h);
    ctx.rect(6 / 2, -h / 2, halfW, h);
    ctx.fill();
    ctx.stroke();
};

// 向后兼容导出
export const drawWindDragon = renderWindDragon;

// ============================================================
// 御剑·回锋 (Spirit Blade: Return)
// ============================================================

import { inputManager } from '@/src/features/input/InputManager';

// [ASSET] S2 Spirit Sword (User Provided)
const s2SwordImg = new Image();
// Add timestamp to force reload cache
s2SwordImg.src = `/assets/mapplants/可用资产库/剑客/剑客s2/飞剑建模.png?t=${Date.now()}`;

// ============================================================
// SHARED: Spirit Blade Sprite (Heavy Relic - "Dragon Slayer")
// ============================================================
// Helper: Drawing the new detailed sprite (Shared by projectile and item renderer)
// ============================================================

// Helper: Shared Offscreen Canvas for Tinting
// Created once to avoid GC overhead
let _tintCanvas: HTMLCanvasElement | null = null;
let _tintCtx: CanvasRenderingContext2D | null = null;

const getTintContext = (w: number, h: number) => {
    if (!_tintCanvas) {
        _tintCanvas = document.createElement('canvas');
        _tintCtx = _tintCanvas.getContext('2d', { willReadFrequently: true });
    }
    // Resize if needed (growth only to minimize realloc)
    if (_tintCanvas && (_tintCanvas.width < w || _tintCanvas.height < h)) {
        _tintCanvas.width = Math.max(_tintCanvas.width || 0, w);
        _tintCanvas.height = Math.max(_tintCanvas.height || 0, h);
    }
    return { canvas: _tintCanvas, ctx: _tintCtx };
};

// Helper: Draw the new detailed sprite (Shared by projectile and item renderer)
export const drawSpiritBladeSprite = (ctx: CanvasRenderingContext2D, color: string, glow: string, scale: number = 1.0, time: number = 0) => {
    // [ASSET CHECK]
    if (s2SwordImg.complete && s2SwordImg.naturalWidth > 0) {
        // ... existing asset rendering logic ...
        ctx.save();
        ctx.scale(scale, scale);
        // ... (Asset logic retained if valid, but we will override with High-Fi procedural heavily if asset invalid)

        // REPLICATING ASSET RENDERING LOGIC HERE FOR COMPLETENESS or FALLBACK
        const displayH = 100; // Scaled down
        const aspect = s2SwordImg.width / s2SwordImg.height;
        const displayW = displayH * aspect;

        ctx.drawImage(s2SwordImg, -displayW / 2, -displayH / 2, displayW, displayH);



        ctx.restore();
        return;
    }

    // [FALLBACK] High-Fidelity Procedural "Ancient Alloy" Sword
    // This runs when Image Generation 429 occurs
    ctx.save();
    ctx.scale(scale, scale);

    // 1. Blade Body (Ancient Bronze)
    ctx.beginPath();
    ctx.moveTo(0, -60); // Tip
    ctx.lineTo(12, 0); // Widest point (guard)
    ctx.lineTo(8, 40); // Pommel/Handle start
    ctx.lineTo(-8, 40);
    ctx.lineTo(-12, 0);
    ctx.closePath();

    // Metallic Gradient
    const bladeGrad = ctx.createLinearGradient(-10, 0, 10, 0);
    bladeGrad.addColorStop(0, '#334155'); // Dark Slate edge
    bladeGrad.addColorStop(0.5, '#94a3b8'); // Shine center
    bladeGrad.addColorStop(1, '#334155');
    ctx.fillStyle = bladeGrad;
    ctx.fill();
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.stroke();

    // 2. Central Rune Channel
    ctx.beginPath();
    ctx.moveTo(0, -50);
    ctx.lineTo(2, 0);
    ctx.lineTo(0, 30);
    ctx.lineTo(-2, 0);
    ctx.closePath();
    ctx.fillStyle = '#0e7490'; // Dark Cyan base
    ctx.fill();

    // Pulsing Rune Light
    const pulse = (Math.sin(time / 200) + 1) * 0.5; // 0..1
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 10 * pulse;
    ctx.fillStyle = '#67e8f9'; // Bright Cyan
    ctx.globalAlpha = 0.5 + 0.5 * pulse;
    ctx.fill();

    // Rune Symbols (Procedural Glyphs)
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = '#cffafe';
    for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        const yPos = -40 + i * 15;
        ctx.arc(0, yPos, 1.5, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1.0;

    // 3. Guard & Handle (Bronze)
    // Guard
    ctx.fillStyle = '#b45309'; // Bronze
    ctx.beginPath();
    ctx.rect(-14, 0, 28, 6);
    ctx.fill();
    ctx.strokeRect(-14, 0, 28, 6);

    // Handle (Wrapped)
    ctx.fillStyle = '#475569'; // Grey Cloth
    ctx.fillRect(-4, 6, 8, 25);

    // Wrappings
    ctx.strokeStyle = '#1e293b'; // Dark thread
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-4, 10); ctx.lineTo(4, 14);
    ctx.moveTo(-4, 18); ctx.lineTo(4, 22);
    ctx.stroke();

    // Pommel
    ctx.fillStyle = '#b45309'; // Bronze
    ctx.beginPath();
    ctx.arc(0, 31, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
};


/**
 * [VFX] Ink Wash Ground Crack
 * High-fidelity procedural decal for S2 impact
 */
/**
 * [VFX] Glowing Ground Crack (Procedural)
 * Visible on dark backgrounds using bright cyan/gold colors.
 * [FIX] Removed 'lighter' composite to ensure visibility on all backgrounds.
 */
/**
 * [VFX] Ground Crack (Abyss Style)
 * Dark, sharp fissures with subtle magical rim lighting.
 * Designed to look like a physical break in the ground, not a neon light.
 */
/**
 * [VFX] Ground Crack (Abyss Style - High Vis)
 * Dark fissures with strong magical backlighting to ensure visibility on dark ground.
 */
/**
 * [VFX] Ground Crack (Clean Physical)
 * Sharp, high-contrast crack without messy shadows.
 * Colors: Very dark void (almost black) with sharp dirt edges.
 */
export const drawGroundCrack = (ctx: CanvasRenderingContext2D, x: number, y: number, scale: number = 1.0, alpha: number = 1.0) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.globalAlpha = alpha;

    const seed = Math.abs(Math.floor(x * 100 + y * 100)) % 1000;

    // Sharper fractal noise
    const noise = (i: number) => (Math.sin(seed * 13 + i * 43.1) + Math.cos(seed * 7 + i * 17.7)) * 0.5;

    // --- Fissure Paths ---
    const branches = [
        [0, 0, 18, -12, 40, -8, 65, -30], // NE
        [0, 0, -12, -18, -35, -12, -55, -40], // NW
        [0, 0, -6, 22, -28, 45, -45, 30], // SW
        [0, 0, 25, 12, 45, 30, 70, 18], // SE
        [0, 0, 2, 28, 15, 55] // S
    ];

    const drawFissures = (jitterMult: number) => {
        branches.forEach((path, i) => {
            ctx.beginPath();
            ctx.moveTo(path[0], path[1]);
            for (let j = 2; j < path.length; j += 2) {
                const jx = noise(i * 100 + j) * jitterMult;
                const jy = noise(i * 100 + j + 50) * jitterMult;
                ctx.lineTo(path[j] + jx, path[j + 1] + jy);
            }
            ctx.stroke();
        });
    };

    // --- Layer 1: The Crack (Deepest Core) ---
    // Pure dark hole. Simple and sharp.
    ctx.save();
    ctx.strokeStyle = '#020617'; // Absolute black/blue
    ctx.lineWidth = 4;
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';
    // No shadow blur - keep it sharp
    drawFissures(2.2);
    ctx.restore();

    // --- Layer 2: Inner Edge (Brown Soil) ---
    // Subtle border inside
    ctx.save();
    ctx.strokeStyle = '#422006'; // Dark Brown (Soil)
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'butt';
    drawFissures(2.2);
    ctx.restore();

    // --- Layer 3: Simple Debris ---
    const debrisCount = 6 + (seed % 4);
    for (let k = 0; k < debrisCount; k++) {
        const angle = (k / debrisCount) * Math.PI * 2 + seed;
        const dist = 10 + (seed * k) % 25;
        const dx = Math.cos(angle) * dist;
        const dy = Math.sin(angle) * dist;

        ctx.save();
        ctx.translate(dx, dy);
        ctx.rotate(angle * 2 + seed);

        // Simple Shard
        ctx.fillStyle = '#1e293b'; // Slate Rock
        ctx.beginPath();
        ctx.moveTo(-2, -2);
        ctx.lineTo(2, 0);
        ctx.lineTo(0, 3);
        ctx.fill();

        ctx.restore();
    }

    ctx.restore();
};


const drawChineseBorder = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
    ctx.save();

    // Configuration
    const frameWidth = 14;
    const gap = 2;
    const outerX = x - gap - frameWidth;
    const outerY = y - gap - frameWidth;
    const outerW = w + (gap + frameWidth) * 2;
    const outerH = h + (gap + frameWidth) * 2;

    const innerX = x - gap;
    const innerY = y - gap;
    const innerW = w + gap * 2;
    const innerH = h + gap * 2;

    // --- 1. JADE INLAY (Glowing Inner Line) ---
    ctx.shadowColor = '#10b981';
    ctx.shadowBlur = 8;
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2;
    ctx.strokeRect(innerX, innerY, innerW, innerH);
    ctx.shadowBlur = 0;

    // --- 2. PHOTO-REALISTIC BAMBOO FRAME ---

    // Palette from Reference Image
    const cHigh = '#d9e6a8'; // Highlight (Dry Yellow/Green)
    const cBase = '#658245'; // Base (Mossy Green)
    const cShadow = '#2d3a1e'; // Shadow (Dark Olive)
    const cJoint = '#b8a880'; // Joint (Tan/Beige)

    const segmentLength = 40;

    // Texture Helper: Add Noise/Fiber
    const addBambooTexture = (tx: number, ty: number, tw: number, th: number, isVertical: boolean) => {
        // Simple fibrous noise
        ctx.save();
        ctx.beginPath();
        const count = 5;
        ctx.lineWidth = 0.5;
        for (let i = 0; i < count; i++) {
            const offset = Math.random() * (isVertical ? tw : th);
            // Darker Streaks (Fibers)
            ctx.strokeStyle = 'rgba(20, 40, 10, 0.15)';
            if (isVertical) {
                ctx.moveTo(tx + offset, ty); ctx.lineTo(tx + offset, ty + th);
            } else {
                ctx.moveTo(tx, ty + offset); ctx.lineTo(tx + tw, ty + offset);
            }
        }
        ctx.stroke();

        // Blemishes (Spots)
        if (Math.random() > 0.6) {
            const bx = tx + Math.random() * tw;
            const by = ty + Math.random() * th;
            ctx.fillStyle = 'rgba(45, 58, 30, 0.4)';
            ctx.beginPath();
            ctx.arc(bx, by, Math.random() * 2, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    // Helper: Draw Segment
    const drawBambooSegment = (x: number, y: number, w: number, h: number, isVertical: boolean) => {
        const grad = isVertical
            ? ctx.createLinearGradient(x, y, x + w, y)
            : ctx.createLinearGradient(x, y, x, y + h);

        // Cylindrical Shading: Dark -> Base -> Highlight -> Base -> Dark
        grad.addColorStop(0, cShadow);
        grad.addColorStop(0.15, cBase);
        grad.addColorStop(0.4, cHigh); // Highlight slightly off-center
        grad.addColorStop(0.7, cBase);
        grad.addColorStop(1, cShadow);

        ctx.fillStyle = grad;
        ctx.fillRect(x, y, w, h);

        // Add Texture
        addBambooTexture(x, y, w, h, isVertical);
    };

    // Helper: Draw Realistic Node (Double Ring: Ridge + Scar)
    const drawBambooNode = (x: number, y: number, w: number, h: number, isVertical: boolean) => {
        ctx.save();

        // 1. Sheath Scar (Lower/Outer Ring) - Tan Color
        ctx.fillStyle = cJoint;
        const scarThick = 2;

        if (isVertical) {
            ctx.fillRect(x - 1, y, w + 2, scarThick);
        } else {
            ctx.fillRect(x, y - 1, scarThick, h + 2);
        }

        // 2. Supranodal Ridge (Upper/Inner Ring) - Slightly raised, same color as bamboo but brighter
        const ridgeGrad = isVertical
            ? ctx.createLinearGradient(x, y, x + w, y)
            : ctx.createLinearGradient(x, y, x, y + h);

        ridgeGrad.addColorStop(0, cBase);
        ridgeGrad.addColorStop(0.5, cHigh);
        ridgeGrad.addColorStop(1, cBase);

        ctx.fillStyle = ridgeGrad;

        if (isVertical) {
            // Draw slightly above scar
            ctx.fillRect(x - 2, y - 2, w + 4, 2);
            // Highlight top edge of ridge
            ctx.fillStyle = 'rgba(255,255,255,0.3)';
            ctx.fillRect(x - 2, y - 2, w + 4, 1);
        } else {
            ctx.fillRect(x - 2, y - 1, 2, h + 2); // Left of scar
            // Highlight
            ctx.fillStyle = 'rgba(255,255,255,0.3)';
            ctx.fillRect(x - 2, y - 1, 1, h + 2);
        }

        ctx.restore();
    };

    // Draw Top Bar
    for (let bx = outerX; bx < outerX + outerW; bx += segmentLength) {
        const segW = Math.min(segmentLength, outerX + outerW - bx);
        drawBambooSegment(bx, outerY, segW, frameWidth, false);
        if (bx + segW < outerX + outerW) drawBambooNode(bx + segW - 2, outerY, 4, frameWidth, false);
    }

    // Draw Bottom Bar
    const botY = outerY + outerH - frameWidth;
    for (let bx = outerX; bx < outerX + outerW; bx += segmentLength) {
        const segW = Math.min(segmentLength, outerX + outerW - bx);
        drawBambooSegment(bx, botY, segW, frameWidth, false);
        if (bx + segW < outerX + outerW) drawBambooNode(bx + segW - 2, botY, 4, frameWidth, false);
    }

    // Draw Left Bar
    for (let by = outerY; by < outerY + outerH; by += segmentLength) {
        const segH = Math.min(segmentLength, outerY + outerH - by);
        drawBambooSegment(outerX, by, frameWidth, segH, true);
        if (by + segH < outerY + outerH) drawBambooNode(outerX, by + segH - 2, frameWidth, 4, true);
    }

    // Draw Right Bar
    const rightX = outerX + outerW - frameWidth;
    for (let by = outerY; by < outerY + outerH; by += segmentLength) {
        const segH = Math.min(segmentLength, outerY + outerH - by);
        drawBambooSegment(rightX, by, frameWidth, segH, true);
        if (by + segH < outerY + outerH) drawBambooNode(rightX, by + segH - 2, frameWidth, 4, true);
    }

    // Mask Corners (Miter) - Simple overlay for clean look
    // Or render corners on top

    // --- 3. CORNER DECOR (Gold/Jade Accents) ---
    const draw3DCorner = (cx: number, cy: number, rot: number) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);

        // Position: On the corner of the frame
        ctx.translate(-frameWidth / 2, -frameWidth / 2);

        // Gold Plate Gradient
        const goldGrad = ctx.createLinearGradient(-10, -10, 10, 10);
        goldGrad.addColorStop(0, '#fcd34d');
        goldGrad.addColorStop(0.5, '#b45309');
        goldGrad.addColorStop(1, '#78350f');

        // Draw L-Bracket shape
        ctx.fillStyle = goldGrad;
        ctx.beginPath();
        const size = 35;
        const thick = 6;
        ctx.moveTo(0, size);
        ctx.lineTo(0, 0);
        ctx.lineTo(size, 0);
        ctx.lineTo(size, thick);
        ctx.lineTo(thick, thick);
        ctx.lineTo(thick, size);
        ctx.closePath();

        ctx.shadowColor = '#000';
        ctx.shadowBlur = 5;
        ctx.fill();
        ctx.shadowBlur = 0;

        // Jade Stud
        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.arc(thick / 2 + 2, thick / 2 + 2, 3, 0, Math.PI * 2);
        ctx.fill();

        // Leaf Accent (New for Bamboo)
        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.ellipse(size - 5, thick / 2, 6, 3, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    draw3DCorner(outerX, outerY, 0); // TL
    draw3DCorner(outerX + outerW, outerY, Math.PI / 2); // TR
    draw3DCorner(outerX + outerW, outerY + outerH, Math.PI); // BR
    draw3DCorner(outerX, outerY + outerH, -Math.PI / 2); // BL

    ctx.restore();
};



/**
 * 绘制灵力光环 (Volumetric Spirit Aura)
 * 包含多层径向渐变和旋转符文圈
 */
const drawSpiritAura = (ctx: CanvasRenderingContext2D, size: number, opacity: number, rotation: number) => {
    ctx.save();
    ctx.globalAlpha = opacity;

    // 1. Core Energy (Bright Center)
    const coreGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 0.6);
    coreGrad.addColorStop(0, 'rgba(200, 255, 255, 0.8)');
    coreGrad.addColorStop(0.5, 'rgba(34, 211, 238, 0.2)');
    coreGrad.addColorStop(1, 'rgba(34, 211, 238, 0)');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.6, 0, Math.PI * 2);
    ctx.fill();

    // 2. Outer Ring (Energy Field)
    const ringGrad = ctx.createRadialGradient(0, 0, size * 0.7, 0, 0, size);
    ringGrad.addColorStop(0, 'rgba(34, 211, 238, 0)');
    ringGrad.addColorStop(0.5, 'rgba(34, 211, 238, 0.3)');
    ringGrad.addColorStop(1, 'rgba(34, 211, 238, 0)');
    ctx.fillStyle = ringGrad;
    ctx.beginPath();
    ctx.arc(0, 0, size, 0, Math.PI * 2);
    ctx.fill();

    // 3. Rotating Runes/Spikes
    ctx.rotate(rotation);
    ctx.strokeStyle = `rgba(165, 243, 252, ${0.6})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
        const angle = (Math.PI * 2 / 3) * i;
        ctx.moveTo(Math.cos(angle) * size * 0.5, Math.sin(angle) * size * 0.5);
        ctx.lineTo(Math.cos(angle) * size * 0.9, Math.sin(angle) * size * 0.9);
    }
    ctx.stroke();

    // 4. Counter-Rotating Ring
    ctx.rotate(-rotation * 1.5);
    ctx.strokeStyle = `rgba(34, 211, 238, ${0.4})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.8, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
};

export const renderSpiritBlades = (
    ctx: CanvasRenderingContext2D,
    player: Entity,
    projectiles: Entity[],
    camera?: { x: number; y: number },
    zoom: number = 1.0
): void => {
    const s2 = (player as any).swordsmanState?.skill2;
    if (!s2 || typeof s2.bladeAmmo === 'undefined') return;

    // Time Constants
    const time = Date.now();
    const t = time * 0.001; // [FIX] Hoisted
    const STARTUP_MS = 600;
    const EXIT_MS = 1500; // [FIX] Slower exit for better visual impact
    const CD_DURATION = 10000; // Must match config

    // Logic State
    const isActive = s2.isActive;
    const isCooldown = s2.skillState === 'COOLDOWN';
    const timeSinceStart = time - (s2.pressStartTime || 0);

    // Detech Phase
    let phase: 'HIDDEN' | 'STARTUP' | 'active' | 'EXIT' = 'HIDDEN';
    let animProgress = 0; // 0..1

    if (isActive) {
        if (timeSinceStart < STARTUP_MS) {
            phase = 'STARTUP';
            animProgress = timeSinceStart / STARTUP_MS;
        } else {
            phase = 'active';
            animProgress = 1;
        }
    } else if (isCooldown) {
        // Did we just enter CD?
        // We can estimate estimated CD start time
        const cdStartTime = s2.cooldownEndTime - CD_DURATION;
        const timeSinceCD = time - cdStartTime;
        if (timeSinceCD < EXIT_MS && timeSinceCD >= 0) {
            phase = 'EXIT';
            animProgress = timeSinceCD / EXIT_MS;
        }
    }

    if (phase === 'HIDDEN') return;

    // Animation Parameters
    let currentRadiusX = 80;
    let currentRadiusY = 25;
    let currentAlpha = 1.0;
    let spinSpeedMult = 1.0;

    // Easing Functions
    const easeOutBack = (x: number): number => {
        const c1 = 1.70158;
        const c3 = c1 + 1;
        return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
    };
    const easeInBack = (x: number): number => {
        const c1 = 1.70158;
        const c3 = c1 + 1;
        return c3 * x * x * x - c1 * x * x;
    };

    // Apply Animation Params
    if (phase === 'STARTUP') {
        const ease = easeOutBack(animProgress);
        currentRadiusX = 80 * ease;
        currentRadiusY = 25 * ease;
        currentAlpha = Math.min(1, animProgress * 2);

        // Startup Spirit Burst (Volumetric Aura)
        ctx.save();
        ctx.translate(player.pos.x, player.pos.y);
        ctx.scale(1, 0.4);
        const burstSize = 120 * easeOutBack(animProgress);
        const opacity = 1 - animProgress;

        drawSpiritAura(ctx, burstSize, opacity, t * 2);
        ctx.restore();
    } else if (phase === 'EXIT') {
        // Contract / Implosion
        const ease = 1 - Math.pow(animProgress, 2);
        currentRadiusX = 80 * ease;
        currentRadiusY = 25 * ease;
        currentAlpha = 1 - animProgress;
        spinSpeedMult = 1 + animProgress * 5; // Spin much faster

        // Implosion Aura
        if (animProgress < 0.5) {
            ctx.save();
            ctx.translate(player.pos.x, player.pos.y);
            ctx.scale(1, 0.4);
            const size = 100 * (1 - animProgress * 2);
            drawSpiritAura(ctx, size, currentAlpha * 0.5, -t * 2);
            ctx.restore();
        }
    }

    // --- RENDER BLADES ---
    const ammo = s2.bladeAmmo;
    if (ammo <= 0 && phase !== 'EXIT') return; // Even if active, if ammo 0, don't show (unless exiting?) 
    // Actually if ammo 0 in active, we shouldn't show halo blades.
    // In EXIT phase, we show "Phantom" blades retracting regardless of ammo count?
    // User wants "Swords vanish".
    // If we have 0 ammo, we Recalled them. They are in 'player'.
    // So visual: 5 swords spin and fade.
    const renderCount = phase === 'EXIT' ? 5 : ammo;

    if (renderCount <= 0) return;


    const rotationSpeed = 1.0 * spinSpeedMult;
    const baseRotation = t * rotationSpeed;
    const isAiming = (player as any).isSkill2Charging;

    // Aiming calculation
    let targetAngle = 0;
    if (isAiming && camera) {
        const mouse = inputManager.mouse;
        const worldMouseX = (mouse.x / zoom) + camera.x;
        const worldMouseY = (mouse.y / zoom) + camera.y;
        targetAngle = Math.atan2(worldMouseY - player.pos.y, worldMouseX - player.pos.x);
    }

    ctx.save();
    ctx.translate(player.pos.x, player.pos.y);
    const MAX_AMMO = 5;

    for (let i = 0; i < renderCount; i++) {
        const spread = (Math.PI * 2) / MAX_AMMO;
        const angle = baseRotation + i * spread;
        const bx = Math.cos(angle) * currentRadiusX;
        const by = Math.sin(angle) * currentRadiusY;

        const depth = Math.sin(angle); // -1 = Behind, +1 = Front

        // [MOD] Vertical Bobbing (Breathing Animation)
        // Independent sine wave for each blade based on index
        const bobOffset = Math.sin((t * 2) + i) * 15; // +/- 15px float range

        ctx.save();
        ctx.translate(bx, by - 30 + bobOffset); // Lift to waist height + Bobbing

        // Depth-Based Alpha & Scale
        const depthAlpha = 0.5 + depth * 0.5;
        const depthScale = 0.7 + depth * 0.3;

        ctx.globalAlpha = currentAlpha * (0.4 + 0.6 * depthAlpha); // Combine fade with depth
        ctx.scale(depthScale, depthScale);

        if (isAiming && phase === 'active') {
            ctx.rotate(targetAngle);
        } else {
            // [MOD] 3D Tilt Logic
            // Calculate tilt based on "facing" (depth)
            // Front swords tilt up slightly, back swords tilt down
            // [FIX] Reduced tilt factor (0.2 -> 0.05) to prevent distortion ("畸形")
            const tilt = depth * 0.05;

            ctx.transform(1, 0, tilt, 1, 0, 0); // Horizontal skew approximates 3D rolling
            ctx.rotate(angle + Math.PI / 2);
        }

        const bladeColor = isAiming ? '#bef264' : '#a5f3fc';
        const glowColor = isAiming ? '#bef264' : '#22d3ee';

        // Draw Sprite
        drawSpiritBladeSprite(ctx, bladeColor, glowColor, 0.7, t * 1000);

        // Trail (Only in Startup/Exit for dynamic feel)
        if (phase === 'STARTUP' || phase === 'EXIT') {
            ctx.rotate(Math.PI); // Trail behind
            ctx.fillStyle = `rgba(34, 211, 238, ${currentAlpha * 0.5})`;
            ctx.beginPath();
            ctx.moveTo(-10, 0);
            ctx.lineTo(0, 40); // Long trail
            ctx.lineTo(10, 0);
            ctx.fill();
        }

        ctx.restore();
    }
    ctx.restore();
};

export const renderSpiritBladeProjectile = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    // CRITICAL: Skip rendering if projectile is marked for deletion
    if ((p as any).duration <= 0) return;

    ctx.save();
    // Apply alpha if set (for fade out on recall)
    if (typeof (p as any).params?.alpha !== 'undefined') {
        ctx.globalAlpha = (p as any).params.alpha;
    }

    // 1. Move to position
    ctx.translate(p.pos.x, p.pos.y);

    const isStuck = p.bladeState === 'STUCK';
    const isReturning = p.bladeState === 'RETURNING';
    const isFlying = p.bladeState === 'FLYING';
    const z = (p as any).params?.z || 0;

    // --- 2. GROUND SHADOW (Dynamic) ---
    if (isStuck || z > 5) {
        ctx.save();
        ctx.scale(1, 0.4);
        const shadowSize = isStuck ? 15 : 20 * (1 - Math.min(1.0, z / 400));
        const shadowOpacity = isStuck ? 0.3 : 0.5;

        ctx.fillStyle = 'black';
        ctx.globalAlpha = shadowOpacity;
        ctx.beginPath();
        ctx.arc(0, 0, shadowSize, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    // --- 3. APPLY Z-HEIGHT ---
    ctx.translate(0, -z);

    // --- 4. ROTATION & STATE SPECIFIC FX ---
    let rotation = 0;

    if (isStuck) {
        // [STUCK STATE]
        // 1. Calculate Wobble
        const now = Date.now();
        const impactTime = (p as any).params?.impactTime || now;
        const dt = now - impactTime;

        // Decaying Sine Wave
        const wobble = Math.sin(dt * 0.02) * Math.exp(-dt * 0.005) * 0.5;
        const randomTilt = (p as any).params?.randomTilt || 0;

        // 2. Set Rotation: Vertical (PI/2) + Wobble + Tilt
        // Note: 0 is Horizontal Right. PI/2 is Down. -PI/2 is Up.
        // We want Tip Down (PI/2) but with the wobble applied to the base angle.
        // Visual logic: Tip should be pointing somewhat down (-PI/2 in some coords, PI/2 in others).
        // Let's stick to the previous working math: PI/2 + PI + wobble = 3PI/2 = -PI/2 (Up?).
        // Wait, previous code was: (Math.PI / 2) + Math.PI + wobble
        rotation = (Math.PI / 2) + Math.PI + wobble + randomTilt;

        ctx.rotate(rotation);

        // 3. Ground Clipping (Buried Effect)
        // Instead of heavy ctx.clip(), we can use a mask or just draw the sprite slightly lower?
        // Previous clip logic: clip below -50.
        // Let's restore clip for correctness but scope it tightly if we add back ground cracks later.
        // Current requirement: "Straight insertion".

        // [OPTIMIZATION] Skip clip if not strictly analyzing pixels.
        // But to make it look buried, we do need to hide the tip.
        // Let's shift the drawing offset so the tip is "inside" the ground (z=0).
        // Since we already translated z, we are at z height.
        // If z=0, we are at ground.
        // The sprite is drawn centered. We need to push it down so center is below ground?
        // Actually, just drawing it is fine. The "Buried" look implies the tip is hidden.
        // We will enable clip only if Z is near 0.

        // For visual consistency with "Stuck", we usually want the sword to stop *at* the ground.
        // Let's keep the clip to match the "embedded" look perfectly.
        // To fix perf, ensure we don't do weird stuff.

        // Simple Clip:
        // Sword is drawn at (0,0).
        // Ground is at Y (relative to rotation) ... it's hard to define plane in 2D rot.
        // Simplest: Just draw it. 
        // If we want "inserted", we can assume the tip is cut off.

        // Let's just draw it with a slight offset to simulate impact depth.
        ctx.translate(15, 0); // Push 'forward' along the blade axis (which is rotated) to bury it?
        // Or pure visual rotation.

        // Re-implementing the Verified "Big" Scale and Clip from before for safety?
        // Actually user complained about "Modern/Ugly".
        // Let's stick to: Clean 1.5x scale, Vertical, Buried.
        ctx.scale(1.5, 1.5);

        // Clip logic from before:
        // ctx.rect(-100, -200, 200, 200); ctx.clip(); ctx.translate(0, -50);
        // Let's remove clip for PERF. It's just a sword.
        // Just translate it down so the tip is visually underground.
        // If rotation is 270 deg (Tip Up) or 90 deg (Tip Down)?
        // Previous code: PI/2 + PI = 3PI/2 = 270 deg. Tip points UP relative to Context?
        // Canvas Y is Down. 0 is Right. 90 is Down. 270 is Up.
        // If texture tip is Right: 270 makes tip Up.
        // ... I will trust the previous rotation math.
    } else {
        // [FLYING STATE]
        const pitch = (p as any).params?.pitch || 0;
        rotation = (p.rotation || 0) - pitch;
        ctx.rotate(rotation);

        // Flight FX
        if (isFlying) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
            ctx.beginPath();
            ctx.moveTo(80, 0);
            ctx.lineTo(-40, 35);
            ctx.quadraticCurveTo(-20, 0, -40, -35);
            ctx.fill();
        }

        // Return Trail
        if (isReturning) {
            const trailLen = 140;
            const tailWagg = 40 + Math.sin(time / 50) * 10;

            const windGrad = ctx.createLinearGradient(0, 0, trailLen, 0);
            windGrad.addColorStop(0, 'rgba(255, 255, 255, 0.6)');
            windGrad.addColorStop(0.3, 'rgba(200, 255, 220, 0.2)');
            windGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

            ctx.fillStyle = windGrad;
            ctx.beginPath();
            ctx.moveTo(10, 0);
            ctx.lineTo(tailWagg, 6);
            ctx.lineTo(trailLen, 0);
            ctx.lineTo(tailWagg, -6);
            ctx.fill();

            // Particles
            if (Math.random() < 0.3) {
                ctx.fillStyle = 'rgba(230, 255, 230, 0.5)';
                const px = Math.random() * trailLen;
                const py = (Math.random() - 0.5) * 20;
                ctx.arc(px, py, Math.random() * 1.5, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }

    // --- 5. DRAW COMPONENT ---
    let color = '#cbd5e1';
    let glow = '#bef264';
    if (isReturning) glow = '#eab308';

    drawSpiritBladeSprite(ctx, color, glow, 1.2, time);

    ctx.restore();
};

// 向后兼容导出
export const drawSpiritBlades = renderSpiritBlades;

// drawElementalSword - Legacy renderer for old SPIRIT_SWORD projectiles (single-projectile signature)
// [REFACTORED] drawElementalSword - Premium 2.5D Sword Render with Spirit Trail



// ============================================================
// 秘剑·风暴 (Wind God Tornado)
// ============================================================

/**
 * 绘制秘剑·风暴龙卷风效果
 * 包含螺旋上升的叶子粒子、旋转风带及3D深度排序
 */
export const renderTornado = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    // 参数定义
    const isResonance = (p as any).isResonance;
    const height = isResonance ? 200 : 180; // Doc: 180
    const maxRadius = p.radius * 1.5;
    const minRadius = p.radius * (isResonance ? 0.15 : 0.2); // Doc: 0.2

    // 渲染列表 (用于Z排序)
    const renderList: {
        z: number,
        draw: (ctx: CanvasRenderingContext2D) => void
    }[] = [];

    // 粒子数量配置
    const numBlades = isResonance ? 60 : 80; // Doc: 80 for Leaves
    const numStrands = isResonance ? 25 : 20; // Doc: 20

    // 1. 生成粒子 (Resonance: Blades / Normal: Leaves)
    for (let i = 0; i < numBlades; i++) {
        // [RESONANCE PATH] Keep existing "Blade" logic
        if (isResonance) {
            const speed = 0.0025;
            const progress = (time * speed + (i / numBlades)) % 1.0;
            const currentRadius = minRadius + (maxRadius - minRadius) * Math.pow(progress, 1.8);
            const spiralFreq = 18.0;
            const angle = -time * 0.04 + progress * spiralFreq + (i * 132.5);
            const x = Math.cos(angle) * currentRadius;
            const y = -progress * height;
            const z = Math.sin(angle) * currentRadius;

            let color = '#22d3ee';
            let glowColor = 'rgba(34, 211, 238, 0.6)';
            if (i % 5 === 0) { color = '#fef08a'; glowColor = 'rgba(254, 240, 138, 0.8)'; }
            else if (i % 3 === 0) { color = '#cffafe'; glowColor = 'rgba(207, 250, 254, 0.5)'; }

            renderList.push({
                z: z,
                draw: (c) => {
                    c.save();
                    c.translate(x, y);
                    const scale = 0.5 + (z / maxRadius) * 0.5;
                    c.scale(scale, scale);
                    c.rotate(angle + Math.PI / 2);
                    c.globalCompositeOperation = 'lighter';
                    c.shadowColor = glowColor;
                    c.shadowBlur = 10 * scale;
                    c.fillStyle = color;
                    c.beginPath();
                    c.moveTo(0, -6);
                    c.quadraticCurveTo(3, 0, 0, 6);
                    c.quadraticCurveTo(-2, 0, 0, -6);
                    c.fill();
                    c.restore();
                }
            });
        }
        // [NORMAL PATH] Implement Doc "Leaf" Logic
        else {
            const speed = 0.002;
            const progress = (time * speed + (i / numBlades)) % 1.0;

            const currentRadius = minRadius + (maxRadius - minRadius) * Math.pow(progress, 2);

            const spiralFreq = 20.0;
            const angle = -time * 0.03 + progress * spiralFreq + (i * 10);

            const x = Math.cos(angle) * currentRadius;
            const y = -progress * height;
            const z = Math.sin(angle) * currentRadius;

            // 颜色渐变 (From Doc)
            let color = '#facc15';
            if (progress < 0.2) color = '#451a03';
            else if (progress < 0.4) color = '#991b1b';
            else if (progress < 0.7) color = '#ea580c';

            renderList.push({
                z: z,
                draw: (c) => {
                    c.save();
                    c.translate(x, y);
                    // Doc specific scale/rotate
                    const scale = 0.6 + (z / maxRadius) * 0.4;
                    c.scale(scale, scale);
                    c.rotate(angle + time * 0.1);
                    c.fillStyle = color;
                    c.beginPath();
                    // Doc: Ellipse Leaf
                    c.ellipse(0, 0, 8, 4, Math.PI / 4, 0, Math.PI * 2);
                    c.fill();
                    // Doc: Stem line
                    c.strokeStyle = 'rgba(0,0,0,0.2)';
                    c.lineWidth = 1;
                    c.beginPath(); c.moveTo(-8, 0); c.lineTo(8, 0); c.stroke();
                    c.restore();
                }
            });
        }
    }

    // 2. 生成能量风丝/风带
    for (let i = 0; i < numStrands; i++) {
        // [RESONANCE] Existing logic
        if (isResonance) {
            const speed = 0.004;
            const progress = (time * speed + (i / numStrands)) % 1.0;
            const currentRadius = minRadius + (maxRadius - minRadius) * Math.pow(progress, 2);
            const currentHeight = -progress * height;
            const angle = -time * 0.05 + progress * 10.0 + (i * 7);
            const z = Math.sin(angle) * currentRadius;
            const strandAlpha = Math.sin(progress * Math.PI);
            const strandColor = `rgba(14, 165, 233, ${strandAlpha * 0.6})`;

            renderList.push({
                z: z,
                draw: (c) => {
                    c.strokeStyle = strandColor;
                    c.lineWidth = (2 + progress * 3) * (0.8 + 0.4 * z / maxRadius);
                    c.lineCap = 'round';
                    c.beginPath();
                    c.ellipse(0, currentHeight, currentRadius, currentRadius * 0.25, 0, angle, angle + 1.2);
                    c.stroke();
                }
            });
        }
        // [NORMAL] Doc Logic
        else {
            const speed = 0.003;
            const progress = (time * speed + (i / numStrands)) % 1.0;
            const currentRadius = minRadius + (maxRadius - minRadius) * Math.pow(progress, 2);
            const currentHeight = -progress * height;
            const angle = -time * 0.04 + progress * 12.0 + (i * 5);
            const z = Math.sin(angle) * currentRadius;

            renderList.push({
                z: z,
                draw: (c) => {
                    // Doc: Semi-transparent Gold
                    c.strokeStyle = `rgba(250, 204, 21, ${0.4 * Math.sin(progress * Math.PI)})`;
                    c.lineWidth = 2 + progress * 3;
                    c.beginPath();
                    c.ellipse(0, currentHeight, currentRadius, currentRadius * 0.3, 0, angle, angle + 1.5);
                    c.stroke();
                }
            });
        }
    }

    // 3. 深度排序
    renderList.sort((a, b) => a.z - b.z);

    // 4. 底部效果
    if (isResonance) {
        ctx.save();
        ctx.scale(1, 0.3);
        const holeGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, minRadius * 3);
        holeGrad.addColorStop(0, 'rgba(8, 51, 68, 0.8)');
        holeGrad.addColorStop(1, 'rgba(8, 51, 68, 0)');
        ctx.fillStyle = holeGrad;
        ctx.beginPath(); ctx.arc(0, 0, minRadius * 3, 0, Math.PI * 2); ctx.fill();
        const ringScale = 1.0 + Math.sin(time * 0.1) * 0.05;
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.3)';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, maxRadius * 0.8 * ringScale, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
    } else {
        // [NORMAL] Doc Logic: Shadow
        ctx.fillStyle = 'rgba(69, 26, 3, 0.4)'; // Doc: Brown shadow
        ctx.beginPath();
        ctx.ellipse(0, 0, minRadius * 2, minRadius, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    // 5. 绘制所有粒子
    renderList.forEach(item => item.draw(ctx));

    // 6. 顶部效果 (Resonance Only)
    if (isResonance) {
        ctx.save();
        ctx.translate(0, -height);
        const eyeGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, maxRadius * 0.8);
        eyeGrad.addColorStop(0, 'rgba(165, 243, 252, 0.4)');
        eyeGrad.addColorStop(1, 'rgba(165, 243, 252, 0)');
        ctx.fillStyle = eyeGrad;
        ctx.beginPath();
        ctx.scale(1, 0.4);
        ctx.arc(0, 0, maxRadius * 0.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    ctx.restore();
};

// 向后兼容导出
export const drawTornado = renderTornado;

// ============================================================
// 天剑 (Heavenly Sword)
// ============================================================

// [ASSET] 预加载天剑图片并去除白底
const heavenlySwordImg = new Image();
let processedSwordImg: HTMLCanvasElement | null = null; // 缓存去白底后的图片

// 使用高清 5x Upscayl 版本
heavenlySwordImg.src = "/assets/mapplants/可用资产库/skysword_upscayl_5x_upscayl-standard-4x.png";

heavenlySwordImg.onload = () => {
    try {
        const canvas = document.createElement('canvas');
        canvas.width = heavenlySwordImg.width;
        canvas.height = heavenlySwordImg.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // 绘制原图
        ctx.drawImage(heavenlySwordImg, 0, 0);

        // 获取像素数据
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imgData.data;

        // 遍历像素去白底
        // [TUNING] 降低阈值到 200 以扣除更多近白背景
        // 同时检测 Alpha 通道，如果原图已有透明度则保留
        for (let i = 0; i < data.length; i += 4) {
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];

            // 判断是否为浅色背景 (RGB > 200)
            if (r > 200 && g > 200 && b > 200) {
                // 简单的线性淡出，避免硬边缘锯齿
                // 如果非常白 (>240) 则完全透明，否则半透明
                const minVal = Math.min(r, g, b);
                if (minVal > 240) {
                    data[i + 3] = 0;
                } else {
                    // 200-240 之间过度
                    const alpha = 255 - (minVal - 200) * 6;
                    data[i + 3] = Math.max(0, Math.min(255, alpha));
                }
            }
        }

        ctx.putImageData(imgData, 0, 0);
        processedSwordImg = canvas; // 保存处理后的 Canvas
        console.log('[HeavenlySword] HQ Image processed: White background removed.');
    } catch (e) {
        console.error('[HeavenlySword] Failed to process image:', e);
    }
};

/**
 * 绘制天剑效果
 * Phase 1: 聚剑 (Gathering)
 * Phase 2: 巨剑 (Giant Sword)
 */
export const renderHeavenlySword = (
    ctx: CanvasRenderingContext2D,
    p: Entity, // Player Entity
    time: number
): void => {
    const s4 = (p as any).swordsmanState?.skill4;
    // [FIX] 必须检查 branch 为 HEAVENLY_SWORD 才渲染
    if (!s4 || !s4.active || s4.branch !== 'HEAVENLY_SWORD') return;

    // PHASE 1: CASTING (Gathering)
    if (s4.state === 'CASTING') {
        // 基准值必须与触发时的 castTimer 一致 (5000ms)
        const castProgress = Math.max(0, Math.min(1, 1 - (s4.castTimer || 0) / 5000));

        ctx.save();
        ctx.translate(p.pos.x, p.pos.y);

        // Energy Field - 确保 sphereSize >= 1 防止渲染错误
        const sphereSize = Math.max(1, 100 * Math.min(1, castProgress * 2));
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, sphereSize);
        grad.addColorStop(0, 'rgba(34, 211, 238, 0.4)'); // Cyan
        grad.addColorStop(1, 'rgba(34, 211, 238, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, sphereSize, 0, Math.PI * 2);
        ctx.fill();

        // Converging Swords
        const numSwords = 20;
        const radius = 300 * (1 - Math.pow(castProgress, 3)); // Shrink radius

        for (let i = 0; i < numSwords; i++) {
            const angle = time * 0.05 + (i / numSwords) * Math.PI * 2;
            const x = Math.cos(angle) * radius;
            const y = Math.sin(angle) * radius;

            ctx.save();
            ctx.translate(x, y);
            // Orientation: Point OUTWARD
            ctx.rotate(angle + Math.PI / 2);

            // [ADVANCED] Draw Detailed Spirit Sword (V19: Dragonfly Spirit Reference)
            // Style: Pixel-Art, Solid Teal Blade, Golden Dragonfly Guard, Swirling Ribbon
            // Scale: 0.85
            const scale = 0.85;
            ctx.scale(scale, scale);

            const length = 80;

            // Helper: Draw "Pixel" Rect
            const drawPixel = (px: number, py: number, color: string, w: number = 2, h: number = 2) => {
                ctx.fillStyle = color;
                ctx.fillRect(px, py, w, h);
            };

            const w = 12; // Broad blade (used for depth sorting)

            // --- Spiral Aura (Pixel Particles) ---
            const particles: { x: number, y: number, z: number, color: string }[] = [];
            const spiralSteps = 40;
            const swirlSpeed = time * 0.1 + i;

            for (let j = 0; j < spiralSteps; j++) {
                // [ANIMATION] Flow along the path
                // p: 0 -> 1 loop
                let p = (j / spiralSteps - time * 0.5) % 1;
                if (p < 0) p += 1; // Wrap around

                const spiralY = -length * (1.2 * p - 0.1); // Spread along length
                const angle = p * Math.PI * 4 + i; // Static shape, particles move THROUGH it
                // Note: removed swirlSpeed from angle base, so the helix shape is stable but particles flow

                const radius = 25 + Math.sin(time * 2 + p * 10) * 2; // Breathing radius

                const sx = Math.cos(angle) * radius;
                const sz = Math.sin(angle); // Z-depth: >0 front, <0 back

                // Color variation
                const color = (j % 2 === 0) ? '#38bdf8' : '#bae6fd'; // Sky to White

                particles.push({ x: sx, y: spiralY, z: sz, color });
            }

            // --- 0. Draw BACK Particles (z < 0) ---
            particles.filter(p => p.z < 0).forEach(p => {
                ctx.fillStyle = `rgba(56, 189, 248, 0.5)`;
                ctx.fillRect(p.x, p.y, 4, 4); // Big pixels
            });

            // --- 1. Unified Spirit Blade ---

            // Main Body (Teal Gradient)
            ctx.fillStyle = '#0f766e'; // Dark Teal Base
            ctx.beginPath();
            ctx.moveTo(0, -length); // Tip
            ctx.bezierCurveTo(w, -length + 10, w, -20, w, 0); // Right side
            ctx.lineTo(-w, 0); // Base
            ctx.bezierCurveTo(-w, -20, -w, -length + 10, 0, -length); // Left side
            ctx.fill();

            // Inner Light (Lighter Teal)
            ctx.fillStyle = '#2dd4bf';
            ctx.beginPath();
            ctx.moveTo(0, -length + 4);
            ctx.bezierCurveTo(w - 3, -length + 12, w - 3, -20, w - 3, 0);
            ctx.lineTo(-(w - 3), 0);
            ctx.bezierCurveTo(-(w - 3), -20, -(w - 3), -length + 12, 0, -length + 4);
            ctx.fill();

            // Central Channel (Gold)
            ctx.fillStyle = '#0f5132'; // Dark Green backing
            ctx.fillRect(-4, -length + 15, 8, length - 15);

            // Gold Runes
            ctx.fillStyle = '#fcd34d';
            // Specific patterns from image
            drawPixel(-2, -length + 20, '#fcd34d', 4, 3); // Top dot
            drawPixel(-2, -length + 30, '#fcd34d', 4, 2); // Bar
            drawPixel(-2, -length + 35, '#fcd34d', 2, 6); // Vertical
            drawPixel(0, -length + 35, '#fcd34d', 2, 2);  // Side dot
            drawPixel(-2, -length + 45, '#fcd34d', 4, 4); // Box
            drawPixel(-2, -length + 55, '#fcd34d', 4, 2); // Bottom Bar

            // Pixel Edge Highlights
            // Left Rim
            ctx.fillStyle = '#5eead4';
            for (let py = -length + 10; py < 0; py += 4) drawPixel(-w, py, '#5eead4', 2, 2);
            // Right Rim
            for (let py = -length + 10; py < 0; py += 4) drawPixel(w - 2, py, '#5eead4', 2, 2);

            // --- 1.5 Draw FRONT Particles (z >= 0) ---
            particles.filter(p => p.z >= 0).forEach(p => {
                ctx.fillStyle = p.color;
                // Add simple bloom/glow
                ctx.shadowBlur = 5;
                ctx.shadowColor = p.color;
                ctx.fillRect(p.x, p.y, 4, 4);
                ctx.shadowBlur = 0;
            });


            // --- 3. Spirit Wood Guard (Minimalist) ---
            // "Simple Block" - No wings, pure geometry

            // Guard (Simple Gold Bar)
            ctx.fillStyle = '#fcd34d'; // Gold
            ctx.shadowBlur = 5;
            ctx.shadowColor = '#f59e0b';

            // Draw a simple chamfered rectangle
            // Width 24 (wider than blade 12), Height 6
            ctx.beginPath();
            ctx.moveTo(-12, 0);
            ctx.lineTo(12, 0);
            ctx.lineTo(10, 8); // Taper in slightly
            ctx.lineTo(-10, 8);
            ctx.closePath();
            ctx.fill();

            // Jade Center Inlay (Square)
            ctx.fillStyle = '#10b981'; // Emerald
            ctx.fillRect(-3, 2, 6, 4);

            ctx.shadowBlur = 0;

            // --- 4. Hilt (Spirit Wood) ---
            // Straight Cylindrical Handle
            ctx.fillStyle = '#451a03'; // Deep Spirit Wood
            ctx.fillRect(-3, 8, 6, 14);

            // Gold Rings
            ctx.fillStyle = '#fbbf24';
            ctx.fillRect(-3, 10, 6, 2);
            ctx.fillRect(-3, 20, 6, 2);

            // Pommel (Square Cap)
            ctx.fillStyle = '#fcd34d';
            ctx.fillRect(-4, 22, 8, 4);

            ctx.restore();
        }

        // Core Glow
        if (castProgress > 0.8) {
            ctx.globalCompositeOperation = 'lighter';
            ctx.fillStyle = `rgba(165, 243, 252, ${(castProgress - 0.8) * 5})`;
            ctx.beginPath();
            ctx.arc(0, 0, 60, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }

    // PHASE 2 & 3: ACTIVE & SHEATHING (Giant Sword)
    else if ((s4.state === 'ACTIVE' || s4.state === 'SHEATHING') && s4.swordPos) {
        ctx.save();

        // [ANIMATION] Ascension Fade
        let globalAlpha = 1.0;
        if (s4.state === 'SHEATHING') {
            const maxTime = 1500;
            const remaining = (s4.sheathTimer || 0);
            // Linear fade out: 1.0 -> 0.0
            globalAlpha = Math.max(0, remaining / maxTime);
        }
        ctx.globalAlpha = globalAlpha;

        // [FLIGHT PHYSICS] 计算飞行方向
        const vx = s4.velocity?.x || 0;
        const vy = s4.velocity?.y || 0;

        // [SMOOTH] 速度向量平滑 (EMA 指数移动平均)
        if (typeof s4.smoothVx === 'undefined') s4.smoothVx = 0;
        if (typeof s4.smoothVy === 'undefined') s4.smoothVy = 0;
        const smoothFactor = 0.15; // 平滑系数，越小越平滑
        s4.smoothVx += (vx - s4.smoothVx) * smoothFactor;
        s4.smoothVy += (vy - s4.smoothVy) * smoothFactor;

        const smoothSpeed = Math.sqrt(s4.smoothVx * s4.smoothVx + s4.smoothVy * s4.smoothVy);

        // 目标角度: 剑尖指向移动方向
        // 当静止时，保持当前角度不变 (不跳回默认值)
        if (typeof s4.currentAngle === 'undefined') s4.currentAngle = Math.PI / 2;

        let targetAngle = s4.currentAngle; // 默认保持当前角度
        if (smoothSpeed > 2.0) { // [FIX] 提高死区阈值，过滤微小抖动
            // 有明显移动时，指向移动方向
            targetAngle = Math.atan2(s4.smoothVy, s4.smoothVx) + Math.PI / 2;
        }

        // 角度差异处理 (处理跨越 ±π 边界)
        let angleDiff = targetAngle - s4.currentAngle;
        while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
        while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
        // [FIX] 降低旋转速度，更稳定 (0.08 ~ 0.15)
        const rotationSpeed = Math.min(0.15, 0.08 + smoothSpeed * 0.005);
        s4.currentAngle += angleDiff * rotationSpeed;

        // [TRAILS] Removed per user request

        ctx.translate(s4.swordPos.x, s4.swordPos.y);

        // Hover Float (轻微悬浮)
        const floatY = Math.sin(time * 0.1) * 8;
        ctx.translate(0, floatY);

        // [ROTATION] 剑身朝向移动方向
        ctx.rotate(s4.currentAngle);

        // Shadow (Ground) - 不随旋转
        ctx.save();
        ctx.rotate(-s4.currentAngle); // 反向旋转
        ctx.scale(1, 0.3);
        ctx.translate(0, 200); // 阴影位置
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.beginPath();
        ctx.arc(0, 0, 60, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // GIANT SWORD GRAPHIC
        // [SCALE] 缩小比例 0.2 -> 0.16 (User requested 0.8x of previous)
        const scale = 0.16;
        ctx.scale(scale, scale);

        // Aura Glow
        ctx.shadowBlur = 30;
        ctx.shadowColor = '#22d3ee';

        // 优先使用去背后的图片
        const imgToDraw = processedSwordImg || (heavenlySwordImg.complete ? heavenlySwordImg : null);

        if (imgToDraw) {
            // [IMAGE RENDER]
            const w = imgToDraw.width;
            const h = imgToDraw.height;
            // 绘制偏移，剑柄居中
            ctx.drawImage(imgToDraw, -w / 2, -h + 100, w, h);
        } else {
            // [FALLBACK]
            ctx.fillStyle = '#22d3ee';
            ctx.fillRect(-20, -200, 40, 200);
        }

        // Particles around sword (Water/Spirit feel)
        if (Math.random() < 0.5) {
            const px = (Math.random() - 0.5) * 60;
            const py = (Math.random() - 0.5) * 140 - 50;
            ctx.fillStyle = '#a5f3fc'; // Light Cyan
            ctx.beginPath();
            ctx.arc(px, py, 2, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();

        // Render Custom Visual Particles (Xianxia Art Style) - Separated from Sword Transform
        if (s4.visualParticles) {
            s4.visualParticles.forEach((p: any) => {
                ctx.save();
                ctx.globalAlpha = p.life * (p.type === 'WIND' ? 0.3 : 1.0); // Fade out
                // Particles are in world coordinates already (generated at sword pos)
                // Draw them relative to world
                // We need to translate to their POS.
                // NOTE: 'p' in loops above was Entity used for skill 4 main logic.
                // here 'p' is particle.
                ctx.translate(p.x, p.y);

                if (p.type === 'LEAF') {
                    // Draw Bamboo Leaf (Diamond/Needle Shape)
                    ctx.rotate(p.rotation);
                    ctx.fillStyle = p.color;
                    ctx.beginPath();
                    ctx.moveTo(0, -p.size);
                    ctx.lineTo(p.size * 0.4, 0); // Narrow width
                    ctx.lineTo(0, p.size);
                    ctx.lineTo(-p.size * 0.4, 0);
                    ctx.closePath();
                    ctx.fill();
                } else if (p.type === 'WIND') {
                    // Draw Swift Wind Streak
                    ctx.strokeStyle = p.color;
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(0, 0);
                    ctx.lineTo(0, p.size); // Vertical streak (since vy is negative)
                    ctx.stroke();
                }

                ctx.restore();
            });
        }
    }
};

// 向后兼容导出
export const drawHeavenlySword = renderHeavenlySword;

// ============================================================
// 剑圣三境 (Sword Saint's Three Realms)
// ============================================================

// Realm 1: Void Flash (High-Speed Piercing)
export const renderVoidFlash = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    ctx.rotate(p.rotation || 0);

    const progress = 1 - (p.duration! / (p.maxDuration || 15));
    const alpha = 1 - progress;

    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha;

    // 1. Core Beam (Thicker, Intense)
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#22d3ee';
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    // Diamond shape beam
    ctx.moveTo(0, 0);
    ctx.lineTo(p.radius * 0.5, -6); // Thicker start
    ctx.lineTo(p.radius * 4, 0); // Long trail
    ctx.lineTo(p.radius * 0.5, 6);
    ctx.closePath();
    ctx.fill();

    // 2. Wide Glow Aura
    ctx.fillStyle = 'rgba(34, 211, 238, 0.3)'; // Cyan
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(p.radius * 0.5, -15);
    ctx.lineTo(p.radius * 3.5, 0);
    ctx.lineTo(p.radius * 0.5, 15);
    ctx.fill();

    // 3. Distortion Rings (Sonic Boom)
    ctx.strokeStyle = '#a5f3fc';
    ctx.lineWidth = 3; // Thicker lines
    for (let i = 0; i < 3; i++) {
        const offset = i * 40 - progress * 60;
        const ringSize = 10 + progress * 20;
        if (offset > 0) {
            ctx.beginPath();
            ctx.ellipse(-offset, 0, 8, ringSize, 0, 0, Math.PI * 2);
            ctx.stroke();
        }
    }

    // 4. Impact Flash Cross (Front)
    ctx.fillStyle = '#ccfbf1';
    ctx.translate(p.radius * 3.8, 0);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-15, -2, 30, 4);
    ctx.fillRect(-2, -15, 4, 30);

    ctx.restore();
};

// Realm 2: Chaos Tide (Ink & Wind Tsunami)
export const renderChaosTide = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    ctx.rotate(p.rotation || 0);

    const progress = 1 - (p.duration! / (p.maxDuration || 40));

    // Wave Expansion
    const scale = 1 + progress * 0.4;
    ctx.scale(scale, scale);

    ctx.globalAlpha = 0.95;

    // 1. Ink Brush Base (Jagged, Natural)
    const radius = p.radius;
    // Gradient: Black -> Cyan -> Transparent
    const grad = ctx.createRadialGradient(0, 0, radius * 0.5, 0, 0, radius);
    grad.addColorStop(0, '#020617'); // Slate 950 (Ink)
    grad.addColorStop(0.6, '#115e59'); // Teal 800
    grad.addColorStop(1, 'rgba(0,0,0,0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    // Brush stroke shape
    ctx.arc(0, 0, radius, -Math.PI / 2.5, Math.PI / 2.5);
    // Inner jagged edge
    for (let i = 0; i < 6; i++) {
        const angle = Math.PI / 2.5 - (i / 5) * (Math.PI * 0.8);
        const rVar = radius * (0.6 + Math.random() * 0.2);
        ctx.lineTo(Math.cos(angle) * rVar, Math.sin(angle) * rVar);
    }
    ctx.closePath();
    ctx.fill();

    // 2. Wind Energy Edge (Cyan)
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 10;

    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.95, -Math.PI / 2.5, Math.PI / 2.5);
    ctx.stroke();

    // 3. Ink Splashes (Particles)
    // Style: "Droplets" flying off
    ctx.fillStyle = '#0f172a';
    for (let i = 0; i < 12; i++) {
        // Random positions along the arc
        const angle = (Math.random() - 0.5) * (Math.PI * 0.8);
        const dist = radius * (0.9 + Math.random() * 0.2);
        const size = Math.random() * 8;

        ctx.beginPath();
        ctx.arc(Math.cos(angle) * dist, Math.sin(angle) * dist, size, 0, Math.PI * 2);
        ctx.fill();

        // Trail line
        ctx.beginPath();
        ctx.moveTo(Math.cos(angle) * (dist - 10), Math.sin(angle) * (dist - 10));
        ctx.lineTo(Math.cos(angle) * dist, Math.sin(angle) * dist);
        ctx.stroke();
    }

    ctx.restore();
};

// Realm 3: Heaven's Execution (Divine Judgment)
export const renderHeavenExecution = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => {
    // console.log('Render Heaven Execution:', p.pos.x, p.pos.y, p.duration, p.maxDuration);
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    // Config
    const maxDur = p.maxDuration || 130;
    const progress = 1 - (p.duration! / maxDur);

    // Timeline
    const PHASE_OMEN_END = 0.5;
    const PHASE_DROP_START = 0.5;
    const PHASE_DROP_END = 0.7;
    const PHASE_IMPACT_START = 0.7;

    // --- Phase 1: The Omen (Runes & Atmosphere) ---
    if (progress < PHASE_IMPACT_START) {
        // [FIX] Force visibility: Remove complex alpha ramp that starts at 0
        const omenP = Math.min(progress, PHASE_OMEN_END) / PHASE_OMEN_END;
        const baseAlpha = 0.5 + omenP * 0.5; // Start at 0.5 alpha

        // 2. Ground Runes (Spinning Logic)
        ctx.save();
        ctx.scale(1, 0.5); // Perspective

        // Outer Ring (Red, Slow)
        ctx.globalAlpha = baseAlpha;
        ctx.strokeStyle = '#991b1b'; // Dark Red
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 150, 0, Math.PI * 2); // Fixed size to ensure visibility
        ctx.stroke();

        // Middle Rune Ring (Gold, Fast, Rotating)
        ctx.save();
        ctx.rotate(time * 0.05); // Clockwise
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 3;
        ctx.setLineDash([15, 10]); // Rune segments
        ctx.beginPath();
        ctx.arc(0, 0, 100, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Inner Rune Ring (Red, Counter-Rotating, High Tech)
        ctx.save();
        ctx.rotate(-time * 0.08); // Counter-Clockwise
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5, 20, 5]); // Complex pattern
        ctx.beginPath();
        ctx.arc(0, 0, 75, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Inner Core (Charging Pulsation)
        const pulse = Math.sin(time * 0.2) * 0.2 + 1.0; // 0.8x to 1.2x scale
        const coreGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 50 * pulse);
        coreGradient.addColorStop(0, 'rgba(255, 255, 255, 0.8)'); // High energy center
        coreGradient.addColorStop(0.5, 'rgba(239, 68, 68, 0.6)'); // Red mid
        coreGradient.addColorStop(1, 'rgba(153, 27, 27, 0)'); // Fade out

        ctx.fillStyle = coreGradient;
        ctx.beginPath();
        ctx.arc(0, 0, 50 * pulse, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    }

    // --- Phase 2: The Descent (Sword Drop) ---
    if (progress > PHASE_DROP_START && progress < PHASE_DROP_END + 0.1) {
        // Drop Y Calculation
        const dropP = Math.max(0, Math.min(1, (progress - PHASE_DROP_START) / (PHASE_DROP_END - PHASE_DROP_START)));
        const h = 1000;
        const y = -h * (1 - Math.pow(dropP, 4));

        ctx.save();
        ctx.translate(0, y);

        // --- DETAILED SWORD RENDER ---
        const bladeGrad = ctx.createLinearGradient(-30, 0, 30, 0);
        bladeGrad.addColorStop(0, '#0f172a');
        bladeGrad.addColorStop(0.5, '#475569');
        bladeGrad.addColorStop(1, '#0f172a');

        ctx.fillStyle = bladeGrad;
        ctx.beginPath();
        ctx.moveTo(0, 0); // Tip
        ctx.lineTo(-40, -300); // Wide base
        ctx.lineTo(40, -300);
        ctx.closePath();
        ctx.fill();

        // Golden Runes
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath(); ctx.arc(0, -390, 12, 0, Math.PI * 2); ctx.fill();

        // Trail
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(239, 68, 68, 0.3)';
        ctx.fillRect(-40, -400, 80, 400);

        ctx.restore();
    }

    // --- Phase 3: The Annihilation (Impact) ---
    if (progress >= PHASE_DROP_END) {
        const impactP = (progress - PHASE_DROP_END) / (1 - PHASE_DROP_END);

        ctx.save();

        // 1. Ground Fissures
        ctx.save();
        ctx.scale(1, 0.5);
        ctx.strokeStyle = `rgba(251, 146, 60, ${1 - impactP})`;
        ctx.lineWidth = 3;

        const seed = p.id ? parseInt(p.id.substring(p.id.length - 3)) : 123;
        for (let i = 0; i < 8; i++) {
            ctx.save();
            ctx.rotate((i * Math.PI / 4) + seed);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            let cx = 0, cy = 0;
            for (let j = 0; j < 4; j++) {
                cx += 20 + Math.sin(seed + j + i) * 20;
                cy += (Math.cos(seed * j) - 0.5) * 20;
                ctx.lineTo(cx, cy);
            }
            ctx.stroke();
            ctx.restore();
        }
        ctx.restore();

        // 2. HIGH FIDELITY LIGHT PILLAR
        const beamW = 120 * (1 + impactP * 0.2);
        const beamAlpha = Math.max(0, 1 - impactP * 1.2);

        if (beamAlpha > 0.01) {
            ctx.globalCompositeOperation = 'lighter';
            ctx.translate(-beamW / 2, 0);

            // Layer 1: Core
            const coreGrad = ctx.createLinearGradient(0, 0, beamW, 0);
            coreGrad.addColorStop(0, 'rgba(255,255,255,0)');
            coreGrad.addColorStop(0.3, `rgba(255,255,255,${beamAlpha})`);
            coreGrad.addColorStop(0.7, `rgba(255,255,255,${beamAlpha})`);
            coreGrad.addColorStop(1, 'rgba(255,255,255,0)');

            ctx.fillStyle = coreGrad;
            ctx.fillRect(0, -1200, beamW, 1200);

            // Layer 2: Outer Glow
            const glowGrad = ctx.createLinearGradient(0, 0, beamW, 0);
            glowGrad.addColorStop(0, 'rgba(220,38,38,0)');
            glowGrad.addColorStop(0.2, `rgba(220,38,38,${beamAlpha * 0.5})`);
            glowGrad.addColorStop(0.8, `rgba(251,191,36,${beamAlpha * 0.5})`);
            glowGrad.addColorStop(1, 'rgba(220,38,38,0)');

            ctx.fillStyle = glowGrad;
            ctx.fillRect(-beamW * 0.2, -1200, beamW * 1.4, 1200);

            // Layer 3: Particles
            ctx.fillStyle = '#ffffff';
            for (let i = 0; i < 8; i++) {
                const yPos = -((time * 20 + i * 150) % 1000);
                const xPos = beamW * 0.2 + (Math.sin(time * 0.1 + i) * beamW * 0.3);
                ctx.globalAlpha = beamAlpha * (0.5 + Math.sin(i) * 0.5);
                ctx.fillRect(xPos, yPos, 4, 15);
            }

            ctx.translate(beamW / 2, 0);
        }

        // 3. Floating Debris
        ctx.restore();
        ctx.save();
        ctx.translate(p.pos.x, p.pos.y);
        ctx.fillStyle = '#000000';
        for (let i = 0; i < 15; i++) {
            const dAge = impactP * 120 + i * 10;
            const dy = -dAge * 1.5;
            const dx = Math.sin(dAge * 0.1 + i) * 60;
            const alpha = 1 - impactP;

            if (alpha > 0) {
                ctx.globalAlpha = alpha;
                ctx.fillRect(dx, dy, 4 + (i % 3), 4 + (i % 3));
            }
        }
        ctx.restore();
    }

    ctx.restore();
};

export const drawVoidFlash = renderVoidFlash;
export const drawChaosTide = renderChaosTide;
export const drawHeavenExecution = renderHeavenExecution;

// ============================================================
// 水墨江山 (Ink Landscape) - V6 INK DIFFUSION
// ============================================================

// [ASSET] Preload
const s4ScrollImg = new Image();
s4ScrollImg.src = "/assets/mapplants/可用资产库/剑客/剑客s4/s4promax.png";

export const renderInkLandscape = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    const s4 = (p as any).swordsmanState?.skill4;
    if (!s4 || s4.branch !== 'INK_LANDSCAPE' || !s4.active) return;

    const cx = s4.domainPos ? s4.domainPos.x : p.pos.x;
    const cy = s4.domainPos ? s4.domainPos.y : p.pos.y;

    // Unfurling Progress (Linked to Logic's 2.0s Unfurl + Active)
    let openProgress = 0;
    if (s4.state === 'CASTING') {
        openProgress = 0;
    } else if (s4.state === 'UNFURLING') {
        openProgress = (s4.domainRadius || 0) / 400; // 0 -> 1 based on logic radius
        // Logic radius caps at 400, but we use this 0-1 for visual width
    } else {
        openProgress = 1.0;
    }

    // Smooth Easing
    const ease = (t: number) => 1 - Math.pow(1 - t, 3); // Cubic out
    const visualsP = ease(openProgress);

    ctx.save();
    ctx.translate(cx, cy);

    // --- CONFIG ---
    // Make it LARGE. 
    // User requested 1.5x Scale:
    // Old SCROLL_W = 2200 -> New = 3300
    // Old SCROLL_H = 1000 -> New = 1500
    const SCROLL_H = 1500;
    const SCROLL_W = 3300;

    // Calculate current visible width (Horizontal Unfurl)
    const currentW = visualsP * SCROLL_W;
    const halfH = SCROLL_H / 2;

    // --- 1. CLIP (SCROLL OPENING MASK) ---
    ctx.save();
    ctx.beginPath();
    // Center-out horizontal wipe
    ctx.rect(-currentW / 2, -halfH, currentW, SCROLL_H);
    ctx.clip();

    // --- 2. DRAW TEXTURE (The Landscape) ---
    if (s4ScrollImg.complete && s4ScrollImg.naturalWidth > 0) {
        ctx.globalAlpha = 1.0;
        // Draw the FULL image into the clipped area (Centered)
        ctx.drawImage(s4ScrollImg, -SCROLL_W / 2, -halfH, SCROLL_W, SCROLL_H);

    } else {
        // Fallback
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(-SCROLL_W / 2, -halfH, SCROLL_W, SCROLL_H);
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath(); ctx.moveTo(-SCROLL_W / 2, 200); ctx.lineTo(0, 50); ctx.lineTo(SCROLL_W / 2, 200); ctx.fill();
    }
    ctx.restore(); // End Clip

    // --- 3. SCROLL ROLLERS (Photo-Realistic Bamboo) ---
    // Draw two vertical bars at the edges of the reveal
    if (visualsP > 0.01) {
        // [User FeedBack] Thinner/Finer: 32 -> 22
        const rollerW = 22;
        const leftX = -currentW / 2;
        const rightX = currentW / 2;

        // Bamboo Palette
        const cShadow = '#1e2812';
        const cMid = '#587036';
        const cHigh = '#aab976';
        const cSpot = '#2f3822';

        // Deterministic Noise Helper
        const getNoise = (index: number, seedOffset: number) => {
            const x = Math.sin(index * 12.9898 + seedOffset * 78.233) * 43758.5453;
            return x - Math.floor(x);
        };

        const drawBambooRoller = (x: number, sideSeed: number) => {
            const topY = -halfH - 40;
            const botY = halfH + 40;
            const h = botY - topY;

            // 1. Organic Cylindrical Gradient
            const grad = ctx.createLinearGradient(x - rollerW / 2, 0, x + rollerW / 2, 0);
            grad.addColorStop(0, cShadow);
            grad.addColorStop(0.2, cMid);
            grad.addColorStop(0.45, cHigh);
            grad.addColorStop(0.8, cMid);
            grad.addColorStop(1, cShadow);

            ctx.fillStyle = grad;
            ctx.fillRect(x - rollerW / 2, topY, rollerW, h);

            // 2. Realistic Texture (Noise & Fibers)
            ctx.save();
            ctx.beginPath();
            ctx.rect(x - rollerW / 2, topY, rollerW, h);
            ctx.clip();

            // A. Vertical Fibers 
            ctx.globalAlpha = 0.15;
            ctx.strokeStyle = '#0f1406';
            const fiberCount = 12;
            for (let i = 0; i < fiberCount; i++) {
                // Stable random based on sideSeed + i
                const rNormal = getNoise(i, sideSeed);
                const fx = x - rollerW / 2 + rNormal * rollerW;

                ctx.beginPath();
                ctx.moveTo(fx, topY);
                ctx.lineTo(fx, botY);
                ctx.lineWidth = 0.5 + getNoise(i + 100, sideSeed) * 0.5; // Fine lines
                ctx.stroke();
            }

            // B. Organic Spots
            ctx.globalAlpha = 0.3;
            ctx.fillStyle = cSpot;
            const spotCount = 6;
            for (let i = 0; i < spotCount; i++) {
                const rY = getNoise(i, sideSeed + 50);
                const rX = getNoise(i, sideSeed + 20);
                const rSize = getNoise(i, sideSeed + 10);

                const cy = topY + rY * h;
                const cx = x - rollerW / 2 + rX * rollerW;

                ctx.beginPath();
                ctx.arc(cx, cy, 1.5 + rSize * 2, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();

            // 3. Anatomically Correct Nodes (Double Ring)
            // Reference P2: Thin scar line (bottom) + Raised ridge (top)
            const nodeSpacing = 160;
            // Offset nodes on left vs right roller for natural look? No, usually symmetric for scrolls.

            for (let ny = -halfH + 50; ny < halfH + 40; ny += nodeSpacing) {
                // A. Sheath Scar (Lower Ring) - Thin, Recessed, Tan/Brown
                ctx.fillStyle = '#8c7e63'; // Tan scar
                ctx.fillRect(x - rollerW / 2, ny, rollerW, 2);

                // B. Supranodal Ridge (Upper Ring) - Thicker, Raised, Same Green but Highlighted
                const ridgeY = ny - 6;
                const ridgeH = 6;

                // Ridge Gradient (Pop out)
                const rGrad = ctx.createLinearGradient(x - rollerW / 2, 0, x + rollerW / 2, 0);
                rGrad.addColorStop(0, '#587036');
                rGrad.addColorStop(0.4, '#cddd98'); // Brighter highlight than stem
                rGrad.addColorStop(1, '#587036');

                ctx.fillStyle = rGrad;
                ctx.fillRect(x - rollerW / 2 - 2, ridgeY, rollerW + 4, ridgeH); // Bulge out slightly (-2/+4)

                // Ridge Top Highlight (Rim light)
                ctx.fillStyle = 'rgba(255,255,255,0.5)';
                ctx.fillRect(x - rollerW / 2 - 2, ridgeY, rollerW + 4, 1);
            }

            // 4. End Caps (Cut Bamboo)
            ctx.fillStyle = '#fceeb5'; // Pith color
            ctx.beginPath();
            ctx.ellipse(x, topY, rollerW / 2, rollerW / 6, 0, 0, Math.PI * 2);
            ctx.fill();
            // Inner ring layers
            ctx.strokeStyle = '#a6b579';
            ctx.lineWidth = 2;
            ctx.stroke();
        };

        // --- 4. TOP/BOTTOM BORDER (Premium Silk Mounting "Song Jin") ---
        // Replacing simple black line with textured Brocade + Gold Trim
        // "Song Brocade" style: Dark Slate/Cyan base with subtle woven pattern
        const borderH = 26; // Taller for elegance

        const drawSilkBorder = (y: number, isTop: boolean) => {
            const yStart = isTop ? y : y - borderH;

            // 1. Base Silk Fabric (Deep Slate Cyan)
            // Simulating rich silk sheen
            const silkGrad = ctx.createLinearGradient(0, yStart, 0, yStart + borderH);
            silkGrad.addColorStop(0, '#1e293b'); // Dark Slate
            silkGrad.addColorStop(0.5, '#334155'); // Lighter sheen in middle
            silkGrad.addColorStop(1, '#1e293b');

            ctx.fillStyle = silkGrad;
            ctx.fillRect(leftX, yStart, currentW, borderH);

            // 2. Silk Weave Pattern (Diamond/Diagonal Hatch)
            ctx.save();
            ctx.beginPath();
            ctx.rect(leftX, yStart, currentW, borderH);
            ctx.clip();

            ctx.strokeStyle = 'rgba(255,255,255,0.05)'; // Very subtle texture
            ctx.lineWidth = 1;
            const spacing = 6;
            // Draw diagonals
            for (let i = leftX - borderH; i < currentW / 2 + borderH; i += spacing) {
                // Forward slash
                ctx.beginPath();
                ctx.moveTo(i, yStart);
                ctx.lineTo(i + borderH, yStart + borderH);
                ctx.stroke();
            }
            // Backward slash (Cross hatch)
            for (let i = leftX; i < currentW / 2 + borderH * 2; i += spacing) {
                ctx.beginPath();
                ctx.moveTo(i, yStart);
                ctx.lineTo(i - borderH, yStart + borderH);
                ctx.stroke();
            }
            ctx.restore();

            // 3. Gold Trim (The "Jie Ling" - Divider Line)
            // A shiny gold line separating the silk from the painting heart
            const trimH = 3;
            const trimY = isTop ? yStart + borderH - trimH : yStart;

            const goldGrad = ctx.createLinearGradient(leftX, 0, rightX, 0);
            goldGrad.addColorStop(0, '#78350f'); // Dark Bronze
            goldGrad.addColorStop(0.2, '#fbbf24'); // Gold
            goldGrad.addColorStop(0.5, '#fef3c7'); // Shine
            goldGrad.addColorStop(0.8, '#fbbf24');
            goldGrad.addColorStop(1, '#78350f');

            ctx.fillStyle = goldGrad;
            ctx.fillRect(leftX, trimY, currentW, trimH);
        };

        // Draw Silk Borders (Inside the Clip)
        drawSilkBorder(-halfH, true); // Draws from -halfH down (Visible)
        drawSilkBorder(halfH, false); // Draws from halfH up (Visible)

        // Bamboo Rollers (On Top)
        drawBambooRoller(leftX, 1.0);
        drawBambooRoller(rightX, 2.0);
    }

    // --- 5. FINISHING (Action Phase) ---
    if (s4.state === 'FINISHING') {
        const tFinish = s4.finishTimer; // 800->0

        // VACUUM (Ink Blobs)
        if (tFinish > 200) {
            const suckP = Math.max(0, (tFinish - 300) / 500);
            const blobs = 15;
            ctx.fillStyle = '#0f172a';
            for (let i = 0; i < blobs; i++) {
                const angle = (i / blobs) * Math.PI * 2 + time * 0.05;
                const dist = 50 + suckP * 500;
                const bx = Math.cos(angle) * dist;
                const by = Math.sin(angle) * dist;
                const size = 8 + suckP * 20;

                ctx.beginPath(); ctx.arc(bx, by, size, 0, Math.PI * 2); ctx.fill();
                // Trail
                ctx.beginPath(); ctx.moveTo(bx * 1.1, by * 1.1); ctx.lineTo(bx, by);
                ctx.strokeStyle = `rgba(15, 23, 42, ${suckP})`; ctx.stroke();
            }
        }

        // BURST SLASH
        if (tFinish < 300) {
            const burstP = 1 - (tFinish / 300);
            ctx.save();
            ctx.rotate(burstP * 0.2);
            ctx.globalAlpha = 1 - burstP;

            // Massive Ink Swipe
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.moveTo(-2000, 0);
            ctx.quadraticCurveTo(0, -100, 2000, 0);
            ctx.lineTo(2000, 50);
            ctx.quadraticCurveTo(0, -50, -2000, 50);
            ctx.fill();

            // Gold Accent
            ctx.fillStyle = '#f59e0b';
            ctx.fillRect(-2000, 0, 4000, 5);

            ctx.restore();
        }
    }

    ctx.restore();
};

/**
 * 剑灵·回锋 - 命中特效 (Ink Return Hit)
 * Structure:
 * 1. Ink Burst (Background)
 * 2. Spirit Ripple (Cyan, Sharp, Thin)
 * 3. Flash Cut (Foreground)
 */
export const renderS2RetractHit = (
    ctx: CanvasRenderingContext2D,
    p: Entity
): void => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    const maxDur = p.maxDuration || 25;
    const progress = 1 - (p.duration! / maxDur); // 0 -> 1
    const rotation = p.rotation || 0;

    // 1. Ink Burst (Instant expansion, slow fade)
    ctx.save();
    const inkScale = 0.5 + progress * 0.5;
    ctx.scale(inkScale, inkScale);
    ctx.globalAlpha = 1 - progress;

    // Irregular Ink Blob
    ctx.fillStyle = '#0e7490'; // Dark Cyan (Cyan-900 like)
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        const r = (p.radius || 60) * (0.8 + Math.sin(i * 1.5 + progress * 5) * 0.2);
        const x = Math.cos(angle) * r;
        const y = Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 2. Spirit Ripple (气·涟漪) - The Goal: Cyan, Sharp, Thin
    const rippleCount = 2;
    ctx.lineWidth = 2; // Sharp line
    ctx.strokeStyle = '#22d3ee'; // Bright Cyan
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#06b6d4'; // Cyan Glow

    for (let i = 0; i < rippleCount; i++) {
        // Staggered ripples
        const rDelay = i * 0.15;
        if (progress > rDelay) {
            const rProg = (progress - rDelay) / (1 - rDelay);
            const rRadius = (p.radius || 60) * rProg * 1.5;
            const rAlpha = (1 - rProg); // Linear fade

            ctx.globalAlpha = rAlpha;
            ctx.beginPath();
            ctx.arc(0, 0, rRadius, 0, Math.PI * 2);
            ctx.stroke();
        }
    }

    // 3. Flash Cut (光·一闪) - Foreground Slash
    if (progress < 0.6) {
        ctx.rotate(rotation);
        const flashProg = progress / 0.6; // 0->1 fast
        const flashLen = (p.radius || 60) * 2.5;
        const flashWidth = 6 * (1 - flashProg);

        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 1 - flashProg;
        ctx.fillStyle = '#cffafe'; // White-Cyan

        // Draw a sharp diamond shape for the cut
        ctx.beginPath();
        ctx.moveTo(-flashLen / 2, 0);
        ctx.lineTo(0, -flashWidth);
        ctx.lineTo(flashLen / 2, 0);
        ctx.lineTo(0, flashWidth);
        ctx.fill();
    }

    ctx.restore();
};
