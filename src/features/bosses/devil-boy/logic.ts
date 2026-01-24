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
import { devilBoyConfig } from './config';

// --- AI CONSTANTS ---
const SKILL_COOLDOWNS = {
    NORMAL_ATTACK: 1000,
    MELEE_THRUST: 2000,    // [NEW] Basic attack cooldown
    INFERNO_SURGE: 12000,  // [FIX] Increased from 8000 to reduce spam
    HELLFIRE_RAIN: 15000,  // Global AOE
    VOID_SHRIEK: 8000,     // PBAOE
    ABYSSAL_DASH: 10000,   // Phase 2 Dash
    VOID_SIPHON: 25000     // Ultimate (Long CD)
};

const ACTION_WEIGHTS = {
    PHASE1: {
        INFERNO_SURGE: 15,   // [FIX] Reduced from 40 - dash should not dominate
        HELLFIRE_RAIN: 45,   // [FIX] More tridents, less dashing
        VOID_SHRIEK: 40,
        MELEE_THRUST: 80     // [NEW] High priority in melee range
    },
    PHASE2: {
        ABYSSAL_DASH: 20,
        VOID_SIPHON: 25,
        INFERNO_SURGE: 10,   // [FIX] Reduced
        HELLFIRE_RAIN: 25,
        VOID_SHRIEK: 20,
        MELEE_THRUST: 100 // [NEW]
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

    // [FIX] Jitter: Immune to knockback
    boss.knockbackResistance = 1.0;

    // --- INIT STATE ---
    if (!mods.aiState) mods.aiState = 'IDLE';
    if (!mods.stateTimer) mods.stateTimer = 0;
    if (!mods.cooldowns) {
        // [FIX] Drastically reduced initial CDs to allow skill variety from the start
        mods.cooldowns = {
            INFERNO_SURGE: 1000,   // [FIX] Was 4000
            HELLFIRE_RAIN: 2000,   // [FIX] Was 8000
            VOID_SHRIEK: 1500,     // [FIX] Was 6000
            ABYSSAL_DASH: 1500,    // [FIX] Was 5000
            VOID_SIPHON: 3000,     // [FIX] Was 10000 (Ultimate still has slightly more delay)
            MELEE_THRUST: 500,     // [FIX] Was 0 - now has small delay too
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
        addFloatingText("⚠ 深渊觉醒 ⚠️", boss.pos.x, boss.pos.y - 120, '#a855f7', 4.0);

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

        // [FIX] Sync activeSkill for render.ts to show animations
        mods.activeSkill = mods.pendingSkill || 'IDLE';

        // [FIX] Hysteresis for facing with overlap protection
        const dx = player.pos.x - boss.pos.x;
        const d = Math.hypot(dx, player.pos.y - boss.pos.y);
        const flipThresh = d < 100 ? 80 : 40;
        if (Math.abs(dx) > flipThresh) {
            boss.facing = dx > 0 ? 1 : -1;
        }

        boss.velocity.x *= 0.85;
        boss.velocity.y *= 0.85;

        if (mods.stateTimer > 500 + Math.random() * 1000) {
            // Decision Logic
            if (dist > 300) { // [FIX] Reduced chase Trigger from 400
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

    // --- CHASE (COMBAT POSITIONING) ---
    else if (mods.aiState === 'CHASE') {
        mods.animState = 'MOVE';

        // [REFAC] Smart Combat Positioning V3 - "Stand Ground"
        // User Request: "Mutually independent physical scopes. Even if close, just attack."
        // Strategy: 
        // 1. If > 100px: Approach
        // 2. If < 100px: STOP moving (velocity = 0). Do NOT push forward, do NOT back off.

        const FIGHT_DIST = 100;

        // Facing Logic (Always look at player)
        const dx = player.pos.x - boss.pos.x;
        const dy = player.pos.y - boss.pos.y;
        if (Math.abs(dx) > 20) {
            boss.facing = dx > 0 ? 1 : -1;
        }

        // Movement Logic
        if (dist > FIGHT_DIST) {
            // Approach
            const accel = 0.5 * timeScale;
            boss.velocity.x += Math.cos(angle) * accel;
            boss.velocity.y += Math.sin(angle) * accel;
        } else {
            // STAND GROUND (Close Range) - ABSOLUTE STABILITY
            // User Feedback: "Still jittering".
            // FIX: No micro-movements. Hard stop.
            // By setting velocity to 0, we effectively disable physics push-back
            boss.velocity.x = 0;
            boss.velocity.y = 0;
        }

        // Cap speed
        const curS = Math.hypot(boss.velocity.x, boss.velocity.y);
        const maxS = speedBase * 4.0;
        if (curS > maxS) {
            boss.velocity.x = (boss.velocity.x / curS) * maxS;
            boss.velocity.y = (boss.velocity.y / curS) * maxS;
        }

        // Standard Friction
        boss.velocity.x *= 0.9;
        boss.velocity.y *= 0.9;

        // Transition to Attack
        // Trigger if close (220px)
        const inPosition = dist < 220;
        if ((inPosition && mods.stateTimer > 300) || mods.stateTimer > 4000) {
            // Try to pick a skill
            if (mods.gcdTimer <= 0) {
                const skill = selectSkill(mods.cooldowns, dist, isPhase2);
                if (skill) {
                    mods.pendingSkill = skill;
                    mods.aiState = 'PRE_ATTACK';
                    mods.stateTimer = 0;
                    // [CRITICAL] Stop moving when deciding to attack
                    boss.velocity.x = 0;
                    boss.velocity.y = 0;
                    return;
                }
            }

            // If no skill ready, go back to IDLE
            if (mods.stateTimer > 2000) {
                mods.aiState = 'IDLE';
                mods.stateTimer = 0;
            }
        }
    }

    // --- PRE_ATTACK ---
    else if (mods.aiState === 'PRE_ATTACK') {
        // [CRITICAL] Stop moving to prevent sliding/jitter during windup
        boss.velocity.x = 0;
        boss.velocity.y = 0;

        // [CRITICAL] Sync activeSkill so renderer knows what to draw
        mods.activeSkill = mods.pendingSkill;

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
        } else if (skill === 'MELEE_THRUST') {
            mods.animState = 'MELEE';
            // [NEW] Store thrust direction
            if (!mods.targetAngle) mods.targetAngle = angle;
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

        // 1. INFERNO SURGE (Dash) - [FIX] Reduced speed and duration
        if (skill === 'INFERNO_SURGE') {
            const duration = 350; // [FIX] Reduced from 600
            if (!mods.hasExecuted) {
                mods.hasExecuted = true;
                audioManager.playDash();
                triggerShake(25, 20);
                addFloatingText("烈焰冲锋!", boss.pos.x, boss.pos.y - 80, '#ef4444', 2.0);
            }

            // Execute Dash - [FIX] Reduced speed from 25 to 12
            const speed = 12 * speedBase;
            boss.velocity.x = Math.cos(mods.targetAngle) * speed;
            boss.velocity.y = Math.sin(mods.targetAngle) * speed;

            // Trail (less frequent)
            if (mods.stateTimer % 48 < 16) {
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

            // [FIX] Use proper cooldown from SKILL_COOLDOWNS
            if (mods.stateTimer > duration) endAttack(boss, skill, SKILL_COOLDOWNS.INFERNO_SURGE, 1500);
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
                // [FIX] Increased spread and added min distance to avoid clustering
                const minDist = 80;
                const maxDist = 350;
                const d = minDist + Math.random() * (maxDist - minDist);

                // [FIX] Spawn at TARGET position, not in the sky
                // Renderer handles visual falling via `currentH` calculation
                // No velocity - position is fixed, only visual height changes
                projectiles.push({
                    id: `trident_rain_${Date.now()}`,
                    type: 'projectile', owner: 'enemy',
                    projectileType: 'TRIDENT_RAIN',
                    pos: { x: player.pos.x + Math.cos(a) * d, y: player.pos.y + Math.sin(a) * d },
                    velocity: { x: 0, y: 0 },  // [FIX] No physical movement
                    radius: 20, color: '#facc15', damage: 25, // AOE: 12% HP each
                    duration: 240, maxDuration: 240  // [FIX] 4s Total (1s Fall + 3s Burn)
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
                    radius: 220, color: '#ef4444', damage: 40, duration: 50, maxDuration: 50 // PBAOE: 20% HP
                } as any);
            }

            if (mods.stateTimer > ripples * rippleInterval + 200) endAttack(boss, skill, 1500, 1500);
        }

        // 4. ABYSSAL DASH (Phase 2) - [FIX] Reduced speed and duration
        else if (skill === 'ABYSSAL_DASH') {
            const duration = 400; // [FIX] Reduced from 600
            if (!mods.hasExecuted) {
                mods.hasExecuted = true;
                addFloatingText("深渊冲撞!", boss.pos.x, boss.pos.y - 80, '#ef4444', 3.0);
                audioManager.playDash();
                triggerShake(40, 10);
            }

            // [FIX] Reduced speed from 30 to 15
            const speed = 15 * speedBase;
            boss.velocity.x = Math.cos(mods.targetAngle) * speed;
            boss.velocity.y = Math.sin(mods.targetAngle) * speed;

            // [VISUAL UPGRADE] Phantom Afterimages (High Frequency)
            if (mods.stateTimer % 16 < 16) { // Every frame (16ms)
                particles.push({
                    id: `phantom_${Date.now()}_${Math.random()}`,
                    type: 'particle',
                    particleType: 'AFTERIMAGE',
                    pos: { x: boss.pos.x, y: boss.pos.y },
                    velocity: { x: 0, y: 0 },
                    facing: boss.facing,
                    scale: 3.2,
                    duration: 25, // Slightly longer fade
                    maxDuration: 25,
                    alpha: 0.6,
                } as any);
            }

            // [FIX] Use proper cooldown
            if (mods.stateTimer > duration) endAttack(boss, skill, SKILL_COOLDOWNS.ABYSSAL_DASH, 1500);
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
                        radius: 10, color: '#6d28d9', damage: 8, duration: 10 // DOT: 4% HP per tick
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
                    radius: 300, color: '#6d28d9', damage: 55, duration: 40 // Ultimate Explosion: 27% HP
                } as any);
                endAttack(boss, skill, 2500, 2000);
            }
        }

        // 6. MELEE THRUST (Normal Attack)
        else if (skill === 'MELEE_THRUST') {
            const windup = 500;  // Longer tell
            const thrust = 150;  // Snap impact
            const hold = 150;    // Pose hold (for impact visual)
            const recover = 600; // Vulnerability window
            const total = windup + thrust + hold + recover;

            // Trigger Dash/Thrust
            if (mods.stateTimer > windup && !mods.hasExecuted) {
                mods.hasExecuted = true;
                audioManager.playIaidoSlash();  // [FIX] Use existing method

                // Hit Detection - Rectangular Box
                const dx = player.pos.x - boss.pos.x;
                const dy = player.pos.y - boss.pos.y;

                // Check if player is roughly in front
                const isInFront = (boss.facing > 0 && dx > 0) || (boss.facing < 0 && dx < 0);

                if (isInFront && Math.abs(dx) < 220 && Math.abs(dy) < 80) {
                    // [FIX] Entity is data-only (interface), manually apply damage
                    player.hp = Math.max(0, player.hp - 25); // Basic Attack: 12% HP
                    player.hitFlash = 10;

                    const kb = 10;
                    player.velocity.x += (boss.facing > 0 ? 1 : -1) * kb;
                    triggerShake(5, 5);
                    audioManager.playImpact(); // Add impact sound
                    addFloatingText("Sting!", player.pos.x, player.pos.y - 40, '#ef4444');
                }
            }

            if (mods.stateTimer > total) endAttack(boss, skill, 1000, 500);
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

    // [FIX] Boundary clamping - prevent flying off screen
    const MAP_PADDING = 200;
    const MAP_WIDTH = 3200;  // From constants.ts
    const MAP_HEIGHT = 3200;
    boss.pos.x = Math.max(MAP_PADDING, Math.min(MAP_WIDTH - MAP_PADDING, boss.pos.x));
    boss.pos.y = Math.max(MAP_PADDING, Math.min(MAP_HEIGHT - MAP_PADDING, boss.pos.y));
};

// --- HELPERS ---

function endAttack(boss: Entity, skill: string, cooldown: number, recovery: number) {
    const mods = boss.modifiers as any;
    mods.aiState = 'RECOVERY';
    mods.stateTimer = 0;
    mods.recoveryTime = recovery;
    mods.cooldowns[skill] = cooldown;
    mods.gcdTimer = 1500;

    // [FIX] Reset velocity to prevent drifting after dash attacks
    boss.velocity.x = 0;
    boss.velocity.y = 0;
}


function selectSkill(cooldowns: any, dist: number, isPhase2: boolean): string | null {
    const weights = isPhase2 ? ACTION_WEIGHTS.PHASE2 : ACTION_WEIGHTS.PHASE1;
    const available: { id: string; weight: number }[] = [];

    // [REWORKED] Unified Skill Pool - No more priority overrides.
    // All skills compete fairly based on their weights.

    // Add MELEE (both phases) - only if in range
    if (dist < 250 && cooldowns.MELEE_THRUST <= 0) {
        available.push({ id: 'MELEE_THRUST', weight: (weights as any).MELEE_THRUST || 30 });
    }

    if (!isPhase2) {
        // Phase 1 Skills
        if (cooldowns.INFERNO_SURGE <= 0) available.push({ id: 'INFERNO_SURGE', weight: weights.INFERNO_SURGE });
        // [FIX] Removed `dist > 300` condition - tridents can rain anywhere
        if (cooldowns.HELLFIRE_RAIN <= 0) available.push({ id: 'HELLFIRE_RAIN', weight: weights.HELLFIRE_RAIN });
        if (cooldowns.VOID_SHRIEK <= 0 && dist < 300) available.push({ id: 'VOID_SHRIEK', weight: weights.VOID_SHRIEK });
    } else {
        // Phase 2 Skills
        const w2 = weights as any;
        if (cooldowns.ABYSSAL_DASH <= 0) available.push({ id: 'ABYSSAL_DASH', weight: w2.ABYSSAL_DASH });
        if (cooldowns.VOID_SIPHON <= 0) available.push({ id: 'VOID_SIPHON', weight: w2.VOID_SIPHON });
        if (cooldowns.INFERNO_SURGE <= 0) available.push({ id: 'INFERNO_SURGE', weight: w2.INFERNO_SURGE });
        if (cooldowns.HELLFIRE_RAIN <= 0) available.push({ id: 'HELLFIRE_RAIN', weight: w2.HELLFIRE_RAIN });
        if (cooldowns.VOID_SHRIEK <= 0 && dist < 300) available.push({ id: 'VOID_SHRIEK', weight: w2.VOID_SHRIEK });
    }

    if (available.length === 0) return null;

    // Weighted random selection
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
        case 'VOID_SIPHON': return 1000;
        case 'MELEE_THRUST': return 500; // [FIX] Match new windup
        default: return 500;
    }
}
