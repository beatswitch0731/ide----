
import { Entity, BossType, BossState } from '../../types';
import { AudioSystem } from '../../services/audioSystem';

// ==========================================
// ROTTING SHOGUN RENDERER (V10.0 Visual Fix & CD Logic)
// ==========================================
export const drawRottingShogun = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    ctx.save();
    const scale = 2.6;
    ctx.scale(scale, scale);

    const mods = entity.modifiers as any;
    const isPhase2 = entity.isPhase2 || false;

    // Hover logic
    const hoverBase = (mods.animState === 'SUMMON') ? -10 : 0;
    const hover = hoverBase + Math.sin(time * 0.003) * 5;
    ctx.translate(0, hover - 20);

    const facing = entity.facing || 1;
    ctx.scale(facing, 1);

    // PALETTE
    const C = {
        goldLight: '#fcd34d',
        goldDark: '#92400e',
        armorHigh: '#334155',
        armorLow: '#020617',
        mail: '#171717',
        soulCore: isPhase2 ? '#dc2626' : '#7c3aed',
        soulGlow: isPhase2 ? 'rgba(239, 68, 68, 0.5)' : 'rgba(124, 58, 237, 0.5)',
        counterBlue: '#0ea5e9', // Brighter Blue
        counterDark: '#1e3a8a',
        runes: '#22d3ee'
    };

    // --- HELPER ---
    const drawPlate = (w: number, h: number) => {
        const grad = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
        grad.addColorStop(0, C.armorLow); grad.addColorStop(0.2, C.armorHigh);
        grad.addColorStop(0.5, C.armorLow); grad.addColorStop(1, '#000');
        ctx.fillStyle = grad; ctx.strokeStyle = '#475569'; ctx.lineWidth = 1;
        ctx.fill(); ctx.stroke();
        ctx.save(); ctx.clip();
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(w / 2 - 2, -h, 2, h * 2);
        ctx.restore();
    };

    // --- COUNTER AURA (SKILL 3 - VISIBILITY FIX) ---
    if (mods.animState === 'BLOCK') {
        ctx.save();
        // 1. Base Shield (Rotating)
        ctx.rotate(time * 0.01);
        ctx.globalAlpha = 0.6; // Increased opacity
        ctx.strokeStyle = C.counterDark; ctx.lineWidth = 4; // Thicker lines
        ctx.beginPath(); ctx.arc(0, -15, 65, 0, Math.PI * 2); ctx.stroke();

        // 2. Rune Ring (Counter-rotating)
        ctx.save();
        ctx.rotate(time * -0.03); // Faster rotation
        ctx.strokeStyle = C.runes; ctx.lineWidth = 3; ctx.setLineDash([10, 15]);
        ctx.beginPath(); ctx.arc(0, -15, 55, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();

        // 3. Hexagonal Core (Fill)
        const pulse = 1 + Math.sin(time * 0.05) * 0.05;
        ctx.scale(pulse, pulse);
        ctx.fillStyle = 'rgba(6, 182, 212, 0.25)'; // More visible fill
        ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 3;
        ctx.shadowColor = '#22d3ee'; ctx.shadowBlur = 15;

        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const a = i * Math.PI / 3;
            const r = 45;
            const x = Math.cos(a) * r;
            const y = Math.sin(a) * r - 15;
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        // 4. GHOST EYE (On Top, Large)
        // Reset rotation for Eye so it stares fixedly
        ctx.restore(); // Pop back to non-rotated state
        ctx.save();
        ctx.translate(0, hover - 20); // Re-apply base hover to lock eye position relative to body
        // Actually, we are already inside that transform.
        // Just translate to chest center.
        ctx.translate(0, -15);

        ctx.shadowBlur = 20; ctx.shadowColor = C.counterBlue;

        // Sclera
        ctx.fillStyle = '#cffafe';
        ctx.beginPath();
        ctx.ellipse(0, 0, 18, 12, 0, 0, Math.PI * 2); // Dilation
        ctx.fill();

        // Pupil (Slit)
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.ellipse(0, 0, 4, 10, 0, 0, Math.PI * 2); ctx.fill();

        // Iris Glow
        ctx.strokeStyle = C.counterBlue; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(0, 0, 8, 12, 0, 0, Math.PI * 2); ctx.stroke();

        ctx.restore();
    }

    // --- 1. SHADOW & UNDERSUIT ---
    ctx.save(); ctx.scale(1, 0.3); ctx.translate(0, 250 - hover * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill(); ctx.restore();

    ctx.fillStyle = C.mail;
    ctx.beginPath(); ctx.moveTo(-10, -30); ctx.lineTo(10, -30); ctx.lineTo(6, 10); ctx.lineTo(-6, 10); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.05)'; for (let i = 0; i < 5; i++) ctx.fillRect(-8, -25 + i * 6, 16, 1);

    // --- 3. HAKAMA ---
    const wideStance = (mods.animState === 'BLOCK' || mods.animState === 'CAST');
    const drawLeg = (side: 1 | -1) => {
        ctx.save();
        ctx.translate(side * (wideStance ? 12 : 10), 5);
        const cGrad = ctx.createLinearGradient(0, -20, 0, 40);
        cGrad.addColorStop(0, '#1e293b'); cGrad.addColorStop(1, '#020617');
        ctx.fillStyle = cGrad;
        ctx.beginPath(); ctx.moveTo(-side * 5, -10); ctx.lineTo(side * 8, -5); ctx.lineTo(side * 12, 35); ctx.lineTo(-side * 8, 30); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(side * 2, 32); ctx.lineTo(-side * 2, 32); ctx.fill();
        ctx.translate(0, 25); ctx.rotate(side * -0.1);
        ctx.beginPath(); ctx.rect(-4, 0, 8, 12); drawPlate(8, 12);
        ctx.restore();
    };
    drawLeg(-1); drawLeg(1);

    // --- 4. DO (Torso) ---
    ctx.save();
    if (mods.animState === 'CAST') ctx.rotate(facing * 0.2);
    if (mods.animState === 'BLOCK') ctx.rotate(facing * -0.1);

    ctx.translate(0, -15);
    ctx.beginPath(); ctx.moveTo(-16, -20); ctx.bezierCurveTo(-10, -15, 10, -15, 16, -20); ctx.lineTo(12, 20); ctx.bezierCurveTo(5, 25, -5, 25, -12, 20); ctx.closePath();
    drawPlate(32, 40);
    ctx.strokeStyle = C.goldDark; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-14, -10); ctx.quadraticCurveTo(0, -5, 14, -10); ctx.stroke();

    // Soul Core
    ctx.translate(0, -5);
    const coreColor = (mods.animState === 'BLOCK') ? C.runes : C.soulCore;
    ctx.shadowColor = coreColor;
    ctx.shadowBlur = (mods.animState === 'SUMMON' || mods.animState === 'BLOCK') ? 25 : 10;
    ctx.fillStyle = coreColor; ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-1.5, -1.5, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // --- 5. KUSAZURI ---
    for (let i = -2; i <= 2; i++) {
        ctx.save();
        ctx.translate(i * 7, 5); ctx.rotate(Math.sin(time * 0.005 + i) * 0.05);
        ctx.beginPath(); ctx.rect(-3.5, 0, 7, 22); drawPlate(7, 22);
        ctx.fillStyle = C.goldLight; ctx.fillRect(-2, 16, 4, 1); ctx.fillRect(-2, 19, 4, 1);
        ctx.restore();
    }

    // --- 6. HEAD ---
    ctx.save();
    let headRot = 0;
    if (mods.animState === 'CAST') headRot = facing * 0.3;
    if (mods.animState === 'BLOCK') headRot = facing * 0.2;
    ctx.rotate(headRot);
    ctx.translate(0, -42 + hover * 0.2);
    ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(12, 0); ctx.lineTo(15, 10); ctx.lineTo(-15, 10); ctx.fill();
    ctx.fillStyle = C.goldDark; ctx.fillRect(-12, 3, 24, 1); ctx.fillRect(-13, 7, 26, 1);
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.moveTo(-7, 5); ctx.lineTo(7, 5); ctx.lineTo(5, 14); ctx.lineTo(-5, 14); ctx.fill();
    ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.arc(0, -3, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.moveTo(-3, -2); ctx.lineTo(-7, -4); ctx.lineTo(-5, 0); ctx.fill();
    ctx.beginPath(); ctx.moveTo(3, -2); ctx.lineTo(7, -4); ctx.lineTo(5, 0); ctx.fill();

    // Eyes
    const isSummoning = mods.activeSkill === 'SOUL_VORTEX' && mods.animState === 'SUMMON';
    let eyeColor = C.soulCore;
    if ((mods.skillTimer > 0 && mods.activeSkill === 'VOID_SLASH') || isSummoning) eyeColor = '#ef4444';
    if (mods.animState === 'BLOCK') eyeColor = '#22d3ee';

    ctx.fillStyle = eyeColor; ctx.shadowColor = eyeColor; ctx.shadowBlur = isSummoning ? 15 : 5;
    ctx.beginPath(); ctx.arc(-4, -2, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(4, -2, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(0, -8, 10, Math.PI, 0); ctx.fill();
    ctx.fillStyle = C.goldLight; ctx.beginPath(); ctx.arc(0, -12, 6, 0, Math.PI, true); ctx.lineTo(0, -20); ctx.fill();
    ctx.restore();

    // --- 7. ARMS ---
    const drawArmComplex = (x: number, scaleX: number, hasWeapon: boolean) => {
        ctx.save();
        ctx.translate(x, -28 + hover * 0.5);
        ctx.scale(scaleX, 1);

        ctx.save(); ctx.rotate(0.1);
        ctx.beginPath(); ctx.moveTo(-2, -5); ctx.lineTo(18, -2); ctx.lineTo(15, 25); ctx.lineTo(-5, 20); ctx.closePath();
        const grad = ctx.createLinearGradient(0, 0, 20, 20);
        grad.addColorStop(0, C.armorHigh); grad.addColorStop(1, C.armorLow);
        ctx.fillStyle = grad; ctx.fill(); ctx.strokeStyle = C.goldDark; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = C.goldLight; ctx.beginPath(); ctx.arc(8, 10, 4, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        let armRot = 0.1;
        let weaponAngle = 0.3;

        if (hasWeapon) {
            if (mods.animState === 'CAST') {
                armRot = -0.6; weaponAngle = 2.0;
            } else if (mods.animState === 'SLASH') {
                armRot = 1.5; weaponAngle = -0.5;
            } else if (mods.animState === 'SUMMON') {
                armRot = 2.5; weaponAngle = -0.2;
            } else if (mods.animState === 'BLOCK') {
                armRot = 0.5; weaponAngle = 1.5;
            }
        } else {
            if (mods.animState === 'SUMMON') armRot = 2.5;
            if (mods.animState === 'BLOCK') armRot = 0.5;
        }

        ctx.rotate(armRot); ctx.translate(10, 15);
        ctx.fillStyle = '#1e293b'; ctx.fillRect(-3, 0, 6, 15);
        ctx.fillStyle = C.goldDark; ctx.fillRect(-3, 5, 6, 1); ctx.fillRect(-3, 10, 6, 1);
        ctx.translate(0, 15);
        ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();

        if (hasWeapon) {
            ctx.rotate(Math.PI / 2 + weaponAngle);
            ctx.fillStyle = '#7f1d1d'; ctx.fillRect(-2, 0, 4, 15);
            ctx.fillStyle = C.goldLight; ctx.fillRect(-6, -2, 12, 2);
            ctx.fillStyle = '#f1f5f9'; ctx.beginPath(); ctx.moveTo(-1.5, -2); ctx.lineTo(-2, -70); ctx.lineTo(0, -75); ctx.lineTo(2, -70); ctx.lineTo(1.5, -2); ctx.fill();
            ctx.fillStyle = '#cbd5e1'; ctx.beginPath(); ctx.moveTo(-1.5, -2); ctx.lineTo(-1.5, -70); ctx.lineTo(0, -70); ctx.lineTo(0, -2); ctx.fill();

            if (mods.animState === 'SUMMON') {
                ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.globalCompositeOperation = 'lighter'; ctx.stroke();
            } else if (mods.animState === 'BLOCK') {
                ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 4; ctx.globalCompositeOperation = 'lighter'; ctx.stroke();
            } else {
                ctx.strokeStyle = C.soulGlow; ctx.lineWidth = 2; ctx.globalCompositeOperation = 'lighter'; ctx.stroke();
            }
        }
        ctx.restore();
    };

    drawArmComplex(-18, -1, false);
    drawArmComplex(18, 1, true);

    ctx.restore();
};

export const updateRottingShogun = (
    boss: Entity, player: Entity, projectiles: Entity[], particles: Entity[],
    audioManager: AudioSystem, addFloatingText: any, triggerShake: any, isPhase2: boolean,
    roll: number,
    timeScale: number = 1.0
) => {
    if (timeScale <= 0) return;
    const mods = boss.modifiers as any;
    const speedMult = isPhase2 ? 1.5 : 1.2;

    // --- HP MONITOR FOR COUNTER ---
    if (!mods.prevHp) mods.prevHp = boss.hp;
    const damageTaken = mods.prevHp - boss.hp;
    mods.prevHp = boss.hp;

    // --- SKILL 3: WRAITH COUNTER ROGIC ---
    if (mods.activeSkill === 'BLOCK') {
        mods.animState = 'BLOCK';
        mods.skillTimer += 16 * timeScale;

        // IF DAMAGED -> TRIGGER STIFFNESS PHASE
        if (damageTaken > 0 && !mods.hasCountered) {
            mods.hasCountered = true;
            addFloatingText("太嫩了!", boss.pos.x, boss.pos.y - 120, '#3b82f6', 2.0);
            audioManager.playDash();

            // Teleport Behind
            const angle = Math.atan2(player.pos.y - boss.pos.y, player.pos.x - boss.pos.x);
            const behindX = player.pos.x + Math.cos(angle) * 100;
            const behindY = player.pos.y + Math.sin(angle) * 100;
            boss.pos.x = behindX;
            boss.pos.y = behindY;
            boss.facing = Math.cos(angle + Math.PI) > 0 ? 1 : -1;

            // TRANSFER TO STIFFNESS STATE
            mods.activeSkill = 'COUNTER_STIFFNESS';
            mods.skillTimer = 0;
            return;
        }

        if (mods.skillTimer > 2000) {
            mods.activeSkill = null;
            boss.specialAttackTimer = 2000;
            mods.animState = 'IDLE';
            mods.hasCountered = false;
        }
        return;
    }
    // NEW: Counter Stiffness State (1.0s Delay)
    else if (mods.activeSkill === 'COUNTER_STIFFNESS') {
        mods.skillTimer += 16 * timeScale;
        mods.animState = 'CAST';

        if (mods.skillTimer > 1000) {
            mods.animState = 'SLASH';
            triggerShake(30, 10);
            projectiles.push({
                id: `counter_slice_${Date.now()}`, type: 'projectile', owner: 'enemy',
                projectileType: 'SHOGUN_SLASH',
                pos: { x: boss.pos.x, y: boss.pos.y },
                velocity: { x: 0, y: 0 },
                radius: 120, color: '#3b82f6', hp: 999, maxHp: 1,
                damage: 50, duration: 20, maxDuration: 20
            } as any);

            // CORRECT RESET
            mods.activeSkill = null;
            boss.specialAttackTimer = 10000; // FIXED CD (10s)
            mods.hasCountered = false;
        }
        return;
    }

    if (mods.activeSkill) {
        mods.skillTimer = (mods.skillTimer || 0) + (16 * timeScale);

        // --- SKILL 1: VOID SLASH ---
        if (mods.activeSkill === 'VOID_SLASH') {
            const windup = 1000;
            const dashDur = 150;
            const recovery = 500;

            if (mods.skillTimer < windup) {
                mods.animState = 'CAST';
                const dx = player.pos.x - boss.pos.x;
                const dy = player.pos.y - boss.pos.y;
                boss.facing = dx > 0 ? 1 : -1;

                if (mods.skillTimer > 200 && Math.random() > 0.5) {
                    particles.push({
                        id: `warn_${Math.random()}`, type: 'particle',
                        pos: { x: boss.pos.x + Math.random() * 20 - 10, y: boss.pos.y + Math.random() * 20 - 10 },
                        velocity: { x: dx * 0.05, y: dy * 0.05 },
                        radius: 2, color: '#ef4444', alpha: 0.5, duration: 10
                    } as any);
                }
            } else if (mods.skillTimer < windup + dashDur) {
                if (!mods.hasDashed) {
                    mods.hasDashed = true;
                    mods.animState = 'DASH';
                    audioManager.playDash();
                    const angle = Math.atan2(player.pos.y - boss.pos.y, player.pos.x - boss.pos.x);
                    const dashDist = 350 * speedMult;
                    boss.pos.x += Math.cos(angle) * dashDist;
                    boss.pos.y += Math.sin(angle) * dashDist;
                }
            } else if (mods.skillTimer < windup + dashDur + recovery) {
                const slashTime = windup + dashDur + 1000;

                if (mods.skillTimer < slashTime) {
                    mods.animState = 'IDLE';
                } else {
                    mods.animState = 'SLASH';
                    if (!mods.hasSlashed) {
                        mods.hasSlashed = true;
                        triggerShake(20, 15);
                        projectiles.push({
                            id: `void_slice_${Date.now()}`, type: 'projectile', owner: 'enemy',
                            projectileType: 'SHOGUN_SLASH',
                            pos: { x: boss.pos.x, y: boss.pos.y },
                            velocity: { x: 0, y: 0 },
                            radius: 120, color: '#a855f7', hp: 999, maxHp: 1,
                            damage: 40, duration: 20, maxDuration: 20
                        } as any);
                    }
                }
            } else {
                mods.activeSkill = null;
                boss.specialAttackTimer = (isPhase2 ? 4000 : 5000); // FIXED CD
                mods.animState = 'IDLE';
                mods.hasSlashed = false;
            }
        }
        // --- SKILL 2: SOUL VORTEX ---
        else if (mods.activeSkill === 'SOUL_VORTEX') {
            const chargeTime = 1000;
            if (mods.skillTimer < chargeTime) {
                mods.animState = 'SUMMON';
                if (Math.random() > 0.3) {
                    particles.push({
                        id: `gather_${Math.random()}`, type: 'particle',
                        pos: { x: boss.pos.x + (Math.random() - 0.5) * 100, y: boss.pos.y + (Math.random() - 0.5) * 100 },
                        velocity: { x: 0, y: -2 },
                        radius: 2, color: '#d946ef', alpha: 1, duration: 20
                    } as any);
                }
            }
            else if (!mods.hasSpawnedVortex) {
                mods.hasSpawnedVortex = true;
                mods.animState = 'SLASH';
                addFloatingText("去！", boss.pos.x, boss.pos.y - 120, '#d946ef', 2.0);
                audioManager.playShoot();

                const count = 8;
                for (let i = 0; i < count; i++) {
                    const angle = (Math.PI * 2 / count) * i;
                    const spawnDist = 40;
                    projectiles.push({
                        id: `soul_${Math.random()}`, type: 'projectile', owner: 'enemy',
                        projectileType: 'GHOST_SPIRIT',
                        pos: { x: boss.pos.x + Math.cos(angle) * spawnDist, y: boss.pos.y + Math.sin(angle) * spawnDist },
                        velocity: { x: Math.cos(angle) * 3, y: Math.sin(angle) * 3 },
                        radius: 12, color: '#d946ef', hp: 999, maxHp: 999, damage: 15,
                        duration: 180, maxDuration: 180,
                        isPhase2: isPhase2
                    } as any);
                }
            }
            else if (mods.skillTimer > chargeTime + 500) {
                mods.activeSkill = null;
                boss.specialAttackTimer = 5000; // FIXED CD (High CD)
                mods.animState = 'IDLE';
                mods.hasSpawnedVortex = false;
            }
        }
        return;
    }

    const dist = Math.hypot(player.pos.x - boss.pos.x, player.pos.y - boss.pos.y);
    if (dist > 150) {
        const angle = Math.atan2(player.pos.y - boss.pos.y, player.pos.x - boss.pos.x);
        boss.pos.x += Math.cos(angle) * 1.5 * speedMult * timeScale;
        boss.pos.y += Math.sin(angle) * 1.5 * speedMult * timeScale;
        boss.facing = Math.cos(angle) > 0 ? 1 : -1;
    }

    mods.skillTimer = 0;
    mods.hasDashed = false;
    mods.hasSlashed = false;
    mods.lastSpawn = -1;
    mods.hasCountered = false;

    if (boss.specialAttackTimer !== undefined && boss.specialAttackTimer <= 0) {
        const r = Math.random();
        if (r < 0.4) {
            mods.activeSkill = 'VOID_SLASH';
            addFloatingText("居合·虚空破!", boss.pos.x, boss.pos.y - 80, '#a855f7', 2.0);
        } else if (r < 0.8) {
            mods.activeSkill = 'SOUL_VORTEX';
            addFloatingText("百鬼夜行!", boss.pos.x, boss.pos.y - 80, '#d946ef', 2.0);
        } else {
            mods.activeSkill = 'BLOCK';
            addFloatingText("怨灵·见切!", boss.pos.x, boss.pos.y - 80, '#3b82f6', 2.0);
        }
        boss.specialAttackTimer = 99999;
    } else {
        boss.specialAttackTimer -= (16 * timeScale);
    }
};

export const drawShogunSlash = (ctx: CanvasRenderingContext2D, p: Entity) => {
    const progress = 1 - (p.duration || 20) / (p.maxDuration || 20);
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    ctx.globalCompositeOperation = 'lighter';
    const color = (p as any).color || '#a855f7';
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 15 * (1 - progress);
    ctx.beginPath();
    ctx.moveTo(-200, 0); ctx.lineTo(200, 0); ctx.stroke();

    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 150 * progress);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(0, 0, 150 * progress, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
};

export const drawGhostSpirit = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    const facing = p.velocity.x > 0 ? 1 : -1;
    ctx.scale(facing, 1);

    for (let i = 0; i < 3; i++) {
        const lag = (i + 1) * 5;
        const radius = 12 - i * 3;
        ctx.beginPath();
        ctx.arc(-lag * 2, Math.sin(Date.now() * 0.01 + i) * 5, radius, 0, Math.PI * 2);
        ctx.fillStyle = (p as any).isPhase2 ? `rgba(239, 68, 68, ${0.4 - i * 0.1})` : `rgba(139, 92, 246, ${0.4 - i * 0.1})`;
        ctx.fill();
    }

    ctx.fillStyle = '#f3f4f6';
    ctx.beginPath(); ctx.arc(0, -5, 10, 0, Math.PI * 2); ctx.rect(-6, 2, 12, 8); ctx.fill();

    ctx.fillStyle = '#1f2937';
    ctx.beginPath(); ctx.ellipse(-4, -4, 3, 4, Math.PI / 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(4, -4, 3, 4, -Math.PI / 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = (p as any).isPhase2 ? '#ef4444' : '#a855f7';
    ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.arc(-4, -4, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(4, -4, 1.5, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
};
