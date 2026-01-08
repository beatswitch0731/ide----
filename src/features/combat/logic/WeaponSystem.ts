import { CombatContext } from '../CombatTypes';
import { CharacterClass, PropType } from '@/types';
import { CLASS_STATS } from '@/constants';
import NewAudioManager from '@/services/AudioManager';
import { spawnParticle } from './CombatUtils';
import { handleWindEndures } from './StatusManager';

export const fireWeapon = (ctx: CombatContext, now: number, characterClass: CharacterClass) => {
    const { player, enemies, projectiles, particles, props, stats, mouse, camera, audioManager, addFloatingText, triggerShake, lastShotTime, setLastShotTime } = ctx;
    const zoom = ctx.zoom || 1.0;
    if (player.chargeTimer && player.chargeTimer > 0) return;
    if (player.dashTimer && player.dashTimer > 0) return;
    if (player.reloading) return;
    if (player.omnislash && player.omnislash.active) return; // Disable primary fire during ult

    // [Swordsman] Disable primary fire during Heavenly Sword Control
    if (player.swordsmanState?.skill4?.active && (player.swordsmanState.skill4 as any).state === 'ACTIVE') return;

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

    if (now - lastShotTime < rate) return;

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
        // [V5] Support 'unlockIaido' (Level 5) or legacy 'iaidoMultiplier'
        if ((mods.unlockIaido || mods.iaidoMultiplier) && player.isIaidoCharged) {
            const mult = mods.iaidoMultiplier || 3.0; // Default 300%
            damageMult *= mult;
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

        if (mods.hasBladeWave || mods.extraProjectiles > 0 || isIaidoStrike) {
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
