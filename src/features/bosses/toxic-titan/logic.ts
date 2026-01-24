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
import { BossStateManager } from '../core/BossStateManager';

// --- AI STATE MACHINE ---
type TitanAIState = 'IDLE' | 'CHASE' | 'PRE_ATTACK' | 'ATTACK' | 'RECOVERY' | 'MELTDOWN';

// --- SKILL COOLDOWNS (in ms) ---
const SKILL_COOLDOWNS = {
    NORMAL_ATTACK: 1500,
    TITAN_SMASH: 8000,
    TOXIC_SPEW: 6000,
    MELTDOWN: 18000,      // Ultimate (Rare)
    SLUDGE_ERUPTION: 10000 // Zoning
};

// --- ACTION WEIGHTS (60/40 Rule) ---
const ACTION_WEIGHTS = {
    NORMAL_ATTACK: 50, // Reduced slightly
    TITAN_SMASH: 20,
    TOXIC_SPEW: 15,
    MELTDOWN: 5,       // Rare
    SLUDGE_ERUPTION: 10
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
    // Unified Phase: Always Fast
    const speedBase = 1.6;
    const dt = 16 * timeScale; // Frame time in ms

    // --- INIT STATE MANAGER ---
    // --- INIT STATE MANAGER ---
    if (!mods.stateManager) {
        mods.stateManager = new BossStateManager(boss, { chaseSpeed: speedBase, turnSpeed: 0.1 });

        // Init Cooldowns map from config
        Object.entries(SKILL_COOLDOWNS).forEach(([k, v]) => {
            // mods.stateManager.cooldowns.set(k, 0); 
        });
    }
    const ai: any = mods.stateManager; // Type cast for ease

    // Sync external state to AI (Safe Init)
    if (mods.aiState) ai.state = mods.aiState;
    if (mods.stateTimer !== undefined) ai.stateTimer = mods.stateTimer;

    // Fallback
    if (!ai.state) ai.state = 'IDLE';

    // Update Manager
    ai.update(dt);

    // Write back to mods MOVED TO END

    const dist = Math.hypot(player.pos.x - boss.pos.x, player.pos.y - boss.pos.y);
    const angle = Math.atan2(player.pos.y - boss.pos.y, player.pos.x - boss.pos.x);

    // =====================================
    // STATE MACHINE (Delegated)
    // =====================================

    // --- IDLE STATE ---
    if (ai.state === 'IDLE') {
        mods.animState = 'IDLE';
        // USE MANAGER FOR FACING (Fixes Spinning)
        ai.faceTarget(player, 20); // 20px deadzone

        // Friction
        boss.velocity.x *= 0.9;
        boss.velocity.y *= 0.9;

        // Transition logic
        if (ai.stateTimer > 500 + Math.random() * 1000) {
            if (dist > 250) {
                ai.state = 'CHASE';
                ai.stateTimer = 0;
            } else if (ai.gcdTimer <= 0) {
                // Define skills list for manager
                const skillsList = [
                    { id: 'NORMAL_ATTACK', weight: ACTION_WEIGHTS.NORMAL_ATTACK, range: [0, 180], cooldown: SKILL_COOLDOWNS.NORMAL_ATTACK },
                    { id: 'TITAN_SMASH', weight: ACTION_WEIGHTS.TITAN_SMASH, range: [0, 350], cooldown: SKILL_COOLDOWNS.TITAN_SMASH },
                    { id: 'TOXIC_SPEW', weight: ACTION_WEIGHTS.TOXIC_SPEW, range: [0, 800], cooldown: SKILL_COOLDOWNS.TOXIC_SPEW },
                    { id: 'MELTDOWN', weight: ACTION_WEIGHTS.MELTDOWN, range: [0, 300], cooldown: SKILL_COOLDOWNS.MELTDOWN },
                    { id: 'SLUDGE_ERUPTION', weight: ACTION_WEIGHTS.SLUDGE_ERUPTION, range: [0, 999], cooldown: SKILL_COOLDOWNS.SLUDGE_ERUPTION }
                ];

                const skill = ai.selectSkill(dist, skillsList);
                if (skill) {
                    mods.pendingSkill = skill;
                    ai.state = 'PRE_ATTACK';
                    ai.stateTimer = 0;
                }
            }
        }
    }

    // --- CHASE STATE ---
    else if (ai.state === 'CHASE') {
        mods.animState = 'MOVE';
        ai.faceTarget(player, 20); // Fixes Spinning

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

        // Transition
        if (dist < 200 || ai.stateTimer > 3000) {
            ai.state = 'IDLE';
            ai.stateTimer = 0;
        }
    }

    // --- PRE_ATTACK STATE (Windup / Telegraph) ---
    else if (ai.state === 'PRE_ATTACK') {
        const skill = mods.pendingSkill;

        // SPECIAL: Meltdown skips normal pre-attack, goes straight to specialized logic or handles here?
        // Let's use PRE_ATTACK for the "Charge Up" animation

        // Anim mapping
        if (skill === 'MELTDOWN') mods.animState = 'IDLE'; // Or a special charge frame if available
        else if (skill === 'SLUDGE_ERUPTION') mods.animState = 'SMASH'; // Stomp to summon
        else mods.animState = (skill === 'TITAN_SMASH' || skill === 'NORMAL_ATTACK') ? 'SMASH' : 'SPEW';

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
        if (ai.stateTimer > windupTime) {
            ai.state = 'ATTACK';
            ai.stateTimer = 0;
        }
    }

    // --- ATTACK STATE (Execute) ---
    else if (ai.state === 'ATTACK') {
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
                radius: 180, // Always Max Radius
                color: '#a3e635', hp: 999, maxHp: 1,
                damage: 50, duration: 40, maxDuration: 40, // Heavy Skill: 25% HP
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
            // Fire projectiles over time (Fast Rate)
            if (mods.stateTimer % 120 < dt) {
                audioManager.playShoot();
                const spewAngle = angle + (Math.random() - 0.5) * 0.4;
                projectiles.push({
                    id: `spew_${Date.now()}`, type: 'projectile', owner: 'enemy',
                    projectileType: 'TO_BIO_MISSILE',
                    pos: { x: boss.pos.x, y: boss.pos.y - 60 },
                    velocity: { x: Math.cos(spewAngle) * 7, y: Math.sin(spewAngle) * 7 },
                    radius: 20, color: '#39ff14', hp: 999, damage: 20, duration: 150 // Barrage: 10% HP each
                } as any);
            }
        }

        else if (skill === 'NORMAL_ATTACK' && !mods.hasExecuted) {
            mods.hasExecuted = true;
            audioManager.playShoot();
            // Simple melee hit
            if (dist < 150) {
                // addFloatingText("普攻", boss.pos.x, boss.pos.y - 80, '#fff', 1.5); // Remove debug text
                // Player hit handled elsewhere
            }
        }

        // --- NEW SKILL: MELTDOWN ---
        else if (skill === 'MELTDOWN') {
            // Transitions to special MELTDOWN state which handles logic per frame
            ai.state = 'MELTDOWN';
            ai.stateTimer = 0;
            addFloatingText("! 核心熔毁 !", boss.pos.x, boss.pos.y - 120, '#ef4444', 2.0);
            ai.state = 'MELTDOWN';
            ai.stateTimer = 0;
            addFloatingText("! 核心熔毁 !", boss.pos.x, boss.pos.y - 120, '#ef4444', 2.0);
            // return; // Removed to allow state sync at end of frame
        }

        // --- NEW SKILL: SLUDGE ERUPTION (Nautilus E - Riptide Style) ---
        else if (skill === 'SLUDGE_ERUPTION' && !mods.hasExecuted) {
            mods.hasExecuted = true;
            addFloatingText("暗流涌动!", boss.pos.x, boss.pos.y - 100, '#84cc16', 1.5);
            triggerShake(30, 20);
            audioManager.playEarthRupture();

            // REFACTORED: Direct scheduling of all geysers with absolute times
            // No intermediate SPAWN_WAVE to prevent cascade bugs
            if (!mods.delayedAttacks) mods.delayedAttacks = [];

            const waveCount = 4;        // Fewer waves (4 instead of 5)
            const baseRadius = 120;      // Start farther out
            const radiusStep = 120;      // Larger gap between rings
            const waveDelay = 400;       // 0.4s between rings for clear rhythm

            for (let wave = 0; wave < waveCount; wave++) {
                const r = baseRadius + wave * radiusStep;
                const geyserCount = 4 + wave; // Sparse: 4, 5, 6, 7 per ring
                const spawnTime = wave * waveDelay; // Absolute spawn time for this ring

                for (let k = 0; k < geyserCount; k++) {
                    const angle = (k / geyserCount) * Math.PI * 2;
                    const tx = boss.pos.x + Math.cos(angle) * r;
                    const ty = boss.pos.y + Math.sin(angle) * r;

                    // Schedule geyser directly (no Warning phase)
                    mods.delayedAttacks.push({
                        timer: spawnTime,
                        type: 'SPAWN_GEYSER',
                        pos: { x: tx, y: ty }
                    });
                }
            }
        }

        // Transition: Attack duration finished
        const attackDuration = 1000; // Allow time for all waves to spawn
        if (ai.stateTimer > attackDuration) {
            ai.state = 'RECOVERY';
            ai.stateTimer = 0;
            // Trigger cooldown via Manager
            ai.triggerCooldown(skill, SKILL_COOLDOWNS[skill as keyof typeof SKILL_COOLDOWNS] || 2000);

            // [FIX] Reset velocity to prevent drifting
            boss.velocity.x = 0;
            boss.velocity.y = 0;
        }
    }

    // --- MELTDOWN STATE (Channeling Ultimate) ---
    else if (ai.state === 'MELTDOWN') {
        mods.animState = 'IDLE'; // Or specific pose
        boss.velocity.x = 0;
        boss.velocity.y = 0;

        // Pulse Damage every 0.3s
        if (ai.stateTimer % 300 < dt) {
            triggerShake(10, 10); // Continuous vibration
            // Check player distance - simple circular AOE check
            // We don't spawn projectiles to save perf, direct logic hit
            const rad = 250;
            if (dist < rad) {
                // Apply damage directly? Or spawn an invisible hitbox frame?
                // Let's spawn a short-lived explosion hitbox
                projectiles.push({
                    id: `melt_${Date.now()}`, type: 'projectile', owner: 'enemy',
                    projectileType: 'TITAN_RAD_PULSE',
                    pos: { x: boss.pos.x, y: boss.pos.y },
                    velocity: { x: 0, y: 0 },
                    radius: rad, color: 'transparent',
                    hp: 999, damage: 10, duration: 100 // DOT: 5% HP per pulse
                } as any);
            }
        }

        if (ai.stateTimer > 3500) {
            ai.state = 'RECOVERY';
            ai.stateTimer = 0;
            ai.triggerCooldown('MELTDOWN', SKILL_COOLDOWNS.MELTDOWN);
            ai.gcdTimer = 2000; // Long recovery override
        }
    }

    // --- RECOVERY STATE (Post-attack stiffness) ---
    else if (ai.state === 'RECOVERY') {
        mods.animState = 'IDLE';
        // Still locked, just standing
        boss.velocity.x *= 0.9;
        boss.velocity.y *= 0.9;

        const recoveryTime = 800; // Standardized Recovery
        if (ai.stateTimer > recoveryTime) {
            ai.state = 'IDLE';
            ai.stateTimer = 0;
            mods.hasExecuted = false;
            mods.pendingSkill = null;
        }
    }

    // --- DELAYED ATTACK PROCESSOR ---
    if (mods.delayedAttacks) {
        for (let i = mods.delayedAttacks.length - 1; i >= 0; i--) {
            const da = mods.delayedAttacks[i];
            da.timer -= dt;
            if (da.timer <= 0) {
                // EXECUTE DELAYED

                if (da.type === 'SPAWN_WAVE') {
                    // Spawn a ring of Telegraphs
                    const count = da.count || 8;
                    const r = da.radius || 200;

                    for (let k = 0; k < count; k++) {
                        const angle = (k / count) * Math.PI * 2;
                        const tx = boss.pos.x + Math.cos(angle) * r;
                        const ty = boss.pos.y + Math.sin(angle) * r;

                        // 1. Visual Telegraph (Quick Ripple)
                        projectiles.push({
                            id: `warn_${Date.now()}_${k}`, type: 'projectile', owner: 'enemy',
                            projectileType: 'TITAN_SLUDGE_WARN',
                            pos: { x: tx, y: ty },
                            velocity: { x: 0, y: 0 },
                            radius: 50, color: 'transparent',
                            hp: 999, damage: 0,
                            duration: 200  // Very fleeting warning
                        } as any);

                        // 2. Schedule Damage Burst (Immediate follow-up)
                        mods.delayedAttacks.push({
                            timer: 200, // Erupts 0.2s after warning appears
                            type: 'SPAWN_GEYSER',
                            pos: { x: tx, y: ty }
                        });
                    }
                }
                else if (da.type === 'SPAWN_GEYSER') {
                    audioManager.playExplosion(); // Mud burst sound
                    projectiles.push({
                        id: `geyser_${Date.now()}_${i}`, type: 'projectile', owner: 'enemy',
                        projectileType: 'TITAN_SLUDGE_GEYSER', // Renders as Column
                        pos: da.pos,
                        velocity: { x: 0, y: 0 },
                        radius: 50, color: '#4d7c0f',
                        hp: 999, damage: 30, // AOE: 15% HP per pillar (can stack)
                        duration: 500, maxDuration: 500 // Longer duration for slow-sink effect
                    } as any);
                }
                mods.delayedAttacks.splice(i, 1);
            }
        }
    }


    // --- Apply Velocity ---
    boss.pos.x += boss.velocity.x * timeScale;
    boss.pos.y += boss.velocity.y * timeScale;

    // Write back to mods (legacy compatibility) - FINAL SYNC
    mods.aiState = ai.state;
    mods.stateTimer = ai.stateTimer;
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
        available.push({ id: 'TITAN_SMASH', weight: ACTION_WEIGHTS.TITAN_SMASH * 1.3 });
    }

    // Toxic Spew: Any range
    if (cooldowns.TOXIC_SPEW <= 0) {
        available.push({ id: 'TOXIC_SPEW', weight: ACTION_WEIGHTS.TOXIC_SPEW });
    }

    // New Skills
    if (cooldowns.MELTDOWN <= 0 && dist < 300) { // Close range punisher
        available.push({ id: 'MELTDOWN', weight: ACTION_WEIGHTS.MELTDOWN });
    }
    if (cooldowns.SLUDGE_ERUPTION <= 0) {
        available.push({ id: 'SLUDGE_ERUPTION', weight: ACTION_WEIGHTS.SLUDGE_ERUPTION });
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
