import { CombatContext } from '@/systems/combatSystem';
import { Entity, CharacterClass, PlayerModifiers } from '@/types';
import { inputManager } from '@/src/features/input/InputManager';
import NewAudioManager from '@/services/AudioManager';
import { calculateDamageMultiplier } from '@/src/features/combat/DamageLogic';
import { renderInkSlash } from './SwordsmanSkillRenderer';
import { updateSpiritSwordsActive } from './SwordsmanS2Logic';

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
// PASSIVE: SWORD INTENT (剑意) & IAIDO STANCE (居合)
// =========================================================================
const handlePassive = (ctx: CombatContext, dt: number) => {
    const { player, stats, particles, audioManager, addFloatingText } = ctx;

    // [V5] LEVEL 5 AUTO-UNLOCK: IAIDO STANCE
    if (stats.level >= 5) {
        if (!player.modifiers) player.modifiers = {};
        player.modifiers.unlockIaido = true;
    }

    // IAIDO LOGIC: 3s Idle -> Enter Stance
    if (player.modifiers?.unlockIaido) {
        const now = Date.now();
        // Check if idle (lastShotTime is updated on attack)
        const timeSinceAttack = now - (ctx.lastShotTime || 0);

        // If attacking, reset state
        if (timeSinceAttack < 3000) {
            if (player.isIaidoCharged) {
                // Just lost charge (attacked)
            }
        } else {
            // Idle > 3s
            if (!player.isIaidoCharged) {
                // ENTER STANCE
                player.isIaidoCharged = true;
                addFloatingText("居合", player.pos.x, player.pos.y - 80, '#fbbf24', 1.5);
                NewAudioManager.playSwordUnsheathe();

                // Visual Burst
                spawnLeafParticles(particles, player.pos, 10);
            }

            // Sustain Visuals (Falling Leaves)
            if (Math.random() < 0.1) { // Occasional leaf
                spawnLeafParticles(particles, player.pos, 1);
            }
        }
    }
};

// =========================================================================
// RENDER / PARTICLE HELPERS
// =========================================================================
const spawnLeafParticles = (particles: Entity[], pos: { x: number, y: number }, count: number) => {
    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = 30 + Math.random() * 40;
        const x = pos.x + Math.cos(angle) * dist;
        const y = pos.y + Math.sin(angle) * dist;
        particles.push({
            id: Math.random().toString(), type: 'particle',
            particleType: 'LEAF',
            pos: { x, y },
            velocity: { x: (Math.random() - 0.5) * 0.5, y: 0.5 + Math.random() * 0.5 },
            radius: 4 + Math.random() * 2,
            color: '#fbbf24',
            hp: 0, maxHp: 0, duration: 60 + Math.random() * 30,
            rotation: Math.random() * Math.PI * 2,
            rotationSpeed: (Math.random() - 0.5) * 0.2
        } as any);
    }
}

const spawnSpiritSwords = (ctx: CombatContext, count: number, currentTotal: number) => {
    const { player, projectiles, stats } = ctx;
    const elements: any[] = ['METAL', 'WOOD', 'WATER', 'FIRE', 'EARTH'];
    const colors: any = { METAL: '#f8fafc', WOOD: '#4ade80', WATER: '#38bdf8', FIRE: '#ef4444', EARTH: '#d97706' };

    for (let i = 0; i < count; i++) {
        const idx = currentTotal + i;
        const element = elements[idx % 5];
        projectiles.push({
            id: Math.random().toString(), type: 'projectile', projectileType: 'SPIRIT_SWORD',
            ownerId: player.id,
            pos: { x: player.pos.x, y: player.pos.y },
            velocity: { x: 0, y: 0 },
            radius: 12,
            color: colors[element],
            element: element,
            hp: 999, maxHp: 999,
            damage: stats.currentDamage * 1.5 * (player.modifiers?.damageMult || 1),
            duration: 9999,
            orbitAngle: (idx / 10) * Math.PI * 2,
            orbitRadius: 100 * (player.modifiers?.rangeMult || 1),
            orbitSpeed: 0.08,
            rotation: 0,
            piercing: true,
            swordState: 'ORBIT',
            swordAttackTimer: 0
        } as any);
    }
}

// =========================================================================
// SKILL 1: INK SHADOW (影) / INK RIDER (浪)
// =========================================================================
const handleSkill1 = (ctx: CombatContext, dt: number) => {
    const { player, projectiles, particles, enemies, audioManager, stats, addFloatingText } = ctx;
    const now = Date.now();
    const mods = (player.modifiers || {}) as PlayerModifiers;
    const s1 = player.swordsmanState?.skill1;

    // A: SHADOW ECHO (Mimic Logic)
    if (mods.shadowEcho) {
        if (s1?.cloneId) {
            // Find Clone
            const clone = projectiles.find(p => p.id === s1.cloneId);
            if (!clone || clone.hp <= 0) {
                s1.cloneId = undefined; // Clone died
            } else {
                // MIMIC ATTACK
                // If player is attacking (e.g. just fired), make clone attack too.
                // We check 'swordsmanState.bladeIntent' or 'swordAttackTimer'?
                // Ideally we hook into when player fires. 
                // For now, let's sync their animation frame if possible or use a timer.
                // Simple: If player attacks, clone performs 'Slash' around itself?

                // Let's rely on 'Mimic Cooldown' to prevent spam
                if (player.swordAttackTimer && player.swordAttackTimer > 0 && (!clone.cooldowns || !clone.cooldowns['mimic'])) {
                    // Clone Slash
                    if (!clone.cooldowns) clone.cooldowns = {};
                    clone.cooldowns['mimic'] = now + 500; // 0.5s ICD

                    // Spawn Projectile from Clone
                    // We need to render a slash. 
                    // Logic: Direct Hit check around clone
                    const range = 120 * (mods.rangeMult || 1);
                    enemies.forEach(e => {
                        const dx = e.pos.x - clone.pos.x;
                        const dy = e.pos.y - clone.pos.y;
                        if (dx * dx + dy * dy < range * range) {
                            // Hit
                            e.hp -= stats.currentDamage * 0.5; // 50% Damage from clone
                            addFloatingText((stats.currentDamage * 0.5).toFixed(0), e.pos.x, e.pos.y, '#aaaaaa', 1.0);
                            // VFX
                            particles.push({
                                id: Math.random().toString(), type: 'particle',
                                pos: { x: e.pos.x, y: e.pos.y },
                                velocity: { x: 0, y: 0 },
                                radius: 20, color: '#000000',
                                duration: 20
                            } as any);
                        }
                    });

                    // Play Slash VFX at clone pos (Need generic slash particle?)
                    // For now just some ink particles
                    spawnLeafParticles(particles, clone.pos, 3);
                }
            }
        }
    }

    // B: INK RIDER (Surfing Logic)
    else if (mods.inkRider) {
        if (s1?.active) {
            // SURFING STATE
            // 1. Boost Speed (Handled in Player Logic usually, but we can force modifier here)
            // Actually 'player.modifiers.speedMult' should be updated.
            // Better: Apply velocity directly here if we want "Drift".

            // 2. Collision Damage
            enemies.forEach(e => {
                const dx = e.pos.x - player.pos.x;
                const dy = e.pos.y - player.pos.y;
                const dist = 40; // Hitbox
                if (dx * dx + dy * dy < dist * dist) {
                    // Trample
                    if (!e.cooldowns) e.cooldowns = {};
                    if (!e.cooldowns['trample'] || e.cooldowns['trample'] < now) {
                        e.cooldowns['trample'] = now + 500;
                        const dmg = stats.currentDamage * 2.0;
                        e.hp -= dmg;
                        addFloatingText(dmg.toFixed(0), e.pos.x, e.pos.y, '#000000', 1.5);

                        // Knockback
                        const angle = Math.atan2(dy, dx);
                        e.velocity.x += Math.cos(angle) * 10;
                        e.velocity.y += Math.sin(angle) * 10;

                        NewAudioManager.playIaidoSlash();
                    }
                }
            });

            // 3. Trail
            if (now % 100 < 16) {
                particles.push({
                    id: Math.random().toString(), type: 'particle',
                    pos: { x: player.pos.x, y: player.pos.y + 20 },
                    velocity: { x: 0, y: 0 },
                    radius: 15, color: 'rgba(0,0,0,0.5)',
                    duration: 50
                } as any);
            }
        }
    }

    // Legacy Logic (Rolling Ink)
    else if (player.swordsmanState?.skill1.active) {
        const chargeDuration = now - (player.swordsmanState.skill1.chargeStart || now);
        if (chargeDuration % 100 < 16) {
            // Visuals
        }
    }
};

// =========================================================================
// SKILL 2: FLYING SWORDS (御剑)
// =========================================================================
const handleSkill2 = (ctx: CombatContext, dt: number) => {
    const { player, projectiles, stats, enemies, audioManager } = ctx;
    const s2 = player.swordsmanState?.skill2;
    if (!s2) return;

    // UPDATE ORBITING SWORDS
    const orbitingSwords = projectiles.filter(p => p.projectileType === 'SPIRIT_SWORD' && p.ownerId === player.id && p.swordState === 'ORBIT');
    s2.bladeCount = orbitingSwords.length;

    // CHARGING LOGIC
    if (s2.isCharging) {
        const now = Date.now();
        const chargeDuration = now - (s2.chargeStart || now);

        // SYNERGY: Iaido Fast Charge
        let chargeSpeed = 1.0;
        if (player.isIaidoCharged) chargeSpeed = 3.0; // 3x Speed

        const baseCount = 5;
        // 万剑归宗 (Blade Dance): Max 10 swords, +1 every 250ms (Legacy)
        // S2-B Homing Blades: Also uses 10 max for consistency
        const maxCount = (player.modifiers?.homingBlades || player.modifiers?.bladeDance) ? 10 : 5;

        const effectiveDuration = chargeDuration * chargeSpeed;
        // Legacy formula: +1 sword every 250ms
        const extraSwords = Math.floor(effectiveDuration / 250);
        const targetCount = Math.min(maxCount, baseCount + extraSwords);

        // Spawn new swords if needed
        if (s2.bladeCount! < targetCount) {
            const needed = targetCount - s2.bladeCount!;
            spawnSpiritSwords(ctx, needed, s2.bladeCount!);
            if (needed > 0) {
                NewAudioManager.playSwordUnsheathe();
                NewAudioManager.playCoinPing(); // Legacy audio feedback
            }
        }

        // ACCELERATE ROTATION (Legacy: 0.08 base + chargeProgress * spread)
        const chargeRatio = Math.min(1.0, effectiveDuration / 1000);
        s2.orbitSpeed = 0.08 * (0.6 + chargeRatio); // Legacy formula
        s2.chargeProgress = chargeRatio; // Store for release logic
    } else {
        s2.orbitSpeed = 0.08;
    }

    orbitingSwords.forEach(p => {
        p.orbitSpeed = s2.orbitSpeed;
        // Legacy: Attack speed scales with charge
        p.attackSpeedMult = 1.0 + (s2.chargeProgress || 0) * 2.0;
    });

    // [V5] UPDATE SPLIT STATES (Barrier / Interceptor)
    updateSpiritSwordsActive(ctx, dt);
};

// =========================================================================
// SKILL 3 & 4 PLACEHOLDERS
// =========================================================================
// =========================================================================
// SKILL 3: DRAGON ASCENT (升龙)
// =========================================================================
const handleSkill3 = (ctx: CombatContext, dt: number) => {
    const { player, projectiles, enemies, particles, stats } = ctx;
    const s3 = player.swordsmanState?.skill3;
    const mods = (player.modifiers || {}) as PlayerModifiers;

    if (!s3 || !s3.active) return;

    const now = Date.now();

    // Check Duration
    if (s3.duration && s3.duration > 0) {
        s3.duration -= dt;
        if (s3.duration <= 0) s3.active = false;
    }

    // A: WIND GOD (Tornado Logic)
    if (mods.windGod || (!mods.thunderGod)) {
        // Tornado is a projectile, so we rely on projectile update loop usually.
        // But if we need "Pull" logic, we do it here or on the projectile logic.
        // Let's assume we spawned a 'TORNADO' projectile in trigger.
        // Here we can do the PULL effect if the projectile exists.
        projectiles.forEach(p => {
            if (p.projectileType === 'TORNADO' && p.ownerId === player.id) {
                // Pull Enemies
                const range = 200;
                enemies.forEach(e => {
                    const dx = p.pos.x - e.pos.x;
                    const dy = p.pos.y - e.pos.y;
                    const distSq = dx * dx + dy * dy;
                    if (distSq < range * range && distSq > 100) {
                        const dist = Math.sqrt(distSq);
                        // Pull force
                        e.velocity.x += (dx / dist) * 2.0;
                        e.velocity.y += (dy / dist) * 2.0;
                    }
                });

                // Spawn debris particles
                if (now % 100 < 16) {
                    spawnLeafParticles(particles, p.pos, 1);
                }
            }
        });
    }
};

// =========================================================================
// SKILL 4: ULTIMATE (刹那芳华)
// =========================================================================
const handleSkill4 = (ctx: CombatContext, dt: number) => {
    const { player, projectiles, enemies, particles, stats, mouse, camera, zoom } = ctx;
    const s4 = player.swordsmanState?.skill4;
    const mods = (player.modifiers || {}) as PlayerModifiers;

    if (!s4 || !s4.active) return;

    const now = Date.now();

    // B: SWORD TOMB (Auto-spawn swords at mouse)
    if (mods.swordTomb) {
        if (now % 100 < 16 && s4.targetPos) { // Every 0.1s
            const worldMouseX = (mouse.x / (zoom || 1)) + camera.x;
            const worldMouseY = (mouse.y / (zoom || 1)) + camera.y;

            // Spawn falling sword
            const offsetX = (Math.random() - 0.5) * 400;
            const offsetY = -600; // From sky

            projectiles.push({
                id: Math.random().toString(), type: 'projectile', projectileType: 'SPIRIT_SWORD',
                ownerId: player.id,
                pos: { x: worldMouseX + offsetX, y: worldMouseY + offsetY },
                velocity: { x: (Math.random() - 0.5) * 2, y: 30 }, // Fall down
                radius: 10,
                color: '#ef4444', // Red
                hp: 100, maxHp: 100,
                damage: stats.currentDamage * 2.0,
                duration: 2000,
                rotation: Math.PI / 2, // Check orientation
                piercing: true
            } as any);
        }
    }
};

// =========================================================================
// MAIN TRIGGER / RELEASE HANDLERS
// =========================================================================
export const triggerSwordsmanSkill = (ctx: CombatContext, slotIndex: number) => {
    const { player, stats, audioManager, addFloatingText, projectiles, particles, enemies } = ctx;
    const now = Date.now();
    const mods = (player.modifiers || {}) as PlayerModifiers;

    // Ensure State
    if (!player.swordsmanState) player.swordsmanState = { bladeIntent: 0, skill1: { active: false }, skill2: { active: false }, skill3: { active: false }, skill4: { active: false } };
    const s1 = player.swordsmanState.skill1;

    if (slotIndex === 0) { // S1: Shadow Echo / Ink Rider
        // Choice A: Shadow Echo
        if (mods.shadowEcho) {
            let clone = s1.cloneId ? projectiles.find(p => p.id === s1.cloneId) : null;

            if (clone && clone.hp > 0) {
                // SWAP POSITIONS
                const tempX = player.pos.x;
                const tempY = player.pos.y;
                player.pos.x = clone.pos.x;
                player.pos.y = clone.pos.y;
                clone.pos.x = tempX;
                clone.pos.y = tempY;

                // VFX
                spawnLeafParticles(particles, player.pos, 5);
                spawnLeafParticles(particles, clone.pos, 5);
                NewAudioManager.playDash(); // Teleport sound
                addFloatingText("移形!", player.pos.x, player.pos.y - 60, '#000000', 1.5);

                // Cooldown for Swap? (Short)
                if (!player.cooldowns) player.cooldowns = {};
                player.cooldowns['s1'] = now + 1000;
            } else {
                // SPAWN CLONE
                const newCloneId = Math.random().toString();
                projectiles.push({
                    id: newCloneId,
                    type: 'projectile',
                    projectileType: 'SHADOW_CLONE', // Needs Renderer Support
                    ownerId: player.id,
                    pos: { x: player.pos.x, y: player.pos.y },
                    velocity: { x: 0, y: 0 },
                    radius: 20,
                    color: '#000000',
                    alpha: 0.8,
                    hp: 100, maxHp: 100,
                    duration: 20000, // 20s Duration
                    playerRef: player // Optional ref for rendering mimicry?
                } as any);

                s1.cloneId = newCloneId;
                addFloatingText("影·分身", player.pos.x, player.pos.y - 60, '#000000', 2.0);
                NewAudioManager.playSwordUnsheathe();

                // Cooldown
                if (!player.cooldowns) player.cooldowns = {};
                player.cooldowns['s1'] = now + 500; // Short CD to allow swap
            }
        }
        // Choice B: Ink Rider
        else if (mods.inkRider) {
            // TOGGLE SURFING
            s1.active = !s1.active;
            if (s1.active) {
                addFloatingText("踏浪!", player.pos.x, player.pos.y - 60, '#000000', 2.0);
                NewAudioManager.playChargeReady(); // Water sound?
                // Apply Speed Boost
                if (!player.modifiers) player.modifiers = {};
                player.modifiers.speedMult = (player.modifiers.speedMult || 1) + 0.8;
            } else {
                // Deactivate
                player.modifiers!.speedMult = (player.modifiers!.speedMult || 1) - 0.8;
            }
            // Cooldown
            if (!player.cooldowns) player.cooldowns = {};
            player.cooldowns['s1'] = now + 1000;
        }
        // Legacy
        else if (mods.rollingInk) {
            if (player.swordsmanState!.skill1.active) return;
            player.swordsmanState!.skill1 = { active: true, chargeStart: now };
            addFloatingText("墨影!", player.pos.x, player.pos.y - 60, '#000000', 2.0);
        }
    } else if (slotIndex === 1) { // S2: Spirit Blades
        const s2 = player.swordsmanState.skill2;
        if (s2.isCharging) return;

        s2.active = true;
        s2.isCharging = true;
        s2.chargeStart = now;
        s2.bladeCount = 0;

        spawnSpiritSwords(ctx, 5, 0);
        NewAudioManager.playSwordUnsheathe();
    }
    else if (slotIndex === 2) { // S3: Dragon Ascent
        const s3 = player.swordsmanState.skill3;
        s3.active = true;
        s3.duration = 4000;

        NewAudioManager.playWindTornado();
        addFloatingText("风卷!", player.pos.x, player.pos.y - 80, '#38bdf8', 2.0);

        // A: Tornado
        if (mods.windGod || !mods.thunderGod) {
            projectiles.push({
                id: Math.random().toString(), type: 'projectile', projectileType: 'TORNADO',
                ownerId: player.id,
                pos: { x: player.pos.x, y: player.pos.y },
                velocity: { x: 0, y: 0 }, // Stationary
                radius: 60,
                color: '#38bdf8',
                hp: 999, maxHp: 999,
                damage: stats.currentDamage * 0.5, // Dot damage
                duration: 4000
            } as any);
        }
        // B: Thunder Flash
        else {
            addFloatingText("雷闪!", player.pos.x, player.pos.y - 80, '#fca5a5', 2.0);
            // Teleport Dash
            const dashDist = 200;
            // Need proper dash direction logic (mouse or facing?)
            // For now just dash forward or random? Assumed facing mouse is better but we lack it here easily
            // Let's just spawn Lightning FX at start and dash player logic is handled by input?
            // Actually, "Dragon Ascent" usually implies movement. 
            // Logic: Apply velocity boost.
            player.velocity.x += 20; // Need direction
            // Let's rely on standard dash for movement, this just adds the Thunder Pulse.

            // AOE Stun
            enemies.forEach(e => {
                const dist = Math.sqrt(Math.pow(e.pos.x - player.pos.x, 2) + Math.pow(e.pos.y - player.pos.y, 2));
                if (dist < 150) {
                    e.hp -= stats.currentDamage * 2.0;
                    // e.stunned = true; // If supported
                    NewAudioManager.playThunder();
                }
            });
        }
    }
    else if (slotIndex === 3) { // S4: Ultimate
        const s4 = player.swordsmanState.skill4;
        s4.active = true;
        s4.mode = mods.inkLandscape ? 'INK' : (mods.swordTomb ? 'TOMB' : undefined);
        s4.targetPos = { x: player.pos.x, y: player.pos.y }; // Init center

        NewAudioManager.playPortal(); // Epic sound
        addFloatingText("刹那芳华!", player.pos.x, player.pos.y - 100, '#ff0000', 3.0);

        // Duration handled by logic or animation
        // For simplicity, just one-off effect for Ink A
        if (mods.inkLandscape) {
            // Screen Nuke
            enemies.forEach(e => {
                if (Math.abs(e.pos.x - player.pos.x) < 500 && Math.abs(e.pos.y - player.pos.y) < 500) {
                    e.hp -= stats.currentDamage * 5.0; // Massive Damage
                    // Ink Splatter VFX
                    spawnLeafParticles(particles, e.pos, 5);
                }
            });
        }
        // Tomb (B) lasts longer handled in update
    }
};

export const releaseSwordsmanSkill = (ctx: CombatContext, slotIndex: number) => {
    const { player, projectiles, stats, audioManager, addFloatingText, mouse, camera, zoom } = ctx;
    const now = Date.now();

    if (slotIndex === 0) { // S1 Release
        if (player.swordsmanState?.skill1.active) {
            // Legacy Ball Logic... simplified or removed for now
            player.swordsmanState.skill1.active = false;
        }
    } else if (slotIndex === 1) { // S2 RELEASE
        const s2 = player.swordsmanState?.skill2;
        const mods = (player.modifiers || {}) as PlayerModifiers;

        if (s2 && s2.isCharging) {
            s2.isCharging = false;
            s2.active = false; // We don't need 'active' flag for the swords themselves to persist, they are entities.

            const orbitingSwords = projectiles.filter(p => p.projectileType === 'SPIRIT_SWORD' && p.ownerId === player.id && p.swordState === 'ORBIT');

            // BRANCH A: BLADE BARRIER
            if (mods.swordArray) {
                orbitingSwords.forEach(p => {
                    p.swordState = 'BARRIER';
                    p.orbitRadius = 80;
                    p.orbitSpeed = 0.25;
                    p.duration = 6000;
                });
                addFloatingText("剑阵·不动", player.pos.x, player.pos.y - 60, '#facc15', 2.0);
                NewAudioManager.playIronDefense();
            }
            // BRANCH B: 万剑·归宗 (Homing Blades - Legacy Behavior)
            else if (mods.homingBlades) {
                // Legacy: Show floating text with gold color
                addFloatingText("万剑归宗!", player.pos.x, player.pos.y - 80, '#facc15', 2.5);

                // Keep swords orbiting but switch to HOMING state
                // They will auto-seek enemies while orbiting (handled in S2Logic)
                orbitingSwords.forEach((p, index) => {
                    p.swordState = 'HOMING';
                    p.homing = true;
                    p.turnRate = 0.2;
                    p.duration = 600; // 10 seconds (matches legacy 600 frames)
                    p.piercing = true;
                    // Attack speed boost based on charge progress
                    p.attackSpeedMult = 1.0 + (s2.chargeProgress || 0) * 2.0;
                });

                NewAudioManager.playSwordRelease();
            }
            // DEFAULT: Linear Shot
            else {
                const worldMouseX = (mouse.x / (zoom || 1)) + camera.x;
                const worldMouseY = (mouse.y / (zoom || 1)) + camera.y;

                orbitingSwords.forEach(s => {
                    s.swordState = 'ATTACKING'; // Or FLYING
                    s.duration = 3000;

                    const aimAngle = Math.atan2(worldMouseY - player.pos.y, worldMouseX - player.pos.x);
                    const variance = (Math.random() - 0.5) * 0.5;
                    s.velocity = {
                        x: Math.cos(aimAngle + variance) * 20,
                        y: Math.sin(aimAngle + variance) * 20
                    };
                });
                NewAudioManager.playFlyingSwordAttack();
            }

            // CD Calculation
            let cd = 8000;
            if (player.isIaidoCharged) {
                player.isIaidoCharged = false;
                cd = 12000;
                addFloatingText("居合·爆发!", player.pos.x, player.pos.y - 60, '#ef4444', 2.0);
            }
            if (!player.cooldowns) player.cooldowns = {};
            player.cooldowns['s2'] = now + cd;
        }
    }
};
