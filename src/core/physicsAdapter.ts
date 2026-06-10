/**
 * Physics Adapter - 物理系统兼容适配层
 * 
 * 这个文件桥接旧的 React Ref 调用接口和新的纯逻辑物理系统。
 * 
 * 旧调用方式 (GameCanvas.tsx / RogueCanvas.tsx / StoryCanvas.tsx):
 *   PhysicsSystem.updatePlayerMovement(player, keysRef, mouseRef, cameraRef, ...)
 * 
 * 新调用方式 (内部):
 *   updatePlayerMovementPure(player, physicsInput, physicsCtx, eventQueue)
 * 
 * 适配器做的事情:
 * 1. 从 React Ref 中提取 .current 值 → 构建 PhysicsInput
 * 2. 组装 PhysicsContext 参数
 * 3. 创建临时 EventQueue 或使用传入的 EventQueue
 * 4. 调用纯逻辑函数
 * 5. 消费产生的事件 → 直接调用 audioManager (过渡期)
 * 
 * ⚠️ 过渡期策略:
 * - 外部代码 (GameCanvas 等) 调用签名保持不变
 * - 内部逻辑已完全切换为纯逻辑版本
 * - 音效事件在适配器中被消费 (不走旧的直接调用路径)
 * - 当 GameWorld 完全集成后，这个适配器将被移除
 */

import React from 'react';
import { Entity, TileType, MapType, Vector2 } from '../../types';
import { canWalk } from '../features/story/StoryMapSystem';
import { SpatialHash } from '../../systems/spatialHash';
import { EventQueue } from './EventQueue';
import { updatePlayerMovementPure, PhysicsInput, PhysicsContext } from './physics';

/**
 * 适配后的 updatePlayerMovement
 * 签名与原 physicsSystem.ts 完全相同
 */
export const updatePlayerMovementAdapted = (
  player: Entity,
  keysRef: React.MutableRefObject<Set<string>>,
  mouseRef: React.MutableRefObject<Vector2>,
  cameraRef: React.MutableRefObject<Vector2>,
  map: TileType[][],
  currentMapType: MapType,
  decorations: Entity[],
  boat: Entity | null,  // Legacy param, ignored
  puddles: { x: number; y: number; w: number; h: number }[],
  ripples: any[],
  timeRef: number,
  timeScale: number,
  projectiles: Entity[],
  audioManager: any,
  stats: any,
  isStoryMode: boolean = false,
  zoom: number = 1.0
): void => {
  // --- 1. 从 React Ref 中提取纯数据 ---
  const physicsInput: PhysicsInput = {
    keysDown: keysRef.current,
    mouseScreenPos: mouseRef.current,
    cameraPos: cameraRef.current,
    zoom,
  };

  // --- 2. 从 globalThis 获取空间哈希 (过渡期) ---
  const spatialHash = (globalThis as any).decorationHash as SpatialHash | null;

  // --- 3. 组装物理上下文 ---
  const physicsCtx: PhysicsContext = {
    map,
    currentMapType,
    decorations,
    puddles,
    time: timeRef,
    timeScale,
    projectiles,
    stats: { speed: stats.speed },
    isStoryMode,
    spatialHash,
    canWalkFn: isStoryMode ? canWalk : undefined,
  };

  // --- 4. 创建临时事件队列并执行纯逻辑 ---
  const tempEventQueue = new EventQueue();
  updatePlayerMovementPure(player, physicsInput, physicsCtx, tempEventQueue);

  // --- 5. 消费事件 → 转发到旧系统 (过渡期桥接) ---
  const events = tempEventQueue.drain();
  for (const event of events) {
    switch (event.type) {
      case 'PLAY_SOUND':
        // 转发音效到 audioManager
        if (audioManager && typeof audioManager[event.soundName] === 'function') {
          audioManager[event.soundName](...(event.args || []));
        }
        break;

      case 'SPAWN_PARTICLE':
        // 水面涟漪: 转发到 ripples 数组 (保持旧行为)
        if (event.particleType === 'WATER_RIPPLE') {
          ripples.push({
            x: event.x,
            y: event.y,
            r: 0,
            maxR: event.speed || 10,  // speed 字段复用为 maxR
            life: event.size || 30,   // size 字段复用为 life
          });
        }
        break;

      // 其他事件类型在物理系统中不会产生，忽略即可
    }
  }
};
