
import { CombatContext } from '@/systems/combatSystem';
import { Entity } from '@/types';
import NewAudioManager from '@/services/AudioManager';
import {
    applyDamageToEnemy,
} from '@/src/features/combat/DamageLogic';
import {
    MAGE_COMBAT_TUNING,
    triggerMageUltimateReaction,
} from '@/src/features/characters/mage';

// S4: Wan Fu Chao Zong (Sovereign Talisman Order) Logic
// Phase 1: Rising (Vacuum) -> Phase 2: Active (True Damage + Barrage) -> Phase 3: Burning (Burst)

const WANFU_COMMAND_ORDER = [0, 11, 1, 10, 2, 9, 3, 8, 4, 7, 5, 6] as const;
const TAU = Math.PI * 2;

export const updateTaoistS4Array = (ctx: CombatContext, arrayEntity: any, now: number) => {
    const {
        player,
        enemies,
        projectiles,
        particles,
        audioManager,
        addFloatingText,
        triggerShake,
        mouse,
        camera,
        zoom = 1,
    } = ctx;

    // Advance on simulation time, not wall clock. Pausing the game or losing
    // focus must not skip the authored rite and dump the player into its finale.
    const simulationTicks = Math.max(0, ctx.timeScale ?? 1);
    arrayEntity.s4Timer = Math.max(0, arrayEntity.s4Timer || 0) + simulationTicks;
    const lifeTime = arrayEntity.s4Timer * (1000 / 60);
    const phaseDurations = MAGE_COMBAT_TUNING.ultimate.phaseDurationsMs;
    const DURATION_RISING = phaseDurations.rising;
    const DURATION_ACTIVE = phaseDurations.active;
    const DURATION_BURNING = phaseDurations.burning;
    const DURATION_ENDING = phaseDurations.ending;

    // Calculate State
    let state: NonNullable<Entity['mageS4CastPhase']> = 'RISING';
    if (lifeTime < DURATION_RISING) state = 'RISING';
    else if (lifeTime < DURATION_RISING + DURATION_ACTIVE) state = 'ACTIVE';
    else if (lifeTime < DURATION_RISING + DURATION_ACTIVE + DURATION_BURNING) state = 'BURNING';
    else state = 'ENDING';

    // Sync state for Renderer
    arrayEntity.s4State = state;

    const center = arrayEntity.pos;
    const radius = Math.max(
        1,
        arrayEntity.radius || MAGE_COMBAT_TUNING.ultimate.fieldRadiusPx,
    );
    const ownsCaster = player.mageS4ArrayId === arrayEntity.id;
    if (ownsCaster) {
        // This is a real gameplay position, not a screen-space duplicate. The
        // caster remains on the central dais for the authored ritual cycle.
        player.mageS4RitualAnchor = { x: center.x, y: center.y };
        player.pos.x = center.x;
        player.pos.y = center.y;
        player.velocity.x = 0;
        player.velocity.y = 0;
        player.mageS4Casting = true;
        player.mageS4CastElapsedMs = Math.max(0, lifeTime);
        player.mageS4CastPhase = state;
        player.attackAnim = Math.max(player.attackAnim || 0, 2);
    }

    // --- PHASE 1: RISING (VACUUM PULL) ---
    if (state === 'RISING') {
        // "Poly-Chant" effect: Vacuum nearby enemies slowly
        enemies.forEach(e => {
            if (e.deathTimer) return;
            const dx = center.x - e.pos.x;
            const dy = center.y - e.pos.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < radius && dist > 20) {
                // Pull force proportional to distance (stronger at edge, weaker at center to avoid clumping too hard)
                // The visual rite is longer now; scale the per-frame pull so
                // total displacement stays close to the original budget.
                const pullStrength = 0.58;
                const angle = Math.atan2(dy, dx);
                e.pos.x += Math.cos(angle) * pullStrength;
                e.pos.y += Math.sin(angle) * pullStrength;

                // Visual Dust
                if (Math.random() < 0.1) {
                    particles.push({
                        id: Math.random().toString(), type: 'particle',
                        pos: { ...e.pos }, velocity: { x: Math.cos(angle) * 2, y: Math.sin(angle) * 2 },
                        radius: 2, color: '#a8a29e', hp: 0, maxHp: 0, duration: 20
                    });
                }
            }
        });
    }

    // --- PHASE 2: ACTIVE (DESTRUCTION) ---
    else if (state === 'ACTIVE') {
        const activeTime = lifeTime - DURATION_RISING;

        // A. 主雷敕持续伤害：总预算约为基础大招伤害的 48%。
        const lastBeamAtMs = arrayEntity.lastBeamAtMs ?? Number.NEGATIVE_INFINITY;
        if (lifeTime - lastBeamAtMs >= MAGE_COMBAT_TUNING.ultimate.coreDamageCadenceMs) {
            arrayEntity.lastBeamAtMs = lifeTime;
            const beamWidth = 60; // Core impact width
            let coreHitCount = 0;

            // Main beam damage to core targets
            enemies.forEach(e => {
                const dist = Math.hypot(center.x - e.pos.x, center.y - e.pos.y);
                if (dist < beamWidth) {
                    const dmg = arrayEntity.damage * MAGE_COMBAT_TUNING.ultimate.coreDamageRatio;
                    applyDamageToEnemy(e, dmg);
                    e.hitFlash = 5;
                    // Sustained ticks stay subordinate to the twelve orders and
                    // the finale. Per-target numbers and shakes made dense packs
                    // visually louder than the actual high-importance event.
                    coreHitCount += 1;
                }
            });
            const corePulseIndex = arrayEntity.corePulseIndex || 0;
            arrayEntity.corePulseIndex = corePulseIndex + 1;
            if (coreHitCount > 0 && corePulseIndex % 2 === 0) {
                triggerShake(3, 3);
            }
        }

        // B. 万符环行：以较低单发倍率补足外围目标，不重复制造剑类投射物。
        // Auto-target enemies inside the array radius
        const lastBarrageAtMs = arrayEntity.lastBarrageAtMs ?? Number.NEGATIVE_INFINITY;
        if (lifeTime - lastBarrageAtMs >= MAGE_COMBAT_TUNING.ultimate.commandCadenceMs) {
            arrayEntity.lastBarrageAtMs = lifeTime;

            // The cursor biases the automatic order but does not require a
            // precision click. This gives the locked ritual a real player
            // interaction while still behaving reliably in a dense horde.
            const targets = enemies.filter(e => Math.hypot(center.x - e.pos.x, center.y - e.pos.y) < radius && !e.deathTimer);
            if (targets.length > 0) {
                const cursorWorld = {
                    x: mouse.x / Math.max(0.01, zoom) + camera.x,
                    y: mouse.y / Math.max(0.01, zoom) + camera.y,
                };
                const target = targets.reduce((best, candidate) => {
                    const candidateScore = Math.hypot(
                        candidate.pos.x - cursorWorld.x,
                        candidate.pos.y - cursorWorld.y,
                    ) * 0.78 + Math.hypot(
                        candidate.pos.x - center.x,
                        candidate.pos.y - center.y,
                    ) * 0.22;
                    const bestScore = Math.hypot(
                        best.pos.x - cursorWorld.x,
                        best.pos.y - cursorWorld.y,
                    ) * 0.78 + Math.hypot(
                        best.pos.x - center.x,
                        best.pos.y - center.y,
                    ) * 0.22;
                    return candidateScore < bestScore ? candidate : best;
                });

                const params = (arrayEntity.params || (arrayEntity.params = {})) as any;
                const shotIndex = params.mageS4CommandIndex || 0;
                if (shotIndex >= MAGE_COMBAT_TUNING.ultimate.commandCount) return;
                const commandSeat = WANFU_COMMAND_ORDER[shotIndex % WANFU_COMMAND_ORDER.length];
                params.mageS4CommandIndex = shotIndex + 1;
                params.mageS4CommandSeat = commandSeat;
                params.mageS4CommandAtMs = now;
                params.mageS4CommandTarget = { x: target.pos.x, y: target.pos.y };

                // Every shot leaves the next authored register seat; the
                // entire firing pattern rotates slowly with the altar instead
                // of selecting an unrelated random point each time.
                const ringAngle = -Math.PI / 2
                    + commandSeat / WANFU_COMMAND_ORDER.length * TAU
                    + activeTime * 0.0027;
                const spawnPos = {
                    x: center.x + Math.cos(ringAngle) * radius * 0.72,
                    y: center.y - 20 + Math.sin(ringAngle) * radius * 0.38,
                };

                const angle = Math.atan2(target.pos.y - spawnPos.y, target.pos.x - spawnPos.x);

                projectiles.push({
                    id: Math.random().toString(),
                    type: 'projectile',
                    projectileType: 'SPIRIT_TALISMAN', // Reusing existing Talisman visual
                    pos: spawnPos,
                    velocity: { x: Math.cos(angle) * 18, y: Math.sin(angle) * 18 },
                    radius: 12, color: '#fbbf24',
                    hp: 1, maxHp: 1,
                    damage: arrayEntity.damage * MAGE_COMBAT_TUNING.ultimate.commandDamageRatio,
                    duration: 60,
                    homing: true,
                    turnRate: 0.15,
                    ownerId: player.id,
                    targetEntityId: target.id,
                });

                player.facing = target.pos.x >= player.pos.x ? 1 : -1;
                player.attackAnim = Math.max(player.attackAnim || 0, 10);

                // Six deterministic paper beats support twelve visual orders.
                // Randomly missing sounds made identical casts feel inconsistent.
                if (shotIndex % 2 === 0) (audioManager as any).playPaperThrow?.();
            }
        }
    }

    // --- PHASE 3: BURNING (FINAL BURST) ---
    else if (state === 'BURNING') {
        const burnTime = lifeTime - (DURATION_RISING + DURATION_ACTIVE);

        // Trigger ONCE at start of burn
        if (!arrayEntity.hasBurst) {
            arrayEntity.hasBurst = true;

            const reaction = triggerMageUltimateReaction({
                center,
                enemies,
                projectiles,
                baseDamage: arrayEntity.damage / MAGE_COMBAT_TUNING.ultimate.baseDamageRatio,
                damageMultiplier: 1,
                radiusMultiplier: radius / MAGE_COMBAT_TUNING.ultimate.fieldRadiusPx,
                addFloatingText,
            });
            arrayEntity.mageResonanceStacks = reaction.consumedMarks;
            arrayEntity.mageResonanceTargets = reaction.markedTargets;
            if (reaction.consumedMarks > 0) {
                addFloatingText(
                    `万符共鸣 · ${reaction.consumedMarks}`,
                    center.x,
                    center.y - 150,
                    '#FFF4C7',
                    2.4,
                );
            }

            // Massive Screen Shake
            triggerShake(18, 14);

            // Audio BOOM
            audioManager.playExplosion();

            // AoE Damage
            const burstRadius = radius;
            let hitCount = 0;

            enemies.forEach(e => {
                const dist = Math.hypot(center.x - e.pos.x, center.y - e.pos.y);
                if (dist < burstRadius) {
                    const dmg = arrayEntity.damage * 0.45;
                    const dealtDamage = applyDamageToEnemy(e, dmg);
                    e.hitFlash = 20;
                    e.velocity.x += (e.pos.x - center.x) * 0.1; // Knockback away
                    e.velocity.y += (e.pos.y - center.y) * 0.1;
                    addFloatingText(dealtDamage.toFixed(0), e.pos.x, e.pos.y - 60, '#f59e0b', 3.0);
                    hitCount++;
                }
            });

            // `hitCount` is intentionally retained for future real resource
            // hooks. Do not display a fake MP refund: Xuanshi currently has no
            // mana resource in the gameplay state.
            void hitCount;
        }

    }

    // Kill entity safely after all animations including ENDING are done
    const totalDuration = MAGE_COMBAT_TUNING.ultimate.totalDurationMs;
    if (lifeTime >= totalDuration) {
        if (!arrayEntity.hasSpawnedEvo) {
            arrayEntity.hasSpawnedEvo = true;
            const mods: any = ctx.player.modifiers || {};

            // Branch 1: Taiji Domain (Crowd Control & DoT)
            if (mods.hasTaijiDomain) {
                projectiles.push({
                    id: `TAIJI_DOMAIN_${arrayEntity.id}`,
                    type: 'projectile',
                    projectileType: 'TAIJI_DOMAIN',
                    pos: { ...center },
                    velocity: { x: 0, y: 0 },
                    radius: 250,
                    color: 'rgba(0,0,0,0)',
                    hp: 1, maxHp: 1,
                    damage: arrayEntity.damage * 0.5,
                    duration: 60 * 6, // 6 seconds
                    maxDuration: 60 * 6,
                    owner: 'player',
                    creationTime: now,
                    params: {
                        mageS4Branch: 'TAIJI_DOMAIN',
                        mageVfxPhase: 'open',
                        openTicks: 30,
                        activeTicks: 300,
                        closeTicks: 30,
                        pulseTicks: 0,
                    },
                });
            }

            // Branch 2: Tiangang Array (Burst Damage & Debuff)
            if (mods.hasTiangangArray) {
                projectiles.push({
                    id: `TIANGANG_ARRAY_SPAWNER_${arrayEntity.id}`,
                    type: 'projectile',
                    projectileType: 'TIANGANG_ARRAY_SPAWNER',
                    pos: { x: ctx.player.pos.x, y: ctx.player.pos.y }, // Attach to player generally, or just drop globally
                    velocity: { x: 0, y: 0 },
                    radius: 1000,
                    color: 'rgba(56, 189, 248, 0.1)',
                    hp: 1, maxHp: 1,
                    damage: arrayEntity.damage * 2.0, // High burst
                    duration: 60 * 5, // 5 seconds spawner
                    maxDuration: 60 * 5,
                    owner: 'player',
                    creationTime: now,
                    params: {
                        mageS4Branch: 'TIANGANG_ARRAY',
                        mageVfxPhase: 'active',
                        spawnIntervalTicks: 7,
                        spawnAccumulator: 0,
                        spawnIndex: 0,
                    },
                });
            }
        }

        if (ownsCaster) {
            player.mageS4Casting = false;
            player.mageS4CastElapsedMs = undefined;
            player.mageS4CastPhase = undefined;
            player.mageS4ArrayId = undefined;
            player.mageS4RitualAnchor = undefined;
        }

        if (arrayEntity === ctx.player || arrayEntity.type === 'player' || arrayEntity.isPlayer) {
            // 如果阵法实体就是玩家自身，绝对不能设 duration 为 0，否则玩家会死！
            // 这里我们只需清除 s4 状态，让渲染器停止渲染即可。
            delete arrayEntity.s4State;
            arrayEntity.hasFinishedS4 = true;
        } else {
            arrayEntity.duration = 0; // Kill isolated entity
        }
    }
};
