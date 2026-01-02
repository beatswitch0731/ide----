import { Entity, GameState } from '@/types';

/**
 * Centralized Damage Multiplier Calculation
 * Refactored from combatSystem.ts
 */
export const calculateDamageMultiplier = (player: Entity, stats: GameState): number => {
    const mods = player.modifiers || {} as any;
    let modMult = (mods.damageMult || 1);

    // 1. Buffs (Camp System)
    if (player.activeBuffs && player.activeBuffs['VIOLENCE']) {
        modMult += 0.5; // +50% Damage from Violence Buff
    }

    // 2. Class Passives / Logic
    // Mantra Chanting (Stationary Buff)
    if (mods.hasMantraChanting && player.stationaryTimer && player.stationaryTimer > 60) {
        modMult += 0.5; // +50% Damage while channeled
    }
    // Five Elements Cycle
    if (mods.hasFiveElements && player.fiveElementsPhase !== undefined) {
        if (player.fiveElementsPhase === 0) modMult += 0.2; // Metal: Sharpness
        if (player.fiveElementsPhase === 3) modMult += 0.3; // Fire: Explosion
    }
    // Soul Harvest
    if (mods.hasSoulHarvest && mods.soulCount) {
        const soulBonus = Math.min(0.5, Math.floor(mods.soulCount / 10) * 0.01);
        modMult += soulBonus;
    }

    // 3. Global Level Scaling
    return (1 + (stats.level * 0.1)) * modMult;
};
