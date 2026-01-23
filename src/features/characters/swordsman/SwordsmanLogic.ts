import { CombatContext, handleWindEndures } from '@/systems/combatSystem';
import { Entity, CharacterClass, PlayerModifiers, ElementalType, MapType } from '@/types';
import { inputManager } from '@/src/features/input/InputManager';
import NewAudioManager from '@/services/AudioManager';
import { calculateDamageMultiplier } from '@/src/features/combat/DamageLogic';
import { renderInkSlash } from './SwordsmanSkillRenderer';
// [REMOVED] import { updateSpiritSwordsActive } from './SwordsmanS2Logic';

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
            skill2: { active: false },
            skill3: { active: false },
            skill4: { active: false }
        };
    }

    handlePassive(ctx, dt);
    handleSkill1(ctx, dt);
    handleSkill2(ctx, dt); // Five Elements Words
    handleSkill3(ctx, dt);
    handleSkill4(ctx, dt);

    // [V5] Standardize Particle Updates (Moved from GameCanvas)
    updateSwordsmanParticles(ctx, dt);

    // [NEW] Update Animation Timers
    if (player.castAnim && player.castAnim > 0) {
        player.castAnim -= dt / 16.67; // Decrement by frame
        if (player.castAnim < 0) player.castAnim = 0;
    }

    // [FIX] S1 Gathering Effect Follow Logic (Prevent "trailing behind")
    updateS1GatheringPosition(ctx);
};

// =========================================================================
// PASSIVE: SWORD INTENT (剑意) & IAIDO STANCE (居合)
// =========================================================================
const handlePassive = (ctx: CombatContext, dt: number) => {
    const { player, stats, particles, addFloatingText } = ctx;
    const timeScale = dt / 16.67;
    const IAIDO_CHARGE_FRAMES = 240; // [TUNING] 4s Charge Time

    // [V5] LEVEL 5 AUTO-UNLOCK: IAIDO STANCE
    if (stats.level >= 5) {
        if (!player.modifiers) player.modifiers = {} as any;
        player.modifiers!.unlockIaido = true;
    }

    // IAIDO LOGIC: 3s Idle -> Enter Stance
    if (player.modifiers?.unlockIaido && player.modifiers?.iaidoMultiplier) {
        const now = Date.now();
        const timeSinceAttack = now - (ctx.lastShotTime || 0);

        if (timeScale < 3000 / 16.67 && timeSinceAttack < 3000) {
            if (player.isIaidoCharged) {
                // Just lost charge (reset timer)
                player.stationaryTimer = 0;
            }
        } else {
            // Idle > 3s: Start Charging Visuals
            if (!player.isIaidoCharged) {
                player.stationaryTimer = (player.stationaryTimer || 0) + timeScale;

                // CHARGE PROGRESS VISUALS (CHARGE_ORBIT Leaves)
                if (Math.floor(player.stationaryTimer) % 3 === 0) {
                    const angle = Math.random() * Math.PI * 2;
                    const startR = 130;
                    particles.push({
                        id: Math.random().toString(),
                        type: 'particle',
                        particleType: 'LEAF',
                        leafType: 'CHARGE_ORBIT',
                        pos: { x: player.pos.x + Math.cos(angle) * startR, y: player.pos.y + Math.sin(angle) * startR },
                        velocity: { x: 0, y: 0 },
                        radius: 3 + Math.random() * 2,
                        color: '#4ade80',
                        hp: 0, maxHp: 0,
                        duration: 50,
                        rotation: Math.random() * Math.PI * 2,
                        orbitAngle: angle,
                        orbitRadius: startR
                    } as any);
                }

                if (player.stationaryTimer >= IAIDO_CHARGE_FRAMES) {
                    player.isIaidoCharged = true;
                    addFloatingText("⚡ 居合准备 ⚡", player.pos.x, player.pos.y - 70, '#22c55e', 1.5);
                    NewAudioManager.playSwordUnsheathe();
                }
            } else {
                // ALREADY CHARGED: Maintain Taiji Pattern
                const currentLeaves = particles.filter(p => p.particleType === 'LEAF' && p.leafType === 'ORBIT').length;
                const targetCount = 12;

                if (currentLeaves < targetCount && Math.floor(Date.now() / 16) % 3 === 0) {
                    const leafIndex = currentLeaves;
                    const isYinGroup = leafIndex < 6;
                    const groupIndex = isYinGroup ? leafIndex : leafIndex - 6;

                    const baseAngle = (groupIndex / 6) * Math.PI * 2;
                    const groupOffset = isYinGroup ? 0 : Math.PI / 6;

                    particles.push({
                        id: Math.random().toString(),
                        type: 'particle',
                        particleType: 'LEAF',
                        leafType: 'ORBIT',
                        pos: { x: 0, y: 0 },
                        velocity: { x: 0, y: 0 },
                        radius: 5,
                        color: isYinGroup ? '#22c55e' : '#86efac',
                        hp: 0, maxHp: 0,
                        duration: 9999,
                        orbitAngle: baseAngle + groupOffset,
                        orbitRadius: isYinGroup ? 55 : 70,
                        orbitSpeed: isYinGroup ? 0.025 : -0.025,
                        scale: 1.0
                    } as any);
                }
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


/**
 * Update Samurai-specific particles (Taiji Leaves, etc.)
 */
const updateSwordsmanParticles = (ctx: CombatContext, dt: number) => {
    const { player, particles } = ctx;
    const timeScale = dt / 16.67;
    const IAIDO_CHARGE_FRAMES = 240; // Updated to match

    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        if (p.particleType === 'LEAF') {
            if (p.leafType === 'ORBIT') {
                // [V5] 太极阵: 两圈叶子以相反方向旋转
                p.orbitAngle = (p.orbitAngle || 0) + (p.orbitSpeed || 0.05) * timeScale;

                const isInnerRing = (p.orbitRadius || 60) < 63;
                const ySquash = isInnerRing ? 0.4 : 0.6;
                const verticalOffset = isInnerRing ? -5 : 5;

                p.pos.x = player.pos.x + Math.cos(p.orbitAngle!) * (p.orbitRadius || 60);
                p.pos.y = player.pos.y + Math.sin(p.orbitAngle!) * (p.orbitRadius || 60) * ySquash + verticalOffset;
                p.rotation = (p.rotation || 0) + 0.02 * timeScale;
            }
            else if (p.leafType === 'CHARGE_ORBIT') {
                const minR = 50;
                const chargeProgress = Math.min(1.0, (player.stationaryTimer || 0) / IAIDO_CHARGE_FRAMES);

                if (p.orbitRadius! > minR) {
                    const shrinkSpeed = 1.5 + chargeProgress * 2.5;
                    p.orbitRadius! -= shrinkSpeed * timeScale;
                }

                const baseSpd = 0.08 * 0.7;
                const maxSpd = 0.25 * 0.7;
                const currentSpd = baseSpd + (maxSpd - baseSpd) * chargeProgress * chargeProgress;

                p.orbitAngle = (p.orbitAngle || 0) + currentSpd * timeScale;
                const verticalBob = Math.sin(p.orbitAngle! * 2 + (p.id.length % 10)) * 8 * (1 - chargeProgress * 0.5);

                p.pos.x = player.pos.x + Math.cos(p.orbitAngle!) * p.orbitRadius!;
                p.pos.y = player.pos.y + Math.sin(p.orbitAngle!) * p.orbitRadius! * 0.6 + verticalBob;
                p.rotation = (p.rotation || 0) + (0.1 + chargeProgress * 0.15) * timeScale;

                if (p.duration) p.duration -= timeScale;
                if (p.duration! <= 0) particles.splice(i, 1);
            }
        }
    }
}


/**
 * [FIX] Sync S1 Gathering Effect to Player Position
 * Prevents the "visual lag" where the effect stays behind when player moves.
 */
const updateS1GatheringPosition = (ctx: CombatContext) => {
    const { player, projectiles } = ctx;
    const VISUAL_OFFSET_Y = -15; // Derived from spawn logic (spawnY + 30 where spawnY = pos.y - 45)

    for (const p of projectiles) {
        if (p.projectileType === 'S1_GATHERING' && p.ownerId === player.id) {
            p.pos.x = player.pos.x;
            p.pos.y = player.pos.y + VISUAL_OFFSET_Y;
        }
    }
}

// =========================================================================
// SKILL 1: INK SHADOW (影) / INK RIDER (浪)
// =========================================================================
const handleSkill1 = (ctx: CombatContext, dt: number) => {
    const { player, projectiles, particles, enemies, audioManager, stats, addFloatingText } = ctx;
    const now = Date.now();
    const mods = (player.modifiers || {}) as PlayerModifiers;
    const s1 = player.swordsmanState?.skill1 as any;

    // A: SHADOW ECHO (Mimic Logic)
    if (mods.shadowEcho) {
        if (s1?.cloneId) {
            // Find Clone
            const clone = projectiles.find(p => p.id === s1.cloneId);
            if (!clone || clone.hp <= 0) {
                s1.cloneId = undefined; // Clone died
            } else {
                if (player.swordAttackTimer && player.swordAttackTimer > 0 && (!clone.cooldowns || !clone.cooldowns['mimic'])) {
                    // Clone Slash
                    if (!clone.cooldowns) clone.cooldowns = {};
                    clone.cooldowns['mimic'] = now + 500; // 0.5s ICD

                    const range = 120 * (mods.rangeMult || 1);
                    enemies.forEach(e => {
                        const dx = e.pos.x - clone.pos.x;
                        const dy = e.pos.y - clone.pos.y;
                        if (dx * dx + dy * dy < range * range) {
                            // Hit
                            const dmg = stats.currentDamage * 0.5;
                            e.hp -= dmg;
                            addFloatingText(dmg.toFixed(0), e.pos.x, e.pos.y, '#aaaaaa', 1.0);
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

                    spawnLeafParticles(particles, clone.pos, 3);
                }
            }
        }
    }

    // B: INK RIDER (Surfing Logic)
    else if (mods.inkRider) {
        if (s1?.chargePhase === 'CROUCH') {
            const chargeElapsed = now - (s1.chargeStart || now);
            const crouchDuration = 133;
            const crouchProgress = Math.min(1.0, chargeElapsed / crouchDuration);
            player.scale = 1.0 - (crouchProgress * 0.2);
            player.velocity = { x: 0, y: 0 };

            if (chargeElapsed >= crouchDuration) {
                s1.chargePhase = 'LAUNCH';
                s1.active = true;
                s1.duration = 8000;
                player.scale = 1.1;
                const speedMod = player.isIaidoCharged ? 2.1 : 1.8;
                s1.speedMult = speedMod;
                player.modifiers!.speedMult = (player.modifiers!.speedMult || 1) * speedMod;
                player.dashTimer = 30;
                const launchAngle = player.facing === -1 ? Math.PI : 0;
                player.velocity = { x: Math.cos(launchAngle) * 15, y: 0 };
                if (player.isIaidoCharged) {
                    addFloatingText("墨·踏浪 (疾)!", player.pos.x, player.pos.y - 60, '#22d3ee', 2.0);
                } else {
                    addFloatingText("墨·踏浪!", player.pos.x, player.pos.y - 60, '#38bdf8', 2.0);
                }
                NewAudioManager.playDash();
                NewAudioManager.playChargeReady();
            }
        } else if (s1?.chargePhase === 'LAUNCH' && player.scale && player.scale > 1.0) {
            player.scale = Math.max(1.0, player.scale - 0.02 * (dt / 16.67));
        }

        if (s1?.active) {
            enemies.forEach(e => {
                const dx = e.pos.x - player.pos.x;
                const dy = e.pos.y - player.pos.y;
                const dist = 40;
                if (dx * dx + dy * dy < dist * dist) {
                    if (!e.cooldowns) e.cooldowns = {};
                    if (!e.cooldowns['trample'] || e.cooldowns['trample'] < now) {
                        e.cooldowns['trample'] = now + 500;
                        const dmg = stats.currentDamage * 2.0;
                        e.hp -= dmg;
                        addFloatingText(dmg.toFixed(0), e.pos.x, e.pos.y, '#000000', 1.5);
                        const angle = Math.atan2(dy, dx);
                        e.velocity.x += Math.cos(angle) * 10;
                        e.velocity.y += Math.sin(angle) * 10;
                        NewAudioManager.playIaidoSlash();
                    }
                }
            });


            if (s1.duration && s1.duration > 0) {
                s1.duration -= dt;
                if (s1.duration <= 0) {
                    s1.active = false;
                    s1.chargePhase = undefined;
                    const appliedMod = s1.speedMult || 1.8;
                    player.modifiers!.speedMult = (player.modifiers!.speedMult || 1) / appliedMod;
                    player.scale = 1.0;
                    addFloatingText("踏浪结束", player.pos.x, player.pos.y - 60, '#38bdf8', 1.0);
                    if (!player.cooldowns) player.cooldowns = {};
                    player.cooldowns['s1'] = now + 10000;
                }
            }
        }
    }
};



// =========================================================================
// SKILL 2: SPIRIT BLADE: RETURN (御剑·回锋) - REDESIGNED
// =========================================================================

const SPIRIT_BLADE_CONFIG = {
    UNLOCK_LEVEL: 2,
    MAX_AMMO: 5,
    BLADE_SPEED: 12,
    BLADE_RADIUS: 18,
    DAMAGE_THROW: 0.6,
    DAMAGE_RECALL: 2.5,
    RECALL_SPEED: 25,
    RECALL_HITBOX: 30,
    THROW_COOLDOWN: 150,
    PIN_DURATION: 3000,
    SKILL_COOLDOWN: 10000,  // 10 seconds CD after all swords return
    // [BRANCH A: STAR ARRAY]
    ARRAY_LOCK_DURATION: 5000, // 5s Lock
    ARRAY_INNER_DMG_MULT: 0.4, // 40% ATK
    ARRAY_EDGE_DMG_MULT: 0.8,  // 80% ATK (Double)
    ARRAY_LINK_RANGE: 400      // Max distance for wave links
};

/**
 * Fire a single Spirit Blade at mouse position
 */
const fireSpiritBlade = (ctx: CombatContext, s2: any) => {
    const { player, projectiles, stats, addFloatingText, camera } = ctx;

    if (s2.bladeAmmo <= 0) return;

    // Use inputManager.mouse for real-time position
    const mouse = inputManager.mouse;

    // FIXED: Camera data was out of sync causing ~160px right offset.
    // Solution: Player is always rendered at screen center (960, 540).
    // So the offset from player = offset from screen center.
    // dx = mouse.x - 960 (no camera needed)
    const SCREEN_CENTER_X = 960;  // INTERNAL_WIDTH / 2
    const SCREEN_CENTER_Y = 540;  // INTERNAL_HEIGHT / 2

    const dx = mouse.x - SCREEN_CENTER_X;
    const dy = mouse.y - SCREEN_CENTER_Y;
    const angle = Math.atan2(dy, dx);
    const now = Date.now();

    // console.log('[S2 FIRE] Before:', s2.bladeAmmo);
    s2.bladeAmmo--;
    console.log('[S2 FIRE] After:', s2.bladeAmmo);

    s2.lastThrowTime = now;
    s2.regenTimer = 0; // Reset regen on action

    // Calculate Damage
    const damageMult = calculateDamageMultiplier(player, stats);
    const damage = (stats.currentDamage || 10) * SPIRIT_BLADE_CONFIG.DAMAGE_THROW * damageMult;

    // Calculate Distance to Mouse
    let targetDist = Math.hypot(dx, dy);
    targetDist = Math.max(150, Math.min(700, targetDist)); // Increased max range slightly

    // Spawn Offset: Don't spawn inside player
    const spawnDist = 40;
    const spawnX = player.pos.x + Math.cos(angle) * spawnDist;
    const spawnY = player.pos.y + Math.sin(angle) * spawnDist;

    projectiles.push({
        id: `sb_${now}_${Math.random().toString(36).substr(2, 5)}`,
        type: 'projectile',
        projectileType: 'SPIRIT_BLADE_V2',
        ownerId: player.id,
        pos: { x: spawnX, y: spawnY },
        velocity: {
            x: Math.cos(angle) * SPIRIT_BLADE_CONFIG.BLADE_SPEED,
            y: Math.sin(angle) * SPIRIT_BLADE_CONFIG.BLADE_SPEED
        },
        radius: SPIRIT_BLADE_CONFIG.BLADE_RADIUS,
        color: '#22d3ee', // Cyan
        damage: damage,
        duration: 100000, // [FIX] Infinite duration
        bladeState: 'FLYING',
        rotation: angle + Math.PI / 2,
        piercing: true, // [FIX] Must pierce enemies to return
        params: {
            targetDist: targetDist - spawnDist, // Adjust for spawn offset
            angle: angle // Store angle explicitly for Newtonian movement
        }
    } as any);

    NewAudioManager.playSwordAirCut(); // [AUDIO] Procedural: Low-pass swoosh
    ctx.player.castAnim = 15; // Animation: Throw

    // [BRANCH] Blade Anchor: Immediate visual feedback on throw
    if (player.modifiers?.bladeAnchor) {
        // Visual: Heavier throw effect?
        // For now, relies on Stuck behavior.
    }
};

/**
 * Recall all active Spirit Blades to player
 */
const recallSpiritBlades = (ctx: CombatContext, s2: any) => {
    console.log('[S2 DEBUG] RECALL TRIGGERED!');
    const { projectiles, player, addFloatingText, enemies, stats, particles, camera } = ctx;
    const activeBlades = projectiles.filter(p => p.projectileType === 'SPIRIT_BLADE_V2' && p.ownerId === player.id && p.bladeState !== 'RETURNING');

    if (activeBlades.length === 0) return;

    // [BRANCH] BLADE ANCHOR: RIPPING RECALL
    const isAnchor = player.modifiers?.bladeAnchor;
    if (isAnchor) {
        // Rip Damage for STUCK blades
        activeBlades.forEach(p => {
            if (p.bladeState === 'STUCK') {
                // AoE Rip
                const ripRadius = 100;
                const ripDmg = (stats.currentDamage || 10) * 4.0; // Massive damage

                // Visual: Massive Ink Burst
                particles.push({
                    id: Math.random().toString(), type: 'particle',
                    pos: { x: p.pos.x, y: p.pos.y },
                    velocity: { x: 0, y: 0 },
                    radius: 60, color: '#ef4444', duration: 25,
                    particleType: 'INK_SPLAT' // Reusing ink splat visual if available, or generic
                } as any);
                ctx.triggerShake(10, 10);
                NewAudioManager.playHeavyGong(); // Heavy sound impact

                enemies.forEach(e => {
                    const d = Math.hypot(e.pos.x - p.pos.x, e.pos.y - p.pos.y);
                    if (d < ripRadius) {
                        e.hp -= ripDmg;
                        e.hitFlash = 15;
                        addFloatingText("撕裂!", e.pos.x, e.pos.y - 50, '#ef4444', 2.0);
                        // Apply Bleed?
                        e.burnTimer = 180; // Bleed/Burn
                    }
                });
            }
        });
    }

    activeBlades.forEach(p => {
        p.bladeState = 'RETURNING';
        p.params = p.params || {};
        p.params.hasHitEnemies = new Set(); // Reset hit list for return trip
        // Increase damage for return
        p.damage = p.damage * (SPIRIT_BLADE_CONFIG.DAMAGE_RECALL / SPIRIT_BLADE_CONFIG.DAMAGE_THROW);
        p.radius = SPIRIT_BLADE_CONFIG.RECALL_HITBOX;

        // Anchor blades return slower (heavier)
        if (isAnchor) {
            p.params.isAnchorReturn = true;
        }

        // Initial "Pull" vfx could go here
    });

    s2.isRecalling = true;
    s2.recallStartTime = Date.now();
    addFloatingText("收!", player.pos.x, player.pos.y - 60, '#facc15', 1.5);
    // [AUDIO] S2 Recall: Start "Deep Wind" Loop
    NewAudioManager.playDeepWindLoop();
    NewAudioManager.playRecallSound(); // Keep the "Ping" for start emphasis
    player.castAnim = 20; // Animation: Recall (Longer)
};

/**
 * Update Spirit Blades Physics & Logic
 */
const updateSpiritBlades = (ctx: CombatContext, dt: number) => {
    const { player, projectiles, enemies, particles, addFloatingText } = ctx;
    const blades = projectiles.filter(p => p.projectileType === 'SPIRIT_BLADE_V2' && p.ownerId === player.id);
    const s2 = player.swordsmanState?.skill2;

    blades.forEach(p => {
        // CRITICAL: Skip dead projectiles to prevent "zombie" swords from refunding ammo repeatedly
        if ((p as any).duration <= 0) return;

        // Initialize params if needed
        if (!p.params) p.params = {};
        if (typeof p.params.z === 'undefined') p.params.z = 0;
        if (typeof p.params.vz === 'undefined') p.params.vz = 0;
        if (typeof p.params.startX === 'undefined') {
            p.params.startX = p.pos.x;
            p.params.startY = p.pos.y;
        }

        // --- STATE: FLYING ---
        if (p.bladeState === 'FLYING') {
            // NEWTONIAN PHYSICS (True Parabolic Arc)
            // Horizontal speed is constant. Vertical speed is affected by gravity.

            if (typeof p.params.flightTime === 'undefined') {
                p.params.flightTime = 0;

                // 1. Calculate Horizontal Properties
                // We want a Minimum Duration to ensure visibility even for short throws
                const targetDist = p.params.targetDist || 400;
                const minDuration = 500; // Minimum 0.5s flight
                const baseSpeed = 0.9;   // Preferred speed

                // Duration is determined by distance/speed, but clamped at minDuration
                const calculatedDuration = targetDist / baseSpeed;
                const duration = Math.max(minDuration, calculatedDuration);

                // Recalculate horizontal speed to match the forced duration
                const speed = targetDist / duration;

                p.params.flightDuration = duration;
                p.params.horizontalSpeed = speed;

                // 2. Calculate Vertical Properties (Projectile Motion)
                // We want a fixed max height (H) around 150-180px for visual clarity
                // And we want to land exactly at t = duration
                // Equations:
                // v_z0 = 4 * H / T
                // g = 8 * H / T^2
                const H = 180;
                const T = duration;

                p.params.initialVz = (4 * H) / T;
                p.params.gravity = (8 * H) / (T * T);

                // Store angle if not present
                if (typeof p.params.angle === 'undefined') {
                    p.params.angle = p.rotation - Math.PI / 2;
                }
            }

            // Time Step
            p.params.flightTime += dt;
            const t = p.params.flightTime;
            const duration = p.params.flightDuration;

            // Update Horizontal Position (Linear)
            const currentDist = p.params.horizontalSpeed * t;
            const angle = p.params.angle;

            p.pos.x = p.params.startX + Math.cos(angle) * currentDist;
            p.pos.y = p.params.startY + Math.sin(angle) * currentDist;

            // Update Vertical Position (Parabolic: z = v0*t - 0.5*g*t^2)
            const v0 = p.params.initialVz;
            const g = p.params.gravity;

            p.params.z = v0 * t - 0.5 * g * t * t;

            // Update Pitch (Follow trajectory)
            // pitch = atan2(vz, vh)
            const currentVz = v0 - g * t;
            // Negative pitch points down
            p.params.pitch = -Math.atan2(currentVz, p.params.horizontalSpeed);

            // Collision Check (Same as before)
            let struck = false;
            for (const e of enemies) {
                if (e.hp <= 0) continue;
                const dist = Math.hypot(e.pos.x - p.pos.x, e.pos.y - p.pos.y);
                if (dist < e.radius + p.radius) {
                    if (!p.hitList) p.hitList = new Set();
                    if (!(p.hitList as Set<string>).has(e.id)) {
                        (p.hitList as Set<string>).add(e.id);
                        e.hp -= p.damage;
                        e.hitFlash = 5;
                        addFloatingText(Math.floor(p.damage).toString(), e.pos.x, e.pos.y - 30, '#22d3ee');
                        if (!e.modifiers) e.modifiers = {} as any;
                        (e.modifiers as any).speedMult = 0.5;
                        struck = true;
                    }
                }
            }

            // LANDING: When flight time exceeds duration OR z drops below ground
            if (t >= duration || (t > duration * 0.5 && p.params.z <= 0)) {
                p.bladeState = 'STUCK';
                p.params.z = 0;
                p.duration = SPIRIT_BLADE_CONFIG.PIN_DURATION / 16;
                p.piercing = true;

                // [AUDIO] S2 Stuck: Low Metal Thud
                NewAudioManager.playLowMetalHit();

                // Impact VFX - P1 Realism (Texture Smoke + Rock Debris)

                // 1. Texture-Based Smoke (Soft, Large, Rotating)
                for (let k = 0; k < 3; k++) {
                    const angle = Math.random() * Math.PI * 2;
                    const speed = 0.5 + Math.random() * 2;
                    // [FIX] Spawn offset from center (Ring) to keep sword visible
                    const spawnRadius = 25; // Closer to sword (was 45)
                    particles.push({
                        id: Math.random().toString(),
                        type: 'particle',
                        particleType: 'SMOKE_SPRITE',
                        pos: {
                            x: p.pos.x + Math.cos(angle) * spawnRadius,
                            y: p.pos.y + Math.sin(angle) * spawnRadius
                        },
                        velocity: {
                            x: Math.cos(angle) * speed,
                            y: Math.sin(angle) * speed
                        },
                        radius: 15 + Math.random() * 10, // [TWEAK] Smaller, more delicate
                        duration: 40 + Math.random() * 20,
                        rotation: Math.random() * Math.PI * 2,
                        rotationSpeed: (Math.random() - 0.5) * 0.05,
                        params: {
                            scale: 0.8 + Math.random() * 0.5,
                            alpha: 0.9
                        }
                    } as any);
                }

                // 2. Physical Debris (Jagged Rocks)
                // [UPGRADE] Realistic Shards based on user reference:
                // - High upward velocity (Explosion)
                // - Irregular rotation
                // - Earthy/Rock colors
                for (let k = 0; k < 12; k++) {
                    const angle = Math.random() * Math.PI * 2;
                    // Explosion force: Upward bias (-y) + outward spread
                    const force = 3 + Math.random() * 6; // Stronger outward
                    const lift = 6 + Math.random() * 8;  // Higher vertical kick
                    const isBigRock = Math.random() < 0.3; // 30% big chunks

                    particles.push({
                        id: Math.random().toString(),
                        type: 'particle',             // Correct System Type
                        particleType: 'DEBRIS',       // Correct Renderer Type
                        pos: {
                            x: p.pos.x + (Math.random() - 0.5) * 15, // Wider base
                            y: p.pos.y - 4 // Start higher
                        },
                        velocity: {
                            x: Math.cos(angle) * force,
                            y: Math.sin(angle) * force * 0.4 - lift // Explosive Upward
                        },
                        // Palette: Dark Grey, Brown Grey, Light Dust
                        color: Math.random() > 0.6 ? '#57534e' : (Math.random() > 0.5 ? '#78716c' : '#a8a29e'),
                        radius: isBigRock ? (3 + Math.random() * 2.5) : (1.5 + Math.random() * 1.5), // Mix of Sizes
                        duration: 50 + Math.random() * 30,
                        rotation: Math.random() * Math.PI * 2,
                        rotationSpeed: (Math.random() - 0.5) * (isBigRock ? 0.5 : 1.2), // Smaller spins faster
                        gravity: 0.5 // Heavy rocks fall back down
                    } as any);
                }
            }
            if (struck) { // Also stuck on hit
                // [BRANCH] BLADE STORM: Split on Hit
                if (player.modifiers?.bladeStorm && !p.params.isSplit) {
                    // Check generation to prevent inf split
                    const generation = p.params.generation || 0;
                    if (generation < 1) { // Only split once
                        const splitCount = 3;
                        for (let k = 0; k < splitCount; k++) {
                            const splitAngle = Math.random() * Math.PI * 2;
                            const splitSpeed = 8;
                            projectiles.push({
                                id: Math.random().toString(),
                                type: 'projectile',
                                projectileType: 'SPIRIT_BLADE_V2',
                                ownerId: player.id,
                                pos: { ...p.pos },
                                velocity: { x: Math.cos(splitAngle) * splitSpeed, y: Math.sin(splitAngle) * splitSpeed },
                                radius: p.radius * 0.6, // Smaller
                                color: '#a5f3fc',
                                damage: p.damage * 0.5,
                                duration: 60, // Short life
                                bladeState: 'FLYING',
                                rotation: splitAngle + Math.PI / 2,
                                piercing: true,
                                params: {
                                    isSplit: true,
                                    generation: generation + 1,
                                    targetDist: 200, // Short throw
                                    // Override Physics
                                    horizontalSpeed: splitSpeed,
                                    flightDuration: 60,
                                    initialVz: 5, // Small hop
                                    gravity: 0.5,
                                    angle: splitAngle,
                                    startX: p.pos.x,
                                    startY: p.pos.y
                                }
                            } as any);
                        }
                        NewAudioManager.playGlassShatter(); // Crystal sound provided by audio manager? Or generic
                    }
                }

                p.bladeState = 'STUCK';
                p.params.z = 0;
                p.params.impactTime = Date.now(); // [VFX] For wobble animation
                p.params.randomTilt = (Math.random() - 0.5) * 0.3; // [VFX] Slight random angle
                p.duration = SPIRIT_BLADE_CONFIG.PIN_DURATION / 16;
                p.piercing = true;
            }
        }

        // --- STATE: STUCK ---
        else if (p.bladeState === 'STUCK') {
            p.velocity = { x: 0, y: 0 };
            p.duration = 100000; // Force keep-alive (overrides landing duration)

            // Pulse effect...
            if (Math.random() < 0.05) {
                particles.push({
                    type: 'line',
                    pos: { x: p.pos.x, y: p.pos.y },
                    targetPos: { x: player.pos.x, y: player.pos.y },
                    duration: 10
                } as any);
            }

            // [BRANCH] BLADE ANCHOR: Gravity Well AoE (REMOVED - OLD DESIGN)
            // Replaced by Star Array (see ARRAY_LOCKED state)
            // Removed: bladeAnchor logic
        }

        // --- STATE: HOVER (Branch B: Mind Blade) ---
        else if (p.bladeState === 'HOVER') {
            // Swords follow mouse cursor at high speed
            const mouse = inputManager.mouse;
            const SCREEN_CENTER_X = 960;
            const SCREEN_CENTER_Y = 540;

            const worldTargetX = player.pos.x + (mouse.x - SCREEN_CENTER_X);
            const worldTargetY = player.pos.y + (mouse.y - SCREEN_CENTER_Y);

            const dx = worldTargetX - p.pos.x;
            const dy = worldTargetY - p.pos.y;
            const dist = Math.hypot(dx, dy);

            const hoverSpeed = 18 * (dt / 16.67); // Fast tracking

            if (dist > hoverSpeed) {
                p.pos.x += (dx / dist) * hoverSpeed;
                p.pos.y += (dy / dist) * hoverSpeed;
                p.rotation = Math.atan2(dy, dx) + Math.PI / 2;
            }

            // Enemy Slicing (Hover blades deal damage)
            enemies.forEach(e => {
                if (e.hp <= 0 || e.deathTimer) return;
                const hitDist = Math.hypot(e.pos.x - p.pos.x, e.pos.y - p.pos.y);
                if (hitDist < e.radius + p.radius) {
                    if (!p.hitList) p.hitList = new Set();
                    if (!(p.hitList as Set<string>).has(e.id)) {
                        (p.hitList as Set<string>).add(e.id);
                        const dmg = (ctx.stats.currentDamage || 10) * 0.5;
                        e.hp -= dmg;
                        e.hitFlash = 5;
                        addFloatingText(Math.floor(dmg).toString(), e.pos.x, e.pos.y - 30, '#22d3ee', 0.8);
                        setTimeout(() => (p.hitList as Set<string>).delete(e.id), 300); // ICD 300ms
                    }
                }
            });

            // Hovering VFX: Light trail
            if (Math.random() < 0.3) {
                particles.push({
                    id: Math.random().toString(), type: 'particle',
                    pos: { x: p.pos.x, y: p.pos.y },
                    velocity: { x: 0, y: 0 },
                    radius: 5, color: '#a5f3fc', duration: 10,
                    alpha: 0.6
                } as any);
            }
        }

        // --- STATE: RETURNING (Xayah Style) ---
        else if (p.bladeState === 'RETURNING') {
            // Initializing Return Params - SNAP START
            if (!p.params.recallState) {
                p.params.recallState = 'FLY';
                p.velocity = { x: 0, y: 0 };
                // Snap Rotation immediately to player on start
                const dx = player.pos.x - p.pos.x;
                const dy = player.pos.y - p.pos.y;
                p.rotation = Math.atan2(dy, dx) + Math.PI / 2;
                p.params.recallTimer = 0;
            }

            p.params.recallTimer += dt;

            // Xayah Flight: Accelerate quickly, fly straight
            const dx = player.pos.x - p.pos.x;
            const dy = player.pos.y - p.pos.y;
            const dist = Math.hypot(dx, dy);

            // Acceleration Logic: Start fast, get faster
            // Base Speed: 12 -> Max 20 (Reduced by ~50% per user request)
            const accel = Math.min(1.0, p.params.recallTimer / 30); // Slower buildup
            const currentSpeed = (12 + accel * 10) * (dt / 16.67);

            if (dist < currentSpeed) {
                // Arrived
                p.pos.x = player.pos.x;
                p.pos.y = player.pos.y;
            } else {
                // Linear Movement
                const vx = (dx / dist) * currentSpeed;
                const vy = (dy / dist) * currentSpeed;
                p.pos.x += vx;
                p.pos.y += vy;

                // Rotation: Always face target (Aerodynamic)
                p.rotation = Math.atan2(dy, dx) + Math.PI / 2;

                // [VFX] P2 Wind Howl Trail (Volumetric Dust Clouds - INTENSIFIED)
                const density = 4; // Dense Wake
                for (let i = 0; i < density; i++) {
                    const distBehind = 10 + Math.random() * 30; // Longer Trail

                    const motionAngle = p.rotation - Math.PI / 2;
                    const tailX = p.pos.x - Math.cos(motionAngle) * distBehind;
                    const tailY = p.pos.y - Math.sin(motionAngle) * distBehind;

                    particles.push({
                        id: Math.random().toString(),
                        type: 'particle',
                        particleType: 'SMOKE_SPRITE',
                        pos: {
                            x: tailX + (Math.random() - 0.5) * 15,
                            y: tailY + (Math.random() - 0.5) * 15
                        },
                        rotation: Math.random() * Math.PI * 2,
                        velocity: { x: 0, y: 0 },
                        radius: 18 + Math.random() * 12, // Bigger clouds
                        color: Math.random() > 0.5 ? '#e7e5e4' : '#d6d3d1', // Mixed Dust
                        alpha: 0.7, // More visible
                        duration: 15 + Math.random() * 10,
                        scale: 0.8 + Math.random() * 0.4
                    } as any);
                }

                // [VFX] Wind Speed Lines
                if (Math.random() < 0.3) {
                    particles.push({
                        id: Math.random().toString(),
                        type: 'particle',
                        particleType: 'WIND_LINE',
                        pos: { x: p.pos.x, y: p.pos.y },
                        rotation: p.rotation,
                        radius: 2,
                        color: '#ffffff',
                        alpha: 0.4,
                        duration: 5,
                        velocity: { x: 0, y: 0 }
                    } as any);
                }
            }



            // Calculate Alpha (Fade near player)
            const distToPlayer = Math.hypot(player.pos.x - p.pos.x, player.pos.y - p.pos.y);
            const fadeDistStart = 50;
            const fadeDistEnd = 10;
            let alpha = 1.0;
            if (distToPlayer < fadeDistStart) {
                alpha = Math.max(0, (distToPlayer - fadeDistEnd) / (fadeDistStart - fadeDistEnd));
            }
            p.params.alpha = alpha;


            // Damage Logic (Pass through)
            // Damage Logic (Pass through)
            for (const e of enemies) {
                if (e.hp <= 0) continue;
                const hitDist = Math.hypot(e.pos.x - p.pos.x, e.pos.y - p.pos.y);
                if (hitDist < e.radius + p.radius) {
                    if (!(p.params.hasHitEnemies as Set<string>).has(e.id)) {
                        (p.params.hasHitEnemies as Set<string>).add(e.id);

                        console.log('[S2 DEBUG] Return Hit!', e.id, 'Dmg:', p.damage);

                        // Apply Damage
                        e.hp -= p.damage;
                        e.hitFlash = 10;

                        // [VFX] Enhanced Hit Feedback
                        addFloatingText("斩!", e.pos.x, e.pos.y - 40, '#22d3ee', 2.0); // Cyan text
                        ctx.triggerShake(5, 8); // Add Shake

                        // [NEW] Ink & Spirit Ripple Hit Effect
                        projectiles.push({
                            id: Math.random().toString(),
                            type: 'projectile',
                            projectileType: 'S2_RETRACT_HIT', // Custom Renderer
                            pos: { x: e.pos.x, y: e.pos.y },
                            velocity: { x: 0, y: 0 },
                            radius: 60,
                            duration: 25,
                            maxDuration: 25,
                            isVisual: true,
                            rotation: Math.random() * Math.PI * 2 // Random slash angle
                        } as any);

                        // Cyan Spark Particles
                        for (let i = 0; i < 5; i++) {
                            particles.push({
                                id: Math.random().toString(), type: 'particle',
                                pos: { x: e.pos.x, y: e.pos.y },
                                velocity: { x: (Math.random() - 0.5) * 12, y: (Math.random() - 0.5) * 12 },
                                radius: 2 + Math.random() * 2,
                                color: '#a5f3fc', // Light Cyan
                                duration: 15
                            } as any);
                        }
                    }
                }
            }

            // Catch Condition
            // DEFENSIVE: Explicitly check state to prevent FLYING swords from triggering this
            if (p.bladeState === 'RETURNING' && (alpha <= 0.05 || distToPlayer < 40)) {
                console.log('[S2 DEBUG] CATCH TRIGGERED! Dist:', distToPlayer.toFixed(1), 'Alpha:', alpha.toFixed(2), 'State:', p.bladeState);
                p.duration = 0;
                p.radius = 0;
                s2.bladeAmmo = Math.min(SPIRIT_BLADE_CONFIG.MAX_AMMO, s2.bladeAmmo + 1);
                NewAudioManager.playCatchSound();
            }
        }
        // --- END STATE LOGIC ---
    });
};

export const handleSkill2 = (ctx: CombatContext, dt: number) => {
    const { player, projectiles, stats, enemies, addFloatingText } = ctx;
    const s2 = player.swordsmanState?.skill2 as any;

    // Unlock Check
    if (stats.level < SPIRIT_BLADE_CONFIG.UNLOCK_LEVEL) return;

    // Init State
    if (typeof s2.bladeAmmo === 'undefined') s2.bladeAmmo = SPIRIT_BLADE_CONFIG.MAX_AMMO;
    if (typeof s2.skillState === 'undefined') s2.skillState = 'IDLE'; // 'IDLE' | 'ACTIVE' | 'COOLDOWN'
    if (typeof s2.cooldownEndTime === 'undefined') s2.cooldownEndTime = 0;
    if (typeof s2.holdTime === 'undefined') s2.holdTime = 0;

    const isDown = player.isSkill2Charging;
    const now = Date.now();
    const HOLD_THRESHOLD = 200;

    // Count deployed blades (FLYING, STUCK, or RETURNING)
    const deployedBlades = projectiles.filter(
        p => p.projectileType === 'SPIRIT_BLADE_V2' &&
            p.ownerId === player.id &&
            (p as any).duration > 0
    );

    // ========== STATE: COOLDOWN ==========
    if (s2.skillState === 'COOLDOWN') {
        // [FIX] Sync to UI via player.cooldowns (GameCanvas reads this)
        if (!player.cooldowns) player.cooldowns = {};
        player.cooldowns['s2'] = s2.cooldownEndTime;

        if (now >= s2.cooldownEndTime) {
            console.log('[S2 STATE] CD Ended -> IDLE');
            s2.skillState = 'IDLE';
            s2.bladeAmmo = SPIRIT_BLADE_CONFIG.MAX_AMMO; // Refresh ammo
            player.cooldowns['s2'] = 0; // Clear UI
        }
        // Don't process input during cooldown
        s2.isActive = false;
        return;
    }

    // ========== STATE: IDLE ==========
    if (s2.skillState === 'IDLE') {
        s2.isActive = false;

        // Detect first press to activate
        if (isDown && !s2.isBtnDown) {
            console.log('[S2 STATE] IDLE -> ACTIVE');
            s2.isBtnDown = true;
            s2.skillState = 'ACTIVE';
            s2.pressStartTime = now;
            // Floating blades will now be visible
        }
        if (!isDown && s2.isBtnDown) {
            s2.isBtnDown = false;
        }
        return;
    }

    // ========== STATE: ACTIVE ==========
    // Skill is active - floating blades are visible
    s2.isActive = true;

    // Auto-Regen removed based on user feedback (Disrupts Throw->Recall flow)
    s2.regenTimer = 0;

    // Check for auto-deactivation: All swords returned
    if (s2.bladeAmmo === SPIRIT_BLADE_CONFIG.MAX_AMMO && deployedBlades.length === 0) {
        // Only deactivate if we've actually used the skill
        if (s2.hasUsedSkill) {
            // [SANDBOX] No Cooldown Check
            if (ctx.noCooldown) {
                console.log('[S2 STATE] All Returned -> IDLE (No CD)');
                s2.skillState = 'IDLE';
                s2.bladeAmmo = SPIRIT_BLADE_CONFIG.MAX_AMMO;
                s2.hasUsedSkill = false;
                s2.isActive = false;

                // Clear UI CD display if set
                if (player.cooldowns) player.cooldowns['s2'] = 0;
                return;
            }

            console.log('[S2 STATE] All Returned -> COOLDOWN');
            s2.skillState = 'COOLDOWN';
            s2.cooldownEndTime = now + SPIRIT_BLADE_CONFIG.SKILL_COOLDOWN;
            // [FIX] Sync to player.cooldowns for UI
            if (!player.cooldowns) player.cooldowns = {};
            player.cooldowns['s2'] = s2.cooldownEndTime;
            s2.hasUsedSkill = false;
            s2.isActive = false;
            // [AUDIO] Stop Loop when all returned
            NewAudioManager.stopDeepWindLoop();
            return;
        }
    }

    const stuckBlades = projectiles.filter(b => b.projectileType === 'SPIRIT_BLADE_V2' && b.ownerId === player.id && b.bladeState === 'STUCK');

    // Input Handling
    if (isDown) {
        if (!s2.isBtnDown) {
            s2.isBtnDown = true;
            s2.pressStartTime = now;
        }

        s2.holdTime = now - (s2.pressStartTime || now);

        // HOLD: Recall all deployed blades
        if (s2.holdTime >= HOLD_THRESHOLD && !s2.recallTriggered) {
            const activeBlades = projectiles.filter(
                p => p.projectileType === 'SPIRIT_BLADE_V2' &&
                    p.ownerId === player.id &&
                    (p as any).duration > 0 &&
                    (p.bladeState === 'FLYING' || p.bladeState === 'STUCK')
            );

            if (activeBlades.length > 0) {
                recallSpiritBlades(ctx, s2);
                s2.recallTriggered = true;
            }
        }
    } else {
        if (s2.isBtnDown) {
            // TAP: Fire, Recall, or DEACTIVATE (if idle)
            if (s2.holdTime < HOLD_THRESHOLD) {
                // Determine Action
                // If we have full ammo, this tap might mean "Turn Off" if not firing?
                // But "Fire" is priority.

                if (s2.bladeAmmo > 0) {
                    if (!s2.lastThrowTime || now - s2.lastThrowTime > SPIRIT_BLADE_CONFIG.THROW_COOLDOWN) {
                        fireSpiritBlade(ctx, s2);
                        s2.hasUsedSkill = true;
                    }
                } else {
                    // No ammo - recall
                    const activeBlades = projectiles.filter(
                        p => p.projectileType === 'SPIRIT_BLADE_V2' &&
                            p.ownerId === player.id &&
                            (p as any).duration > 0 &&
                            (p.bladeState === 'FLYING' || p.bladeState === 'STUCK')
                    );
                    if (activeBlades.length > 0) {
                        recallSpiritBlades(ctx, s2);
                    }
                }
            }

            s2.isBtnDown = false;
            s2.holdTime = 0;
            s2.recallTriggered = false;
        }
    }

    // Update Blades Physics
    updateSpiritBlades(ctx, dt);
};

// =========================================================================
// SKILL 3: DRAGON ASCENT (升龙)
// =========================================================================
const handleSkill3 = (ctx: CombatContext, dt: number) => {
    const { player, projectiles, enemies, particles, stats, audioManager, addFloatingText } = ctx;
    const s3 = player.swordsmanState?.skill3;
    const mods = (player.modifiers || {}) as PlayerModifiers;
    if (!s3 || !s3.active) return;

    if (s3.duration && s3.duration > 0) {
        s3.duration -= dt;
        if (s3.duration <= 0) {
            s3.active = false;
            s3.tornadoId = undefined;
            s3.isDashing = false;
            player.isThunderDashing = false;
            s3.state = undefined; // Reset State
        }
    }

    // ======================================================
    // DEFAULT S3: 升龙斩 (RISING DRAGON SLASH)
    // ======================================================
    if (s3.state === 'RISING_SLASH') {
        const progress = 1 - (s3.duration / 300); // 0 -> 1
        const ease = 1 - Math.pow(1 - progress, 3); // Cubic Ease Out

        if (s3.dashStartPos && s3.dashTargetPos) {
            player.pos.x = s3.dashStartPos.x + (s3.dashTargetPos.x - s3.dashStartPos.x) * ease;
            player.pos.y = s3.dashStartPos.y + (s3.dashTargetPos.y - s3.dashStartPos.y) * ease;
        }

        // Hit Detection (Path Damage)
        const hitRadius = 80;
        const damage = (stats.currentDamage || 10) * 1.5;

        enemies.forEach(e => {
            if (e.deathTimer) return;
            // Prevent multi-hit in one slash
            if ((e as any).risingSlashHit) return;

            const dx = e.pos.x - player.pos.x;
            const dy = e.pos.y - player.pos.y;
            if (dx * dx + dy * dy < hitRadius * hitRadius) {
                e.hp -= damage;
                e.hitFlash = 10;
                // Knockback
                const angle = Math.atan2(dy, dx);
                e.pos.x += Math.cos(angle) * 30;
                e.pos.y += Math.sin(angle) * 30;

                addFloatingText(Math.floor(damage).toString(), e.pos.x, e.pos.y - 40, '#fef08a', 1.2);
                (e as any).risingSlashHit = true;

                // Audio: Hit Sound
                NewAudioManager.playLowMetalHit(0.5);
                ctx.triggerShake(3, 5);
            }
        });

        // Cleanup hit flags at end
        if (progress >= 0.9) {
            enemies.forEach(e => delete (e as any).risingSlashHit);
        }
        return;
    }

    // ======================================================
    // 雷神·降临: 冲刺帧更新逻辑 (Thunder Dash Update)
    // ======================================================
    if (s3.isDashing && s3.dashStartPos && s3.dashTargetPos) {
        const dashSpeed = 0.08; // 进度增量 (约 12 帧完成冲刺)
        s3.dashProgress = (s3.dashProgress || 0) + dashSpeed;

        if (s3.dashProgress >= 1) {
            // 冲刺完成
            s3.dashProgress = 1;
            player.pos.x = s3.dashTargetPos.x;
            player.pos.y = s3.dashTargetPos.y;
            s3.isDashing = false;
            player.isThunderDashing = false;

            // 终点雷爆伤害
            const burstDamage = (stats.currentDamage || 10) * 3.0;
            const burstRadius = s3.tornadoId === 'THUNDER_RESONANCE' ? 180 : 120;

            enemies.forEach(e => {
                if (e.deathTimer) return;
                const dx = e.pos.x - player.pos.x;
                const dy = e.pos.y - player.pos.y;
                if (dx * dx + dy * dy < burstRadius * burstRadius) {
                    e.hp -= burstDamage;
                    e.hitFlash = 15;
                    addFloatingText(Math.floor(burstDamage).toString(), e.pos.x, e.pos.y - 30, '#fbbf24', 1.5);
                }
            });

            // 雷爆特效: 生成投射物用于渲染
            projectiles.push({
                id: Math.random().toString(),
                type: 'projectile',
                projectileType: 'THUNDER_BURST',
                ownerId: player.id,
                pos: { ...player.pos },
                velocity: { x: 0, y: 0 },
                radius: burstRadius,
                color: '#fbbf24',
                hp: 0, maxHp: 0,
                duration: 20, // 短暂闪现
                isResonance: s3.tornadoId === 'THUNDER_RESONANCE'
            } as any);

            // 共鸣状态：允许二段冲刺 (0.5s 内)
            if (s3.tornadoId !== 'THUNDER_RESONANCE') {
                s3.active = false;
            }

            ctx.triggerShake(8, 10);
            ctx.triggerShake(8, 10);
            // [AUDIO] S3 Dash End: Thunder Snap (Short Zap)
            NewAudioManager.playThunderSnap();
            NewAudioManager.playExplosion();
        } else {
            // 冲刺进行中: 插值移动
            const progress = s3.dashProgress;
            const easeProgress = 1 - Math.pow(1 - progress, 3); // ease-out cubic
            player.pos.x = s3.dashStartPos.x + (s3.dashTargetPos.x - s3.dashStartPos.x) * easeProgress;
            player.pos.y = s3.dashStartPos.y + (s3.dashTargetPos.y - s3.dashStartPos.y) * easeProgress;

            // 记录轨迹点 (用于渲染闪电轨迹)
            if (!s3.dashTrailPoints) s3.dashTrailPoints = [];
            s3.dashTrailPoints.push({ ...player.pos });
            if (s3.dashTrailPoints.length > 30) s3.dashTrailPoints.shift(); // 限制长度

            // 路径伤害: 穿透敌人
            const trailDamage = (stats.currentDamage || 10) * 1.5;
            const trailRadius = 50;
            enemies.forEach(e => {
                if (e.deathTimer) return;
                const dx = e.pos.x - player.pos.x;
                const dy = e.pos.y - player.pos.y;
                if (dx * dx + dy * dy < trailRadius * trailRadius) {
                    // 避免重复伤害：检查是否最近已被命中
                    if (!(e as any).thunderHitCooldown) {
                        e.hp -= trailDamage;
                        e.hitFlash = 8;
                        (e as any).thunderHitCooldown = 10; // 10 帧冷却
                        addFloatingText(Math.floor(trailDamage).toString(), e.pos.x, e.pos.y - 30, '#fbbf24', 1.0);
                    }
                }
                // 减少冷却
                if ((e as any).thunderHitCooldown > 0) (e as any).thunderHitCooldown--;
            });
        }
        return; // 冲刺期间跳过其他处理
    }

    if (mods.windGod || !mods.thunderGod) {
        const timeScale = dt / 16.67;
        projectiles.forEach(p => {
            if (p.projectileType === 'TORNADO' && p.ownerId === player.id) {
                const isResonance = (p as any).isResonance;

                // 共鸣龙卷吸附增强系数
                const pullMult = isResonance ? 2.0 : 1.0;
                const spinMult = isResonance ? 1.5 : 1.0;

                // 吸附范围
                const suctionRange = p.radius + 150;

                enemies.forEach(e => {
                    if (e.deathTimer) return;
                    const dx = p.pos.x - e.pos.x;
                    const dy = p.pos.y - e.pos.y;
                    const distSq = dx * dx + dy * dy;
                    if (distSq < suctionRange * suctionRange) {
                        const dist = Math.sqrt(distSq);
                        if (dist > 10) {
                            // 1. 吸附效果 (Pull)
                            const pullStrength = 0.8 * timeScale * pullMult;
                            e.velocity.x += (dx / dist) * pullStrength;
                            e.velocity.y += (dy / dist) * pullStrength;

                            // 2. 旋转效果 (Spin)
                            const spinStrength = 0.5 * timeScale * spinMult;
                            e.velocity.x += (-dy / dist) * spinStrength;
                            e.velocity.y += (dx / dist) * spinStrength;
                        }

                        // 3. 伤害判定
                        if (dist < p.radius) {
                            if (Math.random() < 0.25) {
                                e.hp -= p.damage || 0;
                                e.hitFlash = 5;
                                if (Math.random() > 0.7) {
                                    addFloatingText(Math.floor(p.damage || 0).toString(), e.pos.x, e.pos.y - 20, isResonance ? '#22d3ee' : '#f97316', 0.8);
                                }
                                handleWindEndures(player, e, stats, addFloatingText, particles, audioManager);
                            }
                        }
                    }
                });

                // ======================================================
                // 风神·共鸣: 远程共鸣斩击 (Sword Resonance)
                // 触发条件: 玩家攻击动画开始 (attackAnim === 1) 或 每45帧自动触发一次
                // ======================================================
                if (isResonance) {
                    // 初始化共鸣计时器
                    if (!(p as any).resonanceTimer) (p as any).resonanceTimer = 0;
                    (p as any).resonanceTimer++;

                    // 每45帧 (~0.75秒) 自动触发一次共鸣波 或 玩家攻击时触发
                    const shouldTrigger = (p as any).resonanceTimer % 45 === 0 || player.attackAnim === 1;

                    if (shouldTrigger) {
                        NewAudioManager.playFlyingSwordAttack();

                        // 共鸣伤害
                        const resonanceDamage = (stats.currentDamage || 10) * 1.5;
                        const resonanceRadius = p.radius * 1.2;

                        enemies.forEach(e => {
                            if (e.deathTimer) return;
                            const dx = e.pos.x - p.pos.x;
                            const dy = e.pos.y - p.pos.y;
                            if (dx * dx + dy * dy < resonanceRadius * resonanceRadius) {
                                e.hp -= resonanceDamage;
                                e.hitFlash = 8;
                                addFloatingText("共鸣!", e.pos.x, e.pos.y - 30, '#a855f7', 1.2);
                            }
                        });

                        // 共鸣视觉: 仅使用屏幕震动和浮动文字，移除低级圆球粒子
                        ctx.triggerShake(3, 5);
                    }
                }
            }
        });
    }
};

// =========================================================================
// SKILL 4: ULTIMATE - 天剑 (Heavenly Sword)
// =========================================================================
const handleSkill4 = (ctx: CombatContext, dt: number) => {
    const { player, projectiles, enemies, stats, mouse, camera, zoom, particles, addFloatingText } = ctx;
    const s4 = player.swordsmanState?.skill4 as any;
    if (!s4 || !s4.active) return;

    const now = Date.now();

    // 天剑状态机
    // [S4 BRANCH] 水墨江山 (Ink Landscape)
    if (s4.branch === 'INK_LANDSCAPE') {
        const domainRadius = 400;

        // [PHASE 0] CASTING (1.0s Pre-cast Animation)
        if (s4.state === 'CASTING') {
            s4.castTimer = (s4.castTimer || 0) - dt;
            if (s4.castTimer <= 0) {
                s4.state = 'UNFURLING';
                s4.domainRadius = 0;
                s4.domainRadius = 0;
                // [AUDIO] S4 Unfurl: Paper Scroll Sound
                NewAudioManager.playPaperUnfurl();
                // NewAudioManager.playSwordUnsheathe(); // Removed sharp sound
            }
        }

        // [PHASE 1] UNFURLING (2.0s for Vivid Ink Drop)
        if (s4.state === 'UNFURLING') {
            // Expand radius target: 400 (Game Logic Radius)
            // But visual animation will use its own timer 0-2s.
            // checking 'domainRadius' logic:
            s4.domainRadius = (s4.domainRadius || 0) + domainRadius * (dt / 2000);
            if (s4.domainRadius >= domainRadius) {
                s4.domainRadius = domainRadius;
                s4.state = 'ACTIVE';
            }
        }

        // [PHASE 2] ACTIVE (Duration reduced)
        if (s4.state === 'ACTIVE' || s4.state === 'UNFURLING') {
            s4.duration -= dt;
            if (s4.duration <= 0) {
                s4.state = 'FINISHING';
                s4.finishTimer = 800; // 0.8s finish

                // [AUDIO] S4 Finish: Heavy Gong
                NewAudioManager.playHeavyGong();
                // NewAudioManager.playSwordUnsheathe();
                addFloatingText("画境·收!", player.pos.x, player.pos.y - 120, '#0f172a', 3.0);
            }

            // Domain Logic
            if (!s4.domainPos) s4.domainPos = { ...player.pos };

            // Tick Timer for Ink Slashes
            s4.tickTimer = (s4.tickTimer || 0) + dt;
            const shouldTick = s4.tickTimer >= 400; // Every 0.4s
            if (shouldTick) s4.tickTimer = 0;

            enemies.forEach(e => {
                if (e.deathTimer) return;
                const dx = e.pos.x - s4.domainPos.x;
                const dy = e.pos.y - s4.domainPos.y;
                const distSq = dx * dx + dy * dy;

                if (distSq < s4.domainRadius * s4.domainRadius) {
                    // 1. Slow Effect (Ink Stifle)
                    e.velocity.x *= 0.85;
                    e.velocity.y *= 0.85;

                    // 2. Deterministic Damage (Every tick 0.4s)
                    if (shouldTick) {
                        // [LOGIC] Exponential Stacking Damage
                        // Base: 40% ATK
                        // Multiplier: 1.5 ^ stacks
                        const baseDmg = (stats.currentDamage || 10) * 0.4;
                        if (!s4.inkStacks) s4.inkStacks = {};
                        const stacks = (s4.inkStacks[e.id] || 0);
                        const multiplier = Math.pow(1.5, stacks);
                        const finalDmg = baseDmg * multiplier;

                        e.hp -= finalDmg;
                        e.hitFlash = 5;

                        // [VISUAL] Only plain numbers, no "Ink" text
                        addFloatingText(Math.floor(finalDmg).toString(), e.pos.x, e.pos.y - 40, '#1e293b', 1.0);

                        // Increment Stack
                        s4.inkStacks[e.id] = stacks + 1;

                        // Ink Splash Particle (Visuals kept for impact)
                        for (let i = 0; i < 3; i++) {
                            particles.push({
                                id: Math.random().toString(), type: 'particle',
                                pos: { ...e.pos },
                                velocity: { x: (Math.random() - 0.5) * 5, y: (Math.random() - 0.5) * 5 },
                                radius: 3 + Math.random() * 4, color: '#0f172a',
                                duration: 30
                            } as any);
                        }
                    }

                    // [AUDIO] S4 Tick: Ink Drip
                    NewAudioManager.playInkDrip();
                }
            });
        }

        // [PHASE 3] FINISHING (Implosion)
        if (s4.state === 'FINISHING') {
            s4.finishTimer -= dt;
            // Pull enemies to center strongly
            enemies.forEach(e => {
                if (e.deathTimer) return;
                const dx = s4.domainPos.x - e.pos.x;
                const dy = s4.domainPos.y - e.pos.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < 450) { // Slightly larger grab range
                    e.velocity.x += (dx / dist) * 2.0; // Strong Pull
                    e.velocity.y += (dy / dist) * 2.0;
                }
            });

            if (s4.finishTimer <= 0) {
                // FINAL BURST
                s4.active = false;
                ctx.triggerShake(15, 20);

                // [VISUAL] Single "Jue Bi" Prompt (Center of Domain)
                // User requested only ONE prompt, not per enemy
                addFloatingText("绝笔!", s4.domainPos.x, s4.domainPos.y - 120, '#ef4444', 3.0);

                enemies.forEach(e => {
                    if (e.deathTimer) return;
                    const dx = e.pos.x - s4.domainPos.x;
                    const dy = e.pos.y - s4.domainPos.y;
                    if (dx * dx + dy * dy < 400 * 400) {
                        // Execution Damage based on stacks? Or just massive flat
                        const stacks = (s4.inkStacks && s4.inkStacks[e.id]) || 0;
                        const dmg = (stats.currentDamage || 10) * (3.0 + stacks * 0.5); // Base 300% + 50% per stack
                        e.hp -= dmg;
                        e.hitFlash = 20;
                        // Removed repetitive text here
                    }
                });
            }
        }
        return;
    }

    if (s4.branch === 'HEAVENLY_SWORD' || !s4.branch) { // [FIX] Default to Heavenly Sword

        // ===== PHASE 1: CASTING (聚剑) 5秒 =====
        if (s4.state === 'CASTING') {
            (player as any).isInvincible = true;
            s4.castTimer -= dt;

            // [VFX] Gathering Swords - REMOVED per user request

            // 时间到 → 转换到 ACTIVE
            if (s4.castTimer <= 0) {
                s4.state = 'ACTIVE';
                s4.duration = 30000; // 30秒控制时间
                s4.swordPos = { x: player.pos.x, y: player.pos.y - 50 };
                s4.tickTimer = 0;

                addFloatingText("天剑降临!", player.pos.x, player.pos.y - 80, '#facc15', 3.0);
                ctx.triggerShake(20, 30);
                NewAudioManager.playExplosion();
            }
        }

        // ===== PHASE 2: ACTIVE (降临) 30秒 =====
        else if (s4.state === 'ACTIVE') {
            (player as any).isInvincible = true;

            // 鼠标追踪巨剑位置
            const worldMouseX = inputManager.mouse.x + camera.x;
            const worldMouseY = inputManager.mouse.y + camera.y;

            // [CONTROL] 持续跟随鼠标 (弹簧物理)
            if (!s4.swordPos) s4.swordPos = { x: player.pos.x, y: player.pos.y - 50 };
            if (!s4.swordVel) s4.swordVel = { x: 0, y: 0 };

            // [PHYSICS v2] Spring-Damper System (Hooke's Law)
            // 模拟重物被弹簧拖拽的感觉
            const springStiffness = 0.04; // 劲度系数：越小越"重"/延迟大
            const damping = 0.92;         // 阻尼：越接近1越滑，越小停得越快

            const dx = worldMouseX - s4.swordPos.x;
            const dy = worldMouseY - s4.swordPos.y;

            const ax = dx * springStiffness;
            const ay = dy * springStiffness;

            s4.swordVel.x += ax;
            s4.swordVel.y += ay;
            s4.swordVel.x *= damping;
            s4.swordVel.y *= damping;

            const prevX = s4.swordPos.x;
            const prevY = s4.swordPos.y;

            s4.swordPos.x += s4.swordVel.x;
            s4.swordPos.y += s4.swordVel.y;

            // 记录速度向量 (供渲染使用)
            s4.velocity = {
                x: s4.swordPos.x - prevX,
                y: s4.swordPos.y - prevY
            };

            const speed = Math.sqrt(s4.velocity.x ** 2 + s4.velocity.y ** 2);

            // [AUDIO] 动态音效循环
            if (!(s4 as any).audioStarted) {
                (NewAudioManager as any).startGiantSwordLoop();
                (s4 as any).audioStarted = true;
            }
            (NewAudioManager as any).updateGiantSwordLoop(speed);

            // [TRAILS] 记录轨迹历史 (供渲染使用)
            const moveAngle = Math.atan2(s4.velocity.y, s4.velocity.x) + Math.PI / 2;
            if (!s4.trail) s4.trail = [];
            // 每2帧记录一次，或者始终记录但限制长度
            s4.trail.unshift({ x: s4.swordPos.x, y: s4.swordPos.y, angle: moveAngle, opacity: 1.0 });
            if (s4.trail.length > 20) s4.trail.pop(); // 保留20个历史点

            // [REMOVED] Particles & Swoosh (User requested clean visuals & audio reset)
            // The audio loop handles the sound now.

            // 伤害判定 (每10帧一次)
            if (!s4.tickTimer) s4.tickTimer = 0;
            s4.tickTimer++;

            if (s4.tickTimer % 10 === 0) {
                const swordRadius = 150;
                const tickDmg = stats.currentDamage * 5.0;

                enemies.forEach(e => {
                    if (e.deathTimer) return;
                    const dx = e.pos.x - s4.swordPos.x;
                    const dy = e.pos.y - s4.swordPos.y;
                    if (dx * dx + dy * dy < swordRadius * swordRadius) {
                        e.hp -= tickDmg;
                        e.hitFlash = 5;
                        addFloatingText(Math.floor(tickDmg).toString(), e.pos.x, e.pos.y - 40, '#facc15', 1.0);
                        particles.push({
                            id: Math.random().toString(), type: 'particle',
                            pos: { x: e.pos.x, y: e.pos.y },
                            velocity: { x: (Math.random() - 0.5) * 10, y: (Math.random() - 0.5) * 10 },
                            radius: 3, color: '#fbbf24', duration: 20
                        } as any);
                    }
                });

                ctx.triggerShake(2, 3);
            }

            // 倒计时
            s4.duration -= dt;

            // 时间到 → 进入收剑阶段 (SHEATHING)
            if (s4.duration <= 0) {
                s4.state = 'SHEATHING';
                s4.sheathTimer = 1500; // 1.5秒收剑动画

                // [AUDIO] 播放收剑音效 (Ascension sound)
                (NewAudioManager as any).stopGiantSwordLoop();
                (s4 as any).audioStarted = false;
                NewAudioManager.playSwordUnsheathe(); // Temporary placeholder or specific sound

                addFloatingText("剑归无极", player.pos.x, player.pos.y - 60, '#facc15', 1.5);
            }
        }

        // ===== PHASE 3: SHEATHING (归位) 1.5秒 =====
        else if (s4.state === 'SHEATHING') {
            s4.sheathTimer -= dt;
            (player as any).isInvincible = true; // 收剑期间依然无敌

            // 飞升逻辑：快速向上升空 (Adjusted for visibility)
            if (s4.swordPos) {
                s4.swordPos.y -= 15 * (dt / 16.67); // Speed 15 (Visible but fast)

                // [VFX] Xianxia "Wind Xiao Xiao" Effect
                // Spawn custom visual particles managed by s4 state (to allow custom rendering)
                if (!s4.visualParticles) s4.visualParticles = [];

                // 1. Fallen Leaves (Spirit Bamboo) - Spiraling & Drifting
                if (Math.random() < 0.3) {
                    const angle = Math.random() * Math.PI * 2;
                    s4.visualParticles.push({
                        type: 'LEAF',
                        x: s4.swordPos.x + (Math.random() - 0.5) * 60,
                        y: s4.swordPos.y + (Math.random() * 80),
                        vx: Math.cos(angle) * 2 + (Math.random() - 0.5) * 2, // Chaotic wind
                        vy: 1 + Math.random() * 2, // Falling slowly
                        rotation: Math.random() * Math.PI * 2,
                        rotSpeed: (Math.random() - 0.5) * 0.2,
                        size: 4 + Math.random() * 4,
                        color: Math.random() > 0.6 ? '#4ade80' : '#2dd4bf', // Green/Teal
                        life: 1.0,
                        decay: 0.01 + Math.random() * 0.02
                    });
                }

                // 2. Wind Streaks (Speed Lines)
                if (Math.random() < 0.2) {
                    s4.visualParticles.push({
                        type: 'WIND',
                        x: s4.swordPos.x + (Math.random() - 0.5) * 80,
                        y: s4.swordPos.y + (Math.random() * 100),
                        vx: 0,
                        vy: -5 - Math.random() * 5, // Rising fast (Ascension current)
                        size: 10 + Math.random() * 20, // Length
                        color: 'rgba(255, 255, 255, 0.4)',
                        life: 1.0,
                        decay: 0.05
                    });
                }

                // Update Particles
                for (let i = s4.visualParticles.length - 1; i >= 0; i--) {
                    const p = s4.visualParticles[i];
                    p.x += p.vx;
                    p.y += p.vy;
                    if (p.type === 'LEAF') {
                        p.rotation += p.rotSpeed;
                        p.x += Math.sin(Date.now() * 0.005 + p.y * 0.01) * 0.5; // Flutter
                    }
                    p.life -= p.decay;
                    if (p.life <= 0) {
                        s4.visualParticles.splice(i, 1);
                    }
                }
            }

            if (s4.sheathTimer <= 0) {
                s4.active = false;
                s4.state = 'COOLDOWN';
                s4.branch = undefined;
                s4.swordPos = undefined;
                (player as any).isInvincible = false;

                if (!player.cooldowns) player.cooldowns = {};
                player.cooldowns['s4'] = now + 15000; // 15秒冷却
            }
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

    if (!player.swordsmanState) player.swordsmanState = { bladeIntent: 0, skill1: { active: false }, skill2: { active: false }, skill3: { active: false }, skill4: { active: false } };
    const s1 = player.swordsmanState.skill1 as any;

    if (slotIndex === 0) {
        // [FIX] Shadow Echo: Only triggers if Charged. Otherwise falls through to normal S1.
        if (mods.shadowEcho && (player as any).isIaidoCharged) {
            // Consume Charge (Alternate Release)
            (player as any).isIaidoCharged = false;
            (player as any).chargeTimer = 0;

            let clone = s1.cloneId ? projectiles.find(p => p.id === s1.cloneId) : null;
            if (clone && clone.hp > 0) {
                // Swap Logic
                const tempX = player.pos.x;
                const tempY = player.pos.y;
                player.pos.x = clone.pos.x;
                player.pos.y = clone.pos.y;
                clone.pos.x = tempX;
                clone.pos.y = tempY;
                spawnLeafParticles(particles, player.pos, 5);
                spawnLeafParticles(particles, clone.pos, 5);
                NewAudioManager.playDash();
                addFloatingText("移形!", player.pos.x, player.pos.y - 60, '#000000', 1.5);
                if (!player.cooldowns) player.cooldowns = {};
                player.cooldowns['s1'] = now + 1000;
            } else {
                // Spawn Shadow Clone
                const newCloneId = Math.random().toString();
                projectiles.push({
                    id: newCloneId, type: 'projectile', projectileType: 'SHADOW_CLONE',
                    ownerId: player.id, pos: { x: player.pos.x, y: player.pos.y },
                    velocity: { x: 0, y: 0 }, radius: 20, color: '#000000', alpha: 0.8,
                    hp: 100, maxHp: 100, duration: 20000,
                    facing: player.facing || 1 // Capture facing for render
                } as any);
                s1.cloneId = newCloneId;
                addFloatingText("墨影", player.pos.x, player.pos.y - 60, '#000000', 2.0);
                NewAudioManager.playSwordUnsheathe();
                if (!player.cooldowns) player.cooldowns = {};
                player.cooldowns['s1'] = now + 500;
            }
        } else if (mods.inkRider && (s1.active || (player as any).isIaidoCharged)) {
            if (s1.active) {
                // [UPGRADE] Manual Interruption
                s1.active = false;
                s1.chargePhase = undefined;

                const appliedMod = s1.speedMult || 1.8;
                player.modifiers!.speedMult = (player.modifiers!.speedMult || 1) / appliedMod;

                player.scale = 1.0;
                addFloatingText("踏浪中断", player.pos.x, player.pos.y - 60, '#38bdf8', 1.0);

                // [UPGRADE] Interruption CD = 8s
                if (!player.cooldowns) player.cooldowns = {};
                player.cooldowns['s1'] = now + 8000;
            } else {
                s1.chargePhase = 'CROUCH';
                s1.chargeStart = now;

                // Reset cooldown logic for start (short lockout to prevent instant cancel)
                if (!player.cooldowns) player.cooldowns = {};
                player.cooldowns['s1'] = now + 500;

                addFloatingText("蓄势...", player.pos.x, player.pos.y - 60, '#38bdf8', 1.2);
                NewAudioManager.playChargeReady();
            }
        } else {
            // [REDESIGN] Yi Qi (Stacking) & Jiu Qi (Finisher)
            // Logic: Loop "Yi Qi" to build stacks. At 5 stacks, unlock "Jiu Qi".

            // Check Stacks (s1.hits is updated by projectile collision)
            const STACK_REQ = 5;
            let stage = 1;
            if ((s1.hits || 0) >= STACK_REQ) {
                stage = 3; // Unlock Jiu Qi
            }

            // Cooldowns
            if (!player.cooldowns) player.cooldowns = {};

            // -- Yi Qi (Loop) --
            if (stage !== 3) {
                player.cooldowns['s1'] = now + 400;
                NewAudioManager.playDash();
                addFloatingText("一炁", player.pos.x, player.pos.y - 80, '#ccfbf1', 1.5);

                // [FIX] Hardcode CAMERA_ZOOM - ctx.zoom is incorrectly set to 1
                const zoom = 1.2; // Must match CAMERA_ZOOM in constants.ts
                const mouseX = (ctx.mouse.x / zoom) + ctx.camera.x;
                const mouseY = (ctx.mouse.y / zoom) + ctx.camera.y;

                // [FIX] Spawn from Character Visual Center (Chest Level)
                const VISUAL_CENTER_OFFSET = 45;
                const spawnX = player.pos.x;
                const spawnY = player.pos.y - VISUAL_CENTER_OFFSET; // Chest level

                // [FIX] Adjust mouseY to match spawnY reference frame
                // Camera anchors at player.pos (feet), but we spawn from chest.
                // When mouse is visually at chest height, mouseWorldY = player.pos.y
                // We need it to equal spawnY, so subtract the offset.
                const adjustedMouseY = mouseY - VISUAL_CENTER_OFFSET;

                const angle = Math.atan2(adjustedMouseY - spawnY, mouseX - spawnX); // [RESET] Pure angle, no offset

                // [DEBUG] Comprehensive Aim Data (Training Mode Only)
                if (stats.currentMapType === MapType.TRAINING_GRID) {
                    const dx = mouseX - spawnX;
                    const dy = adjustedMouseY - spawnY;
                    console.log(`
=== S1 AIM DEBUG ===
[INPUT]
  ctx.mouse: (${ctx.mouse.x.toFixed(1)}, ${ctx.mouse.y.toFixed(1)})
  ctx.zoom: ${ctx.zoom?.toFixed(2) || 1}
  ctx.camera: (${ctx.camera.x.toFixed(1)}, ${ctx.camera.y.toFixed(1)})
[WORLD COORDS]
  mouseWorld: (${mouseX.toFixed(1)}, ${mouseY.toFixed(1)})
  adjustedMouseY: ${adjustedMouseY.toFixed(1)}
  player.pos: (${player.pos.x.toFixed(1)}, ${player.pos.y.toFixed(1)})
  spawn: (${spawnX.toFixed(1)}, ${spawnY.toFixed(1)})
[DELTA]
  dx: ${dx.toFixed(1)}, dy: ${dy.toFixed(1)}
[RESULT]
  angle (rad): ${angle.toFixed(4)}
  angle (deg): ${(angle * 180 / Math.PI).toFixed(1)}°
  Expected: Right=0°, Down=90°, Left=±180°, Up=-90°
====================
`);
                    // Still show floating text for quick reference
                    addFloatingText(`A:${(angle * 180 / Math.PI).toFixed(0)}°`, player.pos.x, player.pos.y - 150, '#ffff00', 1.0);
                }

                // Dash Impulse
                player.velocity.x += Math.cos(angle) * 15;
                player.velocity.y += Math.sin(angle) * 15;

                // Phase 1: Gathering (Procedural Vortex)
                projectiles.push({
                    id: Math.random().toString(), type: 'projectile', projectileType: 'S1_GATHERING',
                    ownerId: player.id, pos: { x: spawnX, y: spawnY + 30 }, // [FIX] Lower position (center-lower)
                    velocity: { x: 0, y: 0 },
                    rotation: angle, radius: 10, color: '#ccfbf1',
                    damage: 0, duration: 15, maxDuration: 15, isVisual: true
                } as any);

                // Phase 2: Slash (Yi Qi)
                projectiles.push({
                    id: Math.random().toString(), type: 'projectile', projectileType: 'S1_SLASH_V2',
                    // [FIX] Offset spawn along aim direction so slash doesn't overlap player
                    ownerId: player.id, pos: { x: spawnX + Math.cos(angle) * 50, y: spawnY + Math.sin(angle) * 50 },
                    velocity: { x: Math.cos(angle) * 25, y: Math.sin(angle) * 25 },
                    rotation: angle, radius: 80, color: '#ccfbf1',
                    damage: (stats.currentDamage || 10) * 1.2,
                    duration: 25, maxDuration: 25,
                    knockback: 10
                } as any);

            } else {
                // -- Jiu Qi (Finisher) --
                player.cooldowns['s1'] = now + 2500;
                s1.hits = 0; // Consumption

                NewAudioManager.playChargeReady();
                addFloatingText("九炁·归一!", player.pos.x, player.pos.y - 100, '#ef4444', 3.0);
                ctx.triggerShake(10, 800);

                const mouseX = (ctx.mouse.x / (ctx.zoom || 1)) + ctx.camera.x;
                const mouseY = (ctx.mouse.y / (ctx.zoom || 1)) + ctx.camera.y;

                // Spawn Jiu Qi Finisher
                projectiles.push({
                    id: Math.random().toString(), type: 'projectile', projectileType: 'HEAVEN_EXECUTION',
                    ownerId: player.id, pos: { x: mouseX, y: mouseY },
                    velocity: { x: 0, y: 0 },
                    rotation: 0, radius: 200, color: '#ef4444',
                    damage: (stats.currentDamage || 10) * 2.5,
                    duration: 80, maxDuration: 80,
                    penetrate: true, hitCooldown: 5, isDelayedHit: true
                } as any);
            }
        }
    } else if (slotIndex === 1) {
        // [S2] Spirit Blade Logic handles input polling in handleSkill2
    } else if (slotIndex === 2) {
        const s3 = player.swordsmanState.skill3;
        const damageMult = calculateDamageMultiplier(player, stats);
        const rangeMult = mods.rangeMult || 1.0;

        // 风神·共鸣: 二段瞬移检测
        if (s3.tornadoId) {
            const tornado = projectiles.find(p => p.id === s3.tornadoId && p.projectileType === 'TORNADO');
            if (tornado) {
                const originalPos = { ...player.pos };
                player.pos.x = tornado.pos.x;
                player.pos.y = tornado.pos.y;

                addFloatingText("移形换影!", player.pos.x, player.pos.y - 80, '#22d3ee', 2.5);
                ctx.triggerShake(12, 15);
                NewAudioManager.playDash();

                for (let i = 0; i < 15; i++) {
                    const angle = Math.random() * Math.PI * 2;
                    particles.push({
                        id: Math.random().toString(), type: 'particle',
                        pos: { ...originalPos },
                        velocity: { x: Math.cos(angle) * 4, y: Math.sin(angle) * 4 },
                        radius: 5 + Math.random() * 5, color: '#22d3ee',
                        hp: 0, maxHp: 0, duration: 30
                    } as any);
                }

                const burstDamage = (stats.currentDamage || 10) * 4.0 * damageMult;
                const burstRadius = tornado.radius * 2;
                enemies.forEach(e => {
                    if (e.deathTimer) return;
                    const dx = e.pos.x - tornado.pos.x;
                    const dy = e.pos.y - tornado.pos.y;
                    if (dx * dx + dy * dy < burstRadius * burstRadius) {
                        e.hp -= burstDamage;
                        e.hitFlash = 15;
                        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
                        e.velocity.x += (dx / dist) * 15;
                        e.velocity.y += (dy / dist) * 15;
                        addFloatingText(Math.floor(burstDamage).toString(), e.pos.x, e.pos.y - 30, '#f43f5e', 1.5);
                        spawnLeafParticles(particles, e.pos, 8);
                    }
                });

                for (let i = 0; i < 30; i++) {
                    const angle = Math.random() * Math.PI * 2;
                    const speed = 5 + Math.random() * 10;
                    particles.push({
                        id: Math.random().toString(), type: 'particle',
                        particleType: 'WIND_BLADE',
                        pos: { ...tornado.pos },
                        velocity: { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed },
                        radius: 8 + Math.random() * 4, color: '#facc15',
                        hp: 0, maxHp: 0, duration: 40, rotation: angle
                    } as any);
                }

                tornado.duration = 0;
                s3.tornadoId = undefined;
                s3.active = false;
                NewAudioManager.playExplosion();

                if (!player.cooldowns) player.cooldowns = {};
                player.cooldowns['s3'] = Date.now() + 500;
                return;
            } else {
                s3.tornadoId = undefined;
            }
        }

        // 风神·共鸣: 一段释放
        s3.active = true;
        s3.duration = 5000;

        if (mods.windGod) {
            // 风神分支
            NewAudioManager.playWindTornado();
            const worldMouseX = (ctx.mouse.x / (ctx.zoom || 1)) + ctx.camera.x;
            const worldMouseY = (ctx.mouse.y / (ctx.zoom || 1)) + ctx.camera.y;
            const angle = Math.atan2(worldMouseY - player.pos.y, worldMouseX - player.pos.x);

            const isResonance = player.isIaidoCharged;
            const tornadoSpeed = isResonance ? 2.0 : 7.3;
            const tornadoRadius = isResonance ? 150 * rangeMult : 120 * rangeMult;
            const tornadoDamage = isResonance ? (stats.currentDamage || 10) * 3.0 * damageMult : (stats.currentDamage || 10) * 2.1 * damageMult;
            const tornadoDuration = isResonance ? 300 : 240;

            const tornadoId = Math.random().toString();
            projectiles.push({
                id: tornadoId, type: 'projectile', projectileType: 'TORNADO',
                ownerId: player.id,
                pos: { x: player.pos.x, y: player.pos.y },
                velocity: { x: Math.cos(angle) * tornadoSpeed, y: Math.sin(angle) * tornadoSpeed },
                radius: tornadoRadius,
                color: isResonance ? '#22d3ee' : '#f97316',
                hp: 999, maxHp: 999,
                damage: tornadoDamage,
                duration: tornadoDuration,
                piercing: true,
                isResonance: isResonance
            } as any);

            if (isResonance) {
                s3.tornadoId = tornadoId;
                player.isIaidoCharged = false;
                player.stationaryTimer = 0;
                addFloatingText("风神·共鸣!", player.pos.x, player.pos.y - 100, '#22d3ee', 2.5);
                ctx.triggerShake(8, 10);
                NewAudioManager.playChargeReady();
                if (!player.cooldowns) player.cooldowns = {};
                player.cooldowns['s3'] = Date.now() + 500;
            } else {
                addFloatingText("居合·龙卷!", player.pos.x, player.pos.y - 100, '#f97316', 2.0);
                ctx.triggerShake(5, 8);
            }
        } else if (mods.thunderGod) {
            // 雷神分支
            const isResonance = player.isIaidoCharged;
            const maxDashDistance = isResonance ? 600 : 400;

            const worldMouseX = (ctx.mouse.x / (ctx.zoom || 1)) + ctx.camera.x;
            const worldMouseY = (ctx.mouse.y / (ctx.zoom || 1)) + ctx.camera.y;
            const dx = worldMouseX - player.pos.x;
            const dy = worldMouseY - player.pos.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const clampedDist = Math.min(dist, maxDashDistance);
            const angle = Math.atan2(dy, dx);

            const targetX = player.pos.x + Math.cos(angle) * clampedDist;
            const targetY = player.pos.y + Math.sin(angle) * clampedDist;

            s3.active = true;
            s3.isDashing = true;
            s3.dashStartPos = { ...player.pos };
            s3.dashTargetPos = { x: targetX, y: targetY };
            s3.dashProgress = 0;
            s3.dashTrailPoints = [{ ...player.pos }];
            s3.duration = 300;
            player.isThunderDashing = true;

            if (isResonance) {
                player.isIaidoCharged = false;
                player.stationaryTimer = 0;
                addFloatingText("雷神·共鸣!", player.pos.x, player.pos.y - 100, '#fbbf24', 2.5);
                s3.tornadoId = 'THUNDER_RESONANCE';
                if (!player.cooldowns) player.cooldowns = {};
                player.cooldowns['s3'] = Date.now() + 500;
            } else {
                addFloatingText("雷神·降临!", player.pos.x, player.pos.y - 100, '#fbbf24', 2.0);
            }
            ctx.triggerShake(12, 15);
            NewAudioManager.playExplosion();
        } else {
            // [DEFAULT] Rising Dragon Slash (升龙斩)
            const worldMouseX = (ctx.mouse.x / (ctx.zoom || 1)) + ctx.camera.x;
            const worldMouseY = (ctx.mouse.y / (ctx.zoom || 1)) + ctx.camera.y;
            const angle = Math.atan2(worldMouseY - player.pos.y, worldMouseX - player.pos.x);

            s3.active = true;
            s3.state = 'RISING_SLASH';
            s3.duration = 300; // 0.3s Dash

            // Calculate Target (Fixed Distance 250px)
            const DASH_DIST = 250;
            s3.dashStartPos = { ...player.pos };
            s3.dashTargetPos = {
                x: player.pos.x + Math.cos(angle) * DASH_DIST,
                y: player.pos.y + Math.sin(angle) * DASH_DIST
            };

            (player as any).isInvincible = true; // Short i-frame during dash

            addFloatingText("升龙斩!", player.pos.x, player.pos.y - 100, '#e2e8f0', 1.5);
            ctx.triggerShake(5, 5);

            // Audio
            NewAudioManager.playSwordUnsheathe();
            NewAudioManager.playDash();

            // Visual: Vertical Slash Projectile
            projectiles.push({
                id: Math.random().toString(),
                type: 'projectile',
                projectileType: 'S1_SLASH_V2', // Reuse Slash Asset
                ownerId: player.id,
                pos: { x: player.pos.x, y: player.pos.y },
                velocity: { x: Math.cos(angle) * 10, y: Math.sin(angle) * 10 },
                rotation: angle,
                radius: 100,
                color: '#e2e8f0', // White/Steel
                damage: 0, // Handled by Logic
                duration: 20,
                maxDuration: 20,
                knockback: 0
            } as any);
        }

    } else if (slotIndex === 3) {
        const s4 = player.swordsmanState.skill4 as any;

        // [LOGIC] Early Cancel / Sheathe Logic
        if (s4.active) {
            // [INK] Early Cancel -> Trigger Finishing
            if (s4.branch === 'INK_LANDSCAPE' && s4.state === 'ACTIVE') {
                s4.state = 'FINISHING';
                s4.finishTimer = 800;
                s4.duration = 0;
                NewAudioManager.playSwordUnsheathe();
                addFloatingText("封卷!", player.pos.x, player.pos.y - 100, '#0f172a', 2.0);
                return;
            }

            // [HEAVENLY] Sheathe
            if (s4.state === 'ACTIVE') {
                s4.state = 'SHEATHING';
                s4.sheathTimer = 1500; // 1.5秒收剑动画

                // [AUDIO] 播放收剑音效 (Ascension sound)
                (NewAudioManager as any).stopGiantSwordLoop();
                (s4 as any).audioStarted = false;
                NewAudioManager.playSwordUnsheathe();

                addFloatingText("剑归无极", player.pos.x, player.pos.y - 60, '#facc15', 1.5);
                return;
            } else {
                s4.active = false;
                (player as any).isInvincible = false;
                if (!player.cooldowns) player.cooldowns = {};
                player.cooldowns['s4'] = now + 10000;

                // [FIX] Correct text based on branch
                if (s4.branch === 'INK_LANDSCAPE') {
                    addFloatingText("画境中断", player.pos.x, player.pos.y - 80, '#94a3b8', 1.5);
                } else {
                    addFloatingText("天剑中断", player.pos.x, player.pos.y - 80, '#facc15', 1.5);
                }
                s4.branch = undefined;
                return;
            }
        }

        // Check Branch: If Ink Landscape Mod is active
        if (mods.inkLandscape) {
            // 水墨江山 (Ink Landscape) - CASTING PHASE
            s4.active = true;
            s4.branch = 'INK_LANDSCAPE';
            s4.state = 'CASTING'; // Start with casting
            s4.castTimer = 1000;  // 1.0s Total Cast (0.3 pre + 0.7 hold)
            s4.duration = 15000;
            s4.domainPos = { ...player.pos };
            s4.domainRadius = 0;
            s4.inkStacks = {};
            s4.tickTimer = 0;

            (player as any).isInvincible = true;

            // Trigger Audio in Renderer based on phase
            addFloatingText("点墨·江山", player.pos.x, player.pos.y - 80, '#1e293b', 2.5);
        }
        // [BRANCH] Heavenly Sword (天剑诀)
        else if (mods.heavenlySword) {
            s4.active = true;
            s4.branch = 'HEAVENLY_SWORD';
            s4.state = 'CASTING';
            s4.castTimer = 5000; // 5秒聚剑
            s4.duration = 0;

            (player as any).isInvincible = true;

            addFloatingText("天剑诀!", player.pos.x, player.pos.y - 80, '#facc15', 2.0);
            NewAudioManager.playChargeReady();
        }
        // [DEFAULT] No branch selected -> Momentary Beauty (刹那芳华)
        else {
            if (!player.omnislash) player.omnislash = { active: false, count: 0, timer: 0 };

            player.omnislash.active = true;
            player.omnislash.count = 0;
            player.omnislash.timer = 0;

            (player as any).isInvincible = true;

            addFloatingText("刹那芳华!", player.pos.x, player.pos.y - 80, '#f472b6', 2.0);
            NewAudioManager.playSwordUnsheathe();
        }
    }
};

export const releaseSwordsmanSkill = (ctx: CombatContext, slotIndex: number) => {
    const { player, addFloatingText, projectiles } = ctx;
    const now = Date.now();

    // Skill 2: 简化释放逻辑 - 只重置蓄力状态
    if (slotIndex === 1) {
        player.isSkill2Charging = false;
        const s2 = player.swordsmanState?.skill2 as any;

        if (s2) {
            // 重置按住计时器
            s2.holdTimer = 0;
        }

        // 重置所有剑的蓄力标记
        projectiles.filter(p => p.projectileType === 'SPIRIT_SWORD' && p.ownerId === player.id).forEach(p => {
            p.isCharging = false;
        });
    }
};
