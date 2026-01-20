/**
 * Devil Boy Boss - Logic (AI & Skills)
 * 恶魔小子 Boss AI 与技能逻辑 - REFACTORED (State Machine)
 * 
 * Key Fixes:
 * 1. Infinite Skill Spam: Added individual cooldowns for all skills.
 * 2. State Machine: IDLE -> CHASE -> PRE_ATTACK -> ATTACK -> RECOVERY.
 * 3. Phase 2 Transition Logic simplified.
 */

import { Entity } from '@/types';
import { AudioSystem } from '@/services/audioSystem';
import { devilBoyAttacks } from './attacks';

// --- AI CONSTANTS ---
const SKILL_COOLDOWNS = {
    NORMAL_ATTACK: 1000,
    INFERNO_SURGE: 8000,   // Dash Attack
    HELLFIRE_RAIN: 12000,  // Global AOE
    VOID_SHRIEK: 10000,    // PBAOE
    ABYSSAL_DASH: 6000,    // Phase 2 Dash
    VOID_SIPHON: 20000     // Ultimate (Long CD)
};

const ACTION_WEIGHTS = {
    PHASE1: {
        INFERNO_SURGE: 40,
        HELLFIRE_RAIN: 30,
        VOID_SHRIEK: 30
    },
    PHASE2: {
        ABYSSAL_DASH: 30,
        VOID_SIPHON: 20,
        INFERNO_SURGE: 20,
        HELLFIRE_RAIN: 15,
        VOID_SHRIEK: 15
    }
};

export const updateDevilBoy = (
    boss: Entity,
    player: Entity,
    projectiles: Entity[],
    particles: Entity[],
    audioManager: AudioSystem,
    addFloatingText: any,
    triggerShake: any,
    isPhase2: boolean,
    roll: number,
    timeScale: number = 1.0
) => {
    if (timeScale <= 0) return;

    const mods = boss.modifiers as any;
    const speedBase = isPhase2 ? 1.8 : 1.4;
    const dt = 16 * timeScale;

    // --- INIT STATE ---
    if (!mods.aiState) mods.aiState = 'IDLE';
    if (!mods.stateTimer) mods.stateTimer = 0;
    if (!mods.cooldowns) {
        mods.cooldowns = {
            INFERNO_SURGE: 4000,
            HELLFIRE_RAIN: 8000,
            VOID_SHRIEK: 6000,
            ABYSSAL_DASH: 5000,
            VOID_SIPHON: 10000,
            NORMAL_ATTACK: 0
        };
    }
    if (!mods.gcdTimer) mods.gcdTimer = 0;
    if (!boss.velocity) boss.velocity = { x: 0, y: 0 };

    // Update timers
    mods.gcdTimer = Math.max(0, mods.gcdTimer - dt);
    Object.keys(mods.cooldowns).forEach(k => {
        mods.cooldowns[k] = Math.max(0, mods.cooldowns[k] - dt);
    });
    mods.stateTimer += dt;

    // --- PHASE TRANSITION CHECK ---
    if (isPhase2 && !mods.hasTransitioned) {
        mods.hasTransitioned = true;
        mods.aiState = 'TRANSITION';
        mods.stateTimer = 0;
        mods.animState = 'ROAR';

        boss.velocity.x = 0;
        boss.velocity.y = 0;

        audioManager.playExplosion();
        triggerShake(60, 40);
        addFloatingText("⚠️ 深渊觉醒 ⚠️", boss.pos.x, boss.pos.y - 120, '#a855f7', 4.0);

        for (let i = 0; i < 20; i++) {
            particles.push({
                id: `phase2_burst_${Date.now()}_${i}`, type: 'particle',
                pos: { x: boss.pos.x, y: boss.pos.y },
                velocity: { x: (Math.random() - 0.5) * 20, y: (Math.random() - 0.5) * 20 },
                radius: 10 + Math.random() * 20, color: '#a855f7', duration: 40
            } as any);
        }
        return;
    }

    const dist = Math.hypot(player.pos.x - boss.pos.x, player.pos.y - boss.pos.y);
    const angle = Math.atan2(player.pos.y - boss.pos.y, player.pos.x - boss.pos.x);

    // =====================================
    // STATE MACHINE
    // =====================================

    // --- TRANSITION ONLY ---
    if (mods.aiState === 'TRANSITION') {
        mods.animState = 'ROAR';
        if (mods.stateTimer > 3000) {
            mods.aiState = 'IDLE';
            mods.stateTimer = 0;
        }
    }

    // --- IDLE ---
    else if (mods.aiState === 'IDLE') {
        mods.animState = 'IDLE';
        // Passive Glitch in Phase 2
        if (isPhase2 && Math.random() < 0.1) {
            particles.push({
                id: `glitch_${Math.random()}`, type: 'particle',
                pos: { x: boss.pos.x + (Math.random() - 0.5) * 40, y: boss.pos.y + (Math.random() - 0.5) * 60 },
                velocity: { x: 0, y: 0 },
                radius: 4, color: '#ef4444', duration: 10,
            } as any);
        }

        boss.facing = Math.cos(angle) > 0 ? 1 : -1;
        boss.velocity.x *= 0.9;
        boss.velocity.y *= 0.9;

        if (mods.stateTimer > 500 + Math.random() * 1000) {
            // Decision Logic
            if (dist > 400) {
                mods.aiState = 'CHASE';
                mods.stateTimer = 0;
            } else if (mods.gcdTimer <= 0) {
                const skill = selectSkill(mods.cooldowns, dist, isPhase2);
                if (skill) {
                    mods.pendingSkill = skill;
                    mods.aiState = 'PRE_ATTACK';
                    mods.stateTimer = 0;
                }
            }
        }
    }

    // --- CHASE ---
    else if (mods.aiState === 'CHASE') {
        mods.animState = 'MOVE';
        boss.facing = Math.cos(angle) > 0 ? 1 : -1;

        const accel = 0.25 * timeScale;
        boss.velocity.x += Math.cos(angle) * accel * speedBase;
        boss.velocity.y += Math.sin(angle) * accel * speedBase;

        const maxS = speedBase * 4.5;
        const curS = Math.hypot(boss.velocity.x, boss.velocity.y);
        if (curS > maxS) {
            boss.velocity.x = (boss.velocity.x / curS) * maxS;
            boss.velocity.y = (boss.velocity.y / curS) * maxS;
        }

        // Stop chasing
        if (dist < 250 || mods.stateTimer > 3000) {
            mods.aiState = 'IDLE';
            mods.stateTimer = 0;
        }
    }

    // --- PRE_ATTACK ---
    else if (mods.aiState === 'PRE_ATTACK') {
        boss.velocity.x *= 0.8;
        boss.velocity.y *= 0.8;

        // Setup initial anim states
        const skill = mods.pendingSkill;
        if (skill === 'INFERNO_SURGE' || skill === 'ABYSSAL_DASH') {
            mods.animState = 'SMASH'; // Crouch/Ready
            boss.facing = Math.cos(angle) > 0 ? 1 : -1; // Face target for dash
            // Store dash angle NOW
            if (!mods.targetAngle) mods.targetAngle = angle;
        } else if (skill === 'HELLFIRE_RAIN' || skill === 'VOID_SIPHON') {
            mods.animState = 'CAST';
        } else if (skill === 'VOID_SHRIEK') {
            mods.animState = 'ROAR';
        }

        const windup = getWindup(skill);
        if (mods.stateTimer > windup) {
            mods.aiState = 'ATTACK';
            mods.stateTimer = 0;
            mods.hasExecuted = false;
            // Reset skill-specific flags
            mods.siphonTick = 0;
            mods.hasDashed = false;
            mods.lastTridentIndex = -1;
            mods.lastRippleIndex = -1;
        }
    }

    // --- ATTACK ---
    else if (mods.aiState === 'ATTACK') {
        const skill = mods.pendingSkill;

        // 1. INFERNO SURGE (Dash)
        if (skill === 'INFERNO_SURGE') {
            const duration = 600;
            if (!mods.hasExecuted) {
                mods.hasExecuted = true;
                audioManager.playDash();
                triggerShake(25, 20);
                addFloatingText("烈焰冲锋!", boss.pos.x, boss.pos.y - 80, '#ef4444', 2.0);
            }

            // Execute Dash
            const speed = 25 * speedBase;
            boss.velocity.x = Math.cos(mods.targetAngle) * speed;
            boss.velocity.y = Math.sin(mods.targetAngle) * speed;

            // Trail
            if (mods.stateTimer % 32 < 16) {
                projectiles.push({
                    id: `fire_trail_${Date.now()}_${Math.random()}`,
                    type: 'projectile', owner: 'enemy',
                    projectileType: 'FIRE_TRAIL',
                    pos: { x: boss.pos.x, y: boss.pos.y },
                    velocity: { x: 0, y: 0 },
                    facing: mods.targetAngle,
                    radius: 35, color: '#f97316', duration: 15, alpha: 0.5
                } as any);
            }

            if (mods.stateTimer > duration) endAttack(boss, skill, 1000, 1500);
        }

        // 2. HELLFIRE RAIN
        else if (skill === 'HELLFIRE_RAIN') {
            const spawnInterval = isPhase2 ? 150 : 250;
            const duration = 2500;

            if (!mods.hasExecuted) {
                mods.hasExecuted = true;
                addFloatingText("地狱戟雨!", boss.pos.x, boss.pos.y - 80, '#facc15', 2.0);
            }

            const currentIdx = Math.floor(mods.stateTimer / spawnInterval);
            if (currentIdx > (mods.lastTridentIndex ?? -1)) {
                mods.lastTridentIndex = currentIdx;
                audioManager.playShoot();
                const a = Math.random() * Math.PI * 2;
                const d = Math.random() * 200; // Near player
                // Fall from sky logic in projectile
                projectiles.push({
                    id: `trident_rain_${Date.now()}`,
                    type: 'projectile', owner: 'enemy',
                    projectileType: 'TRIDENT',
                    pos: { x: player.pos.x + Math.cos(a) * d, y: player.pos.y + Math.sin(a) * d - 600 },
                    velocity: { x: 0, y: 15 },
                    radius: 20, color: '#facc15', damage: 30, duration: 150, maxDuration: 150
                } as any);
            }

            if (mods.stateTimer > duration) endAttack(boss, skill, 2000, 2000);
        }

        // 3. VOID SHRIEK (PBAOE)
        else if (skill === 'VOID_SHRIEK') {
            const rippleInterval = 800;
            const ripples = isPhase2 ? 3 : 1;

            if (!mods.hasExecuted) {
                mods.hasExecuted = true;
                addFloatingText("空之怒吼!", boss.pos.x, boss.pos.y - 80, '#ef4444', 2.5);
            }

            const currentCtx = Math.floor(mods.stateTimer / rippleInterval);
            if (currentCtx > (mods.lastRippleIndex ?? -1) && currentCtx < ripples) {
                mods.lastRippleIndex = currentCtx;
                triggerShake(45, 30);
                audioManager.playExplosion();
                projectiles.push({
                    id: `void_shriek_${Date.now()}`,
                    type: 'projectile', owner: 'enemy',
                    projectileType: 'SHRIEK_WAVE',
                    pos: { ...boss.pos },
                    velocity: { x: 0, y: 0 },
                    radius: 220, color: '#ef4444', damage: 45, duration: 50, maxDuration: 50
                } as any);
            }

            if (mods.stateTimer > ripples * rippleInterval + 200) endAttack(boss, skill, 1500, 1500);
        }

        // 4. ABYSSAL DASH (Phase 2)
        else if (skill === 'ABYSSAL_DASH') {
            const duration = 600;
            if (!mods.hasExecuted) {
                mods.hasExecuted = true;
                addFloatingText("深渊冲撞!", boss.pos.x, boss.pos.y - 80, '#ef4444', 3.0);
                audioManager.playDash();
                triggerShake(40, 10);
            }

            const speed = 30 * speedBase; // Faster than Inferno
            boss.velocity.x = Math.cos(mods.targetAngle) * speed;
            boss.velocity.y = Math.sin(mods.targetAngle) * speed;

            // Glitch trail
            if (mods.stateTimer % 16 < 8) {
                particles.push({
                    id: `glitch_trail_${Date.now()}_${Math.random()}`, type: 'particle',
                    pos: { x: boss.pos.x, y: boss.pos.y },
                    velocity: { x: 0, y: 0 },
                    radius: 30, color: '#6d28d9', duration: 15, alpha: 0.6,
                } as any);
            }

            if (mods.stateTimer > duration) endAttack(boss, skill, 1000, 1500);
        }

        // 5. VOID SIPHON (Ultimate)
        else if (skill === 'VOID_SIPHON') {
            const duration = 3000;
            const pullRadius = 500;

            if (!mods.hasExecuted) {
                mods.hasExecuted = true;
                addFloatingText("虚空虹吸!", boss.pos.x, boss.pos.y - 80, '#6d28d9', 3.0);
            }

            // Pull Player
            const dx = boss.pos.x - player.pos.x;
            const dy = boss.pos.y - player.pos.y;
            const d = Math.hypot(dx, dy);

            if (d < pullRadius) {
                const force = (1 - d / pullRadius) * 2.5;
                player.velocity.x += (dx / d) * force;
                player.velocity.y += (dy / d) * force;

                // Ticks
                mods.siphonTick = (mods.siphonTick || 0) + dt;
                if (mods.siphonTick > 500) {
                    mods.siphonTick = 0;
                    projectiles.push({
                        id: `void_tick_${Date.now()}`, type: 'projectile', owner: 'enemy',
                        projectileType: 'VOID_TICK',
                        pos: { x: player.pos.x, y: player.pos.y },
                        velocity: { x: 0, y: 0 },
                        radius: 10, color: '#6d28d9', damage: 10, duration: 10
                    } as any);
                }
            }

            if (mods.stateTimer > duration) {
                // Final Explosion
                triggerShake(50, 20);
                projectiles.push({
                    id: `void_pop_${Date.now()}`, type: 'projectile', owner: 'enemy',
                    projectileType: 'SHRIEK_WAVE',
                    pos: { x: boss.pos.x, y: boss.pos.y },
                    velocity: { x: 0, y: 0 },
                    radius: 300, color: '#6d28d9', damage: 60, duration: 40
                } as any);
                endAttack(boss, skill, 2500, 2000);
            }
        }
    }

    // --- RECOVERY ---
    else if (mods.aiState === 'RECOVERY') {
        mods.animState = 'IDLE';
        boss.velocity.x *= 0.9;
        boss.velocity.y *= 0.9;

        if (mods.stateTimer > mods.recoveryTime) {
            mods.aiState = 'IDLE';
            mods.stateTimer = 0;
            mods.pendingSkill = null;
            mods.targetAngle = null;
        }
    }

    // Apply Position
    boss.pos.x += boss.velocity.x * timeScale;
    boss.pos.y += boss.velocity.y * timeScale;
};

// --- HELPERS ---

function endAttack(boss: Entity, skill: string, cooldown: number, recovery: number) {
    const mods = boss.modifiers as any;
    mods.aiState = 'RECOVERY';
    mods.stateTimer = 0;
    mods.recoveryTime = recovery;
    mods.cooldowns[skill] = cooldown;
    mods.gcdTimer = 1500;
}

function selectSkill(cooldowns: any, dist: number, isPhase2: boolean): string | null {
    const weights = isPhase2 ? ACTION_WEIGHTS.PHASE2 : ACTION_WEIGHTS.PHASE1;
    const available = [];

    // Phase 1 Weights
    if (!isPhase2) {
        if (cooldowns.INFERNO_SURGE <= 0) available.push({ id: 'INFERNO_SURGE', weight: weights.INFERNO_SURGE });
        if (cooldowns.HELLFIRE_RAIN <= 0 && dist > 300) available.push({ id: 'HELLFIRE_RAIN', weight: weights.HELLFIRE_RAIN });
        if (cooldowns.VOID_SHRIEK <= 0 && dist < 250) available.push({ id: 'VOID_SHRIEK', weight: weights.VOID_SHRIEK });
    }
    // Phase 2 Weights
    else {
        const w2 = weights as any;
        if (cooldowns.ABYSSAL_DASH <= 0) available.push({ id: 'ABYSSAL_DASH', weight: w2.ABYSSAL_DASH });
        if (cooldowns.VOID_SIPHON <= 0) available.push({ id: 'VOID_SIPHON', weight: w2.VOID_SIPHON });
        if (cooldowns.INFERNO_SURGE <= 0) available.push({ id: 'INFERNO_SURGE', weight: w2.INFERNO_SURGE });
        if (cooldowns.HELLFIRE_RAIN <= 0) available.push({ id: 'HELLFIRE_RAIN', weight: w2.HELLFIRE_RAIN });
        if (cooldowns.VOID_SHRIEK <= 0 && dist < 250) available.push({ id: 'VOID_SHRIEK', weight: w2.VOID_SHRIEK });
    }

    if (available.length === 0) return null;

    const totalWeight = available.reduce((s, a) => s + a.weight, 0);
    let roll = Math.random() * totalWeight;
    for (const action of available) {
        if (roll < action.weight) return action.id;
        roll -= action.weight;
    }
    return available[0].id;
}

function getWindup(skill: string): number {
    switch (skill) {
        case 'INFERNO_SURGE': return 1000;
        case 'HELLFIRE_RAIN': return 800;
        case 'VOID_SHRIEK': return 600;
        case 'ABYSSAL_DASH': return 800; // Stronger warning
        case 'VOID_SIPHON': return 1000;
        default: return 500;
    }
}
