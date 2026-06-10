/**
 * Core Physics - 纯逻辑物理系统 (V2.0)
 * 
 * 从 systems/physicsSystem.ts 解耦而来，去除了:
 * 1. React.MutableRefObject 依赖 (keysRef, mouseRef, cameraRef)
 * 2. audioManager 直接调用 → 改为通过 EventQueue 发出 PLAY_SOUND 事件
 * 3. globalThis.decorationHash → 改为参数传递 spatialHash
 * 4. ripples 直接 push → 改为通过 EventQueue 发出 SPAWN_PARTICLE 事件
 * 
 * 原始文件保留作为兼容层 (Adapter)，不删除。
 */

import { TILE_SIZE, MAP_WIDTH, MAP_HEIGHT } from '../../constants';
import { Entity, TileType, MapType, Vector2 } from '../../types';
import { resolveDragonPlatformCollision } from '../../systems/dragonCollision';
import { FLYING_MODE_CONFIG, isFlyingModeEffective } from '../features/player/PlayerModes';
import { SpatialHash } from '../../systems/spatialHash';
import { EventQueue } from './EventQueue';

// =====================================================================
// 纯数据输入接口 (替代 React Ref)
// =====================================================================

/** 物理系统需要的输入状态 (每帧从UI层提取) */
export interface PhysicsInput {
  /** 当前按下的键集合 (从 keysRef.current 提取) */
  keysDown: Set<string>;
  /** 鼠标屏幕坐标 (从 mouseRef.current 提取) */
  mouseScreenPos: Vector2;
  /** 摄像机世界偏移 (从 cameraRef.current 提取) */
  cameraPos: Vector2;
  /** 当前缩放倍率 */
  zoom: number;
}

/** 物理系统需要的世界上下文 (每帧传入) */
export interface PhysicsContext {
  /** 地图瓦片二维数组 */
  map: TileType[][];
  /** 当前地图类型 */
  currentMapType: MapType;
  /** 装饰物碰撞体 (树木等) */
  decorations: Entity[];
  /** 水坑区域列表 */
  puddles: { x: number; y: number; w: number; h: number }[];
  /** 当前帧时间 (用于间隔计算) */
  time: number;
  /** 时间缩放 */
  timeScale: number;
  /** 活跃投射物列表 (用于暴风雪减速判定) */
  projectiles: Entity[];
  /** 玩家基础属性 */
  stats: { speed: number };
  /** 是否为故事模式 */
  isStoryMode: boolean;
  /** 空间哈希 (替代 globalThis.decorationHash) */
  spatialHash: SpatialHash | null;
  /** 故事模式地图可行走判定函数 */
  canWalkFn?: (x: number, y: number) => boolean;
}

// =====================================================================
// 核心物理更新函数 (Pure Logic)
// =====================================================================

/**
 * 更新玩家物理运动 (纯逻辑版)
 * 
 * 与原 physicsSystem.updatePlayerMovement 功能完全一致，但:
 * - 不依赖 React Ref
 * - 不直接播放音效 (通过 eventQueue)
 * - 不直接生成涟漪粒子 (通过 eventQueue)
 * - spatialHash 通过参数传入 (不从 globalThis 读取)
 */
export function updatePlayerMovementPure(
  player: Entity,
  input: PhysicsInput,
  ctx: PhysicsContext,
  eventQueue: EventQueue
): void {
  const { keysDown, mouseScreenPos, cameraPos, zoom } = input;
  const { map, currentMapType, timeScale, projectiles, stats, isStoryMode, spatialHash, decorations, puddles, time, canWalkFn } = ctx;

  // ===================== 1. Dash Logic =====================
  if (player.dashTimer && player.dashTimer > 0) {
    player.dashTimer -= timeScale;
    player.velocity = { ...player.dashDir! };
  } else if (!player.chargeTimer || player.chargeTimer <= 0) {

    if (player.onBoat) {
      // --- ARCADE BOAT PHYSICS (Directional Steering) ---
      let inputX = 0;
      let inputY = 0;
      if (keysDown.has('KeyW') || keysDown.has('ArrowUp')) inputY -= 1;
      if (keysDown.has('KeyS') || keysDown.has('ArrowDown')) inputY += 1;
      if (keysDown.has('KeyA') || keysDown.has('ArrowLeft')) inputX -= 1;
      if (keysDown.has('KeyD') || keysDown.has('ArrowRight')) inputX += 1;

      if (player.rotation === undefined) player.rotation = 0;

      const hasInput = inputX !== 0 || inputY !== 0;
      const acceleration = 0.25;
      const turnSpeed = 0.08;
      const maxBoatSpeed = 6.0;

      if (hasInput) {
        const targetAngle = Math.atan2(inputY, inputX);
        let diff = targetAngle - player.rotation;
        while (diff < -Math.PI) diff += Math.PI * 2;
        while (diff > Math.PI) diff -= Math.PI * 2;

        if (Math.abs(diff) < turnSpeed * timeScale) {
          player.rotation = targetAngle;
        } else {
          player.rotation += Math.sign(diff) * turnSpeed * timeScale;
        }

        player.velocity.x += Math.cos(player.rotation) * acceleration * timeScale;
        player.velocity.y += Math.sin(player.rotation) * acceleration * timeScale;
      }

      // --- HYDRODYNAMICS (STABILITY) ---
      const currentSpeed = Math.sqrt(player.velocity.x ** 2 + player.velocity.y ** 2);
      if (currentSpeed > 0.001) {
        const moveAngle = Math.atan2(player.velocity.y, player.velocity.x);
        const angleToBoat = moveAngle - player.rotation;
        const forwardSpeed = currentSpeed * Math.cos(angleToBoat);
        const sideSpeed = currentSpeed * Math.sin(angleToBoat);
        const forwardDrag = 0.96;
        const sideDrag = 0.6;

        const newForwardSpeed = forwardSpeed * Math.pow(forwardDrag, timeScale);
        const newSideSpeed = sideSpeed * Math.pow(sideDrag, timeScale);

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
      if (keysDown.has('KeyW') || keysDown.has('ArrowUp')) dy -= 1;
      if (keysDown.has('KeyS') || keysDown.has('ArrowDown')) dy += 1;
      if (keysDown.has('KeyA') || keysDown.has('ArrowLeft')) dx -= 1;
      if (keysDown.has('KeyD') || keysDown.has('ArrowRight')) dx += 1;

      const pTileX = Math.floor(player.pos.x / TILE_SIZE);
      const pTileY = Math.floor(player.pos.y / TILE_SIZE);
      const tile = map[pTileY]?.[pTileX];
      const isIce = tile === TileType.ICE;

      if (dx !== 0 || dy !== 0) {
        let speed = stats.speed * (player.modifiers?.speedMult || 1);

        // [FLYING MODE] 3x Speed Multiplier
        if (player.flyingMode && isFlyingModeEffective(currentMapType)) {
          speed *= FLYING_MODE_CONFIG.speedMultiplier;
        }
        const accel = isIce ? 0.15 : 1.0;

        // Blizzard Slow
        const inBlizzard = projectiles.some(p => p.projectileType === 'BLIZZARD' && Math.hypot(p.pos.x - player.pos.x, p.pos.y - player.pos.y) < p.radius);
        if (inBlizzard) speed *= 0.5;

        const length = Math.sqrt(dx * dx + dy * dy);
        const inputDir = { x: (dx / length), y: (dy / length) };

        if (isIce) {
          player.velocity.x += inputDir.x * accel * speed * timeScale;
          player.velocity.y += inputDir.y * accel * speed * timeScale;
          const currentSpeed = Math.hypot(player.velocity.x, player.velocity.y);
          if (currentSpeed > speed * 1.5) {
            player.velocity.x = (player.velocity.x / currentSpeed) * (speed * 1.5);
            player.velocity.y = (player.velocity.y / currentSpeed) * (speed * 1.5);
          }
        } else {
          player.velocity = { x: inputDir.x * speed, y: inputDir.y * speed };
        }

        // ===== Footsteps (音效通过事件总线) =====
        const inWater = tile === TileType.WATER;
        if (!inWater && !isIce) {
          const moveDist = Math.sqrt((player.velocity.x * timeScale) ** 2 + (player.velocity.y * timeScale) ** 2);
          player.footstepTimer = (player.footstepTimer || 0) + moveDist;
          if (player.footstepTimer >= 48) {
            // ⚡ 通过事件总线发出音效，不直接调用 audioManager
            eventQueue.emitSound('playGrassWalk');
            player.footstepTimer = 0;
          }
        } else {
          player.footstepTimer = 0;
        }
      } else {
        // No Input - Friction
        if (isIce) {
          const friction = 0.98;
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

  // ===================== 3. Apply Velocity & Collision =====================
  if (player.velocity.x !== 0 || player.velocity.y !== 0) {
    let nextX = player.pos.x + player.velocity.x * timeScale;
    let nextY = player.pos.y + player.velocity.y * timeScale;
    const tileX = Math.floor(nextX / TILE_SIZE);
    const tileY = Math.floor(nextY / TILE_SIZE);
    let collides = false;

    // Edge check
    if (!player.onBoat && currentMapType !== MapType.TRAINING_GRID) {
      if (tileX < 0 || tileX >= MAP_WIDTH || tileY < 0 || tileY >= MAP_HEIGHT) collides = true;
    }

    if (!collides) {
      if (isStoryMode) {
        // Story Mode: 使用像素遮罩碰撞
        if (canWalkFn && !canWalkFn(nextX, nextY)) {
          collides = true;
        }
      } else {
        // Rogue Mode: 瓦片碰撞
        if ((player.flyingMode && isFlyingModeEffective(currentMapType)) || currentMapType === MapType.TRAINING_GRID) {
          // No collision - fly / infinite grid
        } else {
          const tile = map[tileY]?.[tileX];
          if (tile !== undefined) {
            if (player.onBoat) {
              const isWater = tile === TileType.WATER || tile === TileType.ICE;
              if (!isWater) collides = true;
            } else {
              if (currentMapType === MapType.ICE_WORLD) {
                if (tile === TileType.MOUNTAIN || tile === TileType.WATER) collides = true;
              } else {
                if (tile === TileType.WATER || tile === TileType.MOUNTAIN) collides = true;
              }
            }
          }
        }
      }
    }

    // Decoration/Prop collision - 通过参数传入 spatialHash (不从 globalThis 读取)
    if (!collides && !player.onBoat && !isStoryMode && !(player.flyingMode && isFlyingModeEffective(currentMapType))) {
      const playerRad = player.radius * 0.8;
      const minDistBase = playerRad;

      if (spatialHash) {
        // ⚡ 不再从 globalThis 读取
        const candidates = spatialHash.query({ x: nextX, y: nextY }, 60);
        for (const t of candidates) {
          const ddx = nextX - t.pos.x;
          const ddy = nextY - t.pos.y;
          const dist = Math.sqrt(ddx * ddx + ddy * ddy);
          const minDist = minDistBase + t.radius;
          if (dist < minDist && dist > 0.001) {
            const overlap = minDist - dist;
            nextX += (ddx / dist) * (overlap + 1);
            nextY += (ddy / dist) * (overlap + 1);
          }
        }
      } else {
        // Fallback to linear for safety
        for (let i = 0; i < decorations.length; i++) {
          const t = decorations[i];
          const ddx = nextX - t.pos.x;
          const ddy = nextY - t.pos.y;
          const dist = Math.sqrt(ddx * ddx + ddy * ddy);
          const minDist = minDistBase + t.radius;
          if (dist < minDist && dist > 0.001) {
            const overlap = minDist - dist;
            nextX += (ddx / dist) * (overlap + 1);
            nextY += (ddy / dist) * (overlap + 1);
          }
        }
      }
    }

    // Dragon Platform collision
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
      player.velocity = { x: 0, y: 0 };
    }
  }

  // ===================== 4. Facing =====================
  if (!player.attackAnim || player.attackAnim <= 0) {
    // ⚡ 直接使用鼠标屏幕坐标 + 摄像机偏移计算，不依赖 React Ref
    const worldMouseX = (mouseScreenPos.x / zoom) + cameraPos.x;
    if (worldMouseX < player.pos.x) player.facing = -1;
    else player.facing = 1;
  }

  // ===================== 5. Environmental Effects (Ripples) =====================
  const pTileX2 = Math.floor(player.pos.x / TILE_SIZE);
  const pTileY2 = Math.floor(player.pos.y / TILE_SIZE);
  const inWater = map[pTileY2]?.[pTileX2] === TileType.WATER;
  const inPuddle = !inWater && puddles.some(p => player.pos.x > p.x && player.pos.x < p.x + p.w && player.pos.y > p.y && player.pos.y < p.y + p.h);

  if ((inWater || inPuddle || player.onBoat) && (Math.abs(player.velocity.x) > 0.1 || Math.abs(player.velocity.y) > 0.1) && Math.floor(time) % 5 === 0) {
    const rSize = player.onBoat ? 20 : 10;
    // ⚡ 通过事件总线发出涟漪粒子，不直接 push 到 ripples 数组
    eventQueue.emitParticle(
      'WATER_RIPPLE',
      player.pos.x,
      player.pos.y + 10,
      1,
      'rgba(255,255,255,0.3)',
      rSize, // speed 字段复用为 maxR
      30     // size 字段复用为 life
    );
  }
}
