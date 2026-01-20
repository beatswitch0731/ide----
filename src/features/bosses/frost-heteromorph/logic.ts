/**
 * Frost Heteromorph Logic
 * 极寒异构体 AI 与技能逻辑
 */

import { Entity, BossType } from '@/types';
import { AudioSystem } from '@/services/audioSystem';
import { frostHeteromorphConfig } from './config';

export const updateFrostHeteromorph = (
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
    const speedMult = isPhase2 ? 1.3 : 1.0;

    // Floating/Glitch Movement
    const dist = Math.hypot(player.pos.x - boss.pos.x, player.pos.y - boss.pos.y);
    if (dist > 250 && mods.animState !== 'ATTACK' && mods.animState !== 'CAST') {
        const angle = Math.atan2(player.pos.y - boss.pos.y, player.pos.x - boss.pos.x);
        boss.pos.x += Math.cos(angle) * 1.5 * speedMult * timeScale;
        boss.pos.y += Math.sin(angle) * 1.5 * speedMult * timeScale;
        // Glitch teleport occasionally
        if (Math.random() < 0.01) {
            boss.pos.x += (Math.random() - 0.5) * 50;
            boss.pos.y += (Math.random() - 0.5) * 50;
            spawnGlitchParticles(boss.pos, particles);
        }
        mods.animState = 'MOVE';
    } else if (mods.animState !== 'ATTACK' && mods.animState !== 'CAST') {
        mods.animState = 'IDLE';
    }

    // Active Skill Handling
    if (mods.activeSkill) {
        mods.skillTimer = (mods.skillTimer || 0) + (16 * timeScale);

        // SKILL 1: Spike Projection (Linear Projectiles)
        if (mods.activeSkill === 'SPIKE_PROJECTION') {
            const windup = 800;
            if (mods.skillTimer < windup) {
                mods.animState = 'ATTACK';
            } else if (!mods.hasShotSpikes) {
                mods.hasShotSpikes = true;
                audioManager.playShoot();

                const count = isPhase2 ? 5 : 3;
                const baseAngle = Math.atan2(player.pos.y - boss.pos.y, player.pos.x - boss.pos.x);

                for (let i = 0; i < count; i++) {
                    const angle = baseAngle + (i - (count - 1) / 2) * 0.3;
                    projectiles.push({
                        id: `ice_spike_${Date.now()}_${i}`, type: 'projectile', owner: 'enemy',
                        projectileType: 'BULLET', // Or custom ice spike type
                        pos: { x: boss.pos.x, y: boss.pos.y },
                        velocity: { x: Math.cos(angle) * 8, y: Math.sin(angle) * 8 },
                        radius: 8, color: '#3b82f6', hp: 999, damage: 25, duration: 80
                    } as any);
                }
            } else if (mods.skillTimer > windup + 300) {
                mods.activeSkill = null;
                boss.specialAttackTimer = isPhase2 ? 1500 : 2000;
                mods.hasShotSpikes = false;
                mods.animState = 'IDLE';
            }
        }

        // SKILL 2: Ice Nova (Radial Burst)
        else if (mods.activeSkill === 'ICE_NOVA') {
            const windup = 1000;
            if (mods.skillTimer < windup) {
                mods.animState = 'CAST';
                if (Math.random() < 0.1) spawnGlitchParticles(boss.pos, particles);
            } else if (!mods.hasNova) {
                mods.hasNova = true;
                triggerShake(20, 20);
                audioManager.playChargeReady();
                addFloatingText("零度爆发!", boss.pos.x, boss.pos.y - 120, '#06b6d4', 2.0);

                const spikes = 16;
                for (let i = 0; i < spikes; i++) {
                    const angle = (i / spikes) * Math.PI * 2;
                    projectiles.push({
                        id: `nova_${Date.now()}_${i}`, type: 'projectile', owner: 'enemy',
                        projectileType: 'BLIZZARD',
                        pos: { x: boss.pos.x, y: boss.pos.y },
                        velocity: { x: Math.cos(angle) * 5, y: Math.sin(angle) * 5 },
                        radius: 12, color: '#ffffff', hp: 999, damage: 30, duration: 90
                    } as any);
                }
            } else if (mods.skillTimer > windup + 500) {
                mods.activeSkill = null;
                boss.specialAttackTimer = isPhase2 ? 3000 : 4000;
                mods.hasNova = false;
                mods.animState = 'IDLE';
            }
        }
        return;
    }

    // AI Decision
    if (boss.specialAttackTimer !== undefined && boss.specialAttackTimer <= 0) {
        const r = Math.random();
        if (r < 0.6) {
            mods.activeSkill = 'SPIKE_PROJECTION';
            addFloatingText("冰刺投影", boss.pos.x, boss.pos.y - 120, '#3b82f6', 1.5);
        } else {
            mods.activeSkill = 'ICE_NOVA';
            addFloatingText("核心过载", boss.pos.x, boss.pos.y - 120, '#ffffff', 1.5);
        }
        boss.specialAttackTimer = 99999;
    } else {
        boss.specialAttackTimer -= (16 * timeScale);
    }
};

const spawnGlitchParticles = (pos: any, particles: any[]) => {
    particles.push({
        id: `glitch_${Math.random()}`, type: 'particle',
        pos: { x: pos.x + (Math.random() - 0.5) * 40, y: pos.y + (Math.random() - 0.5) * 40 },
        velocity: { x: 0, y: 0 },
        radius: Math.random() * 4, color: '#06b6d4', duration: 10
    } as any);
}
