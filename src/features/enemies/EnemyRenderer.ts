
import { IRenderContext } from '../../core';
import { MistStalkerElite } from './visuals/MistStalkerElite';
import { DummyRenderer } from '../debug/DummyRenderer';

export interface IEnemyEntity {
    id: string;
    type: 'enemy';
    enemyType?: string;
    pos: { x: number; y: number };
    velocity: { x: number; y: number };
    facing: number;
    hp: number;
    maxHp: number;
    radius: number;
    color: string;
    hitFlash?: number;
    deathTimer?: number;
    isElite?: boolean;
    stunTimer?: number;
    // New Props for specific logic
    alpha?: number; // For Mist Stalker evasion/stealth
    attackAnim?: number; // For animation states
    customState?: string; // For Drummer Channeling etc
    specialAttackTimer?: number; // For visual cues
}

/**
 * Render Mist Stalker (雾隐行者) - Round 3 AAA Polish
 * Concept: Material Assassin (Silk & Shadow)
 * Tech: Multi-pass lighting, Cloth Physics, Particle Simulation
 */
export const renderMistStalker = (ctx: CanvasRenderingContext2D, enemy: IEnemyEntity) => {
    // [NEW] Elite Visuals (Neon Wraith)
    if (enemy.isElite) {
        new MistStalkerElite(ctx, enemy).render();
        return;
    }

    ctx.save();
    ctx.translate(enemy.pos.x, enemy.pos.y);

    const time = Date.now();

    // --- Physics Simulation (Fake) ---
    // Calculate "drag" based on velocity for cloth lag
    const dragX = -enemy.velocity.x * 3;
    const dragY = -enemy.velocity.y * 3;

    // Float Animation
    const floatY = Math.sin(time * 0.003) * 4;
    ctx.translate(0, floatY);
    ctx.scale(enemy.facing, 1);

    // Alpha Logic
    const baseAlpha = enemy.alpha !== undefined ? enemy.alpha : 1.0;
    ctx.globalAlpha = baseAlpha;

    // --- PASS 1: SHADOW SILHOUETTE (Floor) ---
    // Dynamic pulsing void patch
    const shadowScale = 1 + Math.sin(time * 0.008) * 0.1;
    const gradShadow = ctx.createRadialGradient(0, 15, 5 * shadowScale, 0, 15, 35 * shadowScale);
    gradShadow.addColorStop(0, 'rgba(10, 0, 20, 0.8)');
    gradShadow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = gradShadow;
    ctx.beginPath();
    ctx.ellipse(0, 35, 30, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // --- PASS 2: BODY VOLUME (Radial Gradient) ---
    // Simulated Cloth Body
    ctx.beginPath();
    ctx.moveTo(0, -35); // Head
    // Right Shoulder
    ctx.bezierCurveTo(15, -30, 25, -10, 20 + dragX * 0.5, 30 + dragY * 0.5);
    // Hem (Cloth Physics - Sine Wave + Drag)
    for (let i = 20; i >= -20; i -= 4) {
        const wave = Math.sin(time * 0.005 + i * 0.2) * 2;
        const lag = (Math.abs(i) / 20) * dragX; // Edges lag more
        ctx.lineTo(i + lag, 30 + wave + dragY);
    }
    // Left Shoulder
    ctx.bezierCurveTo(-25, -10, -15, -30, 0, -35);
    ctx.closePath();

    // Fill with Volume Gradient (Fake 3D)
    const volGrad = ctx.createRadialGradient(0, -10, 5, 0, 10, 40);
    volGrad.addColorStop(0, '#581c87'); // Highlight (Purple)
    volGrad.addColorStop(0.6, '#1e1b4b'); // Mid (Indigo)
    volGrad.addColorStop(1, '#020617'); // Shadow (Black)
    ctx.fillStyle = volGrad;
    ctx.fill();

    // --- PASS 3: RIM LIGHT (Edge Highlight) ---
    // Using source-atop to only draw on existing body pixels
    ctx.save();
    ctx.clip(); // Clip to the body shape

    // Rim Light Gradient (Cyan -> Purple)
    const rimGrad = ctx.createLinearGradient(-20, -40, 20, 40);
    rimGrad.addColorStop(0, 'rgba(34, 211, 238, 0.6)'); // Cyan Rim
    rimGrad.addColorStop(0.5, 'rgba(0,0,0,0)');
    rimGrad.addColorStop(1, 'rgba(192, 132, 252, 0.4)'); // Purple Rim

    ctx.fillStyle = rimGrad;
    ctx.fillRect(-30, -50, 60, 100);

    // Tatters / Texture (Subtle Noise)
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
        ctx.moveTo((Math.random() - 0.5) * 30, (Math.random() - 0.5) * 40);
        ctx.lineTo((Math.random() - 0.5) * 30, (Math.random() - 0.5) * 40);
    }
    ctx.stroke();

    ctx.restore(); // End Clip

    // --- PASS 4: SCARF (Secondary Motion) ---
    ctx.strokeStyle = '#d8b4fe';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const scarfLag = -enemy.velocity.x * 5;
    const scarfWave = Math.sin(time * 0.01) * 5;

    ctx.moveTo(-8, -12);
    ctx.quadraticCurveTo(0, -8, 8, -12); // Neck
    ctx.moveTo(8, -12);
    // Long flowing tail
    ctx.bezierCurveTo(20, -5, 30 + scarfLag + scarfWave, 10, 25 + scarfLag + scarfWave, 35);
    ctx.stroke();

    // --- PASS 5: GLOWING EYES (Multi-Layer Bloom) ---
    const isAttacking = enemy.attackAnim && enemy.attackAnim > 0;
    const eyeColor = isAttacking ? '#ef4444' : '#06b6d4'; // Red vs Cyan

    ctx.globalCompositeOperation = 'lighter';

    // Layer 1: Wide Blur
    ctx.shadowBlur = 15;
    ctx.shadowColor = eyeColor;
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.arc(5, -20, 2, 0, Math.PI * 2);
    ctx.arc(-3, -20, 2, 0, Math.PI * 2);
    ctx.fill();

    // Layer 2: Core Hotspot
    ctx.shadowBlur = 2;
    ctx.shadowColor = '#fff';
    ctx.fillStyle = '#fff';
    ctx.fill(); // Redraw over same spots

    ctx.globalCompositeOperation = 'source-over';

    // --- PASS 6: PARTICLES (Smoke) ---
    // Simulating particles (would essentially need state, but visual hacks work here)
    if (Math.random() < 0.3) {
        // Render immediate "fading" circles nearby to fake a trail
        const pX = (Math.random() - 0.5) * 30;
        const pY = 20 + Math.random() * 20;
        ctx.fillStyle = `rgba(100, 100, 120, ${0.1 + Math.random() * 0.1})`;
        ctx.beginPath();
        ctx.arc(pX, pY, 2 + Math.random() * 3, 0, Math.PI * 2);
        ctx.fill();
    }

    // Teleport Charge Cue
    if (enemy.specialAttackTimer && enemy.specialAttackTimer < 40) {
        ctx.strokeStyle = '#d8b4fe';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, -10, 10 + Math.random() * 5, 0, Math.PI * 2); // Static ring
        ctx.stroke();
    }

    // FX: Hit Flash (White Overlay - Optimized)
    // FX: Hit Effect (Light Ripple/Halo)
    if (enemy.hitFlash && enemy.hitFlash > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const progress = 1 - (enemy.hitFlash / 10);
        const alpha = (enemy.hitFlash / 10) * 0.8;
        const ringScale = 1.0 + progress * 0.4;

        // 1. Core Glow
        ctx.fillStyle = `rgba(216, 180, 254, ${alpha})`; // Purple tint
        ctx.beginPath();
        ctx.ellipse(0, -10, 20 * ringScale, 10 * ringScale, 0, 0, Math.PI * 2);
        ctx.fill();

        // 2. Outer Ring
        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.8})`;
        ctx.lineWidth = 2 * (1 - progress);
        ctx.beginPath();
        ctx.ellipse(0, -10, 25 * ringScale, 12 * ringScale, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }

    ctx.restore();
};

/**
 * Render Thunder Drummer (雷音鼓手) - Round 3 AAA Polish
 * Concept: Elemental Titan
 * Tech: Muscle Gradients (Pseudo-3D), Tattoo Compositing, Articulated IK
 */
import { ThunderDrummerElite } from './visuals/ThunderDrummerElite';

export const renderThunderDrummer = (ctx: CanvasRenderingContext2D, enemy: IEnemyEntity) => {
    // [NEW] Elite Visuals (Oxidized Titan)
    if (enemy.isElite) {
        new ThunderDrummerElite(ctx, enemy).render();
        return;
    }

    ctx.save();
    ctx.translate(enemy.pos.x, enemy.pos.y);
    const time = Date.now();

    // --- GROUND SCORCH (Fixed to floor, natural burn) ---
    // Replaces floating layers with grounded, multiplied scorch marks
    ctx.save();
    ctx.scale(1, 0.6); // Perspective squash for ground plane
    ctx.globalCompositeOperation = 'multiply'; // Burn into the grass

    // 1. Diffuse Char (Outer)
    const charGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, 45);
    charGrad.addColorStop(0, 'rgba(20, 10, 5, 0.7)');
    charGrad.addColorStop(0.6, 'rgba(40, 15, 5, 0.3)');
    charGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = charGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 40, 40, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Core Burn (Inner - Darker)
    ctx.fillStyle = 'rgba(10, 5, 0, 0.5)';
    ctx.beginPath();
    // Slightly irregular shape
    for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 4;
        const rad = 15 + Math.random() * 5;
        const bx = Math.cos(angle) * rad;
        const by = Math.sin(angle) * rad;
        if (i === 0) ctx.moveTo(bx, by);
        else ctx.lineTo(bx, by);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Determine State params
    const isChanneling = enemy.customState === 'CHANNELING' || (enemy.attackAnim && enemy.attackAnim > 0);
    const isMoving = Math.hypot(enemy.velocity.x, enemy.velocity.y) > 0.1;

    // Heavy weight animation
    const bounce = Math.abs(Math.sin(time * 0.006)) * 4;
    ctx.translate(0, -bounce);
    ctx.scale(enemy.facing, 1);

    // --- HELPER: Draw Muscle Sphere (Fake 3D) ---
    const drawMuscle = (x: number, y: number, rx: number, ry: number, colorBase: string, colorDark: string) => {
        const grad = ctx.createRadialGradient(x - rx * 0.3, y - ry * 0.3, rx * 0.2, x, y, rx);
        grad.addColorStop(0, colorBase);
        grad.addColorStop(1, colorDark);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
    };

    // --- PASS 1: DRUM (Detailed Instrument) ---
    ctx.save();
    ctx.translate(-20, -5);
    const drumScale = isChanneling ? 1.05 + Math.sin(time * 0.3) * 0.05 : 1.0;
    ctx.scale(drumScale, drumScale);

    // Drum Frame (Wood Texture simulated manually)
    const woodGrad = ctx.createLinearGradient(-35, -35, 35, 35);
    woodGrad.addColorStop(0, '#78350f');
    woodGrad.addColorStop(0.5, '#92400e');
    woodGrad.addColorStop(1, '#451a03');
    ctx.fillStyle = woodGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 36, 0, Math.PI * 2);
    ctx.fill();

    // Skin (Cream)
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fill();

    // Glowing Sigil (Tomoe)
    if (isChanneling || Math.random() > 0.8) {
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#3b82f6';
        ctx.strokeStyle = '#60a5fa';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.moveTo(0, -10); ctx.lineTo(0, 10);
        ctx.stroke();
        ctx.shadowBlur = 0;
    }
    ctx.restore();

    // --- PASS 2: BODY (Muscle Gradient Construction) ---
    // Palette
    const skinHigh = '#d97706'; // Golden Highlight
    const skinShadow = '#78350f'; // Dark Shadows

    // Buffer canvas for composite tattooing could be used, but simple overlay works if careful

    // Legs
    const sway = isMoving ? Math.sin(time * 0.008) * 10 : 0;
    drawMuscle(-15, 25 - sway, 10, 14, skinHigh, skinShadow); // Left Leg
    drawMuscle(10, 25 + sway, 10, 14, skinHigh, skinShadow);  // Right Leg

    // Torso (Massive V-shape made of overlapping spheres)
    drawMuscle(0, -10, 25, 30, skinHigh, skinShadow); // Main Chest
    drawMuscle(0, -35, 18, 15, skinHigh, skinShadow); // Upper Chest/Neck Base

    // Head
    drawMuscle(0, -45, 14, 15, skinHigh, skinShadow);

    // --- PASS 3: TATTOOS (Composite Overlay) ---
    // We want tattoos to wrap around the form. 
    // Ideally use source-atop on a temp canvas, but here we just draw carefully within bounds or use overlay mode
    ctx.save();
    ctx.globalCompositeOperation = 'overlay'; // Blends into the skin tone
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    // Complex tribal lines
    ctx.moveTo(-10, -20); ctx.bezierCurveTo(-20, -10, -5, 0, -15, 15);
    ctx.moveTo(10, -20); ctx.bezierCurveTo(20, -10, 5, 0, 15, 15);
    ctx.stroke();
    ctx.restore();

    // --- PASS 4: ARMS (Articulated Segmented IK-ish) ---
    const armAngle = isChanneling ? -2.8 : -0.2 + Math.sin(time * 0.008) * 0.5;

    // Shoulder Joint
    ctx.translate(22, -35);
    ctx.rotate(armAngle);

    // Upper Arm
    drawMuscle(0, 10, 10, 14, skinHigh, skinShadow);

    // Elbow Joint
    ctx.translate(0, 20);
    ctx.rotate(isChanneling ? -0.3 : 0.5); // Flex

    // Forearm
    drawMuscle(0, 8, 8, 12, skinHigh, skinShadow);

    // Drumstick
    if (isChanneling) { // Raising Stick
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, 10); ctx.lineTo(0, -30);
        ctx.stroke();
        // Tip
        ctx.fillStyle = '#fcd34d';
        ctx.beginPath(); ctx.arc(0, -32, 4, 0, Math.PI * 2); ctx.fill();
    }

    // Reset transforms for VFX
    ctx.setTransform(1, 0, 0, 1, 0, 0); // Reset to identity to handle world space or re-apply camera? 
    // Actually safer to strictly restore context stack:
    ctx.restore(); // Undo arm transforms
    ctx.restore(); // Undo initial translate/scale

    // Re-apply translate for global VFX (since we popped stack)
    ctx.save();
    ctx.translate(enemy.pos.x, enemy.pos.y);
    // --- PASS 5: VFX (Electricity) ---
    // Lightning Arcs
    if (Math.random() > 0.6) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = '#93c5fd';
        ctx.lineWidth = 2;
        ctx.beginPath();
        const arcX = (Math.random() - 0.5) * 60;
        const arcY = (Math.random() - 0.5) * 60 - 20;
        ctx.moveTo(arcX, arcY);
        ctx.lineTo(arcX + (Math.random() - 0.5) * 20, arcY + (Math.random() - 0.5) * 20);
        ctx.stroke();
    }

    // Shout Text
    if (isChanneling && time % 600 < 300) {
        ctx.font = '900 16px "Arial Black", Gadget, sans-serif';
        ctx.fillStyle = '#60a5fa';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#1e3a8a';
        ctx.lineWidth = 3;
        ctx.strokeText("THUNDER!!", 0, -80);
        ctx.fillText("THUNDER!!", 0, -80);
    }

    // FX: Hit Flash (White Overlay - Optimized)
    // FX: Hit Effect (Light Ripple/Halo)
    if (enemy.hitFlash && enemy.hitFlash > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const progress = 1 - (enemy.hitFlash / 10);
        const alpha = (enemy.hitFlash / 10) * 0.8;
        const ringScale = 1.0 + progress * 0.4;

        // 1. Core Glow
        ctx.fillStyle = `rgba(147, 197, 253, ${alpha})`; // Blue tint
        ctx.beginPath();
        ctx.ellipse(0, -20, 25 * ringScale, 12 * ringScale, 0, 0, Math.PI * 2);
        ctx.fill();

        // 2. Outer Ring
        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.8})`;
        ctx.lineWidth = 3 * (1 - progress);
        ctx.beginPath();
        ctx.ellipse(0, -20, 30 * ringScale, 15 * ringScale, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }

    ctx.restore();
};

/**
 * Main switch for new enemies
 */
import { renderBoar, renderMushroom, renderSlime } from './visuals/CommonEnemyVisuals';

export const renderNewEnemy = (ctx: CanvasRenderingContext2D, enemy: IEnemyEntity) => {
    if (enemy.enemyType === 'MIST_STALKER') {
        renderMistStalker(ctx, enemy);
    } else if (enemy.enemyType === 'THUNDER_DRUMMER') {
        renderThunderDrummer(ctx, enemy);
    } else if (enemy.enemyType === 'TANK') {
        renderBoar(ctx, enemy as any, Date.now());
    } else if (enemy.enemyType === 'SHOOTER') {
        renderMushroom(ctx, enemy as any, Date.now());
    } else if (enemy.enemyType === 'ICE_SLIME') {
        renderSlime(ctx, enemy as any, Date.now(), true);
    } else if (enemy.enemyType === 'CHASER') {
        // Default Green Slime for Chasers
        renderSlime(ctx, enemy as any, Date.now(), false);
    } else if (enemy.enemyType === 'DUMMY') {
        DummyRenderer.draw(ctx, enemy as any, Date.now());
    }
};
