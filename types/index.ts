/**
 * Types Index - 类型系统统一导出
 * 
 * 统一的类型系统入口。
 * 
 * 主要类型从根目录 types.ts 导入：
 *   import { Entity, GameState } from './types';
 * 
 * 扩展类型（新架构专用）可从此目录额外导入：
 *   import { BossConfig, NPCConfig } from './types/entities';
 * 
 * 此文件仅重导出本目录的扩展类型，避免与 types.ts 冲突。
 */

// 扩展类型 (新架构专用，不与 types.ts 冲突)
export * from './entities';
export * from './skills';
