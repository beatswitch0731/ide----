/**
 * Core Module - 核心模块统一导出
 * 
 * 所有核心子模块的公共入口
 * 外部代码通过 import { ... } from '@/core' 或 '../../src/core' 引用
 */

// 核心类型 (IEntity, IRenderer, GameStateSnapshot, PureEntity)
export * from './types';

// 事件系统 (GameEvent, SoundEvent, SoundName, 等)
export * from './events';

// 事件队列 (EventQueue)
export { EventQueue } from './EventQueue';

// 命令系统 (EngineCommand, InputSnapshot, CommandQueue)
export * from './commands';

// 纯逻辑物理系统 (updatePlayerMovementPure, PhysicsInput, PhysicsContext)
export { updatePlayerMovementPure } from './physics';
export type { PhysicsInput, PhysicsContext } from './physics';

// 物理系统兼容适配器 (过渡期使用)
export { updatePlayerMovementAdapted } from './physicsAdapter';

// 战斗系统事件桥接 (Proxy注入模式)
export {
  createAudioProxy,
  createFloatingTextProxy,
  createShakeProxy,
  bridgeCombatContext,
  consumeEvents
} from './CombatEventBridge';

// Tick 调度器 (替代 setTimeout/setInterval)
export { TickScheduler } from './TickScheduler';

// 游戏世界 (GameWorld)
export { GameWorld } from './GameWorld';
