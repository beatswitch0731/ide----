import { CombatContext } from '@/systems/combatSystem';
import { Entity, CharacterClass } from '@/types';
import { inputManager } from '@/src/features/input/InputManager';
import NewAudioManager from '@/services/AudioManager';
import { calculateDamageMultiplier } from '@/src/features/combat/DamageLogic';
import { renderInkSlash } from './SwordsmanSkillRenderer';

/**
 * Handle Swordsman (Samurai) Logic
 * Main entry point called by combatSystem
 */
export const updateSwordsman = (ctx: CombatContext, dt: number) => {
    const { player, enemies, projectiles, particles, stats, audioManager, addFloatingText } = ctx;

    // Ensure Swordsman specific state exists
    if (!player.swordsmanState) {
        player.swordsmanState = {
            bladeIntent: 0, // Passive: Sword Intent
            skill1: { active: false },
            skill2: { active: false, orbitSpeed: 1.0 },
            skill3: { active: false },
            skill4: { active: false }
        };
    }

    handlePassive(ctx, dt);
    handleSkill1(ctx, dt);
    handleSkill2(ctx, dt); // Flying Swords
    handleSkill3(ctx, dt);
    handleSkill4(ctx, dt);
};

// =========================================================================
// PASSIVE: SWORD INTENT (剑意)
// =========================================================================
const handlePassive = (ctx: CombatContext, dt: number) => {
    // Basic logic: Gain intent on hit (handled in damage logic usually, but we can simulate decay here)
    // TODO: Implement decay or special effects
};

// =========================================================================
// SKILL 1: INK SHADOW / ROLLING INK
// =========================================================================
const handleSkill1 = (ctx: CombatContext, dt: number) => {
    const { player, projectiles, stats, particles } = ctx;
    const now = Date.now();

    // Logic for "Rolling Ink" (Nunu W)
    if (player.swordsmanState?.skill1.active) {
        // CHARGING STATE (Ball is rolling)
        const chargeDuration = now - (player.swordsmanState.skill1.chargeStart || now);

        // 1. Grow Speed
        // Acceleration: Base 1.0 -> Max 2.5 over 5 seconds
        const speedBoost = Math.min(1.5, chargeDuration / 3000) * 1.5;

        // 2. Grow Interaction Radius
        // Visuals should match radius. 
        // We might simply attach a PROJECTILE to the player that grows?
        // Or render it via SwordsmanRenderer (preferred for "Hero turns into ball")

        // For simplicity: Spawn/Update a "Shield/Hurtbox" projectile attached to player

        // Let's modify player mechanics directly for the "feel"
        // Force movement? No, simpler to just boost stats and add inertia (later).
        // For now: Just visualize growth and speed.

        if (chargeDuration % 100 < 16) {
            // Trail particles
            particles.push({
                id: Math.random().toString(), type: 'particle',
                pos: { x: player.pos.x + (Math.random() - 0.5) * 20, y: player.pos.y + (Math.random() - 0.5) * 20 },
                velocity: { x: 0, y: 0 },
                radius: 15 + (chargeDuration / 100), // Grows
                color: 'rgba(0,0,0,0.3)',
                hp: 0, maxHp: 0, duration: 40
            });
        }
    }
};

export const triggerSwordsmanSkill = (ctx: CombatContext, slotIndex: number) => {
    const { player, stats, audioManager, addFloatingText } = ctx;
    const now = Date.now();
    const mods = player.modifiers || {};

    if (slotIndex === 0) { // S1
        // Choice A: Rolling Ink (Charge Logic)
        if (mods.rollingInk) {
            if (player.swordsmanState!.skill1.active) return; // Already rolling

            player.swordsmanState!.skill1 = { active: true, chargeStart: now };
            addFloatingText("墨影滚石!", player.pos.x, player.pos.y - 60, '#000000', 2.0);
            NewAudioManager.playChargeReady();
            // Logic: While active, wait for Release to launch
            return;
        }

        // Default / Choice B (Instant Slash)
        // ... (Legacy Logic or Tsunami)
    }
};

export const releaseSwordsmanSkill = (ctx: CombatContext, slotIndex: number) => {
    const { player, projectiles, stats, audioManager, addFloatingText, mouse, camera, zoom } = ctx;
    const now = Date.now();
    const mods = player.modifiers || {};
    const damageMult = calculateDamageMultiplier(player, stats);

    if (slotIndex === 0) { // S1 Release
        if (mods.rollingInk && player.swordsmanState?.skill1.active) {
            // LAUNCH BALL
            const chargeStart = player.swordsmanState.skill1.chargeStart || now;
            const duration = now - chargeStart;
            const power = Math.min(1.0, duration / 3000); // 0 to 1 charge

            const worldMouseX = (mouse.x / (zoom || 1)) + camera.x;
            const worldMouseY = (mouse.y / (zoom || 1)) + camera.y;
            const angle = Math.atan2(worldMouseY - player.pos.y, worldMouseX - player.pos.x);

            addFloatingText("去吧!!", player.pos.x, player.pos.y - 60, '#000000', 2.5);
            NewAudioManager.playShinraTensei(); // Big impact sound

            projectiles.push({
                id: Math.random().toString(), type: 'projectile', projectileType: 'INK_BALL',
                pos: { x: player.pos.x, y: player.pos.y },
                velocity: { x: Math.cos(angle) * (15 + power * 15), y: Math.sin(angle) * (15 + power * 15) }, // Fast!
                radius: 40 + (power * 80), // 40 -> 120 radius
                color: '#000000',
                hp: 999, maxHp: 999,
                damage: stats.currentDamage * (2.0 + power * 4.0) * damageMult, // 2x -> 6x Damage
                duration: 120, // 2 Seconds travel
                piercing: true,
                knockback: 15 + power * 20
            });

            player.swordsmanState.skill1.active = false;

            // Cooldown
            if (!player.cooldowns) player.cooldowns = {};
            player.cooldowns['s1'] = now + 8000; // 8s Cooldown
        }
    }
};

// =========================================================================
// SKILL 2: FLYING SWORDS (御剑)
// =========================================================================
const handleSkill2 = (ctx: CombatContext, dt: number) => {
    const { player, projectiles, stats, enemies } = ctx;

    // 1. Check if S2 key is held (Charge/Accelerate)
    // We need access to input for "Hold" mechanic. 
    // Assuming combatSystem passes/handles input state or we check cooldowns/flags.

    // Current combatSystem S2 logic involves 'player.skillState' for Charging.
    // We will migrate that logic here.
};

// =========================================================================
// SKILL 3: SWORD DOMAIN
// =========================================================================
const handleSkill3 = (ctx: CombatContext, dt: number) => {
    // Placeholder
};

// =========================================================================
// SKILL 4: OMNISLASH
// =========================================================================
const handleSkill4 = (ctx: CombatContext, dt: number) => {
    // Logic for Omnislash sequence
};
