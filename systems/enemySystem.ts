

import { MAP_WIDTH, MAP_HEIGHT, TILE_SIZE } from '../constants';
import { Entity, GameState, MapType, ItemType, TileType } from '../types';
import { AudioSystem } from '../services/audioSystem';

const isTileBlocking = (tile: TileType) => {
    return tile === TileType.WATER || tile === TileType.MOUNTAIN;
};

// Check if a specific coordinate is safe to spawn on
const isValidSpawn = (x: number, y: number, map: TileType[][] | undefined): boolean => {
    if (!map) return true; // Safety fallback
    if (Number.isNaN(x) || Number.isNaN(y)) return false; // Prevent NaN crash

    const tileX = Math.floor(x / TILE_SIZE);
    const tileY = Math.floor(y / TILE_SIZE);

    // Bounds check
    if (tileX < 0 || tileX >= MAP_WIDTH || tileY < 0 || tileY >= MAP_HEIGHT) return false;

    // Safety: Ensure row exists
    if (!map[tileY]) return false;

    const tile = map[tileY][tileX];
    return !isTileBlocking(tile);
};

export const spawnEnemy = (
    enemies: Entity[],
    player: Entity,
    stats: GameState,
    lastSpawnTime: number,
    now: number,
    map?: TileType[][]
): number => { // Returns new lastSpawnTime

    // Spawn Rate logic
    const spawnRate = (1800 - (stats.wave * 20));
    if (now - lastSpawnTime < spawnRate) return lastSpawnTime;
    if (enemies.length >= 60) return lastSpawnTime;

    const playerX = player.pos.x;
    const playerY = player.pos.y;
    const spawnRadius = 800;

    let x = 0;
    let y = 0;
    let validPosition = false;
    let attempts = 0;

    // Retry loop to find valid spawn position (Max 15 tries)
    while (!validPosition && attempts < 15) {
        const angle = Math.random() * Math.PI * 2;
        // Ensure spawn is within map bounds with buffer
        x = Math.max(100, Math.min(MAP_WIDTH * TILE_SIZE - 100, playerX + Math.cos(angle) * spawnRadius));
        y = Math.max(100, Math.min(MAP_HEIGHT * TILE_SIZE - 100, playerY + Math.sin(angle) * spawnRadius));

        if (isValidSpawn(x, y, map)) {
            validPosition = true;
        }
        attempts++;
    }

    // If still invalid after retries, spawn ON TOP of player or a known safe spot as last resort?
    // Safer to just skip spawn this frame to avoid stuck enemies
    if (!validPosition) return lastSpawnTime;

    const typeRoll = Math.random();
    let type: 'CHASER' | 'SHOOTER' | 'TANK' | 'ICE_SLIME' | 'YETI' = 'CHASER';
    const isIce = stats.currentMapType === MapType.ICE_WORLD;
    const difficultyTier = Math.floor(stats.level / 3);
    const scaleMult = 1 + (difficultyTier * 0.4);

    let hp = 90 * scaleMult;
    let radius = 24;
    let baseColor = '#5d4037';
    let attackTimer = 0;

    if (isIce) {
        baseColor = '#3b82f6';
        if (typeRoll > 0.85) { type = 'YETI'; hp = 300 * scaleMult; radius = 35; baseColor = '#cbd5e1'; }
        else { type = 'ICE_SLIME'; hp = 110 * scaleMult; }
    } else {
        if (typeRoll > 0.85) { type = 'TANK'; hp = 400 * scaleMult; radius = 35; baseColor = '#334155'; }
        else if (typeRoll > 0.65) { type = 'SHOOTER'; hp = 60 * scaleMult; baseColor = '#166534'; attackTimer = Math.random() * 100; }
    }

    let isElite = false;
    let eliteAffix: 'SPEED' | 'TANK' | 'EXPLOSIVE' | undefined;
    if (Math.random() < 0.05 && stats.level > 2) {
        isElite = true;
        hp *= 2.5;
        const affixRoll = Math.random();
        if (affixRoll < 0.33) eliteAffix = 'SPEED';
        else if (affixRoll < 0.66) eliteAffix = 'TANK';
        else eliteAffix = 'EXPLOSIVE';

        if (eliteAffix === 'TANK') { hp *= 1.5; radius *= 1.3; }
        if (isElite) baseColor = eliteAffix === 'SPEED' ? '#3b82f6' : eliteAffix === 'EXPLOSIVE' ? '#ef4444' : '#facc15';
    }

    enemies.push({
        id: Math.random().toString(),
        type: 'enemy',
        enemyType: type,
        pos: { x, y },
        velocity: { x: 0, y: 0 },
        radius,
        color: baseColor,
        hp,
        maxHp: hp,
        animFrame: Math.random() * 100,
        hitFlash: 0,
        facing: 1,
        deathTimer: 0,
        isElite,
        eliteAffix,
        specialAttackTimer: attackTimer
    });

    return now;
};

export const spawnBoss = (
    enemies: Entity[],
    player: Entity,
    stats: GameState,
    bossType: 'BOSS_GRASS' | 'BOSS_ICE',
    triggerShake: any,
    addFloatingText: any
) => {
    const name = bossType === 'BOSS_GRASS' ? '剧毒泰坦' : '极寒领主';
    const element = bossType === 'BOSS_GRASS' ? 'NATURE' : 'ICE';
    const scaleMult = 1 + (stats.level * 0.2);
    const hp = 3000 * scaleMult;

    stats.bossName = name;
    stats.bossElement = element;
    stats.bossHp = hp;
    stats.bossMaxHp = hp;

    addFloatingText("⚠ BOSS 出现 ⚠", player.pos.x, player.pos.y - 100, '#ef4444', 3);
    triggerShake(50, 40);

    enemies.push({
        id: 'BOSS',
        type: 'enemy',
        enemyType: bossType,
        pos: { x: MAP_WIDTH * TILE_SIZE - 200, y: MAP_HEIGHT * TILE_SIZE - 200 },
        velocity: { x: 0, y: 0 },
        radius: 80,
        color: '#000',
        hp: hp,
        maxHp: hp,
        facing: -1,
        deathTimer: 0,
        specialAttackTimer: 180
    });
};

// --- NAVIGATION HELPERS ---

// AABB-based Repulsion: Pushes enemy away from the nearest point on a blocking tile
const getObstacleRepulsion = (
    pos: { x: number, y: number },
    radius: number,
    map: TileType[][],
    decorations: Entity[]
) => {
    let repX = 0;
    let repY = 0;
    const tileX = Math.floor(pos.x / TILE_SIZE);
    const tileY = Math.floor(pos.y / TILE_SIZE);

    // Check immediate neighbors (3x3 grid)
    for (let y = tileY - 1; y <= tileY + 1; y++) {
        for (let x = tileX - 1; x <= tileX + 1; x++) {
            if (y < 0 || y >= MAP_HEIGHT || x < 0 || x >= MAP_WIDTH) continue;

            const tile = map[y][x];
            if (isTileBlocking(tile)) {
                // Determine AABB of the blocking tile
                const tMinX = x * TILE_SIZE;
                const tMaxX = (x + 1) * TILE_SIZE;
                const tMinY = y * TILE_SIZE;
                const tMaxY = (y + 1) * TILE_SIZE;

                // Find closest point on this AABB to the enemy center
                const closestX = Math.max(tMinX, Math.min(pos.x, tMaxX));
                const closestY = Math.max(tMinY, Math.min(pos.y, tMaxY));

                const distX = pos.x - closestX;
                const distY = pos.y - closestY;
                const distSq = distX * distX + distY * distY;

                // Repel if within radius + buffer zone
                const buffer = 20;
                const minDist = radius + buffer;

                if (distSq < minDist * minDist) {
                    const dist = Math.sqrt(distSq);

                    // Normalize vector pointing AWAY from wall
                    let nx = 0, ny = 0;
                    if (dist > 0.0001) {
                        nx = distX / dist;
                        ny = distY / dist;
                    } else {
                        // Fallback: If center is exactly on edge or inside, push away from tile center
                        const dirX = pos.x - (tMinX + TILE_SIZE / 2);
                        const dirY = pos.y - (tMinY + TILE_SIZE / 2);
                        const len = Math.hypot(dirX, dirY);
                        nx = len > 0 ? dirX / len : 1;
                        ny = len > 0 ? dirY / len : 0;
                    }

                    // Strength increases as we get closer to wall (0 to 1)
                    const strength = (minDist - dist) / minDist;

                    // Apply strong repulsive force
                    repX += nx * strength * 6.0;
                    repY += ny * strength * 6.0;
                }
            }
        }
    }

    return { x: repX, y: repY };
};

const checkCollision = (x: number, y: number, r: number, map: TileType[][], decorations: Entity[]) => {
    // 1. Map Boundaries
    if (x < 0 || x > MAP_WIDTH * TILE_SIZE || y < 0 || y > MAP_HEIGHT * TILE_SIZE) return true;

    // 2. Tile Collision (Center Point Check)
    const tileX = Math.floor(x / TILE_SIZE);
    const tileY = Math.floor(y / TILE_SIZE);
    if (tileY >= 0 && tileY < MAP_HEIGHT && tileX >= 0 && tileX < MAP_WIDTH) {
        if (isTileBlocking(map[tileY][tileX])) return true;
    }

    return false;
};

export const updateEnemies = (
    enemies: Entity[],
    player: Entity,
    timeScale: number,
    stats: GameState,
    projectiles: Entity[],
    audioManager: AudioSystem,
    addFloatingText: any,
    spawnItem: (pos: { x: number, y: number }) => void,
    spawnDeathParticles: any,
    triggerShake: any,
    onGameOver: (score: number) => void,
    handleBossDefeated: any,
    map: TileType[][],
    decorations: Entity[]
) => {
    // We iterate backwards to allow removal
    for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];

        // 1. Status Effects
        if (e.burnTimer && e.burnTimer > 0) {
            e.burnTimer -= timeScale;
            e.burnTickTimer = (e.burnTickTimer || 0) + timeScale;
            if (e.burnTickTimer >= 30) {
                const burnDmg = stats.currentDamage * 0.1;
                e.hp -= burnDmg;
                addFloatingText(burnDmg.toFixed(0), e.pos.x, e.pos.y - 40, '#f97316');
                e.burnTickTimer = 0;
            }
        }

        // 2. Stun & Death Checks
        if (e.stunTimer && e.stunTimer > 0) {
            e.stunTimer -= timeScale;
            if (e.hp <= 0 && (!e.deathTimer || e.deathTimer === 0)) {
                handleEnemyDeath(enemies, i, e, stats, player, audioManager, spawnItem, spawnDeathParticles, handleBossDefeated);
                continue;
            }
            if (e.deathTimer && e.deathTimer > 0) {
                e.deathTimer -= timeScale;
                if (e.deathTimer <= 0) enemies.splice(i, 1);
                continue;
            }
            continue; // Skip movement/attack if stunned
        }

        // 3. Boss Special Attacks
        // 3. Boss Special Attacks (LEGACY - DISABLED)
        /* 
        if (e.enemyType?.startsWith('BOSS') && e.specialAttackTimer !== undefined) {
             // ... legacy logic removed to prevent conflict with bossSystem ...
        }
        */

        if (e.isElite && e.eliteAffix === 'SPEED') {
            e.velocity.x *= 1.1; e.velocity.y *= 1.1;
        }

        // 4. Death Check
        if (e.hp <= 0 && (!e.deathTimer || e.deathTimer === 0)) {
            handleEnemyDeath(enemies, i, e, stats, player, audioManager, spawnItem, spawnDeathParticles, handleBossDefeated);
            // Elite Explosion
            if (e.isElite && e.eliteAffix === 'EXPLOSIVE') {
                projectiles.push({
                    id: Math.random().toString(), type: 'projectile', projectileType: 'EXPLOSIVE',
                    pos: { ...e.pos }, velocity: { x: 0, y: 0 }, radius: 60, color: '#ef4444',
                    hp: 1, maxHp: 1, damage: 30, duration: 30
                });
            }
            continue;
        }
        if (e.deathTimer && e.deathTimer > 0) {
            e.deathTimer -= timeScale;
            if (e.deathTimer <= 0) enemies.splice(i, 1);
            continue;
        }

        // 5. Movement Logic (Enhanced AI)
        if (e.hitFlash > 0) e.hitFlash -= timeScale;
        const dx = player.pos.x - e.pos.x;
        const dy = player.pos.y - e.pos.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dx > 0) e.facing = 1; else e.facing = -1;

        if (e.hitFlash && e.hitFlash > 0) {
            // Hit stun friction
            const friction = Math.pow(0.85, timeScale);
            e.velocity.x *= friction; e.velocity.y *= friction;
        } else {
            const baseSpeed = 0.8 + (stats.level * 0.05);
            let goalX = 0; let goalY = 0;

            if (e.enemyType === 'SHOOTER') {
                const desiredDist = 250;
                if (dist < desiredDist) { goalX = -dx / dist; goalY = -dy / dist; }
                else if (dist > desiredDist + 50) { goalX = dx / dist; goalY = dy / dist; }

                // Attack logic
                if (dist < 400 && e.specialAttackTimer !== undefined) {
                    e.specialAttackTimer -= timeScale;
                    if (e.specialAttackTimer <= 0) {
                        e.specialAttackTimer = 180;
                        const shotAngle = Math.atan2(dy, dx);
                        projectiles.push({
                            id: Math.random().toString(), type: 'projectile', projectileType: 'BULLET', owner: 'enemy',
                            pos: { ...e.pos }, velocity: { x: Math.cos(shotAngle) * 8, y: Math.sin(shotAngle) * 8 },
                            radius: 8, color: '#ef4444', hp: 1, maxHp: 1, damage: 15, duration: 80
                        });
                        audioManager.playShoot('GUN');
                    }
                }
            } else if (e.enemyType === 'TANK') {
                const tankSpeed = 0.4;
                goalX = (dx / dist) * tankSpeed;
                goalY = (dy / dist) * tankSpeed;
            } else {
                // Separation / Flocking
                let sepX = 0; let sepY = 0;
                for (const other of enemies) {
                    if (other === e) continue;
                    const odx = e.pos.x - other.pos.x;
                    const ody = e.pos.y - other.pos.y;
                    const odistSq = odx * odx + ody * ody;
                    const space = e.radius + other.radius;
                    if (odistSq < space * space) {
                        const odist = Math.sqrt(odistSq);
                        const pushStrength = (space - odist) / space;
                        sepX += (odx / odist) * pushStrength * 1.5;
                        sepY += (ody / odist) * pushStrength * 1.5;
                    }
                }

                // Obstacle Avoidance Force (Soft Steering)
                let obsRep = { x: 0, y: 0 };
                if (map) {
                    obsRep = getObstacleRepulsion(e.pos, e.radius, map, decorations);
                }

                // Sum forces
                goalX = (dx / dist) + sepX + obsRep.x;
                goalY = (dy / dist) + sepY + obsRep.y;
            }

            e.velocity.x += goalX * 0.15 * timeScale;
            e.velocity.y += goalY * 0.15 * timeScale;

            const currentSpeed = Math.hypot(e.velocity.x, e.velocity.y);
            let maxSpeed = baseSpeed;
            if (e.enemyType === 'SHOOTER') maxSpeed *= 0.8;
            if (e.enemyType === 'TANK') maxSpeed *= 0.5;

            if (currentSpeed > maxSpeed) {
                e.velocity.x = (e.velocity.x / currentSpeed) * maxSpeed;
                e.velocity.y = (e.velocity.y / currentSpeed) * maxSpeed;
            } else {
                const friction = Math.pow(0.92, timeScale);
                e.velocity.x *= friction;
                e.velocity.y *= friction;
            }
        }

        // 6. Hard Collision Resolution
        if (map) {
            // X Movement
            let nextX = e.pos.x + e.velocity.x * timeScale;
            if (checkCollision(nextX, e.pos.y, e.radius, map, decorations)) {
                // If hitting wall in X, check if we are ALREADY stuck inside
                if (checkCollision(e.pos.x, e.pos.y, e.radius, map, decorations)) {
                    // Stuck! Push towards player aggressively
                    const escapeAngle = Math.atan2(player.pos.y - e.pos.y, player.pos.x - e.pos.x);
                    e.pos.x += Math.cos(escapeAngle) * 2;
                    e.pos.y += Math.sin(escapeAngle) * 2;
                }
                e.velocity.x = 0;
            } else {
                e.pos.x = nextX;
            }

            // Y Movement
            let nextY = e.pos.y + e.velocity.y * timeScale;
            if (checkCollision(e.pos.x, nextY, e.radius, map, decorations)) {
                // If hitting wall in Y, check if we are ALREADY stuck inside
                if (checkCollision(e.pos.x, e.pos.y, e.radius, map, decorations)) {
                    // Stuck! Push towards player aggressively
                    const escapeAngle = Math.atan2(player.pos.y - e.pos.y, player.pos.x - e.pos.x);
                    e.pos.x += Math.cos(escapeAngle) * 2;
                    e.pos.y += Math.sin(escapeAngle) * 2;
                }
                e.velocity.y = 0;
            } else {
                e.pos.y = nextY;
            }
        } else {
            // Legacy fallback
            e.pos.x += e.velocity.x * timeScale;
            e.pos.y += e.velocity.y * timeScale;
        }

        // 7. Player Collision (Damage)
        if (dist < player.radius + e.radius) {
            const isInvuln = (player.dashTimer && player.dashTimer > 0) || (player.buffs?.['invuln'] && player.buffs['invuln'] > Date.now());
            let blocked = false;

            if (!isInvuln && player.modifiers?.blockChance && Math.random() < player.modifiers.blockChance) {
                blocked = true;
                // Smaller text and no audio
                addFloatingText("格挡!", player.pos.x, player.pos.y - 40, '#bae6fd', 0.6);
                triggerShake(5, 5);
                e.hp -= 20;
            }

            if (!isInvuln && !blocked) {
                player.hp -= 0.5 * timeScale;
                stats.playerHp = player.hp;

                if (Math.random() < 0.1) {
                    audioManager.playImpact();
                }

                if (player.hp <= 0) {
                    // MAGE EVO: Chaos Barrier (Death Save)
                    if (player.modifiers?.hasChaosBarrier && (!player.modifiers.chaosBarrierCooldown || player.modifiers.chaosBarrierCooldown <= 0)) {
                        player.hp = player.maxHp * 0.3; // Restore 30%
                        stats.playerHp = player.hp;
                        player.modifiers.chaosBarrierCooldown = 3600; // 60s cooldown
                        // Trigger immunity (briefly)
                        player.dashTimer = 120; // 2 seconds of dash-like invuln
                        addFloatingText("混沌护盾!", player.pos.x, player.pos.y - 80, '#f472b6', 3.0);
                        audioManager.playExplosion();
                        triggerShake(40, 40);

                        // Counter Damage Burst
                        projectiles.push({
                            id: Math.random().toString(), type: 'projectile', projectileType: 'EXPLOSIVE',
                            pos: { ...player.pos }, velocity: { x: 0, y: 0 }, radius: 300, color: '#f472b6',
                            hp: 1, maxHp: 1, damage: stats.currentDamage * 5.0, duration: 20
                        });
                    } else {
                        stats.isGameOver = true;
                        audioManager.playExplosion();
                        onGameOver(stats.score);
                    }
                }
            }
        }
    }
};

const handleEnemyDeath = (
    enemies: Entity[],
    index: number,
    e: Entity,
    stats: GameState,
    player: Entity,
    audioManager: AudioSystem,
    spawnItem: (pos: { x: number, y: number }) => void,
    spawnDeathParticles: any,
    onBossDefeated?: (pos: { x: number, y: number }) => void
) => {
    // MAGE EVO: Soul Harvest logic
    if (player.modifiers?.hasSoulHarvest) {
        player.modifiers.soulCount = (player.modifiers.soulCount || 0) + 1;
        // Every 10 souls add 1% damage bonus (max 50%)
        const soulBonus = Math.min(0.5, Math.floor(player.modifiers.soulCount / 10) * 0.01);
        // Note: Actual damage calc in CombatSystem should factor this in, 
        // but we can also just nudge damageMult if preferred.
    }

    audioManager.playExplosion();
    spawnItem(e.pos);

    let score = e.enemyType?.startsWith('BOSS') ? 1000 : 10;
    let xp = e.enemyType?.startsWith('BOSS') ? 500 : 10;

    // Check if it's a boss death - ADD GUARD to prevent multiple calls
    if (e.enemyType?.startsWith('BOSS') || (e.bossType && e.bossType !== 'NONE')) {
        if (onBossDefeated && !e.deathProcessed) {
            e.deathProcessed = true; // Mark as processed
            onBossDefeated(e.pos);
        }
    }

    if (e.isElite) {
        score *= 5;
        xp *= 5;
        spawnItem({ x: e.pos.x + 20, y: e.pos.y });
    }

    stats.score += score;
    stats.enemiesKilled++;
    stats.xp += xp;

    spawnDeathParticles(e.pos, e.color, e.radius, e.enemyType?.startsWith('BOSS'));
    enemies.splice(index, 1);
};
