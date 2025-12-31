/**
 * Rotting Shogun Boss - Logic (AI & Skills)
 * 腐朽将军 AI 与技能逻辑
 */

import { Entity } from '../../../../types';
import { AudioSystem } from '../../../../services/audioSystem';
import { rottingShogunAttacks } from './attacks';

export const updateRottingShogun = (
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
    const speedMult = isPhase2 ? 1.5 : 1.2;

    // HP Monitor for Counter
    if (!mods.prevHp) mods.prevHp = boss.hp;
    const damageTaken = mods.prevHp - boss.hp;
    mods.prevHp = boss.hp;

    // SKILL 3: Wraith Counter
    if (mods.activeSkill === 'BLOCK') {
        mods.animState = 'BLOCK';
        mods.skillTimer += 16 * timeScale;

        if (damageTaken > 0 && !mods.hasCountered) {
            mods.hasCountered = true;
            addFloatingText("太嫩了!", boss.pos.x, boss.pos.y - 120, '#3b82f6', 2.0);
            audioManager.playDash();

            const angle = Math.atan2(player.pos.y - boss.pos.y, player.pos.x - boss.pos.x);
            const { teleportDistance } = rottingShogunAttacks.wraithCounter;
            boss.pos.x = player.pos.x + Math.cos(angle) * teleportDistance;
            boss.pos.y = player.pos.y + Math.sin(angle) * teleportDistance;
            boss.facing = Math.cos(angle + Math.PI) > 0 ? 1 : -1;

            mods.activeSkill = 'COUNTER_STIFFNESS';
            mods.skillTimer = 0;
            return;
        }

        if (mods.skillTimer > rottingShogunAttacks.wraithCounter.blockDuration) {
            mods.activeSkill = null;
            boss.specialAttackTimer = 2000;
            mods.animState = 'IDLE';
            mods.hasCountered = false;
        }
        return;
    }

    // Counter Stiffness State
    else if (mods.activeSkill === 'COUNTER_STIFFNESS') {
        mods.skillTimer += 16 * timeScale;
        mods.animState = 'CAST';

        if (mods.skillTimer > rottingShogunAttacks.wraithCounter.stiffnessDuration) {
            mods.animState = 'SLASH';
            triggerShake(30, 10);
            projectiles.push({
                id: `counter_slice_${Date.now()}`, type: 'projectile', owner: 'enemy',
                projectileType: 'SHOGUN_SLASH',
                pos: { x: boss.pos.x, y: boss.pos.y },
                velocity: { x: 0, y: 0 },
                radius: rottingShogunAttacks.wraithCounter.counterRadius,
                color: '#3b82f6', hp: 999, maxHp: 1,
                damage: rottingShogunAttacks.wraithCounter.counterDamage,
                duration: 20, maxDuration: 20
            } as any);

            mods.activeSkill = null;
            boss.specialAttackTimer = rottingShogunAttacks.wraithCounter.cooldown;
            mods.hasCountered = false;
        }
        return;
    }

    if (mods.activeSkill) {
        mods.skillTimer = (mods.skillTimer || 0) + (16 * timeScale);

        // SKILL 1: Void Slash
        if (mods.activeSkill === 'VOID_SLASH') {
            const { windupTime, dashDuration, recoveryTime, damage, slashRadius } = rottingShogunAttacks.voidSlash;

            if (mods.skillTimer < windupTime) {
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
            } else if (mods.skillTimer < windupTime + dashDuration) {
                if (!mods.hasDashed) {
                    mods.hasDashed = true;
                    mods.animState = 'DASH';
                    audioManager.playDash();
                    const angle = Math.atan2(player.pos.y - boss.pos.y, player.pos.x - boss.pos.x);
                    const dashDist = isPhase2 ? rottingShogunAttacks.voidSlash.dashDistance.phase2 : rottingShogunAttacks.voidSlash.dashDistance.phase1;
                    boss.pos.x += Math.cos(angle) * dashDist;
                    boss.pos.y += Math.sin(angle) * dashDist;
                }
            } else if (mods.skillTimer < windupTime + dashDuration + recoveryTime) {
                const slashTime = windupTime + dashDuration + 1000;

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
                            radius: slashRadius, color: '#a855f7', hp: 999, maxHp: 1,
                            damage: damage, duration: 20, maxDuration: 20
                        } as any);
                    }
                }
            } else {
                mods.activeSkill = null;
                boss.specialAttackTimer = isPhase2 ? rottingShogunAttacks.voidSlash.cooldown.phase2 : rottingShogunAttacks.voidSlash.cooldown.phase1;
                mods.animState = 'IDLE';
                mods.hasSlashed = false;
            }
        }

        // SKILL 2: Soul Vortex
        else if (mods.activeSkill === 'SOUL_VORTEX') {
            const { chargeTime, spiritCount, spiritSpeed, spiritDamage, spiritDuration, cooldown } = rottingShogunAttacks.soulVortex;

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

                for (let i = 0; i < spiritCount; i++) {
                    const angle = (Math.PI * 2 / spiritCount) * i;
                    const spawnDist = 40;
                    projectiles.push({
                        id: `soul_${Math.random()}`, type: 'projectile', owner: 'enemy',
                        projectileType: 'GHOST_SPIRIT',
                        pos: { x: boss.pos.x + Math.cos(angle) * spawnDist, y: boss.pos.y + Math.sin(angle) * spawnDist },
                        velocity: { x: Math.cos(angle) * spiritSpeed, y: Math.sin(angle) * spiritSpeed },
                        radius: 12, color: '#d946ef', hp: 999, maxHp: 999, damage: spiritDamage,
                        duration: spiritDuration, maxDuration: spiritDuration,
                        isPhase2: isPhase2
                    } as any);
                }
            }
            else if (mods.skillTimer > chargeTime + 500) {
                mods.activeSkill = null;
                boss.specialAttackTimer = cooldown;
                mods.animState = 'IDLE';
                mods.hasSpawnedVortex = false;
            }
        }
        return;
    }

    // Movement
    const dist = Math.hypot(player.pos.x - boss.pos.x, player.pos.y - boss.pos.y);
    if (dist > 150) {
        const angle = Math.atan2(player.pos.y - boss.pos.y, player.pos.x - boss.pos.x);
        boss.pos.x += Math.cos(angle) * 1.5 * speedMult * timeScale;
        boss.pos.y += Math.sin(angle) * 1.5 * speedMult * timeScale;
        boss.facing = Math.cos(angle) > 0 ? 1 : -1;
    }

    // Reset state
    mods.skillTimer = 0;
    mods.hasDashed = false;
    mods.hasSlashed = false;
    mods.lastSpawn = -1;
    mods.hasCountered = false;

    // Skill selection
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
