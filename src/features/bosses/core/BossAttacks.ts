/**
 * Boss Attacks - Boss 技能攻击系统
 * 
 * 从 systems/boss/bossAttacks.ts 迁移
 */

import { Entity, BossType, BossState } from '../../../../types';
import { AudioSystem } from '../../../../services/audioSystem';
import { updateDevilBoy } from '../devil-boy/logic';
import { updateRottingShogun } from '../rotting-shogun/logic';

export const performBossAttack = (
    boss: Entity,
    player: Entity,
    projectiles: Entity[],
    particles: Entity[],
    audioManager: AudioSystem,
    addFloatingText: any,
    triggerShake: any,
    timeScale: number = 1.0
) => {
    if (timeScale <= 0) return;

    if (!boss.modifiers) boss.modifiers = {} as any;
    const mods = boss.modifiers as any;

    const now = Date.now();

    if (!boss.specialAttackTimer) {
        boss.specialAttackTimer = 2000;
        mods.nextAttack = Math.random();
    }

    if (mods.activeSkill) {
        if (boss.bossType === BossType.TOXIC_TITAN) {
            performTitanAttack(boss, player, projectiles, particles, audioManager, addFloatingText, triggerShake, boss.bossState === BossState.PHASE_2, 0, timeScale);
        } else if (boss.bossType === BossType.DEVIL_BOY) {
            updateDevilBoy(boss, player, projectiles, particles, audioManager, addFloatingText, triggerShake, boss.bossState === BossState.PHASE_2, 0, timeScale);
        } else if (boss.bossType === BossType.SHOGUN) {
            updateRottingShogun(boss, player, projectiles, particles, audioManager, addFloatingText, triggerShake, boss.bossState === BossState.PHASE_2, 0, timeScale);
        }
        return;
    }

    boss.specialAttackTimer -= 16 * timeScale;

    const windupTime = 60 * 16;

    if (boss.specialAttackTimer > 0 && boss.specialAttackTimer < windupTime) {
        const nextRoll = mods.nextAttack || 0.5;
        const isPhase2 = boss.bossState === BossState.PHASE_2;

        if (boss.bossType === BossType.TOXIC_TITAN || boss.bossType === BossType.DEVIL_BOY) {
            if (nextRoll < 0.45) {
                mods.animState = 'CAST';
            } else if (nextRoll < 0.75) {
                mods.animState = 'SMASH';
            } else if (isPhase2) {
                mods.animState = 'ROAR';
            } else {
                mods.animState = 'CAST';
            }
        }
    } else if (boss.specialAttackTimer > windupTime) {
        mods.animState = 'IDLE';
    }

    if (boss.specialAttackTimer > 0) return;

    const currentRoll = mods.nextAttack ?? Math.random();
    mods.nextAttack = Math.random();
    mods.animState = 'IDLE';

    const isPhase2 = boss.bossState === BossState.PHASE_2;

    if (boss.bossType === BossType.SHOGUN) {
        updateRottingShogun(boss, player, projectiles, particles, audioManager, addFloatingText, triggerShake, isPhase2, currentRoll, timeScale);
    } else if (boss.bossType === BossType.CONSTRUCT) {
        performConstructAttack(boss, player, projectiles, particles, audioManager, addFloatingText, triggerShake, isPhase2);
        boss.specialAttackTimer = (isPhase2 ? 1500 : 2500) + Math.random() * 1000;
    } else if (boss.bossType === BossType.TOXIC_TITAN) {
        performTitanAttack(boss, player, projectiles, particles, audioManager, addFloatingText, triggerShake, isPhase2, currentRoll, timeScale);
    } else if (boss.bossType === BossType.DEVIL_BOY) {
        updateDevilBoy(boss, player, projectiles, particles, audioManager, addFloatingText, triggerShake, isPhase2, currentRoll, timeScale);
    }
};

const performTitanAttack = (
    boss: Entity, player: Entity, projectiles: Entity[], particles: Entity[],
    audioManager: AudioSystem, addFloatingText: any, triggerShake: any, isPhase2: boolean,
    roll: number,
    timeScale: number = 1.0
) => {
    if (timeScale <= 0) return;

    const mods = boss.modifiers as any;
    const speedMult = isPhase2 ? 1.5 : 1.4;

    if (mods.activeSkill) {
        mods.skillTimer = (mods.skillTimer || 0) + (16 * timeScale);

        if (mods.activeSkill === 'BIO_MISSILE') {
            const fireInterval = 100;
            const totalShots = isPhase2 ? 8 : 5;

            const currentShot = Math.floor(mods.skillTimer / fireInterval);
            if (currentShot > (mods.lastShotIndex ?? -1) && currentShot < totalShots) {
                mods.lastShotIndex = currentShot;

                const dist = Math.hypot(player.pos.x - boss.pos.x, player.pos.y - boss.pos.y);
                const flightTime = dist / (6 * speedMult);
                const predictX = player.pos.x + (player.velocity.x || 0) * flightTime * 0.5;
                const predictY = player.pos.y + (player.velocity.y || 0) * flightTime * 0.5;

                let angle = Math.atan2(predictY - boss.pos.y, predictX - boss.pos.x);
                angle += (Math.random() - 0.5) * 0.2;

                const speed = 6 * speedMult;

                projectiles.push({
                    id: Math.random().toString(), type: 'projectile', owner: 'enemy',
                    projectileType: 'BIO_MISSILE',
                    pos: { ...boss.pos },
                    velocity: { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed },
                    radius: 16,
                    color: isPhase2 ? '#ef4444' : '#39ff14',
                    hp: 999, maxHp: 999, damage: 30, duration: 200
                });
                audioManager.playShoot();
            }

            if (currentShot >= totalShots) {
                mods.activeSkill = null;
                boss.specialAttackTimer = (isPhase2 ? 1500 : 2500) + Math.random() * 1000;
                mods.animState = 'IDLE';
            }
        }
        else if (mods.activeSkill === 'ROOT_SPIKE') {
            const rings = [
                { dist: 80, count: 4, time: 0 },
                { dist: 160, count: 6, time: 400 },
                { dist: 240, count: 8, time: 800 },
                { dist: 320, count: 10, time: 1200 },
                { dist: 400, count: 12, time: 1600 }
            ];

            for (let i = 0; i < rings.length; i++) {
                const ring = rings[i];
                if (mods.skillTimer >= ring.time && !(mods.firedRings || []).includes(i)) {
                    if (!mods.firedRings) mods.firedRings = [];
                    mods.firedRings.push(i);

                    audioManager.playEarthRupture();
                    triggerShake(5, 5);

                    for (let j = 0; j < ring.count; j++) {
                        const angle = (j / ring.count) * Math.PI * 2 + (i * 0.15);
                        const targetX = boss.pos.x + Math.cos(angle) * ring.dist;
                        const targetY = boss.pos.y + Math.sin(angle) * ring.dist;

                        projectiles.push({
                            id: Math.random().toString(), type: 'projectile', owner: 'enemy',
                            projectileType: 'ROOT_SPIKE',
                            pos: { x: targetX, y: targetY },
                            velocity: { x: 0, y: 0 },
                            radius: 45 + i * 8,
                            color: '#22c55e', hp: 999, maxHp: 999,
                            damage: 17,
                            duration: 120, rotation: -Math.PI / 2
                        });
                    }
                }
            }
            if (mods.skillTimer > 2000) {
                mods.activeSkill = null;
                boss.specialAttackTimer = (isPhase2 ? 1500 : 2500) + Math.random() * 1000;
                mods.animState = 'IDLE';
            }
        }
        else if (mods.activeSkill === 'CATACLYSM_NOVA') {
            const bulbColor = isPhase2 ? '#ef4444' : '#4ade80';
            const bulbCount = isPhase2 ? 8 : 6;

            if (mods.skillTimer < 32) {
                addFloatingText("! 神经毒素绽放 !", boss.pos.x, boss.pos.y - 120, bulbColor, 3.0);
                audioManager.playChargeReady();
                triggerShake(20, 20);

                for (let i = 0; i < bulbCount; i++) {
                    const angle = (i / bulbCount) * Math.PI * 2 + Math.random() * 0.5;
                    const dist = 150 + Math.random() * 200;
                    const targetX = boss.pos.x + Math.cos(angle) * dist;
                    const targetY = boss.pos.y + Math.sin(angle) * dist;

                    projectiles.push({
                        id: Math.random().toString(),
                        type: 'projectile',
                        owner: 'enemy',
                        projectileType: 'VENOM_BULB',
                        pos: { x: targetX, y: targetY },
                        velocity: { x: 0, y: 0 },
                        radius: 45,
                        color: bulbColor,
                        hp: 999, maxHp: 999,
                        damage: 0,
                        duration: 180,
                        maxDuration: 180
                    });
                }
            }

            if (mods.skillTimer > 500 && mods.skillTimer < 2800 && mods.skillTimer % 400 < 16) {
                triggerShake(5, 5);
            }

            if (mods.skillTimer > 3500) {
                mods.activeSkill = null;
                boss.specialAttackTimer = (isPhase2 ? 2000 : 3000) + Math.random() * 1000;
                mods.animState = 'IDLE';
            }
        }

        return;
    }

    if (roll < 0.45) {
        addFloatingText(isPhase2 ? "等离子导弹!" : "生化导弹!", boss.pos.x, boss.pos.y - 80, isPhase2 ? '#ef4444' : '#39ff14', 2.0);
        mods.activeSkill = 'BIO_MISSILE';
        mods.skillTimer = 0;
        mods.lastShotIndex = -1;
    }
    else if (roll < 0.75) {
        addFloatingText("腐败根须!", boss.pos.x, boss.pos.y - 80, '#22c55e', 2.0);
        triggerShake(20, 30);
        mods.activeSkill = 'ROOT_SPIKE';
        mods.skillTimer = 0;
        mods.firedRings = [];
    }
    else {
        mods.activeSkill = 'CATACLYSM_NOVA';
        mods.skillTimer = 0;
        mods.detonated = false;
    }
};

const performConstructAttack = (
    boss: Entity, player: Entity, projectiles: Entity[], particles: Entity[],
    audioManager: AudioSystem, addFloatingText: any, triggerShake: any, isPhase2: boolean
) => {
    const roll = Math.random();

    if (roll < 0.5) {
        addFloatingText("歼灭模式", boss.pos.x, boss.pos.y - 80, '#38bdf8', 1.5);
        audioManager.playChargeReady();
        const beams = isPhase2 ? 4 : 2;
        const offset = Math.random() * Math.PI;
        for (let i = 0; i < beams; i++) {
            const a = offset + (i / beams) * Math.PI * 2;
            projectiles.push({
                id: Math.random().toString(), type: 'projectile', owner: 'enemy',
                projectileType: 'BEAM',
                pos: { ...boss.pos }, velocity: { x: Math.cos(a) * 2, y: Math.sin(a) * 2 },
                radius: 10, color: '#38bdf8', hp: 999, maxHp: 999, damage: 1, duration: 60
            });
            for (let k = 0; k < 5; k++) {
                projectiles.push({
                    id: Math.random().toString(), type: 'projectile', owner: 'enemy',
                    projectileType: 'BULLET',
                    pos: { ...boss.pos }, velocity: { x: Math.cos(a) * (5 + k * 2), y: Math.sin(a) * (5 + k * 2) },
                    radius: 6, color: '#bae6fd', hp: 1, maxHp: 1, damage: 20, duration: 60
                });
            }
        }
    }
    else {
        addFloatingText("核心过载", boss.pos.x, boss.pos.y - 80, '#fff', 1.5);
        const count = 16;
        for (let i = 0; i < count; i++) {
            const angle = (i / count) * Math.PI * 2 + (Math.random() * 0.2);
            const speed = 4 + Math.random() * 4;
            projectiles.push({
                id: Math.random().toString(), type: 'projectile', owner: 'enemy',
                projectileType: 'BLIZZARD',
                pos: { x: boss.pos.x, y: boss.pos.y },
                velocity: { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed },
                radius: 15, color: '#e0f2fe', hp: 999, maxHp: 999, damage: 15, duration: 100
            });
        }
    }
};
