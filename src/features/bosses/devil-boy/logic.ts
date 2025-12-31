/**
 * Devil Boy Boss - Logic (AI & Skills)
 * 恶魔小子 Boss AI 与技能逻辑
 * 
 * 从 systems/bosses/DevilBoy.ts 提取的逻辑代码
 */

import { Entity } from '../../../../types';
import { AudioSystem } from '../../../../services/audioSystem';
import { devilBoyAttacks } from './attacks';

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
    const speedMult = isPhase2 ? 1.6 : 1.3;

    if (mods.activeSkill) {
        mods.skillTimer = (mods.skillTimer || 0) + (16 * timeScale);

        // SKILL 1: INFERNO SURGE
        if (mods.activeSkill === 'INFERNO_SURGE') {
            const { windupTime, dashDuration, speedMultiplier } = devilBoyAttacks.infernoSurge;
            const windup = windupTime;
            const duration = dashDuration;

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
            } else if (mods.skillTimer < windup + duration) {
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
                        type: 'particle',
                        particleType: 'EMBER',
                        pos: { x: boss.pos.x + (Math.random() - 0.5) * 40, y: boss.pos.y + (Math.random() - 0.5) * 20 },
                        velocity: { x: (Math.random() - 0.5) * 2, y: (Math.random() - 0.5) * 2 - 2 },
                        radius: 5 + Math.random() * 8,
                        color: Math.random() > 0.3 ? '#f97316' : '#fff',
                        hp: 0,
                        maxHp: 0,
                        duration: 30,
                        alpha: 0.9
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
            const { windupTime, spawnInterval, duration, tridentCount, tridentDamage, tridentRadius, spreadRadius } = devilBoyAttacks.hellfireRain;

            if (mods.skillTimer > windupTime) {
                const activeTime = mods.skillTimer - windupTime;
                const currentIndex = Math.floor(activeTime / spawnInterval);

                if (currentIndex > (mods.lastTridentIndex ?? -1) && currentIndex < tridentCount) {
                    mods.lastTridentIndex = currentIndex;
                    const angle = Math.random() * Math.PI * 2;
                    const dist = Math.random() * spreadRadius;
                    projectiles.push({
                        id: `trident_rain_${Math.random()}`,
                        type: 'projectile',
                        owner: 'enemy',
                        projectileType: 'TRIDENT_RAIN',
                        pos: { x: player.pos.x + Math.cos(angle) * dist, y: player.pos.y + Math.sin(angle) * dist },
                        velocity: { x: 0, y: 0 },
                        radius: tridentRadius,
                        color: '#facc15',
                        hp: 999,
                        maxHp: 999,
                        damage: tridentDamage,
                        duration: 120,
                        maxDuration: 120
                    });
                    audioManager.playShoot();
                }
            }

            if (mods.skillTimer > windupTime + duration + 1000) {
                mods.activeSkill = null;
                boss.specialAttackTimer = (isPhase2 ? 1500 : 2500) + Math.random() * 1000;
                mods.animState = 'IDLE';
            }
        }

        // SKILL 3: VOID SHRIEK
        else if (mods.activeSkill === 'VOID_SHRIEK') {
            const { rippleInterval, pushRadius, pushForce, damage, stunRadius } = devilBoyAttacks.voidShriek;
            const rippleCount = isPhase2 ? devilBoyAttacks.voidShriek.rippleCount.phase2 : devilBoyAttacks.voidShriek.rippleCount.phase1;

            const currentRipple = Math.floor(mods.skillTimer / rippleInterval);
            if (currentRipple > (mods.lastRippleIndex ?? -1) && currentRipple < rippleCount) {
                mods.lastRippleIndex = currentRipple;
                triggerShake(40, 30);
                audioManager.playExplosion();

                const dist = Math.hypot(player.pos.x - boss.pos.x, player.pos.y - boss.pos.y);
                if (dist < pushRadius) {
                    const angle = Math.atan2(player.pos.y - boss.pos.y, player.pos.x - boss.pos.x);
                    const forceMult = (1 - dist / pushRadius);
                    const force = forceMult * pushForce;
                    player.velocity.x += Math.cos(angle) * force;
                    player.velocity.y += Math.sin(angle) * force;
                    if (dist < stunRadius) {
                        addFloatingText("STUNNED!", player.pos.x, player.pos.y - 50, '#ffffff', 1.0);
                    }
                }

                projectiles.push({
                    id: `void_shriek_${Date.now()}`,
                    type: 'projectile',
                    owner: 'enemy',
                    projectileType: 'SHRIEK_WAVE',
                    pos: { ...boss.pos },
                    velocity: { x: 0, y: 0 },
                    radius: 50,
                    color: '#ef4444',
                    hp: 999,
                    maxHp: 999,
                    damage: damage,
                    duration: 40,
                    maxDuration: 40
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

    // Reset skill state
    mods.skillTimer = 0;
    mods.playedCharge = false;
    mods.hasDashed = false;
    mods.lastTridentIndex = -1;
    mods.lastRippleIndex = -1;

    // Select new skill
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
