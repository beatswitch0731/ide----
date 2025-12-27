
import { Entity } from '../../../../types';

// ==========================================
// 1. BOAR VISUALS (野猪)
// ==========================================
export const renderBoar = (ctx: CanvasRenderingContext2D, e: Entity, time: number) => {
    ctx.save();
    ctx.translate(e.pos.x, e.pos.y);

    // Scale & Facing
    // [MODIFIED] Increased scale: Elite 1.5->1.8, Normal 1.2->1.4
    const scale = e.isElite ? 1.8 : 1.4;
    ctx.scale(scale * (e.facing || 1), scale);

    // Animation State
    const isCharging = e.customState === 'CHARGING';
    const isPrep = e.customState === 'CHARGE_PREP';
    const isGore = e.customState === 'GORE_PREP' || e.customState === 'GORE_STRIKE';

    // 1. Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 10, 20, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Body (Bean Shape)
    // [FIX] Slowed down bounce (0.2 -> 0.005)
    // time is ms, so time * 0.005 is roughly 0.3 rad/s (slow bob)
    const bounce = Math.abs(Math.sin(time * 0.005)) * 3;
    const yOff = isCharging ? 2 : -bounce;

    ctx.translate(0, yOff);

    // Fur/Body Color
    // [MODIFIED] Darker colors as requested
    const furColor = e.isElite ? '#27272a' : '#3f2c25'; // Dark Grey (Elite) vs Deep Brown
    const highlight = e.isElite ? '#3f3f46' : '#5d4037';

    // Main Body
    ctx.fillStyle = furColor;
    ctx.beginPath();
    // Complex shape: Big front, smaller back
    ctx.ellipse(0, 0, 22, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Back Hump (Fur detailed)
    ctx.fillStyle = highlight;
    ctx.beginPath();
    ctx.arc(-5, -12, 10, Math.PI, 0);
    ctx.fill();

    // 3. Head & Tusks
    ctx.save();
    if (isCharging || isGore) ctx.rotate(0.2); // Head down

    // Snout
    ctx.fillStyle = '#5d4037'; // Darker snout
    ctx.beginPath();
    ctx.ellipse(18, 2, 8, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Nose holes
    ctx.fillStyle = '#271c19';
    ctx.beginPath();
    ctx.arc(20, 2, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Tusks (White/Ivory)
    ctx.fillStyle = '#e5e5e5';
    ctx.strokeStyle = '#a8a29e';
    ctx.lineWidth = 1;

    // Lower Tusk
    ctx.beginPath();
    ctx.moveTo(14, 5);
    ctx.quadraticCurveTo(20, 10, 22, -2);
    ctx.fill();
    ctx.stroke();

    // Eye (Red if angry/charging)
    ctx.fillStyle = (isCharging || isGore) ? '#ef4444' : '#000';
    ctx.beginPath();
    ctx.arc(10, -4, e.isElite ? 2.5 : 1.5, 0, Math.PI * 2);
    ctx.fill();
    if (isCharging) {
        // Eye trail/glow
        ctx.shadowColor = '#ef4444';
        ctx.shadowBlur = 5;
    }

    ctx.restore();

    // 4. Legs (Animating)
    ctx.fillStyle = '#271c19';
    // [FIX] Slowed down leg speed coefficient significantly
    const legSpeed = isCharging ? 0.02 : 0.008;
    const legAmp = isCharging ? 5 : 3;

    // Front Leg
    const l1 = Math.sin(time * legSpeed) * legAmp;
    ctx.beginPath();
    ctx.roundRect(8 + l1, 10, 6, 8, 2);
    ctx.fill();

    // Back Leg
    const l2 = Math.sin(time * legSpeed + Math.PI) * legAmp;
    ctx.beginPath();
    ctx.roundRect(-12 + l2, 10, 6, 8, 2);
    ctx.fill();

    // 5. FX: Dust / Speed Lines
    if (isCharging) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.globalAlpha = 0.6;
        // Speed lines
        ctx.beginPath();
        ctx.moveTo(-25, -5); ctx.lineTo(-45, -5);
        ctx.moveTo(-28, 5); ctx.lineTo(-50, 5);
        ctx.stroke();
    }

    if (isPrep) {
        // Scuffing ground dust
        // [FIX] Slowed dust frequency
        if (Math.sin(time * 0.02) > 0) {
            ctx.fillStyle = '#d6d3d1';
            ctx.globalAlpha = 0.5;
            ctx.beginPath();
            ctx.arc(10, 15, 3 + Math.random() * 3, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    // FX: Hit Flash (White Overlay - Optimized)
    // FX: Hit Effect (Light Ripple/Halo)
    if (e.hitFlash && e.hitFlash > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const progress = 1 - (e.hitFlash / 10); // 0.0 to 1.0
        const alpha = (e.hitFlash / 10) * 0.8; // Fade out
        const ringScale = 1.0 + progress * 0.5; // Expand slightly

        // 1. Core Glow
        ctx.fillStyle = `rgba(255, 230, 200, ${alpha})`;
        ctx.beginPath();
        ctx.ellipse(0, 5, 15 * ringScale, 8 * ringScale, 0, 0, Math.PI * 2);
        ctx.fill();

        // 2. Outer Ring
        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.8})`;
        ctx.lineWidth = 2 * (1 - progress);
        ctx.beginPath();
        ctx.ellipse(0, 5, 20 * ringScale, 10 * ringScale, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }

    ctx.restore();
};

// ==========================================
// 2. MUSHROOM VISUALS (蘑菇)
// ==========================================
export const renderMushroom = (ctx: CanvasRenderingContext2D, e: Entity, time: number) => {
    ctx.save();
    ctx.translate(e.pos.x, e.pos.y);

    // Scale
    const scale = e.radius / 20;
    ctx.scale(scale, scale);

    // Squash & Stretch (Breathing)
    // [FIX] Slowed breathing
    const breath = Math.sin(time * 0.003);
    ctx.scale(1 + breath * 0.05, 1 - breath * 0.05);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 8, 15, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stem (Stalk)
    ctx.fillStyle = '#fef3c7'; // Creamy white
    ctx.beginPath();
    ctx.roundRect(-6, -10, 12, 18, 3);
    ctx.fill();

    // Cap (Head)
    const capColor = e.isElite ? '#a855f7' : '#ef4444'; // Purple (Elite) vs Red

    ctx.fillStyle = capColor;
    ctx.beginPath();
    // Mushroom Cap Shape
    ctx.moveTo(-18, -8);
    ctx.bezierCurveTo(-18, -30, 18, -30, 18, -8); // Top arc
    ctx.quadraticCurveTo(18, -2, 10, -2);
    ctx.quadraticCurveTo(0, -6, -10, -2);
    ctx.quadraticCurveTo(-18, -2, -18, -8);
    ctx.fill();

    // Spots (Polka dots)
    ctx.fillStyle = '#fff';
    ctx.globalAlpha = 0.9;

    const spot = (x: number, y: number, r: number) => {
        ctx.beginPath();
        ctx.ellipse(x, y, r, r * 0.6, 0, 0, Math.PI * 2); // Perspective flattened spots
        ctx.fill();
    };

    spot(0, -20, 4);
    spot(-10, -15, 3);
    spot(8, -12, 2.5);
    spot(12, -22, 2);

    // Face (Kawaii but Evil)
    ctx.fillStyle = '#000';
    // [FIX] Slowed blink
    const blink = Math.sin(time * 0.001) > 0.95;
    if (!blink) {
        ctx.beginPath();
        ctx.arc(-4, 0, 1.5, 0, Math.PI * 2);
        ctx.arc(4, 0, 1.5, 0, Math.PI * 2);
        ctx.fill();
    } else {
        ctx.beginPath();
        ctx.moveTo(-6, 0); ctx.lineTo(-2, 0);
        ctx.moveTo(2, 0); ctx.lineTo(6, 0);
        ctx.stroke();
    }

    // Mouth (O shape if shooting)
    if (e.castingTimer || (e.specialAttackTimer && e.specialAttackTimer < 30)) {
        ctx.beginPath();
        ctx.arc(0, 3, 2, 0, Math.PI * 2);
        ctx.fill();
    }

    // FX: Hit Flash (White Overlay - Optimized)
    // FX: Hit Effect (Light Ripple/Halo)
    if (e.hitFlash && e.hitFlash > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const progress = 1 - (e.hitFlash / 10);
        const alpha = (e.hitFlash / 10) * 0.8;
        const ringScale = 1.0 + progress * 0.5;

        // 1. Core Glow
        ctx.fillStyle = `rgba(255, 230, 200, ${alpha})`;
        ctx.beginPath();
        ctx.ellipse(0, 5, 12 * ringScale, 6 * ringScale, 0, 0, Math.PI * 2);
        ctx.fill();

        // 2. Outer Ring
        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.8})`;
        ctx.lineWidth = 2 * (1 - progress);
        ctx.beginPath();
        ctx.ellipse(0, 5, 18 * ringScale, 9 * ringScale, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }

    ctx.restore();
};

// ==========================================
// 3. SLIME VISUALS (史莱姆)
// ==========================================
export const renderSlime = (ctx: CanvasRenderingContext2D, e: Entity, time: number, isIce: boolean = false) => {
    ctx.save();
    ctx.translate(e.pos.x, e.pos.y);

    // [MODIFIED] Scale increased (was implicitly 1.0, now 1.3x radius)
    const r = (e.radius || 20) * 1.3;

    // Wobble Effect (Vertex distortion or just scale)
    // [FIX] Significantly slowed wobble frequency (0.2 -> 0.004)
    const wobbleX = 1 + Math.sin(time * 0.004) * 0.08;
    const wobbleY = 1 + Math.cos(time * 0.004) * 0.08;
    ctx.scale(wobbleX, wobbleY);

    // Colors
    const mainColor = isIce ? 'rgba(59, 130, 246, 0.6)' : 'rgba(34, 197, 94, 0.6)'; // Blue/Green transparent
    const coreColor = isIce ? '#2563eb' : '#15803d';
    const highlight = 'rgba(255, 255, 255, 0.4)';

    // 1. Base (Shadow/Contact)
    ctx.fillStyle = isIce ? 'rgba(0,0,50,0.2)' : 'rgba(0,50,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.8, r * 0.8, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Main Body (Blob)
    ctx.fillStyle = mainColor;
    ctx.beginPath();
    // A slightly droopy circle
    ctx.arc(0, 0, r, Math.PI, 0); // Top half
    ctx.bezierCurveTo(r, r * 0.5, -r, r * 0.5, -r, 0); // Bottom soft curve
    ctx.fill();

    // 3. Inner Core (Nucleus) - Floating
    // [FIX] Slowed bobbing
    const coreBob = Math.sin(time * 0.003) * 3;
    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.arc(0, coreBob, r * 0.3, 0, Math.PI * 2);
    ctx.fill();

    // 4. Specular Highlight (Glossy)
    ctx.fillStyle = highlight;
    ctx.beginPath();
    ctx.ellipse(-r * 0.4, -r * 0.4, r * 0.2, r * 0.1, -Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();

    // 5. Face (Derpy)
    ctx.fillStyle = '#000';
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.arc(-5, 0 + coreBob, 1.5, 0, Math.PI * 2);
    ctx.arc(5, 0 + coreBob, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // 6. Ice Crystals (If Ice Slime)
    if (isIce) {
        ctx.fillStyle = '#fff';
        ctx.globalAlpha = 0.8;
        ctx.beginPath();
        ctx.moveTo(0, -r); ctx.lineTo(3, -r - 5); ctx.lineTo(6, -r); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-r * 0.7, -5); ctx.lineTo(-r - 2, -8); ctx.lineTo(-r * 0.7, -11); ctx.fill();
    }

    // FX: Hit Effect (Light Ripple/Halo)
    if (e.hitFlash && e.hitFlash > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const progress = 1 - (e.hitFlash / 10);
        const alpha = (e.hitFlash / 10) * 0.8;
        const ringScale = 1.0 + progress * 0.3; // Less expansion for Slime

        // 1. Core Glow (adapted to slime size)
        ctx.fillStyle = `rgba(200, 255, 255, ${alpha})`; // Cyan tinted for slime
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.8 * ringScale, r * 0.4 * ringScale, 0, 0, Math.PI * 2);
        ctx.fill();

        // 2. Outer Ring
        ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.8})`;
        ctx.lineWidth = 2 * (1 - progress);
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.0 * ringScale, r * 0.5 * ringScale, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }

    ctx.restore();
};

// ==========================================
// 4. MUSHROOM PROJECTILE (SPORE)
// ==========================================
export const renderMushroomSpore = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    const r = p.radius || 8;

    // Rotate
    // [FIX] Slowed rotation
    ctx.rotate(time * 0.01);

    // Main Spore Body
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    grad.addColorStop(0, '#d9f99d'); // Light lime
    grad.addColorStop(0.6, '#84cc16'); // Lime
    grad.addColorStop(1, '#3f6212'); // Dark green border

    ctx.fillStyle = grad;
    ctx.beginPath();
    // Star/Spiky shape
    const spikes = 6;
    for (let i = 0; i < spikes * 2; i++) {
        const angle = (i / (spikes * 2)) * Math.PI * 2;
        const dist = i % 2 === 0 ? r : r * 0.6;
        const x = Math.cos(angle) * dist;
        const y = Math.sin(angle) * dist;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();

    // Toxic Trail Particles
    if (Math.sin(time * 0.1) > 0) {
        ctx.fillStyle = 'rgba(163, 230, 53, 0.5)';
        ctx.beginPath();
        ctx.arc(-r * 1.2, 0, r * 0.4, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
};
