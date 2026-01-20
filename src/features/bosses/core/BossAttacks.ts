/**
 * Boss Attacks - Boss 技能攻击系统
 * 
 * 从 systems/boss/bossAttacks.ts 迁移
 */

import { Entity, BossType, BossState } from '@/types';
import { AudioSystem } from '@/services/audioSystem';
import { updateDevilBoy } from '../devil-boy/logic';
import { updateRottingShogun } from '../rotting-shogun/logic';
import { updateToxicTitan } from '../toxic-titan/logic';
import { updateFrostHeteromorph } from '../frost-heteromorph/logic';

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

    // Direct delegation to new Logic Modules based on BossType
    const isPhase2 = boss.bossState === BossState.PHASE_2;
    const currentRoll = mods.nextAttack ?? Math.random();

    if (boss.bossType === BossType.SHOGUN) {
        updateRottingShogun(boss, player, projectiles, particles, audioManager, addFloatingText, triggerShake, isPhase2, currentRoll, timeScale);
    }
    else if (boss.bossType === BossType.DEVIL_BOY) {
        updateDevilBoy(boss, player, projectiles, particles, audioManager, addFloatingText, triggerShake, isPhase2, currentRoll, timeScale);
    }
    else if (boss.bossType === BossType.TOXIC_TITAN) {
        updateToxicTitan(boss, player, projectiles, particles, audioManager, addFloatingText, triggerShake, isPhase2, currentRoll, timeScale);
    }
    else if (boss.bossType === BossType.CONSTRUCT || boss.bossType === 'FROST_HETEROMORPH' as any) {
        // Map legacy CONSTRUCT to new Frost Heteromorph logic
        updateFrostHeteromorph(boss, player, projectiles, particles, audioManager, addFloatingText, triggerShake, isPhase2, currentRoll, timeScale);
    }

    // Reset roll if needed (logic modules handle their own timer resets essentially, but we keep this for safety)
    if (boss.specialAttackTimer <= 0) {
        mods.nextAttack = Math.random();
    }
};
