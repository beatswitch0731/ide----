
import React from 'react';
import { CLASS_STATS, INTERNAL_WIDTH, INTERNAL_HEIGHT, MAP_WIDTH, MAP_HEIGHT, TILE_SIZE } from '../constants';
import { Entity, CharacterClass, GameState, Vector2, ElementalType, PropType } from '../types';
import { AudioSystem } from '../services/audioSystem';
import { inputManager } from '@/src/features/input/InputManager'; // [NEW] Input Singleton
import NewAudioManager from '../services/AudioManager'; // [RESTORED]
import { calculateDamageMultiplier } from '@/src/features/combat/DamageLogic';

export interface CombatContext {
    player: Entity;
    enemies: Entity[];
    projectiles: Entity[];
    particles: Entity[];
    props: Entity[]; // Added props
    stats: GameState;
    mouse: Vector2;
    // mouseRef?: React.MutableRefObject<Vector2>; // Removed in favor of InputManager
    camera: Vector2;
    audioManager: AudioSystem;
    addFloatingText: (text: string, x: number, y: number, color: string, scale?: number) => void;
    triggerShake: (intensity: number, duration: number) => void;
    lastShotTime: number;
    setLastShotTime: (t: number) => void;
    zoom?: number;
    noCooldown?: boolean; // [NEW] Support for Sandbox Mode
}

// [NEW] Centralized Damage Multiplier Calculation
// [MIGRATED] calculateDamageMultiplier → src/features/combat/DamageLogic.ts

const spawnParticle = (particles: Entity[], pos: Vector2, color: string, count: number, speed: number, size: number = 3) => {

    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const vel = Math.random() * speed;
        particles.push({
            id: Math.random().toString(), type: 'particle',
            pos: { ...pos },
            velocity: { x: Math.cos(angle) * vel, y: Math.sin(angle) * vel },
            radius: Math.random() * size + 1,
            color: color, hp: 0, maxHp: 0, duration: 20 + Math.random() * 20, maxDuration: 40
        });
    }
};

// [NEW] Bullet Deflection System for Samurai Buzzsaw
export const checkProjectileDeflection = (ctx: CombatContext) => {
    const { player, projectiles, audioManager, particles } = ctx;

    // Filter for active Buzzsaw swords
    const defensiveSwords = projectiles.filter(p =>
        p.projectileType === 'SPIRIT_SWORD' &&
        p.isDefensive &&
        p.swordState === 'ORBIT'
    );

    if (defensiveSwords.length === 0) return;

    // Check collision against ENEMY projectiles
    // Assuming enemy projectiles are those without ownerId equal to player.id, or explicit types
    projectiles.forEach(target => {
        // Skip self, spirit swords, or already dead
        if (target.projectileType === 'SPIRIT_SWORD' || target.duration <= 0) return;

        // Skip player owned projectiles to avoid destroying own bullets
        if (target.ownerId === player.id) return;

        // Targeted Types (Bullets, Fireballs, etc.)
        // Refine this list based on actual enemy projectile types in game
        const deflectableTypes = ['BULLET', 'FIREBALL', 'POISON', 'MAGIC', 'ARROW'];
        if (!deflectableTypes.includes(target.projectileType || '')) return;

        defensiveSwords.forEach(sword => {
            const dx = target.pos.x - sword.pos.x;
            const dy = target.pos.y - sword.pos.y;
            const distSq = dx * dx + dy * dy;
            const combinedRadius = (sword.radius || 15) + (target.radius || 10);

            if (distSq < combinedRadius * combinedRadius) {
                // DEFLECT!
                target.duration = 0; // Destroy enemy bullet

                // Visual feedback
                spawnParticle(particles, target.pos, '#ffffff', 3, 5);

                // Sound throttling (optional)
                if (Math.random() > 0.7) audioManager.playSwordHit();
            }
        });
    });
};

export const handleWindEndures = (
    player: Entity,
    enemy: Entity,
    stats: GameState,
    addFloatingText: (text: string, x: number, y: number, color: string, scale?: number) => void,
    particles: Entity[],
    audioManager: AudioSystem
) => {
    if (player.modifiers?.windEndures) {
        player.windEnduresCounter = (player.windEnduresCounter || 0) + 1;
        if (player.windEnduresCounter >= 4) {
            player.windEnduresCounter = 0;
            const dmg = stats.currentDamage * 0.8;
            enemy.hp -= dmg;
            enemy.hitFlash = 10;
            // Removed subtle floating text for cleaner UI
            // addFloatingText("嗒！", enemy.pos.x, enemy.pos.y - 70, '#4ade80', 1.5); 

            // Spawn wind particles
            for (let i = 0; i < 8; i++) {
                const angle = Math.random() * Math.PI * 2;
                const speed = 2 + Math.random() * 4;
                particles.push({
                    id: Math.random().toString(), type: 'particle',
                    pos: { ...enemy.pos },
                    velocity: { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed },
                    radius: Math.random() * 3 + 2,
                    color: '#4ade80',
                    hp: 0, maxHp: 0, duration: 25
                });
            }
        }
    }
};

export const updateFunnels = (ctx: CombatContext, now: number, characterClass: CharacterClass) => {
    const { player, enemies, projectiles, particles, stats, audioManager } = ctx;
    const mods = player.modifiers;
    if (!mods || !mods.funnelCount || mods.funnelCount <= 0) return;

    if (!player.funnelCooldowns) player.funnelCooldowns = [];
    const baseStats = CLASS_STATS[characterClass];
    const damageMult = calculateDamageMultiplier(player, stats);
    const fireRateMult = mods.funnelFireRateMult || 1.0;
    const baseCooldown = 800;

    for (let i = 0; i < mods.funnelCount; i++) {
        if (!player.funnelCooldowns[i]) player.funnelCooldowns[i] = 0;
        if (now < player.funnelCooldowns[i]) continue;

        let target: Entity | null = null;
        let minDist = 600;
        for (const e of enemies) {
            if (e.deathTimer) continue;
            const dist = Math.hypot(e.pos.x - player.pos.x, e.pos.y - player.pos.y);
            if (dist < minDist) { minDist = dist; target = e; }
        }

        if (target) {
            const fAngle = (now * 0.002) + (i / mods.funnelCount) * Math.PI * 2;
            const orbitR = 45;
            const fx = player.pos.x + Math.cos(fAngle) * orbitR;
            const fy = player.pos.y + Math.sin(fAngle) * orbitR;
            const angle = Math.atan2(target.pos.y - fy, target.pos.x - fx);

            let pColor = '#22d3ee';
            if (mods.funnelBurnChance && mods.funnelBurnChance > 0) pColor = '#f97316';
            else if (mods.funnelElectricChance && mods.funnelElectricChance > 0) pColor = '#a855f7';

            projectiles.push({
                id: Math.random().toString(), type: 'projectile', projectileType: 'FUNNEL_SHOT',
                pos: { x: fx, y: fy }, velocity: { x: Math.cos(angle) * 18, y: Math.sin(angle) * 18 },
                radius: 5, color: pColor, hp: 1, maxHp: 1, damage: baseStats.damage * damageMult * 0.4, duration: 60, isFunnelShot: true
            });
            particles.push({ id: Math.random().toString(), type: 'particle', pos: { x: fx, y: fy }, velocity: { x: 0, y: 0 }, radius: 4, color: 'rgba(255,255,255,0.8)', hp: 0, maxHp: 0, duration: 3 });
            player.funnelCooldowns[i] = now + (baseCooldown / fireRateMult);
        }
    }
};

// New: Update Logic for Five Element Swords (Automatic Attacks)
export const updateElementalSwords = (ctx: CombatContext, now: number) => {
    const { player, enemies, projectiles, particles, stats, audioManager, addFloatingText } = ctx;

    const swords = projectiles.filter(p => p.projectileType === 'SPIRIT_SWORD' && p.element);

    if (player.isSkill2Charging) return;

    swords.forEach(sword => {
        if (sword.isCharging) return;
        // Only attack if idle (ORBIT)
        if (sword.swordState && sword.swordState !== 'ORBIT') return;

        if (!sword.swordAttackTimer) sword.swordAttackTimer = 0;

        const baseAttackCooldown = 1500;
        const attackCooldown = baseAttackCooldown / (sword.attackSpeedMult || 1.0);

        if (now > sword.swordAttackTimer) {
            let target: Entity | null = null;
            let minDist = 450;

            for (const e of enemies) {
                if (e.deathTimer) continue;
                const dist = Math.hypot(e.pos.x - sword.pos.x, e.pos.y - sword.pos.y);
                if (dist < minDist) {
                    minDist = dist;
                    target = e;
                }
            }

            if (target) {
                // Trigger Attack State on the SWORD itself
                sword.swordState = 'ATTACKING';
                sword.targetEntityId = target.id;
                sword.swordAttackDuration = 1500; // Attack duration (piercing back and forth)
                sword.piercePhase = 0;

                // Set cooldown to start AFTER attack duration
                sword.swordAttackTimer = now + attackCooldown + 1500;

                NewAudioManager.playFlyingSwordAttack();
            }
        }
    });
};

// Update Omnislash (Skill 4 Sequence)
export const updateOmnislash = (ctx: CombatContext, timeScale: number) => {
    const { player, enemies, particles, audioManager, addFloatingText, triggerShake, stats, projectiles } = ctx;
    if (!player.omnislash || !player.omnislash.active) return;

    player.omnislash.timer -= timeScale;
    player.dashCooldownTimer = 0; // Infinite dashes allowed mechanically (visual mostly)
    player.dashTimer = 0;

    if (player.omnislash.timer <= 0) {
        if (player.omnislash.count < 21) {
            // SLASH PHASE
            player.omnislash.timer = 6; // Very fast (0.1s at 60fps)
            player.omnislash.count++;

            const oldPos = { ...player.pos };

            // Find Target
            const visible = enemies.filter(e => !e.deathTimer);
            if (visible.length > 0) {
                // Auto-Target random enemy
                const target = visible[Math.floor(Math.random() * visible.length)];

                // Teleport
                player.pos = { ...target.pos };

                // Damage (100% per hit)
                const dmg = stats.currentDamage * 1.0;
                target.hp -= dmg;
                target.hitFlash = 5;
                addFloatingText(dmg.toFixed(0), target.pos.x, target.pos.y, '#fff', 1.0);

                // Visuals
                NewAudioManager.playFlyingSwordAttack();
                spawnParticle(particles, target.pos, '#fff', 5, 5); // Impact

                // Trail Effect (Line)
                particles.push({
                    id: Math.random().toString(), type: 'particle', particleType: 'SLASH',
                    pos: { x: (oldPos.x + target.pos.x) / 2, y: (oldPos.y + target.pos.y) / 2 },
                    velocity: { x: 0, y: 0 }, radius: Math.hypot(target.pos.x - oldPos.x, target.pos.y - oldPos.y),
                    color: '#fff', rotation: Math.atan2(target.pos.y - oldPos.y, target.pos.x - oldPos.x),
                    hp: 0, maxHp: 0, duration: 10
                });

            } else {
                // No target, just dash randomly for effect
                // SAFETY: Clamp to map bounds to prevent OOB
                const jumpX = (Math.random() - 0.5) * 150;
                const jumpY = (Math.random() - 0.5) * 150;

                const nextX = player.pos.x + jumpX;
                const nextY = player.pos.y + jumpY;

                // Simple Bounds Check
                if (nextX > 100 && nextX < (MAP_WIDTH * TILE_SIZE) - 100 &&
                    nextY > 100 && nextY < (MAP_HEIGHT * TILE_SIZE) - 100) {
                    player.pos.x = nextX;
                    player.pos.y = nextY;
                }

                NewAudioManager.playFlyingSwordAttack();
            }

        } else {
            // FINALE PHASE (After 21st slash)
            player.omnislash.active = false;

            // Spawn Trigger for GameCanvas to detect (to handle Screen Shake & Global logic)
            projectiles.push({
                id: `FINALE_${Math.random()}`,
                type: 'projectile',
                projectileType: 'FINALE_TRIGGER', // Special flag
                pos: { ...player.pos },
                velocity: { x: 0, y: 0 },
                radius: 0, color: '#000', hp: 1, maxHp: 1, damage: 0, duration: 2
            });
        }
    }
};

export const triggerSkill = (ctx: CombatContext, slotIndex: number, characterClass: CharacterClass) => {
    const { player, enemies, projectiles, particles, stats, mouse, camera, audioManager, addFloatingText, triggerShake } = ctx;
    const zoom = ctx.zoom || 1.0;
    if (player.chargeTimer && player.chargeTimer > 0) return;

    const baseStats = CLASS_STATS[characterClass];
    const skill = baseStats.skills[slotIndex];
    // Check Unlock Level
    if (stats.level < skill.unlockLevel) {
        const now = Date.now();
        if (now - (player as any)._lastLockedTextTime > 1000 || !(player as any)._lastLockedTextTime) {
            (player as any)._lastLockedTextTime = now;
            addFloatingText("未解锁", player.pos.x, player.pos.y - 40, '#9ca3af');
        }
        return;
    }

    const now = Date.now();
    const readyAt = player.cooldowns?.[skill.id] || 0;
    if (now < readyAt && !ctx.noCooldown) return; // [SANDBOX] Check No Cooldown

    if (characterClass === CharacterClass.SAMURAI && slotIndex === 1) {
        const activeSwords = projectiles.filter(p => p.projectileType === 'SPIRIT_SWORD' && p.element).length;
        if (activeSwords > 0) return;
    }

    if (!player.cooldowns) player.cooldowns = {};
    player.cooldowns[skill.id] = now + skill.cooldown;

    const mods = player.modifiers || {} as any;

    // [REFACTORED] Use centralized helper
    let damageMult = calculateDamageMultiplier(player, stats);
    const rangeMult = mods.rangeMult || 1.0;

    const worldMouseX = (mouse.x / zoom) + camera.x;
    const worldMouseY = (mouse.y / zoom) + camera.y;

    if (characterClass === CharacterClass.GUNNER) {
        audioManager.playWesternSkill(slotIndex);
    } else {
        if (characterClass === CharacterClass.SAMURAI && slotIndex === 3) {
            // Replaced DragonRoar with a Charge sound for the domain start
            NewAudioManager.playChargeReady();
        } else if (characterClass === CharacterClass.SAMURAI && slotIndex === 1) {
            NewAudioManager.playSwordUnsheathe();
        } else if (characterClass === CharacterClass.MAGE && slotIndex === 2) {
            // S3: Starfall Void Seal - Start Aiming
            player.skillState = { skillId: 'x3', state: 'AIMING' };
            player.s3TargetPos = { x: worldMouseX, y: worldMouseY }; // Initialize target
            // Audio hint
            NewAudioManager.playChargeReady();
        } else {
            audioManager.playSkill(slotIndex);
        }
    }

    if (characterClass === CharacterClass.GUNNER) {
        if (slotIndex === 0) {
            const angle = Math.atan2(worldMouseY - player.pos.y, worldMouseX - player.pos.x);
            const hasTesla = player.modifiers?.lassoShock;
            if (hasTesla) addFloatingText("雷霆警长!", player.pos.x, player.pos.y - 50, '#a855f7', 1.5);
            projectiles.push({
                id: Math.random().toString(), type: 'projectile', projectileType: 'ELECTRO_LASSO_THROW',
                pos: { ...player.pos }, velocity: { x: Math.cos(angle) * 15, y: Math.sin(angle) * 15 },
                // BUFF: 2.4 -> 3.5 Damage
                radius: 12, color: '#38bdf8', hp: 1, maxHp: 1, damage: baseStats.damage * 3.5 * damageMult, duration: 100, teslaDetonation: hasTesla
            });
        } else if (slotIndex === 1) {
            const isInferno = player.modifiers?.fanFire;
            const baseAngle = Math.atan2(worldMouseY - player.pos.y, worldMouseX - player.pos.x);
            if (isInferno) {
                addFloatingText("地狱枪管!", player.pos.x, player.pos.y - 70, '#f97316', 2.5);
                NewAudioManager.playHum();
                triggerShake(40, 120);
                const totalShots = 200; const shotsPerTick = 2; const delayPerTick = 40; let shotIndex = 0;
                const infernoInterval = setInterval(() => {
                    // Safety: Clear if component unmounted or game paused/over
                    if (shotIndex >= totalShots || stats.isGameOver || stats.isPaused) {
                        clearInterval(infernoInterval);
                        return;
                    }
                    NewAudioManager.playGatlingShot();

                    let currentAngle = baseAngle;
                    if (true) { // cleaned up check
                        const mx = (inputManager.mouse.x / zoom) + camera.x;
                        const my = (inputManager.mouse.y / zoom) + camera.y;
                        currentAngle = Math.atan2(my - player.pos.y, mx - player.pos.x);
                    }
                    for (let k = 0; k < shotsPerTick; k++) {
                        if (shotIndex >= totalShots) break;
                        const cyclePos = shotIndex % 14;
                        // MEGA BUFF: 3x original damage
                        let currentDmgMult = 1.8; // Was 0.6
                        let visualColor = '#f97316'; let radius = 6;
                        if (cyclePos >= 7 && cyclePos < 11) { currentDmgMult += 1.5; visualColor = '#ef4444'; radius = 7; } // Was +0.5
                        else if (cyclePos >= 11) { currentDmgMult += 2.4; visualColor = '#b91c1c'; radius = 9; } // Was +0.8
                        const spread = Math.PI / 2; const a = currentAngle - spread / 2 + Math.random() * spread;

                        projectiles.push({ id: Math.random().toString(), type: 'projectile', projectileType: 'BULLET', pos: { x: player.pos.x, y: player.pos.y }, velocity: { x: Math.cos(a) * 22, y: Math.sin(a) * 22 }, radius: radius, color: visualColor, hp: 1, maxHp: 1, damage: baseStats.damage * currentDmgMult * damageMult, duration: 50, piercing: true, isInferno: true });
                        shotIndex++;
                    }
                }, delayPerTick);
            } else {
                const fanCount = 12; const spread = Math.PI / 3; triggerShake(20, 20);
                // MEGA BUFF: 3x original = 3.6
                for (let i = 0; i < fanCount; i++) { setTimeout(() => { const a = baseAngle - spread / 2 + Math.random() * spread; projectiles.push({ id: Math.random().toString(), type: 'projectile', projectileType: 'BULLET', pos: { x: player.pos.x, y: player.pos.y }, velocity: { x: Math.cos(a) * 25, y: Math.sin(a) * 25 }, radius: 5, color: '#facc15', hp: 1, maxHp: 1, damage: baseStats.damage * 3.6 * damageMult, duration: 40, ricochetsLeft: 1 }); }, i * 30); }
            }
        } else if (slotIndex === 2) {
            const angle = Math.atan2(worldMouseY - player.pos.y, worldMouseX - player.pos.x);
            // TNT Barrel
            projectiles.push({ id: Math.random().toString(), type: 'projectile', projectileType: 'TNT_BARREL', pos: { ...player.pos }, velocity: { x: Math.cos(angle) * 8, y: Math.sin(angle) * 8 }, radius: 20, color: '#78350f', hp: 100, maxHp: 100, damage: baseStats.damage * 8.0 * damageMult, duration: 120 });
        } else if (slotIndex === 3) {
            addFloatingText("午时已到...", player.pos.x, player.pos.y - 80, '#ef4444', 3.0);
            triggerShake(5, 60);
            const viewBuffer = 100; const minX = camera.x - viewBuffer; const maxX = camera.x + INTERNAL_WIDTH + viewBuffer; const minY = camera.y - viewBuffer; const maxY = camera.y + INTERNAL_HEIGHT + viewBuffer;
            const visibleEnemies = enemies.filter(e => { return e.pos.x > minX && e.pos.x < maxX && e.pos.y > minY && e.pos.y < maxY; });
            visibleEnemies.forEach(e => { particles.push({ id: Math.random().toString(), type: 'particle', particleType: 'TARGETED', pos: e.pos, velocity: e.velocity, radius: 20, color: '#ef4444', hp: 0, maxHp: 0, duration: 60 }); });
            // BUFF: 3.2 -> 5.0
            setTimeout(() => { triggerShake(50, 30); audioManager.playHighNoonBang(); visibleEnemies.forEach((e) => { if (e.hp > 0) { projectiles.push({ id: Math.random().toString(), type: 'projectile', projectileType: 'HIGH_NOON_IMPACT', pos: { x: player.pos.x, y: player.pos.y }, velocity: { x: 0, y: 0 }, radius: 2, color: '#ef4444', hp: 1, maxHp: 1, damage: 0, duration: 8 }); const dmg = baseStats.damage * 5.0 * damageMult; e.hp -= dmg; e.hitFlash = 20; spawnParticle(particles, e.pos, '#ef4444', 20, 10); addFloatingText(dmg.toFixed(0), e.pos.x, e.pos.y - 40, '#ef4444', 2.0); } }); }, 1000);
        }

    } else if (characterClass === CharacterClass.SAMURAI) {

        if (slotIndex === 0) {
            const angle = Math.atan2(worldMouseY - player.pos.y, worldMouseX - player.pos.x);

            // V5: S1 Branch A - Shadow Echo (影·双生)
            if (mods.shadowEcho) {
                // Check if clone exists -> Swap/Teleport
                if (!player.swordsmanState) player.swordsmanState = { bladeIntent: 0, skill1: { active: false }, skill2: { active: false }, skill3: { active: false }, skill4: { active: false } };

                const s1 = player.swordsmanState.skill1;
                if (s1.active && s1.cloneId) {
                    const clone = projectiles.find(p => p.id === s1.cloneId);
                    if (clone) {
                        // SWAP POSITIONS
                        const tempPos = { ...player.pos };
                        player.pos.x = clone.pos.x;
                        player.pos.y = clone.pos.y;
                        clone.pos.x = tempPos.x;
                        clone.pos.y = tempPos.y;

                        // Reset durations (optional buff)
                        clone.duration = 180; // Refresh clone duration

                        // Visuals
                        spawnParticle(particles, player.pos, '#a855f7', 15, 8, 4); // Appear at new pos
                        spawnParticle(particles, tempPos, '#1e1b4b', 15, 8, 4); // Leave ink at old pos
                        NewAudioManager.playDash();
                        addFloatingText("移形换影", player.pos.x, player.pos.y - 60, '#a855f7', 1.5);

                        // Trigger attack at both locations?
                        // Let's create a small burst at arrival
                        projectiles.push({
                            id: Math.random().toString(), type: 'projectile', projectileType: 'SLASH_WAVE',
                            pos: { ...player.pos }, velocity: { x: 0, y: 0 }, radius: 60,
                            color: '#a855f7', hp: 1, maxHp: 1, damage: stats.currentDamage, duration: 20
                        });

                        return; // Exit, skill used
                    } else {
                        // Clone died, reset state
                        s1.active = false;
                        s1.cloneId = undefined;
                    }
                }

                // Spawn a shadow clone at current position
                const cloneId = `SHADOW_CLONE_${Math.random()}`;
                projectiles.push({
                    id: cloneId,
                    type: 'projectile',
                    projectileType: 'SHADOW_CLONE',
                    ownerId: player.id,
                    pos: { ...player.pos },
                    velocity: { x: 0, y: 0 },
                    radius: 30,
                    color: '#1e1b4b', // Dark purple
                    hp: 999, maxHp: 999,
                    damage: stats.currentDamage * 0.5,
                    duration: 300, // 5s (Increased from 3s for better usability)
                    rotation: 0,
                    facing: player.facing || 1
                });

                player.swordsmanState.skill1 = { active: true, cloneId: cloneId, clonePos: { ...player.pos } };

                // Dash forward
                player.dashTimer = 15;
                player.dashCooldownTimer = 45;
                player.dashDir = { x: Math.cos(angle) * 20, y: Math.sin(angle) * 20 };

                addFloatingText("影·双生!", player.pos.x, player.pos.y - 60, '#a855f7', 1.5);
                NewAudioManager.playDash();
                triggerShake(8, 5);
            }
            // V5: S1 Branch B - Ink Rider (墨·踏浪)
            else if (mods.inkRider) {
                // Toggle surfing state
                if (!player.swordsmanState) player.swordsmanState = { bladeIntent: 0, skill1: { active: false }, skill2: { active: false }, skill3: { active: false }, skill4: { active: false } };
                const s1 = player.swordsmanState.skill1;
                if (s1.active) {
                    // Deactivate
                    s1.active = false;
                    player.modifiers!.speedMult = (player.modifiers!.speedMult || 1) / 1.8;
                    addFloatingText("踏浪结束", player.pos.x, player.pos.y - 60, '#38bdf8', 1.0);
                } else {
                    // Activate
                    s1.active = true;
                    s1.duration = 5000; // 5s
                    player.modifiers!.speedMult = (player.modifiers!.speedMult || 1) * 1.8;
                    addFloatingText("墨·踏浪!", player.pos.x, player.pos.y - 60, '#38bdf8', 2.0);
                    NewAudioManager.playDash();
                }
                triggerShake(5, 3);
            }
            // Legacy: Iaido Cyclone
            else if (mods.iaidoCyclone && player.isIaidoCharged) {
                addFloatingText("居合·龙卷!", player.pos.x, player.pos.y - 100, '#f97316', 2.0);
                triggerShake(5, 8);

                const tornadoSpeed = 7.3;
                projectiles.push({
                    id: Math.random().toString(),
                    type: 'projectile',
                    projectileType: 'TORNADO',
                    pos: { x: player.pos.x, y: player.pos.y },
                    velocity: { x: Math.cos(angle) * tornadoSpeed, y: Math.sin(angle) * tornadoSpeed },
                    radius: 120 * rangeMult,
                    color: '#f97316',
                    hp: 999, maxHp: 999,
                    damage: baseStats.damage * 2.1 * damageMult,
                    duration: 240,
                    piercing: true
                });

                NewAudioManager.playWindTornado();

            } else {
                // Default S1: Void Slash
                triggerShake(15, 10);

                projectiles.push({
                    id: Math.random().toString(), type: 'projectile', projectileType: 'VOID_SLASH',
                    pos: { x: player.pos.x, y: player.pos.y },
                    velocity: { x: Math.cos(angle) * 16, y: Math.sin(angle) * 16 },
                    radius: 60 * rangeMult,
                    color: '#ffffff',
                    hp: 1, maxHp: 1,
                    damage: baseStats.damage * 2.1 * damageMult,
                    duration: 45,
                    rotation: angle,
                    piercing: true,
                    hitList: []
                });
            }

            if (mods.inkTrail) {
                addFloatingText("绝境!", player.pos.x, player.pos.y - 80, '#000000', 1.5);
                projectiles.push({
                    id: Math.random().toString(), type: 'projectile', projectileType: 'INK_PUDDLE',
                    pos: { x: player.pos.x, y: player.pos.y }, velocity: { x: 0, y: 0 },
                    radius: 100 * rangeMult, color: '#000000',
                    hp: 1, maxHp: 1, damage: baseStats.damage * 0.5 * damageMult, duration: 300
                });
            }

            projectiles.forEach(p => {
                if (p.owner === 'enemy' && Math.abs(p.rotation! - angle) < 1.0 && Math.hypot(p.pos.x - player.pos.x, p.pos.y - player.pos.y) < 200) p.duration = 0;
            });

        } else if (slotIndex === 1) {
            triggerShake(5, 5);

            const baseSwordCount = 5;
            const swordCount = mods.bladeDance ? baseSwordCount + 5 : baseSwordCount;
            if (mods.bladeDance) addFloatingText("万剑归宗!", player.pos.x, player.pos.y - 80, '#facc15', 2.5);

            // V5: S2 Branch A - Sword Array (剑阵·不动) - Stationary Turret
            if (mods.swordArray) {
                addFloatingText("剑阵·不动!", player.pos.x, player.pos.y - 80, '#60a5fa', 2.0);
                const elements: ElementalType[] = ['METAL', 'WOOD', 'WATER', 'FIRE', 'EARTH'];
                const colors = { METAL: '#f8fafc', WOOD: '#4ade80', WATER: '#38bdf8', FIRE: '#ef4444', EARTH: '#d97706' };

                for (let i = 0; i < swordCount; i++) {
                    const angleOffset = (i / swordCount) * Math.PI * 2;
                    const element = elements[i % 5];
                    const color = colors[element];
                    const orbitRadius = 80 * rangeMult;
                    const startX = player.pos.x + Math.cos(angleOffset) * orbitRadius;
                    const startY = player.pos.y + Math.sin(angleOffset) * orbitRadius;

                    projectiles.push({
                        id: Math.random().toString(), type: 'projectile', projectileType: 'SPIRIT_SWORD',
                        pos: { x: startX, y: startY },
                        velocity: { x: 0, y: 0 }, // STATIONARY
                        radius: 18,
                        color: color,
                        element: element,
                        hp: 999, maxHp: 999,
                        damage: baseStats.damage * 1.0 * damageMult, // Tick damage
                        duration: 600, // 10s (2x)
                        orbitAngle: angleOffset,
                        orbitRadius: orbitRadius,
                        orbitSpeed: 0.05, // Slow spin
                        rotation: angleOffset,
                        piercing: true,
                        swordState: 'TURRET' // New state for rendering
                    });
                }
            }
            // V5: S2 Branch B - 万剑·归宗
            // 注意: homingBlades的蓄力增剑逻辑在RogueCanvas.tsx中处理
            // 这里走默认路径生成初始5把剑，按住蓄力时RogueCanvas会增加到10把
            // Default: Five Element Orbiting Swords
            else {
                const elements: ElementalType[] = ['METAL', 'WOOD', 'WATER', 'FIRE', 'EARTH'];
                const colors = { METAL: '#f8fafc', WOOD: '#4ade80', WATER: '#38bdf8', FIRE: '#ef4444', EARTH: '#d97706' };

                for (let i = 0; i < swordCount; i++) {
                    const angleOffset = (i / swordCount) * Math.PI * 2;
                    const element = elements[i % 5];
                    const color = colors[element];
                    const orbitRadius = 100 * rangeMult;
                    const startX = player.pos.x + Math.cos(angleOffset) * orbitRadius;
                    const startY = player.pos.y + Math.sin(angleOffset) * orbitRadius;

                    projectiles.push({
                        id: Math.random().toString(), type: 'projectile', projectileType: 'SPIRIT_SWORD',
                        ownerId: player.id, // 添加ownerId
                        pos: { ...player.pos }, // 从玩家位置出发
                        velocity: { x: 0, y: 0 },
                        radius: 15,
                        color: color,
                        element: element,
                        hp: 999, maxHp: 999,
                        damage: baseStats.damage * 1.5 * damageMult,
                        duration: 99999, // 蓄力时无限持续
                        orbitAngle: 0,
                        targetOrbitAngle: angleOffset, // 目标轨道角度
                        orbitRadius: orbitRadius,
                        orbitSpeed: 0.08,
                        rotation: 0,
                        piercing: true,
                        ricochetsLeft: 0,
                        swordAttackTimer: now + 500 + (i * 100),
                        attackSpeedMult: 1.0,
                        swordState: 'FLYING' // 从玩家飞向轨道
                    });
                }
            }

        } else if (slotIndex === 2) {
            player.dashTimer = 20;
            player.dashCooldownTimer = 60;
            const moveAngle = Math.atan2(player.velocity.y || (player.facing === 1 ? 0 : 0), player.velocity.x || (player.facing === 1 ? 1 : -1));
            player.dashDir = { x: Math.cos(moveAngle) * 25, y: Math.sin(moveAngle) * 25 };

            projectiles.push({
                id: Math.random().toString(), type: 'projectile', projectileType: 'SLASH_WAVE',
                pos: { x: player.pos.x, y: player.pos.y }, velocity: { x: Math.cos(moveAngle) * 10, y: Math.sin(moveAngle) * 10 },
                radius: 60, color: '#4ade80', hp: 1, maxHp: 1, damage: baseStats.damage * 1.5 * damageMult, duration: 40,
                rotation: moveAngle
            });

        } else if (slotIndex === 3) {
            // --- SKILL 4: OMNISLASH (Seven Blossoms) ---
            triggerShake(10, 60);
            NewAudioManager.playSwordUnsheathe();

            // 1. Start Background Effect (Visual only)
            projectiles.push({
                id: `INK_DOMAIN_${Math.random()}`,
                type: 'projectile',
                projectileType: 'INK_DOMAIN',
                pos: { ...player.pos },
                velocity: { x: 0, y: 0 },
                radius: 0,
                color: '#000',
                hp: 1, maxHp: 1,
                damage: 0,
                duration: 150, // Enough for 21 slashes (2.5s)
            });

            // 2. Initialize Player Omnislash State
            player.omnislash = {
                active: true,
                count: 0,
                timer: 0,
                originalPos: { ...player.pos }
            };
        }
    } else if (characterClass === CharacterClass.MAGE) {
        // --- XUANMEN (TAOIST) CLASS SKILLS ---
        const rangeMult = mods.rangeMult || 1.0;
        const damageMult = (1 + (stats.level * 0.1)) * (mods.damageMult || 1);

        if (slotIndex === 0) { // X1: Soul-Fixing Curse (玄天·定魂咒) - REDESIGNED
            // On KeyDown: Start Charging State
            if (player.skillState?.skillId === 'x1' && player.skillState.state === 'CHARGING') {
                return; // Already charging, do nothing on repeat press
            }
            player.skillState = { skillId: 'x1', state: 'CHARGING', chargeStartTime: now, lastFireTime: 0 };
            player.attackAnim = 60; player.maxAttackAnim = 60; // Visual casting pose (refreshed by updateXuanmenCharging)
            // REMOVED: addFloatingText("蓄力...", ...)
            audioManager.playSkill(0);
            // Don't set cooldown here, set it on Release
            delete player.cooldowns![skill.id];

        } else if (slotIndex === 1) { // X2: Heavenly Subjugation (神罗天征) - NEW: Aim/Vortex
            // On KeyDown: Start Aiming State
            if (player.skillState?.skillId === 'x2' && player.skillState.state === 'AIMING') {
                return; // Already aiming
            }
            const worldMouseX = (mouse.x / zoom) + camera.x;
            const worldMouseY = (mouse.y / zoom) + camera.y;
            player.skillState = { skillId: 'x2', state: 'AIMING', chargeStartTime: now, targetPos: { x: worldMouseX, y: worldMouseY } };
            player.s2TargetPos = { x: worldMouseX, y: worldMouseY };
            addFloatingText("锁定目标...", player.pos.x, player.pos.y - 50, '#a855f7', 1.5);
            delete player.cooldowns![skill.id];

        } else if (slotIndex === 2) { // X3: Starfall Void Seal (星落虚空印) - Redesigned
            // MAGE EVO: Dimension Rift (Teleport Mode)
            const existingRift = projectiles.find(p => p.projectileType === 'VOID_RIFT');
            if (mods.hasDimensionRift && existingRift) {
                const oldPos = { ...player.pos };
                player.pos = { ...existingRift.pos };

                // Spatial Slice (Line between old and new pos)
                const dist = Math.hypot(player.pos.x - oldPos.x, player.pos.y - oldPos.y);
                const angle = Math.atan2(player.pos.y - oldPos.y, player.pos.x - oldPos.x);

                projectiles.push({
                    id: Math.random().toString(), type: 'projectile', projectileType: 'VOID_SLASH',
                    pos: { x: (oldPos.x + player.pos.x) / 2, y: (oldPos.y + player.pos.y) / 2 },
                    velocity: { x: 0, y: 0 },
                    radius: dist / 2, // Covers the length
                    color: '#c084fc',
                    hp: 1, maxHp: 1,
                    damage: baseStats.damage * 5.0 * damageMult,
                    duration: 15,
                    rotation: angle,
                    piercing: true
                });

                // Performance & Visuals
                addFloatingText("次元跃迁!", player.pos.x, player.pos.y - 80, '#c084fc', 2.0);
                triggerShake(30, 15);
                NewAudioManager.playSwordUnsheathe();

                // Spawn particles at both ends
                spawnParticle(particles, oldPos, '#c084fc', 10, 5);
                spawnParticle(particles, player.pos, '#c084fc', 10, 5);

                // Consume Rift
                existingRift.duration = 0;
                return;
            }

            addFloatingText("星落虚空印!", player.pos.x, player.pos.y - 60, '#8b5cf6', 2.5);
            triggerShake(10, 30);
            const worldMouseX = (mouse.x / zoom) + camera.x;
            const worldMouseY = (mouse.y / zoom) + camera.y;

            // Spawn Void Rift entity
            // console.log('[COMBAT] Creating VOID_RIFT projectile at', worldMouseX, worldMouseY);
            projectiles.push({
                id: `VOID_RIFT_${Math.random()}`, type: 'projectile', projectileType: 'VOID_RIFT',
                pos: { x: worldMouseX, y: worldMouseY },
                velocity: { x: 0, y: 0 },
                radius: 180 * rangeMult, color: '#8b5cf6',
                hp: 999, maxHp: 999,
                damage: baseStats.damage * 5.0 * damageMult, // Explosion damage
                duration: 300, // 5 seconds total
                maxDuration: 300 // For phase calculation
            });
            // console.log('[COMBAT] projectiles.length after push:', projectiles.length);
            player.attackAnim = 40; // Visual Trigger
            player.attackAnim = 40; // Visual Trigger

        } else if (slotIndex === 3) { // X4: Chibaku Tensei (Ultimate)
            addFloatingText("地爆天星!!", player.pos.x, player.pos.y - 100, '#000000', 3.0);
            triggerShake(20, 180); // Long shake
            NewAudioManager.playChibakuTensei();

            const worldMouseX = (mouse.x / zoom) + camera.x;
            const worldMouseY = (mouse.y / zoom) + camera.y;

            // Spawn the Singularity Core
            projectiles.push({
                id: `CHIBAKU_CORE_${Math.random()}`,
                type: 'projectile',
                projectileType: 'CHIBAKU_CORE',
                pos: { x: worldMouseX, y: worldMouseY },
                velocity: { x: 0, y: 0 },
                radius: 50, color: '#000000',
                hp: 1, maxHp: 1,
                damage: 0,
                duration: 180, // 3 seconds (Extended)
                chibakuState: 'PULL' // Initial state
            });
            player.attackAnim = 60; // Visual Trigger
            player.attackAnim = 60; // Visual Trigger
        }
    }
};

// NEW: Xuanmen Skill Release Handler (Key Up)
export const releaseXuanmenSkill = (ctx: CombatContext, slotIndex: number, characterClass: CharacterClass) => {
    const { player, enemies, projectiles, particles, stats, mouse, camera, audioManager, addFloatingText, triggerShake } = ctx;
    const zoom = ctx.zoom || 1.0;
    if (characterClass !== CharacterClass.MAGE) return;
    if (!player.skillState) return;

    const baseStats = CLASS_STATS[characterClass];
    const mods = player.modifiers || {} as any;

    // [REFACTORED] Use centralized helper
    const damageMult = calculateDamageMultiplier(player, stats);
    const rangeMult = mods.rangeMult || 1.0;
    const now = Date.now();

    // Logic Repair: Check minimum charge time to prevent acccidental taps doing nothing
    const chargeDuration = now - (player.skillState.chargeStartTime || now);
    const minCharge = 150; // ms

    if (slotIndex === 0 && player.skillState.skillId === 'x1') { // Release S1: Detonate Marks
        player.skillState = undefined; // CRITICAL: Clear state immediately before any logic
        const markedEnemies = enemies.filter(e => (e.talismanStacks || 0) > 0 && !e.deathTimer);
        if (markedEnemies.length > 0) {
            addFloatingText("雷光符", player.pos.x, player.pos.y - 80, '#fbbf24', 2.0);
            triggerShake(15, 15);
            (audioManager as any).playTalismanActivation?.();

            // Oppressive VFX: Render "Heavenly Pillars" via Particle System
            // Logic: 100% damage for first stack, 50% for subsequent
            markedEnemies.forEach(e => {
                const stacks = e.talismanStacks || 1;
                const extraStacks = Math.max(0, stacks - 1);
                let totalDamage = (baseStats.damage * damageMult) + (baseStats.damage * 0.5 * damageMult * extraStacks);

                // BOSS KILLER: 280% Bonus (Total 3.8x)
                if (e.enemyType?.startsWith('BOSS')) {
                    totalDamage *= 3.8;
                    addFloatingText("克制!", e.pos.x, e.pos.y - 120, '#ef4444', 2.0);
                }

                e.hp -= totalDamage;
                e.hitFlash = 15;
                e.talismanStacks = 0; // Clear stacks

                addFloatingText("啪塔", e.pos.x, e.pos.y - 40, '#fbbf24', 2.0);

                // Spawn 'LIGHT_PILLAR' particle (Visuals handled in renderSystem)
                particles.push({
                    id: Math.random().toString(), type: 'particle', particleType: 'LIGHT_PILLAR',
                    pos: { x: e.pos.x, y: e.pos.y },
                    velocity: { x: 0, y: 0 },
                    radius: 40, color: '#fbbf24', hp: 0, maxHp: 0, duration: 40
                });

                // Electric Scorch (Black smoke puff at feet)
                spawnParticle(particles, e.pos, '#000000', 10, 5);
            });
        } else {
            // Fizzle feedback
            addFloatingText("...", player.pos.x, player.pos.y - 50, '#9ca3af', 1.0);
            audioManager.playShoot('GUN'); // Soft click/fail sound
        }
        // Set 6 second cooldown for early release
        const skill = baseStats.skills[slotIndex];
        if (!player.cooldowns) player.cooldowns = {};
        player.cooldowns[skill.id] = now + 6000; // 6 seconds CD for early release
        player.attackAnim = 30; player.maxAttackAnim = 30; // Visual Trigger

    } else if (slotIndex === 1 && player.skillState.skillId === 'x2') { // Release S2: Spawn Vortex
        // Safeguard: specific target or fallback to player current mouse
        let targetPos = player.skillState.targetPos || player.s2TargetPos;
        if (!targetPos) {
            const worldMouseX = (mouse.x / zoom) + camera.x;
            const worldMouseY = (mouse.y / zoom) + camera.y;
            targetPos = { x: worldMouseX, y: worldMouseY };
        }

        player.skillState = undefined;

        if (targetPos) {
            addFloatingText("神罗天征!", player.pos.x, player.pos.y - 60, '#a855f7', 2.5);
            triggerShake(20, 20); // Heavy shake
            // audioManager.playShoot('MAGIC'); // Replaced with custom voice line
            NewAudioManager.playShinraTensei();

            // Spawn Vortex at target
            projectiles.push({
                id: Math.random().toString(), type: 'projectile', projectileType: 'GRAVITY_VORTEX',
                pos: { x: targetPos.x, y: targetPos.y }, velocity: { x: 0, y: 0 },
                radius: 150 * rangeMult, color: '#a855f7',
                hp: 999, maxHp: 999, damage: baseStats.damage * 2.0 * damageMult,
                duration: 150, maxDuration: 150 // Extended to 2.5s
            });
            player.attackAnim = 30; // Visual Trigger

            // Anti-Gravity & Knockback Logic
            enemies.forEach(e => {
                const dist = Math.hypot(e.pos.x - player.pos.x, e.pos.y - player.pos.y);
                if (dist < 200) { // Large Self-AOE
                    const pushAngle = Math.atan2(e.pos.y - player.pos.y, e.pos.x - player.pos.x);
                    // "Oppressive" Knockback: Massive abrupt force
                    e.velocity.x += Math.cos(pushAngle) * 35;
                    e.velocity.y += Math.sin(pushAngle) * 35;
                    e.stunTimer = 30; // Stun them briefly
                }
            });

            // Spawn multiple dust particles for the "Ground Crack" effect
            for (let k = 0; k < 12; k++) {
                const a = (k / 12) * Math.PI * 2;
                particles.push({
                    id: Math.random().toString(), type: 'particle', particleType: 'DEBRIS',
                    pos: { x: player.pos.x + Math.cos(a) * 20, y: player.pos.y + Math.sin(a) * 20 },
                    velocity: { x: Math.cos(a) * 8, y: Math.sin(a) * 8 },
                    radius: 4, color: '#525252', hp: 0, maxHp: 0, duration: 30
                });
            }
        }
        const skill = baseStats.skills[slotIndex];
        if (!player.cooldowns) player.cooldowns = {};
        player.cooldowns[skill.id] = now + skill.cooldown;
    } else if (slotIndex === 2 && player.skillState.skillId === 'x3') { // Release S3: Starfall Void Seal
        const targetPos = player.skillState.targetPos || player.s3TargetPos;
        player.skillState = undefined; // Clear state

        if (targetPos) {
            addFloatingText("星落虚空印!", player.pos.x, player.pos.y - 80, '#818cf8', 3.0);
            triggerShake(30, 60);
            audioManager.playShoot('MAGIC');

            // Spawn VOID_RIFT Projectile
            const baseMult = player.modifiers?.essenceGrasp ? 5.6 : 5.0;
            projectiles.push({
                id: Math.random().toString(), type: 'projectile', projectileType: 'VOID_RIFT',
                pos: { x: targetPos.x, y: targetPos.y }, velocity: { x: 0, y: 0 },
                radius: 180 * rangeMult, color: '#4c1d95',
                hp: 999, maxHp: 999, damage: baseStats.damage * baseMult * damageMult,
                duration: 240, maxDuration: 240 // 4 Seconds
            });
            player.attackAnim = 45; // Cast pose

            // Set CD: 15 seconds
            const skill = baseStats.skills[slotIndex];
            if (!player.cooldowns) player.cooldowns = {};
            player.cooldowns[skill.id] = now + 15000;
        }
    }
};

// NEW: Xuanmen Charging Update (Called each frame)
export const updateXuanmenCharging = (ctx: CombatContext, now: number, characterClass: CharacterClass) => {
    const { player, enemies, projectiles, particles, stats, mouse, camera, audioManager, addFloatingText } = ctx;
    const zoom = ctx.zoom || 1.0;
    if (characterClass !== CharacterClass.MAGE) return;
    if (!player.skillState) return;

    const baseStats = CLASS_STATS[characterClass];
    const mods = player.modifiers || {} as any;
    const damageMult = calculateDamageMultiplier(player, stats);
    const rangeMult = mods.rangeMult || 1.0;

    const worldMouseX = (mouse.x / zoom) + camera.x;
    const worldMouseY = (mouse.y / zoom) + camera.y;

    if (player.skillState.skillId === 'x1' && player.skillState.state === 'CHARGING') {
        // S1: Fire talismans every 100ms during charge
        const fireInterval = 100;
        const lastFire = player.skillState.lastFireTime || 0;
        const chargeDuration = now - (player.skillState.chargeStartTime || now);

        // Keep attack pose alive during charging
        player.attackAnim = 60; player.maxAttackAnim = 60;

        // Auto-detonate after 5 seconds (5000ms) - Full CD = 8 seconds
        if (chargeDuration > 5000) {
            player.skillState = undefined;
            player.attackAnim = 30; player.maxAttackAnim = 30; // Brief attack pose after

            // Set 8 second cooldown for max charge
            const skill = baseStats.skills[0];
            if (!player.cooldowns) player.cooldowns = {};
            player.cooldowns[skill.id] = now + 8000; // 8 seconds CD

            const markedEnemies = enemies.filter(e => (e.talismanStacks || 0) > 0 && !e.deathTimer);
            if (markedEnemies.length > 0) {
                markedEnemies.forEach(e => {
                    const stacks = e.talismanStacks || 1;
                    const extraStacks = Math.max(0, stacks - 1);
                    const totalDamage = (baseStats.damage * damageMult) + (baseStats.damage * 0.5 * damageMult * extraStacks);

                    e.hp -= totalDamage;
                    e.hitFlash = 15;
                    e.talismanStacks = 0;


                    particles.push({
                        id: Math.random().toString(), type: 'particle', particleType: 'LIGHT_PILLAR',
                        pos: { x: e.pos.x, y: e.pos.y }, velocity: { x: 0, y: 0 }, radius: 40, color: '#fbbf24', hp: 0, maxHp: 0, duration: 40
                    });
                    spawnParticle(particles, e.pos, '#000000', 10, 5);
                });
                // Clean visuals: No text here
            } else {
                // Clean visuals: No text here
            }
            return;
        }

        // Fire talismans during charging
        if (now - lastFire > fireInterval) {
            player.skillState.lastFireTime = now;
            // [V5 Fix] Calculate angle from the ACTUAL firing position (Magic Circle)
            // This fixes the "offset" issue where bullets travel parallel but misaligned
            const facing = player.facing || 1;
            const firePos = { x: player.pos.x + (40 * facing), y: player.pos.y - 55 };

            const angle = Math.atan2(worldMouseY - firePos.y, worldMouseX - firePos.x);

            projectiles.push({
                id: Math.random().toString(), type: 'projectile', projectileType: 'SOUL_FIX_TALISMAN',
                // [V5 Visual Sync] Validated magic circle pos at (40, -55) in renderSystem
                pos: firePos,
                velocity: { x: Math.cos(angle) * 15, y: Math.sin(angle) * 15 },
                radius: 12, color: '#fbbf24',
                hp: 1, maxHp: 1,
                damage: 5,
                duration: 60 * rangeMult, homing: true
            });
            audioManager.playShoot('MAGIC');
        }
    } else if (player.skillState.skillId === 'x2' && player.skillState.state === 'AIMING') {
        // S2: Update aiming reticle position
        player.s2TargetPos = { x: worldMouseX, y: worldMouseY };
        player.skillState.targetPos = player.s2TargetPos;
        player.attackAnim = 60; player.maxAttackAnim = 60;
    } else if (player.skillState.skillId === 'x3' && player.skillState.state === 'AIMING') {
        // S3: Starfall Void Seal Aiming
        player.s3TargetPos = { x: worldMouseX, y: worldMouseY };
        player.skillState.targetPos = player.s3TargetPos;
        player.attackAnim = 60;
    }
};


export const fireWeapon = (ctx: CombatContext, now: number, characterClass: CharacterClass) => {
    const { player, enemies, projectiles, particles, props, stats, mouse, camera, audioManager, addFloatingText, triggerShake, lastShotTime, setLastShotTime } = ctx;
    const zoom = ctx.zoom || 1.0;
    if (player.chargeTimer && player.chargeTimer > 0) return;
    if (player.dashTimer && player.dashTimer > 0) return;
    if (player.reloading) return;
    if (player.omnislash && player.omnislash.active) return; // Disable primary fire during ult

    const baseStats = CLASS_STATS[characterClass];
    const mods = player.modifiers || { damageMult: 1, fireRateMult: 1, speedMult: 1, rangeMult: 1, maxHpMult: 1, extraProjectiles: 0, funnelCount: 0 };

    let rate = baseStats.fireRate * (characterClass === CharacterClass.GUNNER ? 1.0 : mods.fireRateMult);

    if (characterClass === CharacterClass.GUNNER) {
        rate = 660;
        if (mods.fireRateMult) rate /= mods.fireRateMult;
        if (player.quickDrawStacks && player.quickDrawStacks > 0) {
            rate = 200;
        }
    }
    if (characterClass === CharacterClass.SAMURAI) {
        if (player.comboStage === 2) {
            rate *= 1.5;
        } else {
            rate *= 0.8;
        }
        if (player.buffs?.['attackSpeed'] && player.buffs['attackSpeed'] > now) {
            rate *= 0.7;
        }
    }

    if (player.buffs?.['rapidfire'] && player.buffs['rapidfire'] > now) rate /= 2.5;

    // [SANDBOX] Bypass fire rate limit if noCooldown is active
    if (now - lastShotTime < rate && !ctx.noCooldown) return;

    if (characterClass === CharacterClass.SAMURAI) {
        if (now - lastShotTime > 1200) {
            player.comboStage = 0;
        }
    }

    setLastShotTime(now);

    let damageMult = (1 + (stats.level * 0.1)) * mods.damageMult;
    const rangeMult = mods.rangeMult;

    if (characterClass === CharacterClass.GUNNER) {
        const desiredShots = 1 + mods.extraProjectiles;
        const actualShots = Math.min((player.ammo || 0), desiredShots);

        if (actualShots <= 0) {
            player.reloading = true;
            const isFastReload = player.quickReloadBuffTimer && player.quickReloadBuffTimer > 0;
            player.reloadTimer = isFastReload ? 1000 : 2000;
            if (isFastReload) addFloatingText("快速装填!", player.pos.x, player.pos.y - 70, '#38bdf8', 1.2);
            else addFloatingText("装弹中...", player.pos.x, player.pos.y - 50, '#9ca3af', 1.2);
            return;
        }
        player.ammo = (player.ammo || 14) - actualShots;
        if (player.quickDrawStacks && player.quickDrawStacks > 0) player.quickDrawStacks--;
        NewAudioManager.playSFX('shoot', 0.8, true);

        let visualColor = '#facc15'; let bulletRadius = 7; let shakeIntensity = 4;
        if (player.ammo <= 3) { damageMult *= 2.0; visualColor = '#ef4444'; bulletRadius = 10; shakeIntensity = 8; addFloatingText("⚡⚡", player.pos.x, player.pos.y - 50, '#ef4444', 1.5); }
        else if (player.ammo <= 8) { damageMult *= 1.5; visualColor = '#f97316'; bulletRadius = 8; shakeIntensity = 6; addFloatingText("⚡", player.pos.x, player.pos.y - 40, '#f97316', 1.2); }

        triggerShake(shakeIntensity, shakeIntensity);
        player.attackAnim = 24; player.maxAttackAnim = 24;
        const worldMouseX = (mouse.x / zoom) + camera.x; const worldMouseY = (mouse.y / zoom) + camera.y;
        const angle = Math.atan2(worldMouseY - player.pos.y, worldMouseX - player.pos.x);

        const facing = player.facing || 1;
        // [V3.4] Adjusted muzzle offset for 1.2x scale (was 35, -34 at 1.4x)
        // Gun render pos: (32, -38) * 1.2 + translate(0, -10) = (38, -55)
        const muzzleX = player.pos.x + (30 * facing);
        const muzzleY = player.pos.y - 48;

        const spreadTotal = 0.1 + (actualShots * 0.05);

        for (let i = 0; i < actualShots; i++) {
            const offset = actualShots > 1 ? (i / (actualShots - 1) - 0.5) * spreadTotal : 0;
            const finalAngle = angle + offset;

            particles.push({
                id: Math.random().toString(),
                type: 'particle',
                particleType: 'MUZZLE_FLASH',
                pos: { x: muzzleX, y: muzzleY },
                velocity: { x: 0, y: 0 },
                radius: bulletRadius * 1.3,
                color: visualColor,
                hp: 0, maxHp: 0, duration: 6
            });

            projectiles.push({ id: Math.random().toString(), type: 'projectile', projectileType: 'BULLET', pos: { x: muzzleX, y: muzzleY }, velocity: { x: Math.cos(finalAngle) * 20, y: Math.sin(finalAngle) * 20 }, radius: bulletRadius, color: visualColor, hp: 1, maxHp: 1, damage: baseStats.damage * damageMult, duration: 50 * rangeMult, ricochetsLeft: mods.ricochetCount || 0 });
        }

    } else if (characterClass === CharacterClass.SAMURAI) {
        let isIaidoStrike = false;
        if (mods.iaidoMultiplier && player.isIaidoCharged) {
            damageMult *= mods.iaidoMultiplier;
            addFloatingText("居合!", player.pos.x, player.pos.y - 60, '#facc15', 2.0);
            isIaidoStrike = true;
            triggerShake(20, 10);
            spawnParticle(particles, player.pos, '#fff', 20, 10);
            player.comboStage = 2;
        } else {
            triggerShake(2, 2);
        }

        if (!player.comboHitCount) player.comboHitCount = 0;
        player.comboHitCount++;

        if (player.comboHitCount >= 4) {
            player.comboHitCount = 0;
            if (!player.buffs) player.buffs = {};
            player.buffs['attackSpeed'] = now + 3000;
            addFloatingText("疾风! (Spd Up)", player.pos.x, player.pos.y - 80, '#22d3ee', 1.5);
            spawnParticle(particles, player.pos, '#22d3ee', 10, 5);
        }

        if (player.isIaidoCharged) { for (let i = particles.length - 1; i >= 0; i--) { if (particles[i].particleType === 'LEAF') particles.splice(i, 1); } }
        player.stationaryTimer = 0; player.isIaidoCharged = false;
        player.attackAnim = 24; player.maxAttackAnim = 24;
        const worldMouseX = (mouse.x / zoom) + camera.x; const worldMouseY = (mouse.y / zoom) + camera.y;
        const angle = Math.atan2(worldMouseY - player.pos.y, worldMouseX - player.pos.x);

        if (isIaidoStrike) { audioManager.playIaidoSlash(); } else { audioManager.playShoot('MELEE'); }

        const baseRadius = 120;
        const hasVampiric = player.vampiricCharges && player.vampiricCharges > 0;
        const slashColor = hasVampiric ? '#ef4444' : '#ffffff';

        let currentStage = player.comboStage || 0;
        let slashCount = 1;
        let angleOffset = 0;
        let comboDmgMod = 1.0;
        let comboRangeMod = 1.0;

        switch (currentStage) {
            case 0:
                comboRangeMod = 1.0;
                comboDmgMod = 1.0;
                break;
            case 1:
                comboRangeMod = 1.25;
                comboDmgMod = 1.2;
                break;
            case 2:
                slashCount = 2;
                comboRangeMod = 1.1;
                comboDmgMod = 1.5;
                angleOffset = Math.PI / 4;
                triggerShake(6, 6);
                break;
        }

        const effectiveRange = baseRadius * rangeMult * comboRangeMod * (isIaidoStrike ? 2.0 : 1.0);

        for (let i = 0; i < slashCount; i++) {
            let finalAngle = angle;
            if (slashCount === 2) {
                finalAngle = angle + (i === 0 ? -angleOffset : angleOffset);
            }
            particles.push({
                id: Math.random().toString(),
                type: 'particle',
                particleType: 'SLASH',
                pos: { x: player.pos.x, y: player.pos.y },
                velocity: { x: 0, y: 0 },
                radius: effectiveRange,
                color: slashColor,
                rotation: finalAngle,
                hp: 0, maxHp: 0, duration: 24, maxDuration: 24
            });
        }

        if (mods.hasBladeWave || mods.extraProjectiles > 0) {
            const waves = 1 + mods.extraProjectiles; const spreadArc = Math.PI / 4;
            for (let w = 0; w < waves; w++) {
                let waveOffset = 0; if (waves > 1) { waveOffset = -spreadArc / 2 + (w / (waves - 1)) * spreadArc; }
                const waveAngle = angle + waveOffset;
                projectiles.push({ id: Math.random().toString(), type: 'projectile', projectileType: 'SLASH_WAVE', pos: { x: player.pos.x, y: player.pos.y }, velocity: { x: Math.cos(waveAngle) * 18, y: Math.sin(waveAngle) * 18 }, rotation: waveAngle, radius: 60, color: slashColor, hp: 1, maxHp: 1, damage: baseStats.damage * damageMult * 0.5, duration: 50 });
            }
        }

        const coneHalfAngle = (Math.PI / 3);
        let didHeal = false;
        if (player.vampiricCharges && player.vampiricCharges > 0) { player.vampiricCharges--; const heal = player.maxHp * 0.20; player.hp = Math.min(player.maxHp, player.hp + heal); stats.playerHp = player.hp; addFloatingText(`+${heal.toFixed(0)}`, player.pos.x, player.pos.y - 40, '#22c55e'); spawnParticle(particles, player.pos, '#22c55e', 10, 5); didHeal = true; }

        for (let i = props.length - 1; i >= 0; i--) {
            const p = props[i];
            if (!p.propActive) continue;

            const dx = p.pos.x - player.pos.x;
            const dy = p.pos.y - player.pos.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const angleToProp = Math.atan2(dy, dx);
            let angleDiff = angleToProp - angle;
            while (angleDiff > Math.PI) angleDiff -= Math.PI * 2; while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

            if (dist < effectiveRange + p.radius && Math.abs(angleDiff) < coneHalfAngle) {
                if (p.propType === PropType.BARREL) {
                    p.propActive = false;
                    projectiles.push({
                        id: Math.random().toString(), type: 'projectile', projectileType: 'EXPLOSIVE',
                        pos: { ...p.pos }, velocity: { x: 0, y: 0 }, radius: 100, color: '#f97316',
                        hp: 1, maxHp: 1, damage: stats.currentDamage * 5.0, duration: 40
                    });
                    spawnParticle(particles, p.pos, '#f97316', 20, 8);
                    audioManager.playExplosion();
                    triggerShake(20, 10);
                    props.splice(i, 1);
                }
            }
        }

        let hitAny = false;

        enemies.forEach(e => {
            if (e.deathTimer && e.deathTimer > 0) return;
            const dx = e.pos.x - player.pos.x; const dy = e.pos.y - player.pos.y; const dist = Math.sqrt(dx * dx + dy * dy);
            const angleToEnemy = Math.atan2(dy, dx); let angleDiff = angleToEnemy - angle; while (angleDiff > Math.PI) angleDiff -= Math.PI * 2; while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

            if (dist < (effectiveRange) + e.radius && Math.abs(angleDiff) < coneHalfAngle) {
                hitAny = true;
                const hits = slashCount;

                for (let h = 0; h < hits; h++) {
                    if (mods.executionThreshold && !e.enemyType?.startsWith('BOSS')) { if (e.hp / e.maxHp <= mods.executionThreshold) { e.hp = 0; addFloatingText("斩!", e.pos.x, e.pos.y - 40, '#ef4444', 2.0); spawnParticle(particles, e.pos, '#ef4444', 20, 8); audioManager.playImpact(); return; } }

                    let finalDamage = baseStats.damage * damageMult * comboDmgMod;

                    if (mods.hasSweetSpot) { const sweetSpotStart = effectiveRange * 0.8; if (dist > sweetSpotStart) { finalDamage *= 2.0; addFloatingText("完美一击!", e.pos.x, e.pos.y - 50, '#facc15', 1.5); for (let k = 0; k < 12; k++) { const rAngle = (k / 12) * Math.PI * 2; particles.push({ id: Math.random().toString(), type: 'particle', pos: { x: e.pos.x, y: e.pos.y }, velocity: { x: Math.cos(rAngle) * 5, y: Math.sin(rAngle) * 5 }, radius: 2, color: '#facc15', hp: 0, maxHp: 0, duration: 20 }); } } }

                    e.hp -= finalDamage;
                    e.hitFlash = 8;
                    e.velocity.x += Math.cos(angle) * (15 / hits);
                    e.velocity.y += Math.sin(angle) * (15 / hits);

                    if (h === 0) audioManager.playImpact();

                    const color = (mods.hasSweetSpot && dist > effectiveRange * 0.8) ? '#facc15' : '#fff';
                    addFloatingText(Math.floor(finalDamage).toString(), e.pos.x, e.pos.y - 20 - (h * 15), color);
                    spawnParticle(particles, e.pos, didHeal ? '#22c55e' : '#991b1b', 6, 4);

                    handleWindEndures(player, e, stats, addFloatingText, particles, audioManager);
                }
            }
        });

        if (hitAny) {
            const mark = currentStage === 0 ? "•" : currentStage === 1 ? "••" : "•••";
            const color = currentStage === 0 ? '#fff' : currentStage === 1 ? '#facc15' : '#ef4444';
            addFloatingText(mark, player.pos.x, player.pos.y - 60, color, 1.2);
        }

        player.comboStage = (currentStage + 1) % 3;

    } else {
        player.attackAnim = 24; player.maxAttackAnim = 24;
        const worldMouseX = (mouse.x / zoom) + camera.x;
        const worldMouseY = (mouse.y / zoom) + camera.y;
        // [V5 Fix] Mage Attack Origin: Fixed Magic Circle Position (40, -55)
        // User Request: "不论鼠标往左还是往右都是从进攻姿态里的法阵里出去"
        const facing = player.facing || 1;
        const muzzleX = player.pos.x + (40 * facing);
        const muzzleY = player.pos.y - 55;

        // Calculate angle from the fixed muzzle position to mouse
        const angle = Math.atan2(worldMouseY - muzzleY, worldMouseX - muzzleX);
        if (characterClass === CharacterClass.MAGE) {
            const talismanCount = 1 + mods.extraProjectiles;

            // Set facing based on attack direction (left/right flip)
            player.facing = worldMouseX > player.pos.x ? 1 : -1;

            // Magic Circle position: Offset to the raised hand side (FRONT HAND)
            // In drawCultivatorAttack (v7+), the magic circle is now on the Front Arm.
            // Translate is (40, -55) relative to center.
            // When facing Right (dir=1), Front is +40.
            // When facing Left (dir=-1), internal drawing is flipped, so Front is +40 local = +40 world relative to flipped center?
            // Actually: ctx.scale(-1, 1) means:
            //   Point (40, -55) becomes (-40, -55) in World Space relative to center.
            //   So if Facing Left, Front Hand is visually on the Left side (-40).
            //   If Facing Right, Front Hand is visually on the Right side (+40).
            // So offset is simply player.facing * 40.

            const handOffsetX = player.facing * 40;
            const handOffsetY = -55; // Raised high
            const magicCircleX = player.pos.x + handOffsetX;
            const magicCircleY = player.pos.y + handOffsetY;

            // Audio: Try specific paper sound, fallback to magic
            if ((audioManager as any).playPaperThrow) {
                (audioManager as any).playPaperThrow();
            } else {
                audioManager.playShoot('MAGIC');
            }

            for (let i = 0; i < talismanCount; i++) {
                // Tighter spread for precision feel
                const offset = (talismanCount > 1) ? (i / (talismanCount - 1) - 0.5) * 0.2 : 0;
                const finalAngle = angle + offset + (Math.random() - 0.5) * 0.05; // Slight jitter

                // Faster, snappier speed
                const speed = 16 + Math.random() * 3;

                projectiles.push({
                    id: Math.random().toString(),
                    type: 'projectile',
                    projectileType: 'SPIRIT_TALISMAN',
                    pos: { x: magicCircleX, y: magicCircleY }, // Spawn from magic circle
                    velocity: { x: Math.cos(finalAngle) * speed, y: Math.sin(finalAngle) * speed },
                    radius: 12,
                    color: '#facc15', // Gold
                    hp: 1, maxHp: 1,
                    damage: baseStats.damage * damageMult,
                    duration: 90 * rangeMult, // Longer range
                    homing: true,
                    swayPhase: Math.random() * Math.PI * 2,
                    turnRate: 0.12 // Snappier turning (was 0.08)
                });
            }
            // Add "Flick" particles (Gold/White) from magic circle
            spawnParticle(particles, { x: magicCircleX, y: magicCircleY }, '#fef3c7', 4, 3);
            spawnParticle(particles, { x: magicCircleX, y: magicCircleY }, '#fbbf24', 2, 4);
        } else {
            audioManager.playShoot('MAGIC');
            // Default logic for others (if any)
            const shotCount = 1 + mods.extraProjectiles;
            const spreadTotal = 0.3;
            for (let i = 0; i < shotCount; i++) {
                const offset = shotCount > 1 ? (i / (shotCount - 1) - 0.5) * spreadTotal : 0;
                const finalAngle = angle + offset;
                spawnParticle(particles, { x: muzzleX, y: muzzleY }, '#a855f7', 10, 8);
                projectiles.push({
                    id: Math.random().toString(), type: 'projectile',
                    pos: { x: muzzleX, y: muzzleY }, velocity: { x: Math.cos(finalAngle) * 16, y: Math.sin(finalAngle) * 16 },
                    radius: 12, color: '#a855f7', hp: 1, maxHp: 1, damage: baseStats.damage * damageMult, duration: 60 * rangeMult
                });
            }
        }
    }
};

// NEW: Update S3 Starfall Void Seal (for Essence Grasp upgrade)
export const updateStarfallVoidSeal = (ctx: CombatContext, now: number) => {
    const { player, enemies, projectiles } = ctx;

    // Check if player has the upgrade
    if (!player.modifiers || !player.modifiers.essenceGrasp) return;

    projectiles.forEach(p => {
        if (p.projectileType !== 'VOID_RIFT') return;

        const maxDur = p.maxDuration || 240;
        const elapsed = maxDur - (p.duration || 0);
        const lifeT = elapsed / maxDur; // 0 -> 1

        // Phase 2: Hands Grasping (approx 0.2 to 0.8)
        if (lifeT > 0.2 && lifeT < 0.80) {
            // Suction Logic
            const r = p.radius || 150;
            const suctionRange = r * 2.5; // Hands start further out
            const suctionCenter = p.pos;

            enemies.forEach(e => {
                if (e.deathTimer) return;
                const dx = suctionCenter.x - e.pos.x;
                const dy = suctionCenter.y - e.pos.y;
                const distSq = dx * dx + dy * dy;

                if (distSq < suctionRange * suctionRange) {
                    const dist = Math.sqrt(distSq);
                    // Force strength increases as they get closer or as time progresses
                    const force = 1.6;

                    if (dist > 10) {
                        e.velocity.x += (dx / dist) * force;
                        e.velocity.y += (dy / dist) * force;

                        // Disable enemy movement logic briefly? 
                        // Instead, we just overpower it with velocity (friction will slow them but we add per frame)

                        // Optional: Stagger them
                        // e.stunTimer = 2; // Micro-stuns to prevent running away easily
                    }
                }
            });
        }
    });
};
