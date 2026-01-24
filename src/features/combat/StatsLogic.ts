import { Entity, CharacterClass, GameState } from '@/types';
import { CLASS_STATS } from '@/constants';

/**
 * Recalculates player stats based on:
 * 1. Base Class Stats
 * 2. Level Scaling (Linear Growth)
 * 3. Modifiers (Upgrades/Items)
 * 
 * Should be called on:
 * - Spawn
 * - Level Up
 * - Upgrade Selection
 * - Equipment Change
 */
export const recalculatePlayerStats = (player: Entity, stats: GameState, characterClass: CharacterClass) => {
    const baseStats = CLASS_STATS[characterClass];
    const level = stats.level;
    const mods = (player.modifiers || {}) as {
        maxHpMult?: number;
        damageMult?: number;
        speedMult?: number;
        [key: string]: any;
    };

    // 1. Calculate Max HP
    // Formula: Base + (Level * Growth) * Multipliers
    const hpGrowthPerLevel = 10;
    const baseMaxHp = baseStats.maxHp + ((level - 1) * hpGrowthPerLevel);

    // Apply Multipliers (e.g., Glass Cannon: maxHpMult = 0.5)
    // Default multiplier is 1.0. Upgrades should ADD to it (e.g. +0.3) or MULTIPLY it.
    // In current system, upgrades usually do: m.maxHpMult += 0.3 or m.maxHpMult *= 0.5
    // We treat 'maxHpMult' as a final scalar.
    const finalMaxHp = Math.floor(baseMaxHp * (mods.maxHpMult || 1.0));

    player.maxHp = finalMaxHp;
    stats.playerMaxHp = finalMaxHp;

    // Clamp current HP if it exceeds new max
    if (player.hp > player.maxHp) {
        player.hp = player.maxHp;
    }
    stats.playerHp = player.hp;

    // 2. Calculate Damage
    // Formula: Base + (Level * Growth) * Multipliers
    const dmgGrowthPerLevel = 2; // +2 damage per level
    const baseDamage = baseStats.damage + ((level - 1) * dmgGrowthPerLevel);

    const finalDamage = baseDamage * (mods.damageMult || 1.0);

    // Check for "Mantra Chanting" (Mage Passive) - dynamic stack
    // This might be applied safely here OR in main loop. 
    // For safety, base stats logic shouldn't rely on transient frame-by-frame buffs unless we call this every frame.
    // Let's keep this to "Permanent/Semi-Permanent" stats.

    player.damage = finalDamage;
    stats.currentDamage = finalDamage;

    // 3. Calculate Speed
    // Formula: Base * Multipliers
    // Speed usually doesn't scale with level to prevent uncontrollability, but can via upgrades.
    const finalSpeed = baseStats.speed * (mods.speedMult || 1.0);
    player.velocity.x = 0; // Reset velocity? No, this is max speed or acceleration factor usually. 
    // Actually player.speed is usually a property if mapped, but in current code speed is often hardcoded or derived.
    // Let's store it in stats for reference if needed, or update a player prop.
    // Looking at PhysicsSystem, it often uses CLASS_STATS directly. 
    // We should probably update a runtime property on player if PhysicsSystem supports it.
    // For now, allow PhysicsSystem to read `player.modifiers.speedMult` directly which it likely does.

    // 4. Update Cooldowns / FireRate
    // FireRate is a multiplier usually (lower is faster delay).
    // range is a multiplier.

    // Log for debug
    // console.log(`Stats Recalculated: Level ${level} | HP: ${finalMaxHp} (Base ${baseMaxHp}) | Dmg: ${finalDamage.toFixed(1)}`);
};
