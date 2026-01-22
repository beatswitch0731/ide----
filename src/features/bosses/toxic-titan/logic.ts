/**
 * Toxic Titan Logic - REFACTORED with State Machine
 * 剧毒泰坦 AI 与技能逻辑 (状态机版本)
 * 
 * Key Fixes:
 * 1. Proper State Machine (IDLE -> CHASE -> ATTACK -> RECOVERY)
 * 2. Individual Skill Cooldowns (not just global timer)
 * 3. 60/40 Normal Attack / Skill Ratio
 * 4. Facing lock during attacks (no spinning)
 */

import { Entity, BossState, BossType } from '@/types';
import { AudioSystem } from '@/services/audioSystem';
import { toxicTitanConfig } from './config';
import { executeAttack } from './attacks';

// --- AI STATE MACHINE ---
type TitanAIState = 'IDLE' | 'CHASE' | 'PRE_ATTACK' | 'ATTACK' | 'RECOVERY';

// --- SKILL COOLDOWNS (in ms) ---
const SKILL_COOLDOWNS = {
    NORMAL_ATTACK: 1500,   // Basic melee
    TITAN_SMASH: 8000,     // Heavy AOE
    TOXIC_SPEW: 6000       // Ranged Barrage
};

// --- ACTION WEIGHTS (60/40 Rule) ---
const ACTION_WEIGHTS = {
    NORMAL_ATTACK: 60,
    TITAN_SMASH: 25,
    TOXIC_SPEW: 15
};

export const updateToxicTitan = (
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
    const speedBase = isPhase2 ? 1.8 : 1.2;
    const dt = 16 * timeScale; // Frame time in ms

    // --- INIT STATE ---
    if (!mods.aiState) mods.aiState = 'IDLE';
    if (!mods.stateTimer) mods.stateTimer = 0;
    if (!mods.cooldowns) mods.cooldowns = { TITAN_SMASH: 0, TOXIC_SPEW: 0, NORMAL_ATTACK: 0 };
    if (!mods.gcdTimer) mods.gcdTimer = 0; // Global Cooldown
    if (!boss.velocity) boss.velocity = { x: 0, y: 0 };

    // Update cooldowns
    mods.gcdTimer = Math.max(0, mods.gcdTimer - dt);
    Object.keys(mods.cooldowns).forEach(k => {
        mods.cooldowns[k] = Math.max(0, mods.cooldowns[k] - dt);
    });
    mods.stateTimer += dt;

    const dist = Math.hypot(player.pos.x - boss.pos.x, player.pos.y - boss.pos.y);
    const angle = Math.atan2(player.pos.y - boss.pos.y, player.pos.x - boss.pos.x);

    // =====================================
    // STATE MACHINE
    // =====================================

    // --- IDLE STATE ---
    if (mods.aiState === 'IDLE') {
        mods.animState = 'IDLE';
        // Slowly turn to face player
        boss.facing = Math.cos(angle) > 0 ? 1 : -1;

        // Friction
        boss.velocity.x *= 0.9;
        boss.velocity.y *= 0.9;

        // Transition: Wait 0.5-1.5s then decide
        if (mods.stateTimer > 500 + Math.random() * 1000) {
            if (dist > 250) {
                // Too far -> CHASE
                mods.aiState = 'CHASE';
                mods.stateTimer = 0;
            } else if (mods.gcdTimer <= 0) {
                // In range -> Pick an attack
                const skill = selectSkill(mods.cooldowns, dist, isPhase2);
                if (skill) {
                    mods.pendingSkill = skill;
                    mods.aiState = 'PRE_ATTACK';
                    mods.stateTimer = 0;
                }
            }
        }
    }

    // --- CHASE STATE ---
    else if (mods.aiState === 'CHASE') {
        mods.animState = 'MOVE';
        // Turn to face player
        boss.facing = Math.cos(angle) > 0 ? 1 : -1;

        // Accelerate towards player
        const accel = 0.2 * timeScale;
        boss.velocity.x += Math.cos(angle) * accel * speedBase;
        boss.velocity.y += Math.sin(angle) * accel * speedBase;

        // Clamp speed
        const maxS = speedBase * 3;
        const currentS = Math.hypot(boss.velocity.x, boss.velocity.y);
        if (currentS > maxS) {
            boss.velocity.x = (boss.velocity.x / currentS) * maxS;
            boss.velocity.y = (boss.velocity.y / currentS) * maxS;
        }

        // Transition: Reached player or timed out
        if (dist < 200 || mods.stateTimer > 3000) {
            mods.aiState = 'IDLE';
            mods.stateTimer = 0;
        }
    }

    // --- PRE_ATTACK STATE (Windup / Telegraph) ---
    else if (mods.aiState === 'PRE_ATTACK') {
        // LOCK FACING - no more spinning!
        mods.animState = mods.pendingSkill === 'TITAN_SMASH' ? 'SMASH' : 'SPEW';

        // Halt movement
        boss.velocity.x *= 0.8;
        boss.velocity.y *= 0.8;

        // Charge VFX
        if (mods.pendingSkill === 'TITAN_SMASH' && Math.random() < 0.3) {
            particles.push({
                id: `charge_${Math.random()}`, type: 'particle',
                pos: { x: boss.pos.x + (Math.random() - 0.5) * 100, y: boss.pos.y + 40 },
                velocity: { x: 0, y: -2 },
                radius: 2, color: '#39ff14', duration: 20
            } as any);
        }

        const windupTime = mods.pendingSkill === 'TITAN_SMASH' ? 800 : 400;
        if (mods.stateTimer > windupTime) {
            mods.aiState = 'ATTACK';
            mods.stateTimer = 0;
        }
    }

    // --- ATTACK STATE (Execute) ---
    else if (mods.aiState === 'ATTACK') {
        // LOCK FACING
        boss.velocity.x *= 0.5;
        boss.velocity.y *= 0.5;

        const skill = mods.pendingSkill;

        if (skill === 'TITAN_SMASH' && !mods.hasExecuted) {
            mods.hasExecuted = true;
            triggerShake(60, 45);
            audioManager.playEarthRupture();
            addFloatingText("泰坦·重击!", boss.pos.x, boss.pos.y - 120, '#a3e635', 2.5);

            projectiles.push({
                id: `smash_${Date.now()}`, type: 'projectile', owner: 'enemy',
                projectileType: 'TITAN_SMASH_WAVE',
                pos: { x: boss.pos.x, y: boss.pos.y + 20 },
                velocity: { x: 0, y: 0 },
                radius: isPhase2 ? 180 : 140,
                color: '#a3e635', hp: 999, maxHp: 1,
                damage: 60, duration: 40, maxDuration: 40,
                params: { isHeavy: true }
            } as any);

            for (let i = 0; i < 20; i++) {
                const a = Math.random() * Math.PI * 2;
                const spd = 4 + Math.random() * 8;
                particles.push({
                    id: `debris_${Math.random()}`, type: 'particle',
                    pos: { x: boss.pos.x, y: boss.pos.y + 40 },
                    velocity: { x: Math.cos(a) * spd, y: Math.sin(a) * spd },
                    radius: 3 + Math.random() * 5, color: '#4d7c0f', duration: 45
                } as any);
            }
        }

        else if (skill === 'TOXIC_SPEW') {
            mods.animState = 'SPEW';
            // Fire projectiles over time
            if (mods.stateTimer % (isPhase2 ? 100 : 150) < dt) {
                audioManager.playShoot();
                const spewAngle = angle + (Math.random() - 0.5) * 0.4;
                projectiles.push({
                    id: `spew_${Date.now()}`, type: 'projectile', owner: 'enemy',
                    projectileType: 'TO_BIO_MISSILE',
                    pos: { x: boss.pos.x, y: boss.pos.y - 60 },
                    velocity: { x: Math.cos(spewAngle) * 7, y: Math.sin(spewAngle) * 7 },
                    radius: 20, color: '#39ff14', hp: 999, damage: 25, duration: 150
                } as any);
            }
        }

        else if (skill === 'NORMAL_ATTACK' && !mods.hasExecuted) {
            mods.hasExecuted = true;
            audioManager.playShoot();
            // Simple melee hit
            if (dist < 150) {
                addFloatingText("普攻", boss.pos.x, boss.pos.y - 80, '#fff', 1.5);
                // Player hit handled elsewhere
            }
        }

        // Transition: Attack duration finished
        const attackDuration = skill === 'TOXIC_SPEW' ? 2000 : 600;
        if (mods.stateTimer > attackDuration) {
            mods.aiState = 'RECOVERY';
            mods.stateTimer = 0;
            // Trigger cooldown
            mods.cooldowns[skill] = SKILL_COOLDOWNS[skill as keyof typeof SKILL_COOLDOWNS] || 2000;
            mods.gcdTimer = 1500; // 1.5s GCD
            // [FIX] Reset velocity to prevent drifting
            boss.velocity.x = 0;
            boss.velocity.y = 0;
        }
    }

    // --- RECOVERY STATE (Post-attack stiffness) ---
    else if (mods.aiState === 'RECOVERY') {
        mods.animState = 'IDLE';
        // Still locked, just standing
        boss.velocity.x *= 0.9;
        boss.velocity.y *= 0.9;

        const recoveryTime = isPhase2 ? 600 : 1000;
        if (mods.stateTimer > recoveryTime) {
            mods.aiState = 'IDLE';
            mods.stateTimer = 0;
            mods.hasExecuted = false;
            mods.pendingSkill = null;
        }
    }

    // --- Apply Velocity ---
    boss.pos.x += boss.velocity.x * timeScale;
    boss.pos.y += boss.velocity.y * timeScale;
};

// --- SKILL SELECTION (Weighted + Cooldown Check) ---
function selectSkill(cooldowns: Record<string, number>, dist: number, isPhase2: boolean): string | null {
    const available: { id: string; weight: number }[] = [];

    // Normal Attack: Always available if off CD
    if (cooldowns.NORMAL_ATTACK <= 0 && dist < 180) {
        available.push({ id: 'NORMAL_ATTACK', weight: ACTION_WEIGHTS.NORMAL_ATTACK });
    }

    // Titan Smash: Melee range
    if (cooldowns.TITAN_SMASH <= 0 && dist < 350) {
        available.push({ id: 'TITAN_SMASH', weight: ACTION_WEIGHTS.TITAN_SMASH * (isPhase2 ? 1.5 : 1) });
    }

    // Toxic Spew: Any range
    if (cooldowns.TOXIC_SPEW <= 0) {
        available.push({ id: 'TOXIC_SPEW', weight: ACTION_WEIGHTS.TOXIC_SPEW });
    }

    if (available.length === 0) return null;

    // Weighted random selection
    const totalWeight = available.reduce((sum, a) => sum + a.weight, 0);
    let roll = Math.random() * totalWeight;
    for (const action of available) {
        if (roll < action.weight) return action.id;
        roll -= action.weight;
    }
    return available[0].id;
}
