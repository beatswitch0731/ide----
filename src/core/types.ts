/**
 * Core Types - 核心类型定义 (V2.0)
 * 
 * 游戏引擎基础接口 + 纯数据快照类型
 * 
 * 设计原则:
 * - 所有接口都是纯数据 (Plain Data), 不含函数/回调/React Ref
 * - 可以安全地通过 structuredClone / JSON.stringify 序列化
 * - 作为逻辑核心 (GameWorld) 与 UI 层之间的"合同"
 */

import {
  Vector2, WeatherType, MapType, CharacterClass, BossType,
  GameMode, BuffType, BossState, SwordState, ElementalType,
  SkillState, SwordsmanState, BossTriggerState
} from '../../types';

// =====================================================================
// 渲染器接口
// =====================================================================

export interface IRenderContext {
    ctx: CanvasRenderingContext2D;
    camera: Vector2;
    time: number;
    zoom: number;
}

export interface IRenderer<T = any> {
    render(context: IRenderContext, entity: T): void;
}

// =====================================================================
// 系统接口
// =====================================================================

export interface ISystem<T = any> {
    update(entities: T[], deltaTime: number): void;
}

// =====================================================================
// 实体基础接口 (IEntity)
// =====================================================================

export interface IEntity {
    id: string;
    type: string;
    pos: Vector2;
    velocity: Vector2;
    radius: number;
    hp: number;
    maxHp: number;
}

// =====================================================================
// 可渲染 Prop 接口 (强制 propActive)
// =====================================================================

export interface IRenderableProp extends IEntity {
    type: 'prop';
    subtype: string;
    propActive: boolean; // 必填！没有此属性不会渲染
    color?: string;
}

// =====================================================================
// GameStateSnapshot - 游戏状态快照 (V2.0 核心)
// =====================================================================

/**
 * GameStateSnapshot 是每帧从 GameWorld 生成的只读快照。
 * 
 * React UI 通过读取此快照来更新 HUD 数值、血条、技能CD、Boss信息等。
 * Canvas 渲染循环通过此快照来绘制世界。
 * 
 * 绝不包含:
 * - React.MutableRefObject
 * - 回调函数 (callbacks)
 * - 可变引用 (mutable references)
 */
export interface GameStateSnapshot {
  // --- 全局状态 ---
  isPlaying: boolean;
  isPaused: boolean;
  isGameOver: boolean;
  gameWon: boolean;
  gameMode: GameMode;
  timeScale: number;           // 时间流速 (0=暂停, 1=正常, 2=快进)

  // --- 计分统计 ---
  score: number;
  wave: number;
  enemiesKilled: number;
  timeElapsed: number;         // 秒

  // --- 玩家核心属性 ---
  playerHp: number;
  playerMaxHp: number;
  playerPos: Vector2;
  playerClass: CharacterClass;
  level: number;
  xp: number;
  xpToNextLevel: number;
  currentDamage: number;

  // --- 技能冷却 ---
  activeCooldowns: Record<number, number>;  // slotIndex → 剩余冷却比例 (0~1)
  dashCooldownPct: number;

  // --- Boss 状态 ---
  bossActive: boolean;
  bossHp: number;
  bossMaxHp: number;
  bossName: string;
  bossElement: string;

  // --- 环境 ---
  weather: WeatherType;
  currentMapType: MapType;

  // --- 特殊效果 ---
  hitStopTimer: number;        // 打击停顿帧数

  // --- 调试信息 (仅调控台使用) ---
  debug: {
    entityCount: number;       // 活跃实体总数
    projectileCount: number;   // 活跃投射物数量
    particleCount: number;     // 活跃粒子数量
    fps: number;               // 当前帧率
    eventQueueSize: number;    // 待消费事件数
    commandQueueSize: number;  // 待执行命令数
  };
}

// =====================================================================
// PureEntity - 纯数据实体 (V2.0 核心)
// =====================================================================

/**
 * PureEntity 是 Entity 的"序列化安全版本"。
 * 
 * 与 types.ts 中的 Entity 接口相比:
 * - 去除了所有函数类型属性 (如 InteractionOption.condition)
 * - hitList 强制为 string[] 而不是 Set<string>
 * - 所有可选属性保持不变
 * 
 * GameWorld 内部使用 PureEntity,渲染层使用 Entity (带有额外渲染辅助)。
 * 在 V2.0 过渡期两者可以互相赋值 (PureEntity 是 Entity 的子集)。
 */
export interface PureEntity {
  id: string;
  type: 'player' | 'enemy' | 'projectile' | 'particle' | 'item' | 'tree' | 'boat' | 'portal' | 'shrine' | 'prop' | 'npc';
  
  // --- 核心物理属性 ---
  pos: Vector2;
  velocity: Vector2;
  radius: number;
  hp: number;
  maxHp: number;
  color: string;

  // --- 物理扩展 ---
  knockbackResistance?: number;
  facing?: number;
  rotation?: number;
  rotationSpeed?: number;
  z?: number;
  zVelocity?: number;

  // --- 动画状态 ---
  animFrame?: number;
  attackAnim?: number;
  maxAttackAnim?: number;
  castAnim?: number;
  castingTimer?: number;
  alpha?: number;
  scale?: number;
  hitFlash?: number;

  // --- 实体子类型 ---
  enemyType?: string;
  bossType?: BossType;
  bossState?: BossState;
  characterClass?: CharacterClass;
  visualType?: 'BASIC' | 'SHOOTER' | 'TANK' | 'BOSS';
  element?: ElementalType;

  // --- 战斗属性 ---
  damage?: number;
  owner?: 'player' | 'enemy';
  piercing?: boolean;
  ricochetsLeft?: number;
  hitList?: string[];       // ⚠️ 强制 string[], 不是 Set<string>
  projectileType?: string;
  homing?: boolean;

  // --- 状态计时器 ---
  duration?: number;
  maxDuration?: number;
  stunTimer?: number;
  stunType?: string;
  mageVulnerableTimer?: number;
  mageVulnerableMultiplier?: number;
  mageVulnerabilitySourceId?: string;
  burnTimer?: number;
  burnTickTimer?: number;
  pullTimer?: number;
  dashTimer?: number;
  dashCooldownTimer?: number;
  maxDashTimer?: number;
  dashDir?: Vector2;
  deathTimer?: number;
  deathProcessed?: boolean;
  markedForDeath?: boolean;

  // --- 玄士独立战斗状态 ---
  mantraStacks?: number;
  mageBlockVfxTimer?: number;
  mageBlockVfxSource?: 'void_armor' | 'paper_clone';
  mageCastAction?: 'x1-channel' | 'x1-release' | 'x2-aim' | 'x2-release' | 'x3-place' | 'basic-release';
  mageCastActionTimer?: number;
  mageCastActionDuration?: number;
  mageSoulCollectBodies?: Array<{
    id: string;
    pos: Vector2;
    velocity: Vector2;
    age: number;
    duration: number;
  }>;
  chaosBarrierGuardTimer?: number;
  mageS4PreviewMarks?: number;
  mageS4PreviewTargets?: number;
  mageRewritten?: boolean;
  mageRewriteState?: 'REWRITTEN_FRIENDLY';
  mageRewriteTime?: number;
  mageRewriteSourceId?: string;
  mageRewriteSourceType?: 'CELESTIAL_REPEL';
  mageRewriteOriginalProjectileType?: string;

  // --- 技能状态 ---
  cooldowns?: Record<string, number>;
  modifiers?: Record<string, any>;  // PlayerModifiers 的序列化兼容版
  swordsmanState?: SwordsmanState;
  skillState?: SkillState;
  swordState?: SwordState;

  // --- Boss 触发器 ---
  bossTriggerState?: BossTriggerState;
  relatedBossType?: BossType;
  triggerHealth?: number;
  triggerMaxHealth?: number;

  // --- Buff ---
  buffs?: Record<string, number>;
  activeBuffs?: Partial<Record<string, number>>;

  // --- 标记 ---
  isElite?: boolean;
  eliteAffix?: string;
  isPhase2?: boolean;
  active?: boolean;
}

/** 内存态序列帧特效重写实例 */
export interface SpriteVFXInstance {
  vfxId: string; // 重写绑定的技能/投射物类型 (如 'S1_SLASH_V2')
  frames: HTMLCanvasElement[]; // 已经去色、切好的 Canvas 切帧数组
  rows: number;
  cols: number;
  totalFrames: number;
  fps: number;
  scale: number;
  anchorX: number; // 重心 X 轴偏移量 (像素)
  anchorY: number; // 重心 Y 轴偏移量 (像素)
  blendMode: GlobalCompositeOperation; // 混合渲染模式
}
