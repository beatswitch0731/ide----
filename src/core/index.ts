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

// 游戏世界 (GameWorld)
export { GameWorld } from './GameWorld';
