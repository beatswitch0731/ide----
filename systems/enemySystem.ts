

import { MAP_WIDTH, MAP_HEIGHT, TILE_SIZE } from '@/constants';
import { DecorationType, Entity, GameState, MapType, ItemType, TileType } from '@/types';
import { AudioSystem } from '@/services/audioSystem';
import { CampManager } from '@/src/features/camp/CampManager';
import { scoreManager } from '@/src/features/rogue/systems/ScoreManager';
import { EnemyRegistry } from '@/src/features/enemies/EnemyRegistry';
import { GLOBAL_GOD_MODE } from '@/hooks/useSandboxControls'; // [FIX] Import global God Mode state
import { MapSceneId } from '@/src/features/maps/types';
import { STARFALL_ANCHORS } from '@/src/features/maps/starfall-valley/config';
import {
    applyDamageToEnemy,
    getMageFiveElementBlockChance,
    getSoulHarvestKnotCount,
    MAGE_VULNERABILITY_MULTIPLIER,
    normalizeSoulHarvestCount,
    SOUL_HARVEST_MAX_SOULS,
} from '@/src/features/combat/DamageLogic';
import { MAGE_COMBAT_TUNING } from '@/src/features/characters/mage/MageCombatTuning';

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
    map?: TileType[][],
    sceneId?: MapSceneId,
): number => { // Returns new lastSpawnTime
    // [FAILSAFE] Block spawning completely on Training Grid
    if (stats.currentMapType === MapType.TRAINING_GRID) {
        return lastSpawnTime;
    }

    if (sceneId === MapSceneId.STARFALL_VALLEY) {
        const arrivalX = STARFALL_ANCHORS.spawn.x * TILE_SIZE + TILE_SIZE / 2;
        const arrivalY = STARFALL_ANCHORS.spawn.y * TILE_SIZE + TILE_SIZE / 2;
        const playerInArrivalWard =
            Math.hypot(player.pos.x - arrivalX, player.pos.y - arrivalY) < 330;
        if (playerInArrivalWard) {
            // Keep the arrival ward genuinely calm. Returning `now` also
            // resets the interval, preventing a backlog spawn the instant the
            // player steps off the south stairs.
            return now;
        }
    }

    // Spawn Rate logic
    // Some endless/transition states do not initialise `wave`. Letting
    // `undefined` flow into this expression produces NaN, which makes the
    // interval guard fail open and spawns an enemy every animation frame.
    const wave = Number.isFinite(stats.wave) ? stats.wave : 1;
    const spawnRate = Math.max(450, 1800 - wave * 20);
    if (now - lastSpawnTime < spawnRate) return lastSpawnTime;
    if (enemies.length >= 60) return lastSpawnTime;

    const playerX = player.pos.x;
    const playerY = player.pos.y;
    // Keep Starfall's arrival court readable as a calm landmark. Enemies still
    // spawn around the roaming player, but begin far enough away that the first
    // landing shot and stair exit are not immediately buried under a mob pile.
    const spawnRadius = sceneId === MapSceneId.STARFALL_VALLEY ? 1400 : 800;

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
    let type: string = 'CHASER';
    const isIce = stats.currentMapType === MapType.ICE_WORLD;

    if (isIce) {
        if (typeRoll > 0.85) { type = 'YETI'; }
        else { type = 'ICE_SLIME'; }
    } else if (sceneId === MapSceneId.STARFALL_VALLEY) {
        // Red code-drawn mushrooms do not belong to Starfall's visual grammar.
        // Keep the established slime/boar ecology until a dedicated ranged
        // talisman spirit is authored for this realm.
        type = typeRoll > 0.88 ? 'TANK' : 'CHASER';
    } else {
        if (typeRoll > 0.85) { type = 'TANK'; }
        else if (typeRoll > 0.65) { type = 'SHOOTER'; }
    }

    const enemy = EnemyRegistry.createEnemy(type, { x, y }, stats);
    enemies.push(enemy);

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

export const spawnDummy = (
    enemies: Entity[],
    pos: { x: number, y: number }
) => {
    enemies.push({
        id: `DUMMY_${Date.now()}_${Math.random()}`,
        type: 'enemy',
        enemyType: 'DUMMY' as any,
        pos: { ...pos },
        velocity: { x: 0, y: 0 },
        radius: 30,
        color: '#78350f',
        hp: 99999,
        maxHp: 99999,
        facing: 1,
        deathTimer: 0,
        hitFlash: 0
    });
};

export const spawnSpecificEnemy = (
    enemies: Entity[],
    type: string,
    pos: { x: number, y: number },
    stats: GameState
) => {
    // Basic stats based on level
    const hp = 50 + (stats.level * 10);
    const damage = 10 + (stats.level * 2);

    enemies.push({
        id: `${type}_${Date.now()}_${Math.random()}`,
        type: 'enemy',
        enemyType: type as any,
        pos: { ...pos },
        velocity: { x: 0, y: 0 },
        radius: 25,
        color: type === 'TANK' ? '#ef4444' : '#818cf8',
        hp: hp,
        maxHp: hp,
        facing: 1,
        deathTimer: 0,
        hitFlash: 0,
        damage: damage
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

const checkCollision = (
    x: number,
    y: number,
    r: number,
    map: TileType[][],
    decorations: Entity[],
    props: Entity[],
) => {
    // 1. Map Boundaries
    if (x < 0 || x > MAP_WIDTH * TILE_SIZE || y < 0 || y > MAP_HEIGHT * TILE_SIZE) return true;

    // 2. Tile Collision (Center Point Check)
    const tileX = Math.floor(x / TILE_SIZE);
    const tileY = Math.floor(y / TILE_SIZE);
    if (tileY >= 0 && tileY < MAP_HEIGHT && tileX >= 0 && tileX < MAP_WIDTH) {
        if (isTileBlocking(map[tileY][tileX])) return true;
    }

    // The reception altar is a protected arrival court. Player traversal and
    // stair elevation are handled by the player physics layer, while enemies
    // treat the dais as a closed sanctuary so the landing shot cannot become
    // an unreadable mob pile.
    const receptionAltar = props.find(
        prop => prop.subtype === DecorationType.RECEPTION_ALTAR,
    );
    if (receptionAltar) {
        const sanctuaryRadius = 138 + r;
        if (Math.hypot(x - receptionAltar.pos.x, y - receptionAltar.pos.y) < sanctuaryRadius) {
            return true;
        }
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
    decorations: Entity[],
    props: Entity[], // [NEW] Props for Camp logic
    spawnParticle: (pos: { x: number, y: number }, color: string, count: number, speed: number, size?: number) => void, // [NEW] Generic particles
    infiniteHp: boolean = false // [NEW] God Mode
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
                applyDamageToEnemy(e, burnDmg);
                addFloatingText(burnDmg.toFixed(0), e.pos.x, e.pos.y - 40, '#f97316');
                e.burnTickTimer = 0;
            }
        }

        // Migrate any in-flight legacy save/state that encoded vulnerability as
        // a stun. Vulnerability must only affect incoming damage and must never
        // suppress enemy movement or attacks.
        if (e.stunType === 'VULNERABLE') {
            e.mageVulnerableTimer = Math.max(
                e.mageVulnerableTimer || 0,
                e.stunTimer || 0,
            );
            e.mageVulnerableMultiplier = Math.max(
                1,
                e.mageVulnerableMultiplier || MAGE_VULNERABILITY_MULTIPLIER,
            );
            e.stunTimer = 0;
            e.stunType = undefined;
        }

        if (e.mageVulnerableTimer && e.mageVulnerableTimer > 0) {
            e.mageVulnerableTimer = Math.max(0, e.mageVulnerableTimer - timeScale);
            if (e.mageVulnerableTimer === 0) {
                e.mageVulnerableMultiplier = undefined;
                e.mageVulnerabilitySourceId = undefined;
            }
        }

        // 2. Stun & Death Checks
        if (e.stunTimer && e.stunTimer > 0) {
            e.stunTimer -= timeScale;
            if (e.hp <= 0 && (!e.deathTimer || e.deathTimer === 0)) {
                handleEnemyDeath(enemies, i, e, stats, player, audioManager, spawnItem, spawnDeathParticles, handleBossDefeated, props, addFloatingText);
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
            handleEnemyDeath(enemies, i, e, stats, player, audioManager, spawnItem, spawnDeathParticles, handleBossDefeated, props, addFloatingText);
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

        // [FIX] Skip global facing update for Bosses to prevent jitter fighting
        if (!e.bossType || e.bossType === 'NONE') {
            if (dx > 0) e.facing = 1; else e.facing = -1;
        }

        if (e.hitFlash && e.hitFlash > 0) {
            // Hit stun friction
            const friction = Math.pow(0.85, timeScale);
            e.velocity.x *= friction; e.velocity.y *= friction;
        } else {
            // [MODIFIED] Generic Speed (Slimes etc) reduced: 0.8 -> 0.5
            const baseSpeed = 0.5 + (stats.level * 0.05);
            let goalX = 0; let goalY = 0;

            if ((e.enemyType as string) === 'DUMMY') {
                // [SANDBOX] Training Dummy stays in place and has infinite HP
                e.hp = e.maxHp;
                goalX = 0; goalY = 0;
            } else if (e.enemyType === 'SHOOTER') {
                const desiredDist = 250;
                if (dist < desiredDist) { goalX = -dx / dist; goalY = -dy / dist; }
                else if (dist > desiredDist + 50) { goalX = dx / dist; goalY = dy / dist; }

                // Attack logic
                if (dist < 450 && e.specialAttackTimer !== undefined) {
                    e.specialAttackTimer -= timeScale;
                    if (e.specialAttackTimer <= 0) {
                        e.specialAttackTimer = 180;
                        const shotAngle = Math.atan2(dy, dx);
                        projectiles.push({
                            id: Math.random().toString(), type: 'projectile', projectileType: 'MUSHROOM_SPORE', owner: 'enemy',
                            pos: { ...e.pos }, velocity: { x: Math.cos(shotAngle) * 6, y: Math.sin(shotAngle) * 6 },
                            radius: 12, color: '#a3e635', hp: 1, maxHp: 1, damage: 20, duration: 100
                        });
                        audioManager.playShoot('GUN');
                    }
                }
            } else if (e.enemyType === 'TANK') {
                // BOAR AI: Charge + Gore
                // [MODIFIED] EXTREME BUFF: Speed 3.5 (Very Fast)
                const boarSpeed = 3.5;

                // Initialize state if missing
                if (!e.customState) e.customState = 'CHASE';
                if (e.specialAttackTimer === undefined) e.specialAttackTimer = 600; // 10s CD start

                switch (e.customState) {
                    case 'CHASE':
                        // Normal movement
                        goalX = (dx / dist) * boarSpeed;
                        goalY = (dy / dist) * boarSpeed;

                        // Cooldown tick
                        if (e.specialAttackTimer > 0) e.specialAttackTimer -= timeScale;

                        // Check 1: GORE (Close Range)
                        if (dist < e.radius + player.radius + 10) {
                            e.customState = 'GORE_PREP';
                            e.attackAnim = 54; // 0.9s delay (assume 60fps)
                            addFloatingText("!", e.pos.x, e.pos.y - 40, '#ef4444', 1.0);
                        }
                        // Check 2: CHARGE (Long Range)
                        else if (e.specialAttackTimer <= 0 && dist < 400 && dist > 150) {
                            e.customState = 'CHARGE_PREP';
                            e.attackAnim = 40; // 0.6s warning
                            addFloatingText("哼哧!", e.pos.x, e.pos.y - 40, '#fca5a5', 1.0);
                            // Stop momentarily
                            goalX = 0; goalY = 0;
                        }
                        break;

                    case 'GORE_PREP':
                        goalX = 0; goalY = 0; // Frozen
                        e.attackAnim! -= timeScale;
                        if (e.attackAnim! <= 0) {
                            e.customState = 'GORE_STRIKE';
                            e.attackAnim = 10; // Active frames
                            audioManager.playShoot('MELEE');
                        }
                        break;

                    case 'GORE_STRIKE':
                        // Active hitbox frame - handled in Collision section or here
                        // Simple: Lunge small distance
                        e.attackAnim! -= timeScale;
                        goalX = (dx / dist) * 8; // Lunge
                        goalY = (dy / dist) * 8;
                        if (e.attackAnim! <= 0) {
                            e.customState = 'CHASE';
                        }
                        break;

                    case 'CHARGE_PREP':
                        // Scrape ground visual
                        e.attackAnim! -= timeScale;
                        goalX = 0; goalY = 0;
                        if (e.attackAnim! <= 0) {
                            e.customState = 'CHARGING';
                            e.attackAnim = 120; // 2s Duration
                            e.specialAttackTimer = 600; // Reset CD
                            audioManager.playChargeReady();

                            // [MODIFIED] Smooth Speed for 1.5s Dash
                            const chargeAngle = Math.atan2(dy, dx); // [RESTORED]
                            const chargeSpd = 7.0;
                            e.velocity.x = Math.cos(chargeAngle) * chargeSpd;
                            e.velocity.y = Math.sin(chargeAngle) * chargeSpd;
                        }
                        break;

                    case 'CHARGING':
                        // Locked velocity handled by not updating goalX/Y
                        // Just decay timer
                        e.attackAnim! -= timeScale;

                        // Force velocity (override standard friction later? Handled by maxSpeed check below)
                        // We need to set goalX/Y to maintain velocity against friction
                        // or just rely on momentum. Let's set high goal to trick the loop.
                        goalX = e.velocity.x * 2;
                        goalY = e.velocity.y * 2;

                        // Impact check? If hit player, done.
                        if (dist < e.radius + player.radius) {
                            // Skill 1: Charge Impact (Physical)
                            // Play Heavy Impact Sound
                            audioManager.playShoot('MELEE');

                            addFloatingText("撞击!", player.pos.x, player.pos.y - 60, '#ffffff', 1.5);
                            triggerShake(10, 5);

                            // Visual Impact (Dust)
                            spawnParticle(player.pos, '#e2e8f0', 12, 4);

                            // Logic handled by standard collision damage + knockback
                            e.specialAttackTimer = 300; // Reset CD
                            e.customState = 'CHASE'; // End charge on hit
                        }

                        if (e.attackAnim! <= 0) {
                            e.customState = 'CHASE';
                            // Skid stop
                            e.velocity.x *= 0.1;
                            e.velocity.y *= 0.1;
                        }
                        break;
                }
            } else if (e.enemyType === 'MIST_STALKER') {
                // Assassin AI: Fast Chase + Shadow Dance
                const stalkerSpeed = 1.3;

                if (!e.customState) e.customState = 'CHASE';
                if (e.specialAttackTimer === undefined) e.specialAttackTimer = 300; // 5s CD

                switch (e.customState) {
                    case 'CHASE':
                        goalX = (dx / dist) * stalkerSpeed;
                        goalY = (dy / dist) * stalkerSpeed;
                        e.specialAttackTimer -= timeScale;

                        // Trigger Ambush if CD ready and somewhat close
                        if (e.specialAttackTimer <= 0 && dist < 400) {
                            e.customState = 'VANISH_PREP';
                            e.attackAnim = 30; // 0.5s vanish
                            addFloatingText("隐匿...", e.pos.x, e.pos.y - 40, '#a855f7', 1.0);
                        }
                        break;

                    case 'VANISH_PREP':
                        goalX = 0; goalY = 0;
                        e.attackAnim! -= timeScale;
                        // Fade out
                        e.alpha = (e.attackAnim! / 30);
                        if (e.attackAnim! <= 0) {
                            e.customState = 'SHADOW_STEP';
                            e.attackAnim = 60; // 1s wait in void
                            e.pos.x = -9999; // Move offscreen physically
                        }
                        break;

                    case 'SHADOW_STEP':
                        e.attackAnim! -= timeScale;
                        if (e.attackAnim! <= 0) {
                            // PHASE 2: WARNING VISUAL
                            e.customState = 'WARNING_PHASE';
                            e.attackAnim = 60; // 1 second warning

                            // Teleport NEAR player to show warning
                            const angle = Math.atan2(dy, dx);
                            const backX = player.pos.x - Math.cos(angle) * 80;
                            const backY = player.pos.y - Math.sin(angle) * 80;
                            e.pos.x = backX;
                            e.pos.y = backY;

                            // Semi-visible ghost
                            e.alpha = 0.4;

                            // "!" Warning
                            addFloatingText("!", e.pos.x, e.pos.y - 60, '#ef4444', 1.0);
                        }
                        break;

                    case 'WARNING_PHASE':
                        // Hover behind player menacingly
                        e.alpha = 0.4 + Math.sin(Date.now() * 0.02) * 0.2; // Ghostly flicker
                        e.attackAnim! -= timeScale;

                        // Keep relative position
                        const angle = Math.atan2(dy, dx);
                        const targetX = player.pos.x - Math.cos(angle) * 60;
                        const targetY = player.pos.y - Math.sin(angle) * 60;
                        // Soft lerp to follow
                        e.pos.x += (targetX - e.pos.x) * 0.1;
                        e.pos.y += (targetY - e.pos.y) * 0.1;

                        if (e.attackAnim! <= 0) {
                            e.customState = 'AMBUSH_STRIKE';
                        }
                        break;

                    case 'AMBUSH_STRIKE':
                        // AMBUSH!
                        e.alpha = 1;
                        addFloatingText("背刺!", e.pos.x, e.pos.y - 40, '#d8b4fe', 1.5);
                        audioManager.playShoot('MAGIC');

                        // Instant Damage Slash
                        projectiles.push({
                            id: Math.random().toString(), type: 'projectile', projectileType: 'SLASH_WAVE', owner: 'enemy',
                            pos: { ...player.pos }, // Hit player pos directly? Or directional.
                            velocity: { x: Math.cos(Math.atan2(dy, dx)) * 5, y: Math.sin(Math.atan2(dy, dx)) * 5 },
                            radius: 40, color: '#d8b4fe', hp: 1, maxHp: 1, damage: (e.damage || 20) * 1.5, duration: 20
                        });

                        e.specialAttackTimer = 300; // Reset CD
                        e.customState = 'CHASE';
                        break;
                }

            } else if (e.enemyType === 'ELITE_KNIGHT') {
                // Knight AI: Charge + Shield
                const baseKnightSpeed = 0.9;

                if (e.specialAttackTimer !== undefined) {
                    e.specialAttackTimer -= timeScale;

                    // Attack 1: Shield Charge (Fast Rush)
                    if (e.specialAttackTimer <= 0 && dist < 300) {
                        e.specialAttackTimer = 300; // 5s Cooldown
                        addFloatingText("冲锋!", e.pos.x, e.pos.y - 60, '#fca5a5', 1.5);
                        triggerShake(5, 10);
                        audioManager.playChargeReady();

                        // Charge Velocity (Burst)
                        e.velocity.x = (dx / dist) * 12; // Very fast burst
                        e.velocity.y = (dy / dist) * 12;
                    }
                    // Attack 2: Iron Will (Passive Block - Visual Only here, logic in damage)
                    else if (Math.random() < 0.005 * timeScale) {
                        addFloatingText("盾墙!", e.pos.x, e.pos.y - 60, '#cbd5e1', 1.0);
                    }
                }

                // Normal Chase
                goalX = (dx / dist) * baseKnightSpeed;
                goalY = (dy / dist) * baseKnightSpeed;

            } else if (e.enemyType === 'THUNDER_DRUMMER') {
                // Snorlax Caster AI: Slow Chase + Area Denial
                const drummerSpeed = 0.35; // Slow

                // Ability: Thunder Ripple & Lightning Strike
                if (e.specialAttackTimer !== undefined) {
                    e.specialAttackTimer -= timeScale;

                    // Stop moving while attacking (Channeling)
                    const isAttacking = e.specialAttackTimer > 240;

                    if (isAttacking) {
                        goalX = 0; goalY = 0;
                        // Channeling: silent focus (no floating text spam)
                        e.customState = 'CHANNELING';
                    } else {
                        if (e.customState === 'CHANNELING') e.customState = undefined;
                        goalX = (dx / dist) * drummerSpeed;
                        goalY = (dy / dist) * drummerSpeed;
                    }

                    if (e.specialAttackTimer <= 0 && dist < 550) { // Range increased
                        e.specialAttackTimer = 360; // 6s Cooldown

                        const attackRoll = Math.random();
                        if (attackRoll > 0.3) {
                            // Skill 1: Lightning Strike (Target Player)
                            // [MODIFIED] Total duration 80 (60 warn + 20 strike) = ~1.3s delay
                            const totalDur = 80;
                            const targetX = player.pos.x;
                            const targetY = player.pos.y;

                            addFloatingText("天雷", e.pos.x, e.pos.y - 80, '#93c5fd', 1.2);

                            // Visual Indicator (Warning) - Projectile handles render
                            projectiles.push({
                                id: Math.random().toString(),
                                type: 'projectile',
                                projectileType: 'LIGHTNING_STRIKE',
                                owner: 'enemy',
                                pos: { x: targetX, y: targetY },
                                velocity: { x: 0, y: 0 },
                                radius: 90, // Warning/Hit radius
                                color: '#facc15',
                                hp: 999, maxHp: 999,
                                damage: (e.damage || 20) * 2.0,
                                duration: totalDur, // 80 frames
                            } as any);

                        } else {
                            // Skill 2: Thunder Zone (Self AOE)
                            addFloatingText("雷狱", e.pos.x, e.pos.y - 60, '#60a5fa', 1.2);
                            triggerShake(20, 10);
                            audioManager.playExplosion();

                            // Ring of Projectiles
                            const m = 8;
                            for (let k = 0; k < m; k++) {
                                const a = (k / m) * Math.PI * 2;
                                projectiles.push({
                                    id: Math.random().toString(), type: 'projectile', projectileType: 'BULLET', owner: 'enemy',
                                    pos: { ...e.pos },
                                    velocity: { x: Math.cos(a) * 4, y: Math.sin(a) * 4 },
                                    radius: 12, color: '#3b82f6',
                                    hp: 1, maxHp: 1, damage: (e.damage || 15), duration: 120
                                });
                            }
                        }
                    }
                } else {
                    goalX = (dx / dist) * drummerSpeed;
                    goalY = (dy / dist) * drummerSpeed;
                }
            } else {
                // [FIX] Boss Entities Skip Separation - They control their own position
                const isBoss = e.bossType && e.bossType !== 'NONE';
                if (!isBoss) {
                    // Separation / Flocking (Normal Enemies Only)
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
                } else {
                    // Boss: NO external forces. AI module 100% controls movement.
                    goalX = 0;
                    goalY = 0;
                }
            }

            // [FIX] Physics Update - Bypass Clamp for Charging
            const isCharging = e.customState === 'CHARGING';
            // Apply acceleration
            if (!isCharging) {
                e.velocity.x += goalX * 0.15 * timeScale;
                e.velocity.y += goalY * 0.15 * timeScale;
            }

            const currentSpeed = Math.hypot(e.velocity.x, e.velocity.y);
            let maxSpeed = baseSpeed;
            if (e.enemyType === 'SHOOTER') maxSpeed *= 0.8;
            if (e.enemyType === 'THUNDER_DRUMMER') maxSpeed *= 0.4;
            // [FIX] Removed TANK penalty, TANK should be fast now.

            // [FIX] Bypass Speed Clamp if Charging
            if (!isCharging) {
                if (currentSpeed > maxSpeed) {
                    e.velocity.x = (e.velocity.x / currentSpeed) * maxSpeed;
                    e.velocity.y = (e.velocity.y / currentSpeed) * maxSpeed;
                } else {
                    const friction = Math.pow(0.92, timeScale);
                    e.velocity.x *= friction;
                    e.velocity.y *= friction;
                }
            } else {
                // Charging: Maintain high velocity (No friction)
                // Ensure velocity is refreshed in the state loop or just kept high here
            }
        }

        // 6. Hard Collision Resolution
        // [FIX] Boss Entities Skip All Position Updates Here - Their AI Module controls pos directly.
        const isBossEntity = e.bossType && e.bossType !== 'NONE';
        if (!isBossEntity) {
            if (map) {
                // X Movement
                let nextX = e.pos.x + e.velocity.x * timeScale;
                if (checkCollision(nextX, e.pos.y, e.radius, map, decorations, props)) {
                    // If hitting wall in X, check if we are ALREADY stuck inside
                    if (checkCollision(e.pos.x, e.pos.y, e.radius, map, decorations, props)) {
                        // Stuck! Push towards MAP CENTER to avoid sticking to player
                        const centerX = (MAP_WIDTH * TILE_SIZE) / 2;
                        const centerY = (MAP_HEIGHT * TILE_SIZE) / 2;
                        const escapeAngle = Math.atan2(centerY - e.pos.y, centerX - e.pos.x);

                        e.pos.x += Math.cos(escapeAngle) * 5; // Stronger push
                        e.pos.y += Math.sin(escapeAngle) * 5;
                    }
                    e.velocity.x = 0;
                } else {
                    e.pos.x = nextX;
                }

                // Y Movement
                let nextY = e.pos.y + e.velocity.y * timeScale;
                if (checkCollision(e.pos.x, nextY, e.radius, map, decorations, props)) {
                    // If hitting wall in Y, check if we are ALREADY stuck inside
                    if (checkCollision(e.pos.x, e.pos.y, e.radius, map, decorations, props)) {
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
        }
        // Boss position is updated by its own logic module (e.g., devil-boy/logic.ts)

        // 7. Player Collision (Damage)
        if (dist < player.radius + e.radius) {
            const isInvuln = (player.dashTimer && player.dashTimer > 0) || (player.buffs?.['invuln'] && player.buffs['invuln'] > Date.now());
            let blocked = false;

            // [NEW] ACTIVE PARRY CHECK (Priority over passive block)
            // [NEW] ACTIVE PARRY CHECK (Priority over passive block)
            if (player.parryTimer && player.parryTimer > 0) {
                blocked = true;
                player.parrySuccess = true;
                player.parryCooldown = 12; // Minimal cooldown on success (allows chaining)

                // --- PARRY SUCCESS EFFECTS (CLASS SPECIFIC) ---
                const cls = player.characterClass;
                const kbAngle = Math.atan2(e.pos.y - player.pos.y, e.pos.x - player.pos.x);

                if (cls === 'SAMURAI') {
                    // 1. Samurai: Flash Counter (Ink Slash + Dash Through)
                    addFloatingText("一闪!", player.pos.x, player.pos.y - 60, '#1e293b', 2.0); // Ink color
                    // Dash through enemy
                    player.velocity.x = Math.cos(kbAngle) * 30;
                    player.velocity.y = Math.sin(kbAngle) * 30;
                    player.dashTimer = 10; // Brief invuln/dash state
                    // Ink Slash Projectile
                    projectiles.push({
                        id: Math.random().toString(), type: 'projectile', projectileType: 'INK_SLASH',
                        pos: { ...player.pos }, velocity: { x: 0, y: 0 }, radius: 100, color: '#1e293b',
                        hp: 1, maxHp: 1, damage: stats.currentDamage * 2.0, duration: 15,
                        facing: kbAngle // Pass angle for rendering
                    } as any);
                } else if (cls === 'MAGE') {
                    // 2. Mage: Taiji Deflect (Push + Field)

                    // [THROTTLE] Text limit check (2s cooldown)
                    const now = Date.now();
                    const lastTextTime = (player as any)._lastParryTextTime || 0;
                    if (now - lastTextTime > 2000) {
                        addFloatingText("太极!", player.pos.x, player.pos.y - 60, '#111827', 2.0); // Yin Yang
                        (player as any)._lastParryTextTime = now;
                    }

                    // Taiji Field
                    projectiles.push({
                        id: Math.random().toString(), type: 'projectile', projectileType: 'TAIJI_FIELD',
                        pos: { ...player.pos }, velocity: { x: 0, y: 0 }, radius: 120, color: '#000000',
                        hp: 999, maxHp: 999, damage: stats.currentDamage * 0.5, duration: 60,
                        ownerId: player.id
                    } as any);
                    // Strong push back on attacker
                    e.velocity.x += Math.cos(kbAngle) * 25;
                    e.velocity.y += Math.sin(kbAngle) * 25;
                } else if (cls === 'GUNNER') {
                    // 3. Gunner: Tactical Retreat (Backdash + Grenade)
                    addFloatingText("留客!", player.pos.x, player.pos.y - 60, '#f97316', 2.0);
                    // Backdash
                    player.velocity.x = -Math.cos(kbAngle) * 20;
                    player.velocity.y = -Math.sin(kbAngle) * 20;
                    // Leave Grenade
                    projectiles.push({
                        id: Math.random().toString(), type: 'projectile', projectileType: 'GRENADE',
                        pos: { ...player.pos }, velocity: { x: 0, y: 0 }, radius: 20, color: '#10b981',
                        hp: 1, maxHp: 1, damage: stats.currentDamage * 3.0, duration: 30 // 0.5s timer
                    });
                } else {
                    // Generic Fallback
                    projectiles.push({
                        id: Math.random().toString(), type: 'projectile', projectileType: 'PARRY_SHOCKWAVE',
                        pos: { ...player.pos }, velocity: { x: 0, y: 0 }, radius: 80, color: '#fcd34d',
                        hp: 1, maxHp: 1, damage: stats.currentDamage * 0.8, duration: 12
                    });
                    e.velocity.x += Math.cos(kbAngle) * 15;
                    e.velocity.y += Math.sin(kbAngle) * 15;
                }

                // Common Heavy Feedback
                applyDamageToEnemy(e, stats.currentDamage * 0.5);
                e.hitFlash = 20;
                triggerShake(20, 20);
                audioManager.playChargeReady();
                stats.hitStopTimer = 6;
            }
            // Legacy passive block (fallback)
            else if (!isInvuln) {
                const equipmentBlockChance = player.modifiers?.blockChance || 0;
                const earthBlockChance = getMageFiveElementBlockChance(player);
                const totalBlockChance = Math.min(
                    0.85,
                    equipmentBlockChance + earthBlockChance,
                );
                if (totalBlockChance > 0 && Math.random() < totalBlockChance) {
                    blocked = true;
                    applyDamageToEnemy(e, 20);

                    // Attribute paper/armour-owned blocks to their physical
                    // orbiting body. Earth keeps the active earth token as its
                    // readable source instead of impersonating another upgrade.
                    const voidArmorWeight = player.modifiers?.hasVoidArmor
                        ? Math.min(2, Math.max(1, player.modifiers.voidArmorStacks || 1)) * 0.12
                        : 0;
                    const paperCloneWeight = player.modifiers?.hasPaperClone ? 0.15 : 0;
                    const physicalBlockWeight = voidArmorWeight + paperCloneWeight;
                    if (physicalBlockWeight > 0) {
                        const sourceRoll = Math.random() * physicalBlockWeight;
                        player.mageBlockVfxSource = sourceRoll < voidArmorWeight
                            ? 'void_armor'
                            : 'paper_clone';
                        player.mageBlockVfxTimer = 18;
                    }

                    // THROTTLE TEXT: Only show "Block" once every 500ms
                    const now = Date.now();
                    if (now - (player as any)._lastBlockTextTime > 500 || !(player as any)._lastBlockTextTime) {
                        (player as any)._lastBlockTextTime = now;
                        addFloatingText("格挡!", player.pos.x, player.pos.y - 40, '#bae6fd', 1.0);
                    }
                    triggerShake(5, 5);
                }
            }

            // [CRITICAL FIX] Use GLOBAL_GOD_MODE instead of function parameter
            // This bypasses React closure issues
            if (!isInvuln && !blocked && !GLOBAL_GOD_MODE) {
                // [MODIFIED] Damage Logic with Elite scaling
                let hitDmg = 0.5 * timeScale; // Base continuous drain

                // If Explicit Damage is set (from CampManager), use it scaled down for tick rate
                if (e.damage) {
                    hitDmg = (e.damage / 60) * timeScale;
                }

                if (player.mageS4Casting) {
                    hitDmg *= MAGE_COMBAT_TUNING.ultimate.ritualDamageTakenMultiplier;
                }

                if (e.enemyType === 'THUNDER_DRUMMER') {
                    // Heavy Weight Effect
                    if (Math.random() < 0.1 * timeScale) triggerShake(3, 3);
                    hitDmg *= 1.2;
                }

                // [GOD MODE FIX] Skip damage calculation if infiniteHp is true
                player.hp -= hitDmg;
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
                        player.chaosBarrierGuardTimer = 36;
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
    onBossDefeated?: (pos: { x: number, y: number }) => void,
    props?: Entity[],
    addFloatingText?: any
) => {
    // [NEW] Notify Camp Manager of kill
    if (e.campId && props) {
        CampManager.onEnemyKilled(e, props);
    }

    // MAGE EVO: Soul Harvest logic
    if (player.modifiers?.hasSoulHarvest) {
        const currentSouls = normalizeSoulHarvestCount(player.modifiers.soulCount);
        const collectBodies = player.mageSoulCollectBodies || (player.mageSoulCollectBodies = []);
        const availableSoulSlots = SOUL_HARVEST_MAX_SOULS - currentSouls - collectBodies.length;
        if (availableSoulSlots > 0) {
            const dx = player.pos.x - e.pos.x;
            const dy = player.pos.y - e.pos.y;
            const distance = Math.max(1, Math.hypot(dx, dy));
            const normalX = dx / distance;
            const normalY = dy / distance;
            const idCode = e.id.length > 0 ? e.id.charCodeAt(e.id.length - 1) : currentSouls;
            const curveSide = idCode % 2 === 0 ? 1 : -1;
            collectBodies.push({
                id: `soul-collect-${e.id}-${currentSouls}`,
                pos: { ...e.pos },
                // Begin with a small sideways release before code-owned homing
                // acceleration bends the knot back toward the player.
                velocity: {
                    x: -normalY * 2.6 * curveSide - normalX * 0.45,
                    y: normalX * 2.6 * curveSide - normalY * 0.45,
                },
                age: 0,
                duration: 48,
            });
        }
        player.modifiers.soulCount = currentSouls;
        player.modifiers.soulKnotCount = getSoulHarvestKnotCount(currentSouls);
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

    // [ROGUE] Track Score
    if (e.enemyType?.startsWith('BOSS')) {
        scoreManager.addKill('boss');
    } else if (e.isElite) {
        scoreManager.addKill('elite');
    } else {
        scoreManager.addKill('normal');
    }

    spawnDeathParticles(e.pos, e.color, e.radius, e.enemyType?.startsWith('BOSS'));
    enemies.splice(index, 1);
};
