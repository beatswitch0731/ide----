import { Entity, GameState } from '@/types';

export const MANTRA_TICKS_PER_STACK = 60;
export const MANTRA_MAX_STACKS = 5;
export const MANTRA_BONUS_PER_STACK = 0.1;

export const MAGE_VULNERABILITY_MULTIPLIER = 1.2;
export const MAGE_WATER_COOLDOWN_MULTIPLIER = 0.8;
export const MAGE_EARTH_BLOCK_CHANCE = 0.2;

export const SOUL_HARVEST_MAX_SOULS = 50;
export const SOUL_HARVEST_SOULS_PER_KNOT = 10;
export const SOUL_HARVEST_MAX_KNOTS = 5;

export const normalizeSoulHarvestCount = (soulCount: number | undefined): number => {
    if (!Number.isFinite(soulCount)) return 0;
    return Math.min(SOUL_HARVEST_MAX_SOULS, Math.max(0, Math.floor(soulCount!)));
};

export const getSoulHarvestKnotCount = (soulCount: number | undefined): number => Math.min(
    SOUL_HARVEST_MAX_KNOTS,
    Math.floor(normalizeSoulHarvestCount(soulCount) / SOUL_HARVEST_SOULS_PER_KNOT),
);

export const getMantraChantingStacks = (player: Entity): number => {
    if (!player.modifiers?.hasMantraChanting) return 0;

    return Math.min(
        MANTRA_MAX_STACKS,
        Math.floor(Math.max(0, player.stationaryTimer || 0) / MANTRA_TICKS_PER_STACK),
    );
};

/**
 * Target-side damage multiplier. This is deliberately separate from stun so a
 * vulnerable enemy keeps moving and acting normally.
 */
export const getIncomingDamageMultiplier = (target: Entity): number => {
    if ((target.mageVulnerableTimer || 0) <= 0) return 1;
    return Math.max(1, target.mageVulnerableMultiplier || MAGE_VULNERABILITY_MULTIPLIER);
};

export const applyDamageToEnemy = (target: Entity, rawDamage: number): number => {
    const safeDamage = Number.isFinite(rawDamage) ? Math.max(0, rawDamage) : 0;
    const dealtDamage = safeDamage * getIncomingDamageMultiplier(target);
    target.hp -= dealtDamage;
    return dealtDamage;
};

export const calculateRangeMultiplier = (player: Entity): number => {
    const baseRangeMultiplier = player.modifiers?.rangeMult || 1;
    return baseRangeMultiplier + getMantraChantingStacks(player) * MANTRA_BONUS_PER_STACK;
};

/** Water is the agile Five-Elements stance: it shortens newly committed
 * Xuanshi skill cooldowns without mutating already-running timers. */
export const calculateMageSkillCooldownMultiplier = (player: Entity): number => {
    const baseMultiplier = player.modifiers?.fireRateMult || 1;
    const waterMultiplier = player.modifiers?.hasFiveElements
        && player.fiveElementsPhase === 2
        ? MAGE_WATER_COOLDOWN_MULTIPLIER
        : 1;
    return Math.max(0.45, baseMultiplier * waterMultiplier);
};

/** Earth is the defensive Five-Elements stance. It contributes a separate
 * physical block roll so paper-clone/void-armour ownership stays unchanged. */
export const getMageFiveElementBlockChance = (player: Entity): number => (
    player.modifiers?.hasFiveElements && player.fiveElementsPhase === 4
        ? MAGE_EARTH_BLOCK_CHANCE
        : 0
);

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
    modMult += getMantraChantingStacks(player) * MANTRA_BONUS_PER_STACK;
    // Five Elements Cycle
    if (mods.hasFiveElements && player.fiveElementsPhase !== undefined) {
        if (player.fiveElementsPhase === 0) modMult += 0.2; // Metal: Sharpness
        if (player.fiveElementsPhase === 3) modMult += 0.3; // Fire: Explosion
    }
    // Soul Harvest
    if (mods.hasSoulHarvest && mods.soulCount) {
        const soulBonus = getSoulHarvestKnotCount(mods.soulCount) * 0.01;
        modMult += soulBonus;
    }

    // 3. Global Level Scaling
    return (1 + (stats.level * 0.1)) * modMult;
};
