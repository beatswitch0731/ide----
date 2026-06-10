/**
 * Commands - 引擎命令管道类型定义
 * 
 * "调控台" (DebugPanel / useSandboxControls) 不再直接修改 React Ref 或
 * 调用游戏系统函数, 而是通过发送标准命令 (EngineCommand) 到引擎核心。
 * 
 * 数据流: UI层 → CommandQueue → GameWorld.executeCommand() → 状态变更
 * 
 * 这使得:
 * 1. 调控台可以和游戏逻辑完全解耦
 * 2. 所有命令可以录制回放 (Replay)
 * 3. 远程调试成为可能
 */

import { Vector2 } from '../../types';
import {
  WeatherType, MapType, CharacterClass, BossType, GameMode
} from '../../types';

// =====================================================================
// 玩家输入快照 (Input Snapshot)
// 替代 keysRef + mouseRef
// =====================================================================

/** 每帧传入 GameWorld 的输入状态 */
export interface InputSnapshot {
  /** 当前按下的键集合 (与原 Set<string> keysRef 一致) */
  keysDown: Set<string>;
  /** 鼠标世界坐标 (已经过 Camera 反变换) */
  mouseWorldPos: Vector2;
  /** 鼠标是否按下 */
  mouseDown: boolean;
  /** 鼠标右键是否按下 */
  mouseRightDown: boolean;
}

// =====================================================================
// 引擎命令类型 (Engine Commands)
// =====================================================================

/** 天气变更命令 (原 useSandboxControls.changeWeather) */
export interface WeatherCommand {
  type: 'SET_WEATHER';
  weather: WeatherType;
}

/** 地图切换命令 (原 useSandboxControls.changeMap) */
export interface MapCommand {
  type: 'SET_MAP';
  mapType: MapType;
}

/** 玩家职业切换命令 */
export interface ClassCommand {
  type: 'SET_CLASS';
  characterClass: CharacterClass;
}

/** 生成敌人命令 (原 debugPanel 中的 "Spawn 10" 按钮) */
export interface SpawnEnemyCommand {
  type: 'SPAWN_ENEMY';
  enemyType: string;
  count: number;
  position?: Vector2;
}

/** 击杀所有敌人命令 (原 debugPanel 中的 "Kill All" 按钮) */
export interface KillAllEnemiesCommand {
  type: 'KILL_ALL_ENEMIES';
}

/** 触发 Boss 战斗命令 */
export interface TriggerBossCommand {
  type: 'TRIGGER_BOSS';
  bossType: BossType;
}

/** 玩家属性修改命令 (原 debugPanel 中的数值微调) */
export interface ModifyPlayerCommand {
  type: 'MODIFY_PLAYER';
  /** 键值对: hp, maxHp, speed, damage 等 */
  overrides: Record<string, number | boolean | string>;
}

/** 时间流速变更命令 */
export interface TimeScaleCommand {
  type: 'SET_TIME_SCALE';
  scale: number; // 0 = 暂停, 1 = 正常, 2 = 2x 加速
}

/** 游戏模式切换命令 */
export interface GameModeCommand {
  type: 'SET_GAME_MODE';
  mode: GameMode;
}

/** 传送玩家至指定位置 */
export interface TeleportCommand {
  type: 'TELEPORT_PLAYER';
  position: Vector2;
}

/** 解锁/强制升级技能 */
export interface UnlockSkillCommand {
  type: 'UNLOCK_SKILL';
  skillId: string;
  level?: number;
}

/** 给予道具命令 */
export interface GiveItemCommand {
  type: 'GIVE_ITEM';
  itemType: string;
  count: number;
}

/** 调控台全局开关 (无敌、无限能量等) */
export interface ToggleCheatCommand {
  type: 'TOGGLE_CHEAT';
  cheatId: 'GOD_MODE' | 'INFINITE_ENERGY' | 'NO_COOLDOWN' | 'SHOW_HITBOXES' | 'AUTO_KILL';
  enabled: boolean;
}

/** 重置游戏状态 (不退出到菜单) */
export interface ResetStateCommand {
  type: 'RESET_STATE';
  /** 是否保留当前地图 */
  keepMap: boolean;
}

/** 联合类型 - 所有引擎命令 */
export type EngineCommand =
  | WeatherCommand
  | MapCommand
  | ClassCommand
  | SpawnEnemyCommand
  | KillAllEnemiesCommand
  | TriggerBossCommand
  | ModifyPlayerCommand
  | TimeScaleCommand
  | GameModeCommand
  | TeleportCommand
  | UnlockSkillCommand
  | GiveItemCommand
  | ToggleCheatCommand
  | ResetStateCommand;

// =====================================================================
// 命令队列 (Command Queue)
// =====================================================================

/**
 * CommandQueue - 命令缓冲区
 * 
 * UI 线程推入命令, GameWorld 在 Tick 开始时消费。
 * 与 EventQueue 相反方向: UI → 引擎。
 */
export class CommandQueue {
  private _buffer: EngineCommand[] = [];

  /** UI 线程推入命令 */
  enqueue(command: EngineCommand): void {
    this._buffer.push(command);
  }

  /** 便捷: 批量推入多条命令 */
  enqueueBatch(commands: EngineCommand[]): void {
    this._buffer.push(...commands);
  }

  /** 游戏核心消费所有命令 (每帧Tick开头调用) */
  drain(): EngineCommand[] {
    if (this._buffer.length === 0) return [];
    const cmds = this._buffer;
    this._buffer = [];
    return cmds;
  }

  /** 当前缓冲中的命令数量 */
  get pendingCount(): number {
    return this._buffer.length;
  }
}
