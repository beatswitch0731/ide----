
/**
 * ⚠️ LEGACY COMPATIBILITY LAYER - V2.0 过渡期保留
 * 
 * 此文件的纯逻辑版本已迁移至 src/core/physics.ts
 * 兼容适配器在 src/core/physicsAdapter.ts
 * 
 * 当前文件保留用于 GameCanvas.tsx / RogueCanvas.tsx / StoryCanvas.tsx / StoryMode.tsx 
 * 的4个调用点正常运行。
 * 
 * 步骤五完成后将切换到适配器调用，届时此文件将被移除。
 * @deprecated 使用 src/core/physics.ts 的 updatePlayerMovementPure 代替
 */
import React from 'react';
import { TILE_SIZE, MAP_WIDTH, MAP_HEIGHT } from '../constants';
import { Entity, TileType, MapType, Vector2 } from '../types';
import { canWalk } from '../src/features/story/StoryMapSystem';
import { resolveDragonPlatformCollision } from './dragonCollision';
import { FLYING_MODE_CONFIG, isFlyingModeEffective } from '../src/features/player/PlayerModes';
import { SpatialHash } from './spatialHash';


export const updatePlayerMovement = (
    player: Entity,
    keysRef: React.MutableRefObject<Set<string>>,
    mouseRef: React.MutableRefObject<Vector2>,
    cameraRef: React.MutableRefObject<Vector2>,
    map: TileType[][],
    currentMapType: MapType,
    decorations: Entity[], // trees
    boat: Entity | null, // Legacy param kept for signature compatibility but ignored
    puddles: { x: number, y: number, w: number, h: number }[],
    ripples: any[],
    timeRef: number,
    timeScale: number,
    projectiles: Entity[],
    audioManager: any,
    stats: any,
    isStoryMode: boolean = false, // Added parameter
    zoom: number = 1.0 // Added zoom parameter
) => {
    // 1. Dash Logic
    if (player.dashTimer && player.dashTimer > 0) {
        player.dashTimer -= timeScale;
        player.velocity = { ...player.dashDir! };
        // Dash particle logic handled in combat/render usually, but velocity is set here
    } else if (!player.chargeTimer || player.chargeTimer <= 0) {

        if (player.onBoat) {
            // --- ARCADE BOAT PHYSICS (Directional Steering) ---
            // Input determines TARGET direction. Boat rotates towards it.
            // No reversing logic for simplicity and stability - boat always moves forward towards input.

            let inputX = 0;
            let inputY = 0;
            if (keysRef.current.has('KeyW') || keysRef.current.has('ArrowUp')) inputY -= 1;
            if (keysRef.current.has('KeyS') || keysRef.current.has('ArrowDown')) inputY += 1;
            if (keysRef.current.has('KeyA') || keysRef.current.has('ArrowLeft')) inputX -= 1;
            if (keysRef.current.has('KeyD') || keysRef.current.has('ArrowRight')) inputX += 1;

            // Initialize rotation if missing
            if (player.rotation === undefined) player.rotation = 0;

            const hasInput = inputX !== 0 || inputY !== 0;
            const acceleration = 0.25; // Good acceleration
            const turnSpeed = 0.08; // How fast the boat turns to face input
            const maxBoatSpeed = 6.0;

            if (hasInput) {
                // Calculate target angle based on input vector
                const targetAngle = Math.atan2(inputY, inputX);

                // Smoothly rotate player.rotation towards targetAngle
                // Shortest angle difference logic
                let diff = targetAngle - player.rotation;
                while (diff < -Math.PI) diff += Math.PI * 2;
                while (diff > Math.PI) diff -= Math.PI * 2;

                // Apply rotation
                if (Math.abs(diff) < turnSpeed * timeScale) {
                    player.rotation = targetAngle;
                } else {
                    player.rotation += Math.sign(diff) * turnSpeed * timeScale;
                }

                // Apply Thrust in the direction the BOAT IS FACING (not input direction directly, gives weight)
                player.velocity.x += Math.cos(player.rotation) * acceleration * timeScale;
                player.velocity.y += Math.sin(player.rotation) * acceleration * timeScale;
            }

            // --- HYDRODYNAMICS (STABILITY) ---
            const currentSpeed = Math.sqrt(player.velocity.x ** 2 + player.velocity.y ** 2);

            if (currentSpeed > 0.001) {
                // Decompose velocity into Forward and Lateral components
                const moveAngle = Math.atan2(player.velocity.y, player.velocity.x);
                const angleToBoat = moveAngle - player.rotation;

                const forwardSpeed = currentSpeed * Math.cos(angleToBoat);
                const sideSpeed = currentSpeed * Math.sin(angleToBoat); // Drift

                // Drag Factors
                // Forward: Low drag (glides)
                // Lateral: EXTREME drag (prevents drifting/wobbling, keeps boat on rails)
                const forwardDrag = 0.96;
                const sideDrag = 0.6; // Kills sideways drift very fast

                const newForwardSpeed = forwardSpeed * Math.pow(forwardDrag, timeScale);
                const newSideSpeed = sideSpeed * Math.pow(sideDrag, timeScale);

                // Reconstruct Velocity relative to boat facing
                const forwardDir = { x: Math.cos(player.rotation), y: Math.sin(player.rotation) };
                const rightDir = { x: Math.cos(player.rotation + Math.PI / 2), y: Math.sin(player.rotation + Math.PI / 2) };

                player.velocity.x = forwardDir.x * newForwardSpeed + rightDir.x * newSideSpeed;
                player.velocity.y = forwardDir.y * newForwardSpeed + rightDir.y * newSideSpeed;
            } else {
                player.velocity.x = 0;
                player.velocity.y = 0;
            }

            // Speed Cap
            const finalSpeed = Math.hypot(player.velocity.x, player.velocity.y);
            if (finalSpeed > maxBoatSpeed) {
                player.velocity.x = (player.velocity.x / finalSpeed) * maxBoatSpeed;
                player.velocity.y = (player.velocity.y / finalSpeed) * maxBoatSpeed;
            }

        } else {
            // --- LAND PHYSICS (Standard Directional Movement) ---
            let dx = 0; let dy = 0;
            if (keysRef.current.has('KeyW') || keysRef.current.has('ArrowUp')) dy -= 1;
            if (keysRef.current.has('KeyS') || keysRef.current.has('ArrowDown')) dy += 1;
            if (keysRef.current.has('KeyA') || keysRef.current.has('ArrowLeft')) dx -= 1;
            if (keysRef.current.has('KeyD') || keysRef.current.has('ArrowRight')) dx += 1;

            const pTileX = Math.floor(player.pos.x / TILE_SIZE);
            const pTileY = Math.floor(player.pos.y / TILE_SIZE);
            const tile = map[pTileY]?.[pTileX];

            // ICE PHYSICS: Sliding
            const isIce = tile === TileType.ICE;

            if (dx !== 0 || dy !== 0) {
                let speed = stats.speed * (player.modifiers?.speedMult || 1);

                // [FLYING MODE] 3x Speed Multiplier
                if (player.flyingMode && isFlyingModeEffective(currentMapType)) {
                    speed *= FLYING_MODE_CONFIG.speedMultiplier;
                }
                // Reduce control authority on ice (harder to turn/stop instantly)
                const acceleration = isIce ? 0.15 : 1.0;

                // Blizzard Slow
                const inBlizzard = projectiles.some(p => p.projectileType === 'BLIZZARD' && Math.hypot(p.pos.x - player.pos.x, p.pos.y - player.pos.y) < p.radius);
                if (inBlizzard) speed *= 0.5;

                const length = Math.sqrt(dx * dx + dy * dy);
                const inputDir = { x: (dx / length), y: (dy / length) };

                // Apply input as acceleration rather than setting velocity directly if on ice
                if (isIce) {
                    player.velocity.x += inputDir.x * acceleration * speed * timeScale;
                    player.velocity.y += inputDir.y * acceleration * speed * timeScale;

                    // Cap speed
                    const currentSpeed = Math.hypot(player.velocity.x, player.velocity.y);
                    if (currentSpeed > speed * 1.5) { // Allow slight overspeed on ice
                        player.velocity.x = (player.velocity.x / currentSpeed) * (speed * 1.5);
                        player.velocity.y = (player.velocity.y / currentSpeed) * (speed * 1.5);
                    }
                } else {
                    // Snappy movement on normal ground
                    player.velocity = { x: inputDir.x * speed, y: inputDir.y * speed };
                }

                // Footsteps
                const inWater = tile === TileType.WATER;
                if (!inWater && !isIce) { // No footsteps on ice? or sliding sound?
                    const moveDist = Math.sqrt((player.velocity.x * timeScale) ** 2 + (player.velocity.y * timeScale) ** 2);
                    player.footstepTimer = (player.footstepTimer || 0) + moveDist;
                    if (player.footstepTimer >= 48) {
                        audioManager.playGrassWalk();
                        player.footstepTimer = 0;
                    }
                } else {
                    player.footstepTimer = 0;
                }
            } else {
                // No Input - Friction
                if (isIce) {
                    const friction = 0.98; // Very slippery
                    player.velocity.x *= Math.pow(friction, timeScale);
                    player.velocity.y *= Math.pow(friction, timeScale);
                    if (Math.hypot(player.velocity.x, player.velocity.y) < 0.1) {
                        player.velocity = { x: 0, y: 0 };
                    }
                } else {
                    player.velocity = { x: 0, y: 0 };
                }
                player.footstepTimer = 0;
            }
        }
    }

    // 3. Apply Velocity & Collision
    if (player.velocity.x !== 0 || player.velocity.y !== 0) {
        let nextX = player.pos.x + player.velocity.x * timeScale;
        let nextY = player.pos.y + player.velocity.y * timeScale;
        const tileX = Math.floor(nextX / TILE_SIZE);
        const tileY = Math.floor(nextY / TILE_SIZE);

        let collides = false;

        // Edge check allowed if on boat (to trigger map transition)
        // If NOT on boat, strictly bound to map
        // [FIX] Training Grid has no bounds
        if (!player.onBoat && currentMapType !== MapType.TRAINING_GRID) {
            if (tileX < 0 || tileX >= MAP_WIDTH || tileY < 0 || tileY >= MAP_HEIGHT) collides = true;
        }

        if (!collides) {
            // --- STORY MODE MASK COLLISION ---
            if (isStoryMode) {
                // If in Story Mode, we use the pixel mask instead of tiles
                // We check the player's potential new position
                if (!canWalk(nextX, nextY)) {
                    collides = true;
                }
            } else {
                // --- ROGUE MODE TILE COLLISION ---
                // [FLYING MODE] Bypass terrain collision on combat maps
                // [TRAINING GRID] Infinite movement
                if ((player.flyingMode && isFlyingModeEffective(currentMapType)) || currentMapType === MapType.TRAINING_GRID) {
                    // No collision checks - fly over everything / infinite grid
                } else {
                    const tile = map[tileY]?.[tileX];

                    if (tile !== undefined) {
                        if (player.onBoat) {
                            // Boat logic: Can collide with Land
                            // Allowed: Water, Ice (Deep Water)
                            const isWater = tile === TileType.WATER || tile === TileType.ICE;
                            if (!isWater) collides = true;
                        } else {
                            // Land Logic
                            if (currentMapType === MapType.ICE_WORLD) {
                                // In Ice World, MOUNTAIN and WATER are blocking. 
                                // ICE is walkable (slippery). SNOW is walkable.
                                if (tile === TileType.MOUNTAIN || tile === TileType.WATER) collides = true;
                            } else {
                                // Grassland
                                if (tile === TileType.WATER || tile === TileType.MOUNTAIN) collides = true;
                            }
                        }
                    }
                }
            }
        }

        // Decoration/Prop collision (Trees, etc.) - 使用空间哈希优化查询
        // [FLYING MODE] Skip decoration collision on combat maps
        if (!collides && !player.onBoat && !isStoryMode && !(player.flyingMode && isFlyingModeEffective(currentMapType))) {
            const playerRad = player.radius * 0.8;
            const minDistBase = playerRad;

            // [PERF] Use SpatialHash for constant time lookup
            // Assumption: Level creates a SpatialHash for decorations once or per frame
            const spatialHash = (globalThis as any).decorationHash as SpatialHash;

            if (spatialHash) {
                const candidates = spatialHash.query({ x: nextX, y: nextY }, 60); // 60px radius sufficient for trees
                for (const t of candidates) {
                    const dx = nextX - t.pos.x;
                    const dy = nextY - t.pos.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    const minDist = minDistBase + t.radius;

                    if (dist < minDist && dist > 0.001) {
                        const overlap = minDist - dist;
                        nextX += (dx / dist) * (overlap + 1);
                        nextY += (dy / dist) * (overlap + 1);
                    }
                }
            } else {
                // Fallback to linear for safety if hash not ready
                for (let i = 0; i < decorations.length; i++) {
                    const t = decorations[i];
                    const dx = nextX - t.pos.x;
                    const dy = nextY - t.pos.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    const minDist = minDistBase + t.radius;
                    if (dist < minDist && dist > 0.001) {
                        const overlap = minDist - dist;
                        nextX += (dx / dist) * (overlap + 1);
                        nextY += (dy / dist) * (overlap + 1);
                    }
                }
            }
        }

        // --- DRAGON PLATFORM SPECIFIC COLLISION (天龙台碰撞) ---
        if (!collides && currentMapType === MapType.DRAGON_PLATFORM && !player.onBoat) {
            const playerRad = player.radius * 0.8;
            const resolved = resolveDragonPlatformCollision(nextX, nextY, playerRad);
            nextX = resolved.x;
            nextY = resolved.y;
        }

        if (!collides) {
            player.pos.x = nextX;
            player.pos.y = nextY;
        } else {
            // 只有在地形碰撞(墙/水)时才完全停止速度
            player.velocity = { x: 0, y: 0 };
        }
    }

    // 4. Facing (Only for character rendering, Boat uses player.rotation)
    // GUARD: Do NOT update facing during attack animation (facing was already set by combat system)
    if (!player.attackAnim || player.attackAnim <= 0) {
        const worldMouseX = (mouseRef.current.x / zoom) + cameraRef.current.x;
        if (worldMouseX < player.pos.x) player.facing = -1;
        else player.facing = 1;
    }

    // 5. Environmental Effects (Ripples)
    const pTileX = Math.floor(player.pos.x / TILE_SIZE);
    const pTileY = Math.floor(player.pos.y / TILE_SIZE);
    const inWater = map[pTileY]?.[pTileX] === TileType.WATER;
    const inPuddle = !inWater && puddles.some(p => player.pos.x > p.x && player.pos.x < p.x + p.w && player.pos.y > p.y && player.pos.y < p.y + p.h);

    // Boat wake or footsteps
    if ((inWater || inPuddle || player.onBoat) && (Math.abs(player.velocity.x) > 0.1 || Math.abs(player.velocity.y) > 0.1) && Math.floor(timeRef) % 5 === 0) {
        const rSize = player.onBoat ? 20 : 10;
        ripples.push({ x: player.pos.x, y: player.pos.y + 10, r: 0, maxR: rSize, life: 30 });
    }
};
