
import { Entity, BossType, BossState } from '../../types';
import { AudioSystem } from '../../services/audioSystem';

// ==========================================
// V3.7 DEVIL BOY RENDERER (LOGIC & POLISH)
// ==========================================
export const drawDevilBoy = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    // V3.7 Improvements:
    // 1. Weapon Hide Logic (Hellfire Rain)
    // 2. Delicate Trident Model
    // 3. Dynamic Arm Animation

    ctx.save();
    const scale = 3.8;
    ctx.scale(scale, scale);

    const mods = entity.modifiers as any;
    const isPhase2 = entity.isPhase2;
    const hover = Math.sin(time * 0.005) * (isPhase2 ? 10 : 4);
    ctx.translate(0, hover - 25);

    const facing = entity.facing || 1;
    ctx.scale(facing, 1);

    const C = {
        skinDark: '#7f0000',
        skinBase: '#b91c1c',
        skinHigh: '#ef4444',
        bone: '#f5f5f4', // Stone/Bone White
        horn: '#1a1a1a',
        eye: '#facc15',
        wingMembrane: 'rgba(60, 0, 0, 0.9)',
        wingBone: '#7f1d1d'
    };

    // --- SHADOW ---
    drawShadow(ctx, hover);

    // --- WING (BACK) ---
    drawWing(ctx, time, -1, C);

    // --- BODY ---
    // Legs
    drawLeg(ctx, 5, 8, C, 0.1);
    drawLeg(ctx, -5, 8, C, -0.1);

    // Torso
    ctx.save();
    const torsoGrad = ctx.createRadialGradient(-5, -10, 2, 0, 0, 25);
    torsoGrad.addColorStop(0, C.skinHigh);
    torsoGrad.addColorStop(0.5, C.skinBase);
    torsoGrad.addColorStop(1, C.skinDark);
    ctx.fillStyle = torsoGrad;
    ctx.beginPath();
    ctx.moveTo(-13, -18); ctx.lineTo(13, -18);
    ctx.bezierCurveTo(15, -10, 9, 5, 5, 8); ctx.lineTo(-5, 8);
    ctx.bezierCurveTo(-9, 5, -15, -10, -13, -18);
    ctx.closePath();
    ctx.fill();
    // Muscle
    ctx.strokeStyle = 'rgba(0,0,0,0.2)'; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -16); ctx.lineTo(0, 5);
    ctx.moveTo(-13, -12); ctx.quadraticCurveTo(-6, -6, 0, -10);
    ctx.moveTo(13, -12); ctx.quadraticCurveTo(6, -6, 0, -10);
    ctx.stroke();
    ctx.restore();

    // Head
    ctx.save();
    ctx.translate(0, -26);
    const headGrad = ctx.createRadialGradient(-4, -4, 2, 0, 0, 15);
    headGrad.addColorStop(0, C.skinHigh);
    headGrad.addColorStop(1, C.skinDark);
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.moveTo(-8, -10); ctx.lineTo(8, -10);
    ctx.lineTo(6, 4); ctx.lineTo(0, 7); ctx.lineTo(-6, 4);
    ctx.closePath();
    ctx.fill();
    // Horns
    ctx.fillStyle = C.horn;
    ctx.beginPath(); ctx.moveTo(-6, -8); ctx.bezierCurveTo(-15, -14, -18, 0, -12, 2); ctx.lineTo(-10, -2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(6, -8); ctx.bezierCurveTo(15, -14, 18, 0, 12, 2); ctx.lineTo(10, -2); ctx.fill();
    // Eyes
    ctx.fillStyle = C.eye; ctx.shadowBlur = 8; ctx.shadowColor = '#fbbf24';
    ctx.fillRect(-5, -4, 3, 2); ctx.fillRect(2, -4, 3, 2); ctx.shadowBlur = 0;
    ctx.restore();

    // 4. ARMS
    // Left Arm
    drawArm(ctx, -14, -16, C, 0.4, false, 0);

    // 5. WEAPON ARM (Right)
    // Animation Logic
    let armRot = -0.5 + Math.sin(time * 0.005) * 0.1;
    let weaponVisible = true;
    let weaponOffsetY = 0;

    if (mods.activeSkill === 'HELLFIRE_RAIN') {
        // Throw Logic
        const t = mods.skillTimer || 0;
        if (t < 300) {
            // Windup/Throw up
            armRot = -1.5; // Point Up
            // Weapon flies up? 
            // Better: User said "Flies to sky".
            // We can draw weapon detached if we want, or just hide it after T.
            weaponVisible = true;
        } else if (t < 500) {
            // Flying away (Rapid ascent)
            weaponVisible = true;
            weaponOffsetY = -(t - 300) * 2; // Fly UP
            armRot = -0.5; // Arm returns
        } else {
            // Raining phase
            weaponVisible = false;
        }
    } else if (mods.activeSkill === 'INFERNO_SURGE') {
        armRot = 0.5; // Forward point charge
    } else if (mods.activeSkill === 'VOID_SHRIEK') {
        armRot = -2.0; // Raise high
    }

    ctx.save();
    // Draw Arm
    drawArm(ctx, 14, -16, C, armRot, weaponVisible, weaponOffsetY);
    ctx.restore();

    // --- WING (FRONT) ---
    drawWing(ctx, time, 1, C);

    ctx.restore();
};

const drawArm = (ctx: CanvasRenderingContext2D, x: number, y: number, C: any, rot: number, hasWeapon: boolean, weaponYOffset: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);

    // Shoulder
    ctx.fillStyle = C.skinBase;
    ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();

    // Arm
    const grad = ctx.createRadialGradient(0, 6, 2, 0, 6, 8);
    grad.addColorStop(0, C.skinHigh);
    grad.addColorStop(1, C.skinDark);
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.moveTo(-3, 0);
    ctx.quadraticCurveTo(-5, 8, -2, 14);
    ctx.lineTo(2, 14);
    ctx.quadraticCurveTo(5, 8, 3, 0);
    ctx.fill();

    // Hand
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath(); ctx.arc(0, 15, 3.5, 0, Math.PI * 2); ctx.fill();

    if (hasWeapon) {
        ctx.save();
        ctx.translate(0, 15 + weaponYOffset);
        // Weapon Angle: If flying up (offset < 0), point straight? 
        // Otherwise hold at angle
        if (weaponYOffset < -5) ctx.rotate(Math.PI); // Point Up
        else ctx.rotate(-Math.PI / 2 - 0.2);

        drawBoneTrident(ctx);
        ctx.restore();
    }

    ctx.restore();
};

const drawBoneTrident = (ctx: CanvasRenderingContext2D) => {
    // V3.7 Delicate Model
    // Smaller, sharper
    ctx.scale(0.8, 0.8); // Make it petite
    ctx.translate(0, -10);

    // Handle (Dark Iron)
    ctx.fillStyle = '#262626';
    ctx.fillRect(-1.5, -8, 3, 35); // Thinner handle

    // Head (Bone White)
    ctx.fillStyle = '#f5f5f4'; // Stone White
    // Base Gem
    ctx.save();
    ctx.fillStyle = '#ef4444'; // Red Gem
    ctx.beginPath(); ctx.arc(0, -10, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Prongs (Delicate Curves)
    ctx.strokeStyle = '#f5f5f4';
    ctx.lineWidth = 2; // Thinner
    ctx.lineCap = 'round';

    ctx.beginPath();
    // Center
    ctx.moveTo(0, -13); ctx.lineTo(0, -40);
    // Sides (Elegant S-Curve)
    ctx.moveTo(-3, -10); ctx.bezierCurveTo(-15, -15, -15, -25, -10, -35);
    ctx.moveTo(3, -10); ctx.bezierCurveTo(15, -15, 15, -25, 10, -35);
    ctx.stroke();

    // Tips (Diamond Sharp)
    ctx.fillStyle = '#fff';
    const drawTip = (tx: number, ty: number) => {
        ctx.beginPath(); ctx.moveTo(tx, ty);
        ctx.lineTo(tx - 2, ty + 4); ctx.lineTo(tx, ty + 8); ctx.lineTo(tx + 2, ty + 4);
        ctx.fill();
    }
    drawTip(0, -44);
    drawTip(-10, -38);
    drawTip(10, -38);
};

// ... (drawLeg, drawWing, drawShadow, drawTridentProjectile, drawShriekWave same as V3.6) ...
// Re-including them for completeness or imports assume they exist. 
// I will output the FULL file content to be safe.

const drawLeg = (ctx: CanvasRenderingContext2D, x: number, y: number, C: any, rot: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    const grad = ctx.createRadialGradient(0, 0, 2, 0, 5, 12);
    grad.addColorStop(0, C.skinHigh);
    grad.addColorStop(1, C.skinDark);
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.moveTo(-4, -2); ctx.quadraticCurveTo(-8, 5, -2, 10); ctx.lineTo(2, 10); ctx.quadraticCurveTo(6, 5, 4, -2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-2, 8); ctx.quadraticCurveTo(-4, 15, -6, 20); ctx.lineTo(4, 20); ctx.lineTo(2, 8); ctx.fill();
    ctx.fillStyle = '#1a1a1a'; ctx.beginPath(); ctx.moveTo(-6, 20); ctx.lineTo(4, 20); ctx.lineTo(2, 16); ctx.lineTo(-4, 16); ctx.fill();
    ctx.restore();
};

const drawWing = (ctx: CanvasRenderingContext2D, time: number, dir: number, C: any) => {
    ctx.save();
    const flap = Math.sin(time * 0.008);
    ctx.translate(dir * 10, -22);
    ctx.rotate(flap * 0.5 * dir);
    ctx.scale(dir, 1);
    ctx.strokeStyle = C.wingBone; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(20, -40, 60, -20);
    ctx.fillStyle = C.wingMembrane;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(20, -40, 60, -20); ctx.lineTo(50, 40); ctx.quadraticCurveTo(35, 20, 20, 30); ctx.quadraticCurveTo(10, 10, 0, 15); ctx.closePath(); ctx.fill();
    ctx.stroke(); ctx.beginPath(); ctx.moveTo(60, -20); ctx.lineTo(50, 40); ctx.stroke(); ctx.moveTo(60, -20); ctx.lineTo(20, 30); ctx.stroke();
    ctx.restore();
};

const drawShadow = (ctx: CanvasRenderingContext2D, hover: number) => {
    ctx.save(); ctx.scale(1, 0.5); ctx.translate(0, 80);
    const shadowR = 14 + (hover * 0.2);
    const shadowGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, shadowR);
    shadowGrad.addColorStop(0, 'rgba(0,0,0,0.5)'); shadowGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = shadowGrad; ctx.beginPath(); ctx.arc(0, 0, shadowR, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
};

export const drawTridentProjectile = (ctx: CanvasRenderingContext2D, p: Entity) => {
    const maxDur = p.maxDuration || 120;
    const curDur = p.duration || 120;
    const progress = 1 - (curDur / maxDur);
    const startH = 800;
    const currentH = startH * (1 - (progress * progress));

    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    ctx.scale(1, 0.5);
    ctx.fillStyle = `rgba(220, 38, 38, ${0.2 + progress * 0.8})`;
    ctx.beginPath(); ctx.arc(0, 0, 30 * progress, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    if (currentH < 15) {
        ctx.save(); ctx.translate(p.pos.x, p.pos.y); ctx.scale(1, 0.5);
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `rgba(255, 255, 150, ${curDur / 20})`;
        ctx.beginPath(); ctx.arc(0, 0, 60, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        return;
    }

    ctx.save();
    ctx.translate(p.pos.x, p.pos.y - currentH);
    ctx.rotate(Math.PI);

    // Render using shared function? Or manual for projectile specific? 
    // Manual to keep visuals consistent with update
    ctx.scale(0.8, 0.8);

    // Handle
    ctx.fillStyle = '#262626'; ctx.fillRect(-1.5, 0, 3, 80);
    // Head logic from delicate model
    ctx.translate(0, 0);
    ctx.fillStyle = '#f5f5f4';
    ctx.beginPath(); ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fill(); // Gem

    ctx.strokeStyle = '#f5f5f4'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(0, -30);
    ctx.moveTo(-3, 0); ctx.bezierCurveTo(-15, -5, -15, -15, -10, -25);
    ctx.moveTo(3, 0); ctx.bezierCurveTo(15, -5, 15, -15, 10, -25);
    ctx.stroke();

    // Trail
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(255, 100, 50, 0.3)';
    ctx.fillRect(-4, -100, 8, 100);

    ctx.restore();
};

export const drawShriekWave = (ctx: CanvasRenderingContext2D, p: Entity) => {
    const maxDur = p.maxDuration || 40;
    const curDur = p.duration || 40;
    const progress = 1 - (curDur / maxDur);
    const radius = p.radius + (progress * 300);

    ctx.save(); ctx.translate(p.pos.x, p.pos.y); ctx.scale(1, 0.5);
    ctx.beginPath(); ctx.arc(5, 0, radius, 0, Math.PI * 2); ctx.lineWidth = 15; ctx.strokeStyle = `rgba(255, 0, 0, ${0.8 - progress})`; ctx.stroke();
    ctx.beginPath(); ctx.arc(-5, 0, radius, 0, Math.PI * 2); ctx.lineWidth = 15; ctx.strokeStyle = `rgba(0, 0, 255, ${0.8 - progress})`; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, radius * 0.95, 0, Math.PI * 2); ctx.lineWidth = 8; ctx.strokeStyle = `rgba(255, 255, 255, ${1 - progress})`; ctx.stroke();
    ctx.restore();
};

// ==========================================
// LOGIC (AI & SKILLS)
// ==========================================
export const updateDevilBoy = (
    boss: Entity, player: Entity, projectiles: Entity[], particles: Entity[],
    audioManager: AudioSystem, addFloatingText: any, triggerShake: any, isPhase2: boolean,
    roll: number,
    timeScale: number = 1.0
) => {
    if (timeScale <= 0) return;
    const mods = boss.modifiers as any;
    const speedMult = isPhase2 ? 1.6 : 1.3;

    if (mods.activeSkill) {
        mods.skillTimer = (mods.skillTimer || 0) + (16 * timeScale);

        // SKILL 1: INFERNO SURGE
        if (mods.activeSkill === 'INFERNO_SURGE') {
            const windup = 800;
            const dashDuration = 400;

            if (mods.skillTimer < windup) {
                const dx = player.pos.x - boss.pos.x;
                const dy = player.pos.y - boss.pos.y;
                mods.targetAngle = Math.atan2(dy, dx);
                boss.pos.x += (Math.random() - 0.5) * 6;
                boss.pos.y += (Math.random() - 0.5) * 6;
                boss.facing = dx > 0 ? 1 : -1;

                if (mods.skillTimer > windup - 100 && !mods.playedCharge) {
                    mods.playedCharge = true;
                    audioManager.playChargeReady();
                }
            } else if (mods.skillTimer < windup + dashDuration) {
                if (!mods.hasDashed) {
                    mods.hasDashed = true;
                    audioManager.playDash();
                    triggerShake(20, 15);
                }
                const dashSpeed = 16 * speedMult;
                boss.pos.x += Math.cos(mods.targetAngle) * dashSpeed * timeScale;
                boss.pos.y += Math.sin(mods.targetAngle) * dashSpeed * timeScale;

                if (mods.skillTimer % 8 < 16) {
                    particles.push({
                        id: `fire_trail_${Math.random()}`,
                        type: 'particle', particleType: 'EMBER',
                        pos: { x: boss.pos.x + (Math.random() - 0.5) * 40, y: boss.pos.y + (Math.random() - 0.5) * 20 },
                        velocity: { x: (Math.random() - 0.5) * 2, y: (Math.random() - 0.5) * 2 - 2 },
                        radius: 5 + Math.random() * 8,
                        color: Math.random() > 0.3 ? '#f97316' : '#fff',
                        hp: 0, maxHp: 0, duration: 30, alpha: 0.9
                    });
                }
            } else {
                mods.activeSkill = null;
                boss.specialAttackTimer = (isPhase2 ? 800 : 1500) + Math.random() * 800;
                mods.animState = 'IDLE';
            }
        }

        // SKILL 2: HELLFIRE RAIN
        else if (mods.activeSkill === 'HELLFIRE_RAIN') {
            const windupTime = 500; // Time for weapon to fly up
            const spawnInterval = 120; // 2.5x Density (was 300)
            const duration = 3000; // 3 Seconds
            const totalTridents = Math.floor(duration / spawnInterval); // ~25

            if (mods.skillTimer > windupTime) {
                const activeTime = mods.skillTimer - windupTime;
                const currentIndex = Math.floor(activeTime / spawnInterval);

                if (currentIndex > (mods.lastTridentIndex ?? -1) && currentIndex < totalTridents) {
                    mods.lastTridentIndex = currentIndex;
                    const angle = Math.random() * Math.PI * 2;
                    const dist = Math.random() * 250;
                    projectiles.push({
                        id: `trident_rain_${Math.random()}`,
                        type: 'projectile', owner: 'enemy',
                        projectileType: 'TRIDENT_RAIN',
                        pos: { x: player.pos.x + Math.cos(angle) * dist, y: player.pos.y + Math.sin(angle) * dist },
                        velocity: { x: 0, y: 0 },
                        radius: 40, color: '#facc15', hp: 999, maxHp: 999,
                        damage: 25, duration: 120, maxDuration: 120
                    });
                    audioManager.playShoot();
                }
            }

            // End condition
            if (mods.skillTimer > windupTime + duration + 1000) {
                mods.activeSkill = null;
                boss.specialAttackTimer = (isPhase2 ? 1500 : 2500) + Math.random() * 1000;
                mods.animState = 'IDLE';
            }
        }

        // SKILL 3: VOID SHRIEK
        else if (mods.activeSkill === 'VOID_SHRIEK') {
            const rippleCount = isPhase2 ? 4 : 2;
            const rippleInterval = 600;
            const currentRipple = Math.floor(mods.skillTimer / rippleInterval);
            if (currentRipple > (mods.lastRippleIndex ?? -1) && currentRipple < rippleCount) {
                mods.lastRippleIndex = currentRipple;
                triggerShake(40, 30);
                audioManager.playExplosion();

                const pushRadius = 500;
                const dist = Math.hypot(player.pos.x - boss.pos.x, player.pos.y - boss.pos.y);
                if (dist < pushRadius) {
                    const angle = Math.atan2(player.pos.y - boss.pos.y, player.pos.x - boss.pos.x);
                    const forceMult = (1 - dist / pushRadius);
                    const pushForce = forceMult * 40;
                    player.velocity.x += Math.cos(angle) * pushForce;
                    player.velocity.y += Math.sin(angle) * pushForce;
                    if (dist < 200) {
                        addFloatingText("STUNNED!", player.pos.x, player.pos.y - 50, '#ffffff', 1.0);
                    }
                }

                projectiles.push({
                    id: `void_shriek_${Date.now()}`,
                    type: 'projectile', owner: 'enemy',
                    projectileType: 'SHRIEK_WAVE',
                    pos: { ...boss.pos },
                    velocity: { x: 0, y: 0 },
                    radius: 50, color: '#ef4444',
                    hp: 999, maxHp: 999, damage: 15, duration: 40, maxDuration: 40
                });
            }
            if (currentRipple >= rippleCount && mods.skillTimer > rippleCount * rippleInterval + 500) {
                mods.activeSkill = null;
                boss.specialAttackTimer = (isPhase2 ? 2000 : 3500) + Math.random() * 1000;
                mods.animState = 'IDLE';
            }
        }
        return;
    }

    mods.skillTimer = 0;
    mods.playedCharge = false;
    mods.hasDashed = false;
    mods.lastTridentIndex = -1;
    mods.lastRippleIndex = -1;

    if (roll < 0.4) {
        mods.activeSkill = 'INFERNO_SURGE';
        mods.animState = 'SMASH';
        addFloatingText("烈焰冲锋!", boss.pos.x, boss.pos.y - 80, '#ef4444', 2.0);
    } else if (roll < 0.75) {
        mods.activeSkill = 'HELLFIRE_RAIN';
        mods.animState = 'CAST';
        addFloatingText("地狱戟雨!", boss.pos.x, boss.pos.y - 80, '#facc15', 2.0);
    } else {
        mods.activeSkill = 'VOID_SHRIEK';
        mods.animState = 'ROAR';
        addFloatingText("空之怒吼!", boss.pos.x, boss.pos.y - 80, '#ef4444', 2.5);
    }
};
