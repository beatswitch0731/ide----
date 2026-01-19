
import { CombatContext } from '@/systems/combatSystem';
import { Entity } from '@/types'; // Assumes types is at src/types or similar, checking context... 
// Actually previous error said types was in ../../../types from src/features/combat/logic -> src/types?
// ../../../ from src/features/combat/logic is src/. 
// Let's use standard alias.
import NewAudioManager from '@/services/AudioManager';

// S4: Wan Fu Chao Zong (Sovereign Talisman Order) Logic
// Phase 1: Rising (Vacuum) -> Phase 2: Active (True Damage + Barrage) -> Phase 3: Burning (Burst)

export const updateTaoistS4Array = (ctx: CombatContext, arrayEntity: any, now: number) => {
    const { enemies, projectiles, particles, audioManager, addFloatingText, triggerShake } = ctx;

    const lifeTime = now - (arrayEntity.creationTime || arrayEntity.createdAt || now);
    const DURATION_RISING = 1000;
    const DURATION_ACTIVE = 3000;

    // Calculate State
    let state = 'RISING';
    if (lifeTime < DURATION_RISING) state = 'RISING';
    else if (lifeTime < DURATION_RISING + DURATION_ACTIVE) state = 'ACTIVE';
    else state = 'BURNING';

    // Sync state for Renderer
    arrayEntity.s4State = state;

    const center = arrayEntity.pos;
    const radius = 250; // Array effective radius

    // --- PHASE 1: RISING (VACUUM PULL) ---
    if (state === 'RISING') {
        // "Poly-Chant" effect: Vacuum nearby enemies slowly
        enemies.forEach(e => {
            if (e.deathTimer) return;
            const dx = center.x - e.pos.x;
            const dy = center.y - e.pos.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < radius * 1.5 && dist > 20) {
                // Pull force proportional to distance (stronger at edge, weaker at center to avoid clumping too hard)
                const pullStrength = 1.5; // Gentle pull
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

        // A. BEAM DAMAGE (Tick every 0.2s)
        if (!arrayEntity.lastBeamTick) arrayEntity.lastBeamTick = 0;
        if (now - arrayEntity.lastBeamTick > 200) {
            arrayEntity.lastBeamTick = now;
            const beamWidth = 60; // Core impact width

            // True Damage to Core Targets
            enemies.forEach(e => {
                const dist = Math.hypot(center.x - e.pos.x, center.y - e.pos.y);
                if (dist < beamWidth) {
                    const dmg = arrayEntity.damage * 0.4; // 40% damage per tick -> 200% per sec
                    e.hp -= dmg;
                    e.hitFlash = 5;
                    addFloatingText(dmg.toFixed(0), e.pos.x, e.pos.y - 40, '#ffffff', 1.5);
                    triggerShake(5, 5);
                }
            });
        }

        // B. TALISMAN BARRAGE (Barrage every 0.3s)
        // Auto-target enemies inside the array radius
        if (!arrayEntity.lastBarrageTick) arrayEntity.lastBarrageTick = 0;
        if (now - arrayEntity.lastBarrageTick > 300) {
            arrayEntity.lastBarrageTick = now;

            // Find target inside radius
            const targets = enemies.filter(e => Math.hypot(center.x - e.pos.x, center.y - e.pos.y) < radius + 50 && !e.deathTimer);
            if (targets.length > 0) {
                const target = targets[Math.floor(Math.random() * targets.length)];

                // Spawn Projectile from a random point on the ring
                const ringAngle = Math.random() * Math.PI * 2;
                const ringRadius = 200;
                const spawnPos = {
                    x: center.x + Math.cos(ringAngle) * ringRadius,
                    y: center.y - 50 + Math.sin(ringAngle) * ringRadius * 0.5 // Iso perspective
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
                    damage: arrayEntity.damage * 0.8, // Good chunk damage
                    duration: 60,
                    homing: true,
                    turnRate: 0.15
                });

                // Sound
                if (Math.random() > 0.5) (audioManager as any).playPaperThrow?.();
            }
        }
    }

    // --- PHASE 3: BURNING (FINAL BURST) ---
    else if (state === 'BURNING') {
        const burnTime = lifeTime - (DURATION_RISING + DURATION_ACTIVE);

        // Trigger ONCE at start of burn
        if (!arrayEntity.hasBurst) {
            arrayEntity.hasBurst = true;

            // Massive Screen Shake
            triggerShake(40, 30);

            // Audio BOOM
            audioManager.playExplosion();

            // AoE Damage
            const burstRadius = 350;
            let hitCount = 0;

            enemies.forEach(e => {
                const dist = Math.hypot(center.x - e.pos.x, center.y - e.pos.y);
                if (dist < burstRadius) {
                    const dmg = arrayEntity.damage * 3.0; // 300% Burst
                    e.hp -= dmg;
                    e.hitFlash = 20;
                    e.velocity.x += (e.pos.x - center.x) * 0.1; // Knockback away
                    e.velocity.y += (e.pos.y - center.y) * 0.1;
                    addFloatingText(dmg.toFixed(0), e.pos.x, e.pos.y - 60, '#f59e0b', 3.0);
                    hitCount++;
                }
            });

            // Restore Resource based on hits (Daoist concept: Energy Drain)
            if (hitCount > 0) {
                const manaRestore = Math.min(hitCount * 10, 50);
                addFloatingText(`+${manaRestore} MP`, ctx.player.pos.x, ctx.player.pos.y - 40, '#3b82f6', 2.0);
            }
        }

        // Kill entity after animation done
        if (burnTime > 500) {
            arrayEntity.duration = 0; // Kill it
        }
    }
};
