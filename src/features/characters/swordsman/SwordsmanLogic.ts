import { CombatContext, handleWindEndures } from '@/systems/combatSystem';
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

    // [V5] Standardize Particle Updates (Moved from GameCanvas)
    updateSwordsmanParticles(ctx, dt);
};

// =========================================================================
// PASSIVE: SWORD INTENT (剑意) & IAIDO STANCE (居合)
// =========================================================================
const handlePassive = (ctx: CombatContext, dt: number) => {
    const { player, stats, particles, addFloatingText } = ctx;
    const timeScale = dt / 16.67;
    const IAIDO_CHARGE_FRAMES = 180;

    // [V5] LEVEL 5 AUTO-UNLOCK: IAIDO STANCE
    if (stats.level >= 5) {
        if (!player.modifiers) player.modifiers = {} as any;
        player.modifiers!.unlockIaido = true;
    }

    // IAIDO LOGIC: 3s Idle -> Enter Stance
    if (player.modifiers?.unlockIaido && player.modifiers?.iaidoMultiplier) {
        const now = Date.now();
        const timeSinceAttack = now - (ctx.lastShotTime || 0);

        if (timeSinceAttack < 3000) {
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

                if (currentLeaves < targetCount && Math.floor(now / 16) % 3 === 0) {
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

/**
 * Update Samurai-specific particles (Taiji Leaves, etc.)
 */
const updateSwordsmanParticles = (ctx: CombatContext, dt: number) => {
    const { player, particles } = ctx;
    const timeScale = dt / 16.67;
    const IAIDO_CHARGE_FRAMES = 180;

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
                // Let's rely on 'Mimic Cooldown' to prevent spam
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
                s1.duration = 5000;
                player.scale = 1.1;
                player.modifiers!.speedMult = (player.modifiers!.speedMult || 1) * 1.8;
                player.dashTimer = 30;

                const launchAngle = player.facing === -1 ? Math.PI : 0;
                player.velocity = { x: Math.cos(launchAngle) * 15, y: 0 };

                addFloatingText("墨·踏浪!", player.pos.x, player.pos.y - 60, '#38bdf8', 2.0);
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
                    player.modifiers!.speedMult = (player.modifiers!.speedMult || 1) / 1.8;
                    player.scale = 1.0;
                    addFloatingText("踏浪结束", player.pos.x, player.pos.y - 60, '#38bdf8', 1.0);
                }
            }
        }
    }
};

// =========================================================================
// SKILL 2: SPIRIT BLADES (御剑)
// =========================================================================
const handleSkill2 = (ctx: CombatContext, dt: number) => {
    const { player, projectiles, stats } = ctx;
    const mods = (player.modifiers || {}) as PlayerModifiers;
    const s2 = player.swordsmanState?.skill2;
    if (!s2) return;

    // [FIX] Count ALL spirit swords owned by player to prevent duplicate spawning during state transitions
    const allSwords = projectiles.filter(p => p.projectileType === 'SPIRIT_SWORD' && p.ownerId === player.id);
    const orbitingSwords = allSwords.filter(p => p.swordState === 'ORBIT');
    s2.bladeCount = allSwords.length;

    // Recall & Charging Logic
    const isHoldingSkill2 = inputManager.isKeyDown('Digit2');

    if (isHoldingSkill2) {
        // RECALL
        const nonOrbitingSwords = projectiles.filter(p =>
            p.projectileType === 'SPIRIT_SWORD' &&
            p.ownerId === player.id &&
            p.swordState !== 'ORBIT'
        );
        nonOrbitingSwords.forEach(s => {
            if (s.swordState === 'HOMING' || s.swordState === 'ATTACKING') {
                s.swordState = 'ORBIT';
                s.isCharging = true;
                s.targetEntityId = undefined;
                const dx = s.pos.x - player.pos.x;
                const dy = s.pos.y - player.pos.y;
                s.rotation = Math.atan2(dy, dx) + Math.PI / 2;
            }
        });

        // CHARGING
        player.isSkill2Charging = true;
        s2.chargeStart = s2.chargeStart || Date.now();
        const chargeDuration = Date.now() - s2.chargeStart;

        let chargeSpeed = 1.0;
        if (player.isIaidoCharged) chargeSpeed = 3.0;

        const baseCount = 5;
        const maxCount = (mods.homingBlades || mods.bladeDance) ? 10 : 5;
        const effectiveDuration = chargeDuration * chargeSpeed;
        const extraSwords = Math.floor(effectiveDuration / 250);
        const targetCount = Math.min(maxCount, baseCount + extraSwords);

        if (s2.bladeCount < targetCount) {
            const needed = targetCount - s2.bladeCount;
            spawnSpiritSwords(ctx, needed, s2.bladeCount);
            NewAudioManager.playSwordUnsheathe();
            NewAudioManager.playCoinPing();
        }

        const chargeRatio = Math.min(1.0, effectiveDuration / 1000);
        s2.orbitSpeed = 0.08 * (0.6 + chargeRatio);
        s2.chargeProgress = chargeRatio;
    } else {
        // RELEASE
        if (player.isSkill2Charging) {
            player.isSkill2Charging = false;
            s2.chargeStart = undefined;
            s2.orbitSpeed = 0.08;

            orbitingSwords.forEach(s => {
                s.swordState = mods.interceptorMode ? 'INTERCEPTOR' : 'HOMING';
                s.isCharging = false;
            });
        }
    }

    orbitingSwords.forEach(p => {
        p.orbitSpeed = s2.orbitSpeed || 0.08;
        p.attackSpeedMult = 1.0 + (s2.chargeProgress || 0) * 2.0;
    });

    updateSpiritSwordsActive(ctx, dt);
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
        }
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
// SKILL 4: ULTIMATE (刹那芳华)
// =========================================================================
const handleSkill4 = (ctx: CombatContext, dt: number) => {
    const { player, projectiles, enemies, stats, mouse, camera, zoom } = ctx;
    const s4 = player.swordsmanState?.skill4;
    const mods = (player.modifiers || {}) as PlayerModifiers;
    if (!s4 || !s4.active) return;

    if (mods.swordTomb) {
        if (Date.now() % 100 < 16 && s4.targetPos) {
            const worldMouseX = (mouse.x / (zoom || 1)) + camera.x;
            const worldMouseY = (mouse.y / (zoom || 1)) + camera.y;
            const offsetX = (Math.random() - 0.5) * 400;
            const offsetY = -600;

            projectiles.push({
                id: Math.random().toString(), type: 'projectile', projectileType: 'SPIRIT_SWORD',
                ownerId: player.id,
                pos: { x: worldMouseX + offsetX, y: worldMouseY + offsetY },
                velocity: { x: (Math.random() - 0.5) * 2, y: 30 },
                radius: 10,
                color: '#ef4444',
                hp: 100, maxHp: 100,
                damage: stats.currentDamage * 2.0,
                duration: 2000,
                rotation: Math.PI / 2,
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

    if (!player.swordsmanState) player.swordsmanState = { bladeIntent: 0, skill1: { active: false }, skill2: { active: false }, skill3: { active: false }, skill4: { active: false } };
    const s1 = player.swordsmanState.skill1;

    if (slotIndex === 0) {
        if (mods.shadowEcho) {
            let clone = s1.cloneId ? projectiles.find(p => p.id === s1.cloneId) : null;
            if (clone && clone.hp > 0) {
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
                const newCloneId = Math.random().toString();
                projectiles.push({
                    id: newCloneId, type: 'projectile', projectileType: 'SHADOW_CLONE',
                    ownerId: player.id, pos: { x: player.pos.x, y: player.pos.y },
                    velocity: { x: 0, y: 0 }, radius: 20, color: '#000000', alpha: 0.8,
                    hp: 100, maxHp: 100, duration: 20000
                } as any);
                s1.cloneId = newCloneId;
                addFloatingText("影·分身", player.pos.x, player.pos.y - 60, '#000000', 2.0);
                NewAudioManager.playSwordUnsheathe();
                if (!player.cooldowns) player.cooldowns = {};
                player.cooldowns['s1'] = now + 500;
            }
        } else if (mods.inkRider) {
            if (s1.active) {
                s1.active = false;
                s1.chargePhase = undefined;
                player.modifiers!.speedMult = (player.modifiers!.speedMult || 1) / 1.8;
                player.scale = 1.0;
                addFloatingText("踏浪结束", player.pos.x, player.pos.y - 60, '#38bdf8', 1.0);
            } else {
                s1.chargePhase = 'CROUCH';
                s1.chargeStart = now;
                addFloatingText("蓄势...", player.pos.x, player.pos.y - 60, '#38bdf8', 1.2);
                NewAudioManager.playChargeReady();
            }
            if (!player.cooldowns) player.cooldowns = {};
            player.cooldowns['s1'] = now + 1000;
        }
    } else if (slotIndex === 1) {
        const s2 = player.swordsmanState.skill2;
        const allSwords = projectiles.filter(p => p.projectileType === 'SPIRIT_SWORD' && p.ownerId === player.id);
        if (s2.isCharging || allSwords.length >= 5) return;
        s2.active = true;
        s2.isCharging = true;
        s2.chargeStart = now;
        s2.bladeCount = allSwords.length;
        const needed = Math.max(0, 5 - allSwords.length);
        if (needed > 0) spawnSpiritSwords(ctx, needed, allSwords.length);
        NewAudioManager.playSwordUnsheathe();
    } else if (slotIndex === 2) {
        const s3 = player.swordsmanState.skill3;
        const damageMult = calculateDamageMultiplier(player, stats);
        const rangeMult = mods.rangeMult || 1.0;

        // 风神·共鸣: 二段瞬移检测
        if (s3.tornadoId) {
            const tornado = projectiles.find(p => p.id === s3.tornadoId && p.projectileType === 'TORNADO');
            if (tornado) {
                // ... (执行瞬移，代码不变) ...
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
                // [FIX] ID存在但找不到实体 (可能存在Bug或被销毁)，重置ID并允许释放新技能
                s3.tornadoId = undefined;
            }
        }

        // 风神·共鸣: 一段释放
        s3.active = true;
        s3.duration = 5000;

        // 分支判断: 风神 vs 雷神
        if (mods.windGod) {
            // 风神分支: 释放龙卷风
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
                id: tornadoId,
                type: 'projectile',
                projectileType: 'TORNADO',
                ownerId: player.id,
                pos: { x: player.pos.x, y: player.pos.y },
                velocity: {
                    x: Math.cos(angle) * tornadoSpeed,
                    y: Math.sin(angle) * tornadoSpeed
                },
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
            // ======================================================
            // 雷神·降临: 闪电冲刺穿透 (Thunder God Descent)
            // ======================================================
            const isResonance = player.isIaidoCharged;
            const maxDashDistance = isResonance ? 600 : 400;

            // 计算冲刺目标点
            const worldMouseX = (ctx.mouse.x / (ctx.zoom || 1)) + ctx.camera.x;
            const worldMouseY = (ctx.mouse.y / (ctx.zoom || 1)) + ctx.camera.y;
            const dx = worldMouseX - player.pos.x;
            const dy = worldMouseY - player.pos.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const clampedDist = Math.min(dist, maxDashDistance);
            const angle = Math.atan2(dy, dx);

            const targetX = player.pos.x + Math.cos(angle) * clampedDist;
            const targetY = player.pos.y + Math.sin(angle) * clampedDist;

            // 记录冲刺起点和轨迹
            s3.active = true;
            s3.isDashing = true;
            s3.dashStartPos = { ...player.pos };
            s3.dashTargetPos = { x: targetX, y: targetY };
            s3.dashProgress = 0;
            s3.dashTrailPoints = [{ ...player.pos }]; // 初始化轨迹点
            s3.duration = 300; // 冲刺持续 ~0.3 秒 (约 18 帧)

            // 角色进入"雷电化身"状态 (隐藏模型)
            player.isThunderDashing = true;

            // 消耗居合充能
            if (isResonance) {
                player.isIaidoCharged = false;
                player.stationaryTimer = 0;
                addFloatingText("雷神·共鸣!", player.pos.x, player.pos.y - 100, '#fbbf24', 2.5);

                // 共鸣状态下记录二段冲刺ID
                s3.tornadoId = 'THUNDER_RESONANCE';

                if (!player.cooldowns) player.cooldowns = {};
                player.cooldowns['s3'] = Date.now() + 500; // 0.5s后可二段
            } else {
                addFloatingText("雷神·降临!", player.pos.x, player.pos.y - 100, '#fbbf24', 2.0);
            }

            ctx.triggerShake(12, 15);
            NewAudioManager.playExplosion();
        } else {

            // 无分支时的保底效果: 基础冲刺
            addFloatingText("风刃·突进!", player.pos.x, player.pos.y - 100, '#94a3b8', 1.5);
            ctx.triggerShake(3, 5);
        }
    }
    else if (slotIndex === 3) {
        const s4 = player.swordsmanState.skill4;
        s4.active = true;
        s4.mode = mods.inkLandscape ? 'INK' : (mods.swordTomb ? 'TOMB' : undefined);
        s4.targetPos = { x: player.pos.x, y: player.pos.y };
        NewAudioManager.playPortal();
        addFloatingText("刹那芳华!", player.pos.x, player.pos.y - 100, '#ff0000', 3.0);
        if (mods.inkLandscape) {
            enemies.forEach(e => {
                if (Math.abs(e.pos.x - player.pos.x) < 500 && Math.abs(e.pos.y - player.pos.y) < 500) {
                    e.hp -= stats.currentDamage * 5.0;
                    spawnLeafParticles(particles, e.pos, 5);
                }
            });
        }
    }
};

export const releaseSwordsmanSkill = (ctx: CombatContext, slotIndex: number) => {
    // Release logic is now mostly handled in updateSwordsman for S2/S1
};
