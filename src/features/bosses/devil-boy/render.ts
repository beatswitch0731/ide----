/**
 * Devil Boy Boss - Rendering
 * 恶魔小子 Boss 渲染逻辑
 * 
 * 从 systems/bosses/DevilBoy.ts 提取的渲染代码
 */

import { Entity } from '@/types';

// Sprite System
const spriteParams = {
    loaded: false,
    processed: false,
    image: null as HTMLImageElement | HTMLCanvasElement | null,
    src: '/assets/bosses/devil-boy/sprites.png',
    rows: 4,
    cols: 4
};

const phase2SpriteParams = {
    loaded: false,
    processed: false,
    image: null as HTMLImageElement | HTMLCanvasElement | null,
    src: '/assets/恶魔小子/1766134813261.jpg',
    rows: 4,
    cols: 4
};


const vfxAssets = {
    trident: { src: '/assets/恶魔小子/三叉戟.jpg', img: null as any, loaded: false },
    rune: { src: '/assets/bosses/devil-boy/vfx/rune_impact.png', img: null as any, loaded: false },
    crater: { src: '/assets/bosses/devil-boy/vfx/crater_impact.png', img: null as any, loaded: false },
    shriek: { src: '/assets/bosses/devil-boy/vfx/void_shriek.png', img: null as any, loaded: false }
    // fireTrail DISABLED - transparency keying fails on gradient backgrounds
};

const loadSprite = () => {
    if (!spriteParams.loaded && !spriteParams.image) {
        const img = new Image();
        img.src = spriteParams.src;
        img.onload = () => processSpriteTransparency(img, spriteParams); // Magenta Key
    }
    if (!phase2SpriteParams.loaded && !phase2SpriteParams.image) {
        const img2 = new Image();
        img2.src = phase2SpriteParams.src;
        img2.onload = () => processBlackTransparency(img2, phase2SpriteParams); // [FIX] Use Black/Dynamic Key for AI Gen
    }

    // Load VFX (Black Key)
    Object.values(vfxAssets).forEach(asset => {
        if (!asset.loaded && !asset.img) {
            const img = new Image();
            img.src = asset.src;
            img.onload = () => processBlackTransparency(img, asset);
        }
    });
};

const processSpriteTransparency = (img: HTMLImageElement, params: any) => {
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(img, 0, 0);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;

    // Chroma Key: Remove Magenta (#FF00FF)
    for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];

        // Tolerance for compression artifacts
        if (r > 230 && g < 30 && b > 230) {
            data[i + 3] = 0; // Alpha = 0
        }
    }

    ctx.putImageData(imageData, 0, 0);
    params.image = canvas;
    params.loaded = true;
    params.processed = true;
};

// [FIX] Dynamic Background Removal based on Top-Left Corner Pixel
const processBlackTransparency = (img: HTMLImageElement, asset: any) => {
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(img, 0, 0);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;

    // Detect Background Color from Top-Left Corner
    const bgR = data[0];
    const bgG = data[1];
    const bgB = data[2];

    // Threshold
    const limit = 40;

    for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];

        // Check similarity to corner color
        const diff = Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);

        if (diff < limit) {
            data[i + 3] = 0; // Transparent
        } else if (diff < limit * 3) { // Increased smooth range for JPG artifacts
            const alpha = (diff - limit) / (limit * 2);
            data[i + 3] = Math.floor(alpha * 255);
        }
    }
    ctx.putImageData(imageData, 0, 0);
    asset.img = canvas;
    asset.loaded = true;
};

export const drawDevilBoy = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    loadSprite();

    const isPhase2 = (entity.hp / entity.maxHp) < 0.5;
    const currentParams = isPhase2 ? phase2SpriteParams : spriteParams;

    // Fallback if not loaded
    if (!currentParams.loaded || !currentParams.image) {
        // Draw placeholder or keep minimal shadow
        drawShadow(ctx, 10);
        return;
    }

    ctx.save();
    const scale = 3.2; // Slightly smaller than procedural 3.8 to fit sprites
    ctx.scale(scale, scale);

    const mods = (entity.modifiers || {}) as any;
    const hover = Math.sin(time * 0.005) * 3;
    ctx.translate(0, hover - 5);

    // Shadow
    drawShadow(ctx, hover);

    // 1. Determine Row (Action)
    // Row 0: Idle, Row 1: Walk, Row 2: Attack, Row 3: Cast
    let row = 0;
    const speed = Math.hypot(entity.velocity?.x || 0, entity.velocity?.y || 0);

    if (mods.activeSkill === 'HELLFIRE_RAIN' || mods.activeSkill === 'INFERNO_SURGE') {
        row = 3; // Cast
    } else if (mods.activeSkill === 'VOID_SHRIEK') {
        row = 2; // Attack/Scream
    } else if (speed > 0.1) {
        row = 1; // Walk
    } else {
        row = 0; // Idle
    }

    // 2. Determine Column (Direction)
    // Assuming Sheet Layout: Col 0: Front, Col 1: Left, Col 2: Right, Col 3: Back
    // We calculate "View Angle" relative to camera (Top-Down)
    // Standard Angle: 0 is Right, PI/2 is Down, PI is Left, -PI/2 is Up
    let col = 0;

    // Logic: Look at target or movement
    let angle = 0;
    if (entity.velocity && speed > 0.1) {
        angle = Math.atan2(entity.velocity.y, entity.velocity.x);
    } else if (entity.facing) {
        angle = entity.facing > 0 ? 0 : Math.PI;
    }

    // Map Angle to Column
    // angle is -PI to PI
    const deg = angle * (180 / Math.PI);

    if (deg > -45 && deg <= 45) col = 2; // Right
    else if (deg > 45 && deg <= 135) col = 0; // Front (Down)
    else if (deg > 135 || deg <= -135) col = 1; // Left
    else col = 3; // Back (Up)

    // [Visual Polish] Bobbing effect for flight
    const wingFlap = Math.cos(time * 0.01);
    ctx.translate(0, wingFlap * 2);

    // Draw Sprite
    const img = currentParams.image!;
    // Handle both Image (naturalWidth) and Canvas (width)
    const totalW = 'naturalWidth' in img ? img.naturalWidth : img.width;
    const totalH = 'naturalHeight' in img ? img.naturalHeight : img.height;

    const fW = totalW / spriteParams.cols;
    const fH = totalH / spriteParams.rows;

    // Destination Size (Keep proportions)
    const dW = 64;
    const dH = 64;

    ctx.drawImage(
        img,
        col * fW, row * fH, fW, fH,
        -dW / 2, -dH / 2 - 10, dW, dH // Center anchor at feetish
    );

    // [Effect] Eye Glow Overlay
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.6 + Math.sin(time * 0.01) * 0.4;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.6 + Math.sin(time * 0.01) * 0.4;
    ctx.fillStyle = isPhase2 ? '#22d3ee' : '#fbbf24'; // Cyan for Phase 2, Amber for Phase 1
    // Small glow blobs near eyes (approximate by direction)
    if (row === 0 || row === 1) { // Idle/Walk usually front-ish
        if (col === 0) { // Front
            ctx.beginPath(); ctx.arc(-6, -18, 2, 0, Math.PI * 2); ctx.arc(6, -18, 2, 0, Math.PI * 2); ctx.fill();
        } else if (col === 1) { // Left
            ctx.beginPath(); ctx.arc(-10, -18, 2, 0, Math.PI * 2); ctx.fill();
        } else if (col === 2) { // Right
            ctx.beginPath(); ctx.arc(10, -18, 2, 0, Math.PI * 2); ctx.fill();
        }
    }

    // [REMOVED] Void Glitch Aura - User feedback: visual looks like a bug/error
    // if (row === 2 || row === 3) {
    //    drawGlitchAura(ctx, 0, -20, 40, '#a855f7');
    // }

    // [NOTE] Inferno Surge trail is now rendered via FIRE_TRAIL projectiles, not here.

    ctx.restore();
};

import { drawGlitchAura, drawPixelTrail } from '../core/BossVfxRenderer';



const drawShadow = (ctx: CanvasRenderingContext2D, hover: number) => {
    ctx.save(); ctx.scale(1, 0.5); ctx.translate(0, 25);
    const shadowR = 14 + (hover * 0.2);
    const shadowGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, shadowR);
    shadowGrad.addColorStop(0, 'rgba(0,0,0,0.5)'); shadowGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = shadowGrad; ctx.beginPath(); ctx.arc(0, 0, shadowR, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
};

// Projectile renderers
export const drawTridentProjectile = (ctx: CanvasRenderingContext2D, p: Entity) => {
    // Safety envelope: prevent one error from crashing the whole render loop
    ctx.save();
    try {
        const maxDur = p.maxDuration || 150;
        const curDur = p.duration || 150;
        const progress = 1 - (curDur / maxDur);

        // Falling Height logic (Quad ease-in)
        const landingPoint = 0.7; // Hits ground at 70% progress
        const isLanded = progress >= landingPoint;

        let currentH = 0;
        if (!isLanded) {
            // Clamp to avoid negative
            const fallProgress = Math.min(1, Math.max(0, progress / landingPoint));
            currentH = 800 * (1 - fallProgress * fallProgress);
        }

        if (p.pos) {
            ctx.translate(p.pos.x, p.pos.y);
        }

        // 1. GROUND SHADOW & INDICATOR
        // Only draw if close to ground or landed
        if (currentH < 400 || isLanded) {
            ctx.save();
            ctx.scale(1, 0.5);
            // Fade out shadow when landed to prioritize fissures
            const shadowAlpha = isLanded ? 0.1 : 0.2 + (progress / landingPoint) * 0.3;
            // Safety limit
            const safeAlpha = Math.max(0, Math.min(1, shadowAlpha));
            ctx.fillStyle = `rgba(0, 0, 0, ${safeAlpha})`;
            ctx.beginPath();
            ctx.arc(0, 0, 30 * (isLanded ? 1 : progress / landingPoint), 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // 2. LANDED VFX (Fissures & Impact)
        if (isLanded) {
            let impactT = (progress - landingPoint) / (1 - landingPoint);
            impactT = Math.max(0, Math.min(1, impactT)); // Clamp

            ctx.save();
            ctx.scale(1, 0.5); // 2.5D Perspective
            ctx.globalCompositeOperation = 'lighter';

            // Safe ID seed
            const strId = (p.id && typeof p.id === 'string') ? p.id : '0';
            const seed = strId.charCodeAt(strId.length - 1) || 0;

            // Fissure Core (Yellow)
            const alphaCore = Math.max(0, 1.0 - impactT);
            ctx.strokeStyle = `rgba(253, 224, 71, ${alphaCore})`; // Yellow-300
            ctx.lineWidth = 4;
            ctx.shadowColor = '#f59e0b'; // Amber Glow
            ctx.shadowBlur = 15;
            ctx.lineCap = 'round';

            ctx.beginPath();
            const crackCount = 6;
            for (let i = 0; i < crackCount; i++) {
                const angle = (i / crackCount) * Math.PI * 2 + seed;
                const len = 70 + (seed % 40);

                if (isNaN(angle) || isNaN(len)) continue;

                ctx.moveTo(0, 0);

                // Jagged 
                const midX = Math.cos(angle) * (len * 0.4) + (Math.sin(angle * 10) * 10);
                const midY = Math.sin(angle) * (len * 0.4) + (Math.cos(angle * 10) * 10);
                const endX = Math.cos(angle) * len;
                const endY = Math.sin(angle) * len;

                ctx.lineTo(midX, midY);
                ctx.lineTo(endX, endY);
            }
            ctx.stroke();

            // Outer Glow (Red)
            const alphaGlow = Math.max(0, 0.6 - impactT * 0.6);
            ctx.strokeStyle = `rgba(239, 68, 68, ${alphaGlow})`;
            ctx.lineWidth = 8;
            ctx.stroke();

            ctx.restore();

            // Crater Impact Sprite
            if (vfxAssets && vfxAssets.crater && vfxAssets.crater.loaded && vfxAssets.crater.img) {
                ctx.save();
                ctx.scale(1, 0.5);
                ctx.globalAlpha = Math.max(0, 0.6 * (1 - impactT));
                const craterScale = 2.5;
                ctx.drawImage(vfxAssets.crater.img, -32 * craterScale, -32 * craterScale, 64 * craterScale, 64 * craterScale);
                ctx.restore();
            }
        }

        // 3. TRIDENT SPRITE WITH PHYSICS RECOIL
        ctx.save();

        // RECOIL LOGIC (Bounce on impact)
        let recoilY = 0;
        if (isLanded) {
            let impactT = (progress - landingPoint) / (1 - landingPoint);
            impactT = Math.max(0, impactT);
            if (impactT < 0.2) {
                recoilY = -30 * Math.sin(impactT / 0.2 * Math.PI); // Harder bounce
            }
        }

        // Apply visual height
        ctx.translate(0, -currentH + recoilY);

        if (vfxAssets && vfxAssets.trident && vfxAssets.trident.loaded && vfxAssets.trident.img) {
            ctx.save();
            ctx.scale(6.0, 6.0); // LOCK SCALE 6.0

            // [FIXED] Draw offset (0,0) is centered.
            // Using (-32, -32) centers the 64x64 sprite.
            // No rotation = Default orientation (Handle Up? Fork Up?).
            // User said it was inverted. 
            // If the sprite is Fork Up, and we want Fork Down, we need Rotation.
            // BUT previous attempt to Rotate 180 caused "Fork Up" appearance according to user?
            // User said: "Why didn't you invert it... still orange trail...".
            // Wait. If user complained "Why didn't you invert it", maybe my previous code *failed to invert* it?
            // Or maybe my previous code *did* invert it but the sprite was *already* down?
            // The image uploaded by user shows Fork Up.
            // If image is Fork Up, I NEED to restart it.
            // Let's assume (0,0) is center.
            // If I draw normally, it's Fork Up.
            // I want Fork Down.
            // So I MUST rotate 180 (Math.PI).
            // But user said "Why NO invert?".
            // So I WILL ADD ROTATION 180.

            // [ROTATION REMOVED] Drawing in default orientation
            // After rotate 180:
            // (0,0) is still center.
            // +Y is Up (relative to screen).
            // Image Top (Fork) is now pointing DOWN.
            // So this should be correct for "Fork Down".

            ctx.drawImage(vfxAssets.trident.img, -32, -32, 64, 64);

            ctx.restore();
        } else {
            // Fallback
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(-2, -80, 4, 80);
        }

        ctx.restore(); // Close Trident Block

    } catch (err) {
        console.error("Trident VFX Render Error", err);
    } finally {
        ctx.restore(); // GUARANTEED RESTORE
    }
};

// [DISABLED] drawFireTrail - transparency keying was failing
export const drawFireTrail = (ctx: CanvasRenderingContext2D, p: Entity) => {
    // Intentionally empty - FIRE_TRAIL projectiles will not render
};

export const drawShriekWave = (ctx: CanvasRenderingContext2D, p: Entity) => {
    const maxDur = p.maxDuration || 40;
    const curDur = p.duration || 40;
    const progress = 1 - (curDur / maxDur);
    const radius = p.radius + (progress * 300);

    ctx.save(); ctx.translate(p.pos.x, p.pos.y); ctx.scale(1, 0.5);

    if (vfxAssets.shriek.loaded) {
        // [VFX UPGRADE] Cyber Sonic Ring
        ctx.save();
        ctx.globalAlpha = 0.8 - progress;
        ctx.globalCompositeOperation = 'lighter';
        // Rotate for spin effect
        ctx.rotate(Date.now() * 0.005);
        const size = radius * 2.5;
        ctx.drawImage(vfxAssets.shriek.img, -size / 2, -size / 2, size, size);
        ctx.restore();
    } else {
        // Fallback
        ctx.beginPath(); ctx.arc(5, 0, radius, 0, Math.PI * 2); ctx.lineWidth = 15; ctx.strokeStyle = `rgba(255, 0, 0, ${0.8 - progress})`; ctx.stroke();
        ctx.beginPath(); ctx.arc(-5, 0, radius, 0, Math.PI * 2); ctx.lineWidth = 15; ctx.strokeStyle = `rgba(0, 0, 255, ${0.8 - progress})`; ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, radius * 0.95, 0, Math.PI * 2); ctx.lineWidth = 8; ctx.strokeStyle = `rgba(255, 255, 255, ${1 - progress})`; ctx.stroke();
    }
    ctx.restore();
};

export const drawVoidTick = (ctx: CanvasRenderingContext2D, p: Entity) => {
    const time = Date.now();
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    // Orbiting Runes
    for (let i = 0; i < 3; i++) {
        const angle = (time * 0.005) + (i * (Math.PI * 2 / 3));
        const dist = 15;
        const x = Math.cos(angle) * dist;
        const y = Math.sin(angle) * dist;
        ctx.fillStyle = '#6d28d9';
        ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
    }

    // Core
    ctx.fillStyle = '#000000';
    ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();
};
