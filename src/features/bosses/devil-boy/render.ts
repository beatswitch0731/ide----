/**
 * Devil Boy Boss - Rendering
 * 恶魔小子 Boss 渲染逻辑
 * 
 * 从 systems/bosses/DevilBoy.ts 提取的渲染代码
 * [PERF] Now uses centralized AssetManager for preloaded sprites
 */

import { Entity } from '@/types';
import { AssetManager } from '@/services/AssetManager';

// Sprite sheet config (layout info only, images come from AssetManager)
const SPRITE_CONFIG = {
    rows: 4,
    cols: 4
};


// [NEW] Void Siphon Channeling Effect (Organic Void)
const drawVoidSiphonChanneling = (ctx: CanvasRenderingContext2D, time: number) => {
    // 1. Singularity (Background) - drawn locally (scale is 3.2, so adjust radius)
    // The boss is scaled 3.2x, so we need relatively small numbers.
    const r = 30 + Math.sin(time * 0.1) * 2;

    ctx.save();
    // Core (Black Hole)
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    grad.addColorStop(0, '#000');
    grad.addColorStop(0.6, '#2e1065'); // Dark Purple
    grad.addColorStop(1, 'rgba(76, 29, 149, 0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // 2. Accretion Disk (Swirling Lines)
    ctx.strokeStyle = '#8b5cf6'; // Violet
    ctx.lineWidth = 1;
    ctx.globalCompositeOperation = 'lighter';

    const lines = 8;
    for (let i = 0; i < lines; i++) {
        const offset = (i / lines) * Math.PI * 2;
        const angle = time * 0.1 + offset;
        const dist = 40;

        ctx.beginPath();
        const sx = Math.cos(angle) * dist;
        const sy = Math.sin(angle) * dist;
        // Spiral in
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(sx * 0.5, sy * 0.5, 0, 0);
        ctx.stroke();
    }

    // 3. Suction Particles (High Speed)
    // Random "sparks" flying in
    ctx.fillStyle = '#ddd6fe'; // Light Violet
    for (let i = 0; i < 5; i++) {
        // Fast cycle based on time and index
        const tCycle = (time * 0.5 + i * 23.4) % 20; // 0 to 20
        const progress = 1 - (tCycle / 20); // 1 to 0 (far to center)

        // Random angle
        const a = (i * 137.5) + time * 0.05;
        const d = 60 * progress;

        if (d > 5) { // Hide when too close
            const px = Math.cos(a) * d;
            const py = Math.sin(a) * d;

            ctx.globalAlpha = Math.sin(progress * Math.PI);

            ctx.beginPath();
            ctx.arc(px, py, 1.5 * progress, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    ctx.restore();
};

export const drawDevilBoy = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    const isPhase2 = (entity.hp / entity.maxHp) < 0.5;

    // [FIX] Phase 2 asset 'BOSS_DEVIL_BOY_P2' is a raw JPG (single image), not a 4x4 sprite sheet.
    // Using P1 sprite for both phases, but adding visual effects for P2.
    const sprite = AssetManager.get('BOSS_DEVIL_BOY_P1');

    // Fallback if not loaded
    if (!sprite) {
        drawShadow(ctx, 10);
        return;
    }

    ctx.save();
    const scale = 3.2;
    ctx.scale(scale, scale);

    const mods = (entity.modifiers || {}) as any;
    const hover = Math.sin(time * 0.005) * 3;
    ctx.translate(0, hover - 5);

    // [NEW] Channeling VFX (Behind Sprite)
    if (mods.activeSkill === 'VOID_SIPHON') {
        drawVoidSiphonChanneling(ctx, time);
    }

    // 1. Determine Row (Action)
    let row = 0;
    const speed = Math.hypot(entity.velocity?.x || 0, entity.velocity?.y || 0);

    if (mods.activeSkill === 'HELLFIRE_RAIN' || mods.activeSkill === 'INFERNO_SURGE') {
        row = 3; // Cast
    } else if (mods.activeSkill === 'VOID_SHRIEK') {
        row = 2; // Attack/Scream
    } else if (mods.activeSkill === 'VOID_SIPHON') {
        row = 3; // Channeling Pose (Cast)
    } else if (speed > 0.1) {
        row = 1; // Walk
    } else {
        row = 0; // Idle
    }

    // 2. Determine Column (Direction)
    let col = 0;
    let angle = 0;
    if (entity.velocity && speed > 0.1) {
        angle = Math.atan2(entity.velocity.y, entity.velocity.x);
    } else if (entity.facing) {
        angle = entity.facing > 0 ? 0 : Math.PI;
    }

    const deg = angle * (180 / Math.PI);
    if (deg > -45 && deg <= 45) col = 2; // Right
    else if (deg > 45 && deg <= 135) col = 0; // Front (Down)
    else if (deg > 135 || deg <= -135) col = 1; // Left
    else col = 3; // Back (Up)

    // [Visual Polish] Bobbing effect for flight
    const wingFlap = Math.cos(time * 0.01);
    ctx.translate(0, wingFlap * 2);

    // Sprite Info
    const img = sprite;
    const totalW = 'naturalWidth' in img ? img.naturalWidth : img.width;
    const totalH = 'naturalHeight' in img ? img.naturalHeight : img.height;
    const fW = totalW / SPRITE_CONFIG.cols;
    const fH = totalH / SPRITE_CONFIG.rows;
    const dW = 64;
    const dH = 64;

    // [REWORKED] MELEE STATE LOGIC
    let lungeX = 0;
    let lungeY = 0;
    let meleeSmear = 0;

    if (mods.animState === 'MELEE') {
        row = 2; // Use original "Attack/Scream" row
        const t = mods.stateTimer;
        const targetAngle = mods.targetAngle || 0;
        let lungeDist = 0;

        if (t < 500) {
            // Windup: Pull back
            const p = t / 500;
            lungeDist = -(p * p) * 20;
        } else if (t < 650) {
            // Thrust: IMPACT SNAP
            const p = (t - 500) / 150;
            const ease = 1 - Math.pow(1 - p, 4);
            lungeDist = -20 + ease * 100;
            meleeSmear = 1.0 - p;
        } else if (t < 800) {
            // Hold
            lungeDist = 80;
        } else {
            // Recover
            const p = (t - 800) / 600;
            const ease = p * (2 - p);
            lungeDist = 80 * (1 - ease);
        }

        // [FIX] Apply facing to lunge
        lungeX = Math.cos(targetAngle) * lungeDist * (entity.facing || 1);
        lungeY = Math.sin(targetAngle) * lungeDist;
    }

    // Apply lunge
    ctx.translate(lungeX, lungeY);

    // Shadow (Moves with body)
    drawShadow(ctx, hover);

    // Smear VFX
    if (meleeSmear > 0.1) {
        ctx.save();
        ctx.rotate(mods.targetAngle || 0);
        ctx.globalCompositeOperation = 'screen';
        const smearGrad = ctx.createLinearGradient(0, 0, -120, 0);
        smearGrad.addColorStop(0, `rgba(255, 255, 255, ${meleeSmear * 0.8})`);
        smearGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = smearGrad;
        ctx.beginPath();
        ctx.moveTo(40, 0);
        ctx.lineTo(-120, -20 * meleeSmear);
        ctx.lineTo(-120, 20 * meleeSmear);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    // Phase 2 Tint
    if (isPhase2) {
        ctx.filter = 'hue-rotate(240deg) saturate(1.5) drop-shadow(0 0 10px #7c3aed)';
    }

    // Draw Boss Sprite
    ctx.drawImage(
        img,
        col * fW, row * fH, fW, fH,
        -dW / 2, -dH + 10, dW, dH // Centered horizontally, anchored at feet
    );

    ctx.filter = 'none';

    // Eye Glow
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.6 + Math.sin(time * 0.01) * 0.4;
    ctx.fillStyle = isPhase2 ? '#22d3ee' : '#fbbf24';
    if (row === 0 || row === 1) {
        if (col === 0) { // Front
            ctx.beginPath(); ctx.arc(-6, -18, 2, 0, Math.PI * 2); ctx.arc(6, -18, 2, 0, Math.PI * 2); ctx.fill();
        } else if (col === 1) { // Left
            ctx.beginPath(); ctx.arc(-10, -18, 2, 0, Math.PI * 2); ctx.fill();
        } else if (col === 2) { // Right
            ctx.beginPath(); ctx.arc(10, -18, 2, 0, Math.PI * 2); ctx.fill();
        }
    }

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
    // [PERF] Removed try-catch and clip() for performance
    const maxDur = p.maxDuration || 240;
    const curDur = p.duration || 240;
    const progress = 1 - (curDur / maxDur);

    // Falling Height logic (Quad ease-in)
    // Adjusted landing point to account for longer 4s duration. 
    // Fall ~0.8s (48 frames). 48/240 = 0.2.
    const landingPoint = 0.2;
    const isLanded = progress >= landingPoint;

    let currentH = 0;
    if (!isLanded) {
        const fallProgress = Math.min(1, Math.max(0, progress / landingPoint));
        currentH = 800 * (1 - fallProgress * fallProgress);
    }

    if (p.pos) {
        ctx.save();
        ctx.translate(p.pos.x, p.pos.y);
    } else {
        return; // Safety
    }

    // [FIX] Draw at trident tip position
    const tipOffsetY = 150;

    // 1. DYNAMIC SCORCH MARK (Ground)
    // Appears on impact, grows slightly
    if (isLanded || currentH < 50) {
        ctx.save();
        ctx.translate(0, tipOffsetY);
        ctx.scale(1, 0.5); // Perspective

        // Calculate scorch fade-in
        let scorchAlpha = 0.8;
        if (!isLanded) {
            // Fade in as it approaches ground (0.8s to 1.0s of fall)
            scorchAlpha = (1 - (currentH / 50)) * 0.8;
        } else {
            // Fade out at very end of life? Or stay?
            // "burn for 3s", so maybe fade out at end.
            const landProgress = (progress - landingPoint) / (1 - landingPoint);
            if (landProgress > 0.9) scorchAlpha = 0.8 * (1 - (landProgress - 0.9) * 10);
        }
        scorchAlpha = Math.max(0, Math.min(0.9, scorchAlpha));

        // Draw Scorch
        const scorchR = 30 + (isLanded ? Math.min(10, (progress - landingPoint) * 50) : 0);

        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, scorchR);
        grad.addColorStop(0, `rgba(0,0,0,${scorchAlpha})`);
        grad.addColorStop(0.7, `rgba(20, 20, 20, ${scorchAlpha * 0.8})`);
        grad.addColorStop(1, `rgba(0,0,0,0)`);

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, scorchR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    } else {
        // Falling Shadow
        ctx.save();
        ctx.translate(0, tipOffsetY);
        ctx.scale(1, 0.5);
        const shadowAlpha = 0.3 * (progress / landingPoint);
        ctx.fillStyle = `rgba(0, 0, 0, ${shadowAlpha})`;
        ctx.beginPath();
        ctx.arc(0, 0, 20 * (progress / landingPoint), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    // 2. HELLFIRE EFFECT (Dynamic 3s Burn) based on 'UI/UX' quality
    if (isLanded) {
        // Normalized Burn Time (0 to 1 over the 3s period)
        const landDuration = 1 - landingPoint;
        const burnT = (progress - landingPoint) / landDuration; // 0 -> 1

        // Intensity Curve: Small -> Explode (Big) -> Fade
        // 0.0 - 0.2: Ignition (Ramp up)
        // 0.2 - 0.6: Raging Fire (High intensity)
        // 0.6 - 1.0: Dying Out
        let intensity = 0;
        if (burnT < 0.2) intensity = burnT / 0.2;
        else if (burnT < 0.6) intensity = 1.0 + Math.sin(burnT * 20) * 0.1; // Flicker high
        else intensity = 1.0 - ((burnT - 0.6) / 0.4);

        intensity = Math.max(0, intensity);

        if (intensity > 0.01) {
            ctx.save();
            ctx.translate(0, tipOffsetY); // Fire originates from ground
            ctx.globalCompositeOperation = 'lighter';

            const seed = (p.id ? p.id.toString().charCodeAt(p.id.toString().length - 1) : 0);
            const time = Date.now() / 1000;

            // Draw multiple fire tongues
            const tongueCount = 12;
            for (let i = 0; i < tongueCount; i++) {
                const pSeed = seed + i * 137; // pseudo-random per particle

                // Cycle: Each tongue has its own life cycle
                // Speed varies
                const speed = 2.0 + (pSeed % 3);
                const offset = (pSeed % 100) / 100;
                const localT = (time * speed + offset) % 1; // 0 -> 1 loop

                // Position
                const angle = (pSeed * 53) % (Math.PI * 2);
                const dist = (pSeed % 20) * intensity; // Spread with intensity
                const x = Math.cos(angle) * dist;

                // Height: Upwards
                // Modulate by intensity
                const baseH = 40 + (pSeed % 40);
                const y = -localT * baseH * intensity;

                // Scale based on life (fade in, fade out)
                const particleScale = Math.sin(localT * Math.PI) * intensity * (1 + (pSeed % 5) / 10);

                if (particleScale > 0.1) {
                    ctx.fillStyle = (i % 3 === 0) ? '#fbbf24' : (i % 3 === 1 ? '#ef4444' : '#7f1d1d'); // Amber/Red/DarkRed
                    ctx.globalAlpha = particleScale;

                    ctx.beginPath();
                    ctx.arc(x, y, 8 * particleScale, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            // Core Glow
            const glowR = 40 * intensity;
            const glowGrad = ctx.createRadialGradient(0, -10, 0, 0, -10, glowR);
            glowGrad.addColorStop(0, `rgba(255, 160, 50, ${0.6 * intensity})`);
            glowGrad.addColorStop(1, 'rgba(255, 0, 0, 0)');
            ctx.fillStyle = glowGrad;
            ctx.beginPath();
            ctx.arc(0, -10, glowR, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
        }
    }

    // 3. TRIDENT SPRITE (Sinking)
    const tridentSprite = AssetManager.get('VFX_TRIDENT');
    if (tridentSprite) {
        ctx.save();

        // Recoil Y (Initial Impact vibration)
        let recoilY = 0;
        if (isLanded) {
            const landDuration = 1 - landingPoint;
            let impactT = (progress - landingPoint) / landDuration;

            // Vibration only in first 0.1s
            if (impactT < 0.05) {
                recoilY = -15 * Math.sin(impactT / 0.05 * Math.PI * 2);
            }
        }

        let drawY = -currentH + recoilY + tipOffsetY;
        const scale = 6.0;

        if (isLanded) {
            // Sinking Effect
            const landDuration = 1 - landingPoint;
            const sinkT = (progress - landingPoint) / landDuration;

            // Sink slowly over the 3s burn
            const sinkDepth = 30;
            const currentSink = sinkDepth * Math.min(1, sinkT * 0.5); // Sink primarily in first half
            drawY += currentSink;
        }

        ctx.translate(0, drawY);
        ctx.scale(scale, scale);
        // Use tinting? Maybe tint red if burning?
        // Let's keep original gold to contrast with red fire.
        ctx.drawImage(tridentSprite, -32, -32, 64, 64);

        ctx.restore();
    } else {
        // Fallback
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(-2, -currentH, 4, 80);
    }

    ctx.restore();
};

// [DISABLED] drawFireTrail - transparency keying was failing
export const drawFireTrail = (ctx: CanvasRenderingContext2D, p: Entity) => {
    // Intentionally empty - FIRE_TRAIL projectiles will not render
};

export const drawShriekWave = (ctx: CanvasRenderingContext2D, p: Entity) => {
    // [FIX] New "Organic Void" Visual (No Cyber Glitch)
    // expanding dark shockwave
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    const maxDur = p.maxDuration || 50;
    const progress = 1 - (p.duration || 0) / maxDur; // 0 to 1
    const radius = (p.radius || 200) * progress;
    const alpha = Math.max(0, 1 - progress);

    // 1. Core Shockwave (Purple/Black)
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(109, 40, 217, ${alpha})`; // Purple-700
    ctx.lineWidth = 20 * (1 - progress);
    ctx.stroke();

    // 2. Inner Distortion (Simpler, organic)
    if (progress > 0.1) {
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.8, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(76, 29, 149, ${alpha * 0.5})`; // Purple-900
        ctx.lineWidth = 10 * (1 - progress);
        ctx.stroke();
    }

    // 3. Particles (Bursting out)
    const particleCount = 8;
    for (let i = 0; i < particleCount; i++) {
        const angle = (i / particleCount) * Math.PI * 2 + progress * 2;
        const dist = radius + Math.random() * 20;
        const px = Math.cos(angle) * dist;
        const py = Math.sin(angle) * dist;
        const size = (1 - progress) * 6;

        ctx.fillStyle = '#a855f7'; // Purple-500
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(px, py, size, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
};

export const drawVoidTick = (ctx: CanvasRenderingContext2D, p: Entity) => {
    // [FIX] New "Void Tick" Visual (Organic Drain)
    // Small pulsing orb on the target
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    const time = Date.now();
    const pulse = Math.sin(time * 0.02) * 2;

    // 1. Dark core
    ctx.fillStyle = '#4c1d95'; // Purple-900
    ctx.shadowColor = '#8b5cf6';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(0, 0, (p.radius || 10) + pulse, 0, Math.PI * 2);
    ctx.fill();

    // 2. "Drain" particles floating up
    // Simple procedural particles
    const seed = Math.floor(time / 200); // Change every 200ms
    for (let i = 0; i < 3; i++) {
        const offset = (i * 10 + seed * 5) % 20;
        const y = -10 - offset;
        const alpha = 1 - (offset / 20);
        ctx.fillStyle = `rgba(167, 139, 250, ${alpha})`; // Purple-400
        ctx.beginPath();
        ctx.arc((i - 1) * 5, y, 2, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
};
