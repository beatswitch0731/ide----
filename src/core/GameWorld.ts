/**
 * GameWorld - 游戏世界引擎核心 (V2.0)
 * 
 * 这是整个 2.0 架构的心脏。它:
 * 1. 持有所有游戏实体 (entities) 的纯数据状态
 * 2. 每帧执行物理/战斗/AI tick
 * 3. 产生事件 (EventQueue) 通知渲染层
 * 4. 消费命令 (CommandQueue) 接收 UI 指令
 * 5. 对外暴露只读快照 (GameStateSnapshot)
 * 6. 通过 TickScheduler 管理基于帧的延迟任务 (替代 setTimeout/setInterval)
 * 
 * 当前状态 (Phase 3+):
 *   - 核心骨架 + 命令系统 + 快照系统已完成
 *   - 物理/战斗系统通过 Adapter/Bridge 模式桥接中
 *   - TickScheduler 已集成
 * 
 * 数据流:
 *   InputSnapshot → GameWorld.tick() → EventQueue → 渲染循环 (消费)
 *   DebugPanel → CommandQueue → GameWorld.tick() → 状态变更
 */

import { Vector2, WeatherType, MapType, CharacterClass, GameMode } from '../../types';
import { EventQueue } from './EventQueue';
import { CommandQueue, EngineCommand, InputSnapshot } from './commands';
import { GameStateSnapshot, PureEntity } from './types';
import { TickScheduler } from './TickScheduler';
import { PhysicsContext, updatePlayerMovementPure } from './physics';


// =====================================================================
// 游戏世界配置
// =====================================================================

export interface GameWorldConfig {
  /** 初始地图类型 */
  initialMap: MapType;
  /** 初始职业 */
  initialClass: CharacterClass;
  /** 初始游戏模式 */
  gameMode: GameMode;
  /** 固定帧率 (逻辑帧, 默认 60) */
  tickRate: number;
}

const DEFAULT_CONFIG: GameWorldConfig = {
  initialMap: MapType.GRASSLAND,
  initialClass: CharacterClass.SAMURAI,
  gameMode: GameMode.ENDLESS,
  tickRate: 60,
};

// =====================================================================
// Cheat Flags (调控台秘技状态)
// =====================================================================

interface CheatFlags {
  godMode: boolean;
  infiniteEnergy: boolean;
  noCooldown: boolean;
  showHitboxes: boolean;
  autoKill: boolean;
}

// =====================================================================
// GameWorld Class
// =====================================================================

export class GameWorld {
  // --- 配置 ---
  private _config: GameWorldConfig;

  // --- 通信管道 ---
  readonly events: EventQueue;
  readonly commands: CommandQueue;
  readonly scheduler: TickScheduler;

  // --- 实体存储 ---
  private _entities: PureEntity[] = [];
  private _player: PureEntity | null = null;

  // --- 全局状态 ---
  private _isPlaying = false;
  private _isPaused = false;
  private _isGameOver = false;
  private _gameWon = false;
  private _timeScale = 1;
  private _timeElapsed = 0; // 秒
  private _score = 0;
  private _wave = 1;
  private _enemiesKilled = 0;
  private _hitStopTimer = 0;

  // --- 环境 ---
  private _weather: WeatherType = WeatherType.SUNNY;
  private _currentMap: MapType;
  private _gameMode: GameMode;

  // --- Boss ---
  private _bossActive = false;
  private _bossHp = 0;
  private _bossMaxHp = 0;
  private _bossName = '';
  private _bossElement = '';

  // --- 调控台秘技 ---
  private _cheats: CheatFlags = {
    godMode: false,
    infiniteEnergy: false,
    noCooldown: false,
    showHitboxes: false,
    autoKill: false,
  };

  // --- 帧率统计 ---
  private _frameCount = 0;
  private _fpsAccumulator = 0;
  private _currentFps = 60;
  private _lastTickTime = 0;

  // =====================================================================
  // 构造
  // =====================================================================

  constructor(config?: Partial<GameWorldConfig>) {
    this._config = { ...DEFAULT_CONFIG, ...config };
    this._currentMap = this._config.initialMap;
    this._gameMode = this._config.gameMode;
    this.events = new EventQueue();
    this.commands = new CommandQueue();
    this.scheduler = new TickScheduler();
  }

  // =====================================================================
  // 生命周期
  // =====================================================================

  /** 初始化游戏世界 (创建玩家、加载地图) */
  init(): void {
    this._player = this._createPlayer(this._config.initialClass);
    this._entities.push(this._player);
    this._isPlaying = true;
    this._lastTickTime = performance.now();
    console.log('[GameWorld] 初始化完成', {
      map: this._currentMap,
      class: this._config.initialClass,
      mode: this._gameMode,
    });
  }

  /** 设置玩家实体对象 (桥接 React 数据与逻辑核) */
  setPlayer(player: PureEntity): void {
    this._player = player;
    if (!this._entities.includes(player)) {
      this._entities.push(player);
    }
  }


  /**
   * 核心 Tick - 每帧调用一次
   * 
   * @param dt - deltaTime (秒)
   * @param input - 当前帧的输入快照
   */
  tick(dt: number, input: InputSnapshot, physicsCtx?: PhysicsContext | null): void {
    if (!this._isPlaying || this._isGameOver) return;

    // --- 帧率统计 ---
    this._updateFps(dt);

    // --- 阶段 1: 消费命令 ---
    this._processCommands();

    // --- HitStop 处理 ---
    if (this._hitStopTimer > 0) {
      this._hitStopTimer--;
      return; // 在 HitStop 期间跳过逻辑更新
    }

    // --- 暂停检查 ---
    if (this._isPaused) return;

    // --- 应用时间缩放 ---
    const scaledDt = dt * this._timeScale;

    // --- 阶段 2: 物理系统 (V2.0) ---
    if (physicsCtx) {
      this._updatePhysics(scaledDt, input, physicsCtx);
    }

    // --- 阶段 3: 战斗系统 (TODO: 从 combatSystem.ts 迁入) ---
    // this._updateCombat(scaledDt);


    // --- 阶段 4: AI 系统 (TODO: 敌人行为/Boss AI) ---
    // this._updateAI(scaledDt);

    // --- 阶段 5: 推进 TickScheduler ---
    this.scheduler.tick(this._timeScale);

    // --- 阶段 6: 清理死亡实体 ---
    this._cleanupDeadEntities();

    // --- 阶段 7: 更新计时器 ---
    this._timeElapsed += scaledDt;
  }

  /** 销毁游戏世界 (释放资源) */
  destroy(): void {
    this._entities = [];
    this._player = null;
    this._isPlaying = false;
    this.scheduler.clear();
    console.log('[GameWorld] 已销毁');
  }

  // =====================================================================
  // 快照生成 (每帧给 UI 层读取)
  // =====================================================================

  /** 生成当前帧的只读状态快照 */
  getSnapshot(): GameStateSnapshot {
    const p = this._player;
    return {
      isPlaying: this._isPlaying,
      isPaused: this._isPaused,
      isGameOver: this._isGameOver,
      gameWon: this._gameWon,
      gameMode: this._gameMode,
      timeScale: this._timeScale,

      score: this._score,
      wave: this._wave,
      enemiesKilled: this._enemiesKilled,
      timeElapsed: this._timeElapsed,

      playerHp: p?.hp ?? 0,
      playerMaxHp: p?.maxHp ?? 0,
      playerPos: p?.pos ?? { x: 0, y: 0 },
      playerClass: p?.characterClass ?? this._config.initialClass,
      level: 1,             // TODO: 从实体属性读取
      xp: 0,                // TODO
      xpToNextLevel: 100,   // TODO
      currentDamage: p?.damage ?? 0,

      activeCooldowns: {},   // TODO
      dashCooldownPct: 0,    // TODO

      bossActive: this._bossActive,
      bossHp: this._bossHp,
      bossMaxHp: this._bossMaxHp,
      bossName: this._bossName,
      bossElement: this._bossElement,

      weather: this._weather,
      currentMapType: this._currentMap,

      hitStopTimer: this._hitStopTimer,

      debug: {
        entityCount: this._entities.length,
        projectileCount: this._entities.filter(e => e.type === 'projectile').length,
        particleCount: this._entities.filter(e => e.type === 'particle').length,
        fps: this._currentFps,
        eventQueueSize: this.events.pendingCount,
        commandQueueSize: this.commands.pendingCount,
      },
    };
  }

  // =====================================================================
  // 命令处理
  // =====================================================================

  private _processCommands(): void {
    const cmds = this.commands.drain();
    for (const cmd of cmds) {
      this._executeCommand(cmd);
    }
  }

  private _executeCommand(cmd: EngineCommand): void {
    switch (cmd.type) {
      case 'SET_WEATHER':
        this._weather = cmd.weather;
        console.log(`[GameWorld] 天气变更: ${cmd.weather}`);
        break;

      case 'SET_MAP':
        this._currentMap = cmd.mapType;
        console.log(`[GameWorld] 地图切换: ${cmd.mapType}`);
        break;

      case 'SET_CLASS':
        if (this._player) {
          this._player.characterClass = cmd.characterClass;
          console.log(`[GameWorld] 职业切换: ${cmd.characterClass}`);
        }
        break;

      case 'SET_TIME_SCALE':
        this._timeScale = cmd.scale;
        console.log(`[GameWorld] 时间流速: ${cmd.scale}x`);
        break;

      case 'SET_GAME_MODE':
        this._gameMode = cmd.mode;
        console.log(`[GameWorld] 游戏模式: ${cmd.mode}`);
        break;

      case 'KILL_ALL_ENEMIES':
        this._entities = this._entities.filter(e => e.type !== 'enemy');
        this._bossActive = false;
        console.log('[GameWorld] 击杀所有敌人');
        break;

      case 'MODIFY_PLAYER':
        if (this._player) {
          for (const [key, value] of Object.entries(cmd.overrides)) {
            (this._player as any)[key] = value;
          }
          console.log('[GameWorld] 玩家属性修改:', cmd.overrides);
        }
        break;

      case 'TELEPORT_PLAYER':
        if (this._player) {
          this._player.pos = { ...cmd.position };
          console.log(`[GameWorld] 传送至: (${cmd.position.x}, ${cmd.position.y})`);
        }
        break;

      case 'TOGGLE_CHEAT':
        switch (cmd.cheatId) {
          case 'GOD_MODE': this._cheats.godMode = cmd.enabled; break;
          case 'INFINITE_ENERGY': this._cheats.infiniteEnergy = cmd.enabled; break;
          case 'NO_COOLDOWN': this._cheats.noCooldown = cmd.enabled; break;
          case 'SHOW_HITBOXES': this._cheats.showHitboxes = cmd.enabled; break;
          case 'AUTO_KILL': this._cheats.autoKill = cmd.enabled; break;
        }
        console.log(`[GameWorld] 秘技 ${cmd.cheatId}: ${cmd.enabled ? '开启' : '关闭'}`);
        break;

      case 'RESET_STATE':
        this._resetState(cmd.keepMap);
        break;

      case 'SPAWN_ENEMY':
        this.events.enqueue({
          type: 'SPAWN_ENEMY',
          enemyType: cmd.enemyType,
          isElite: false,
          count: cmd.count,
        });
        console.log(`[GameWorld] 发送生成敌人事件: ${cmd.enemyType} x${cmd.count}`);
        break;

      case 'TRIGGER_BOSS':
        this.events.enqueue({
          type: 'TRIGGER_BOSS',
          bossType: cmd.bossType,
        });
        console.log(`[GameWorld] 发送触发 Boss 事件: ${cmd.bossType}`);
        break;

      case 'UNLOCK_SKILL':
        this.events.enqueue({
          type: 'UNLOCK_SKILL',
          skillId: cmd.skillId,
          level: cmd.level,
        });
        console.log(`[GameWorld] 发送解锁技能事件: ${cmd.skillId}`);
        break;

      case 'GIVE_ITEM':
        this.events.enqueue({
          type: 'GIVE_ITEM',
          itemType: cmd.itemType,
          count: cmd.count,
        });
        console.log(`[GameWorld] 发送给予物品事件: ${cmd.itemType} x${cmd.count}`);
        break;

      default:
        console.warn(`[GameWorld] 未处理的命令类型:`, (cmd as any).type);
    }
  }

  private _updatePhysics(dt: number, input: InputSnapshot, ctx: PhysicsContext): void {
    if (this._player) {
      // 物理上下文的时间缩放使用当前世界的时间缩放进行结合
      const currentCtx: PhysicsContext = {
        ...ctx,
        timeScale: this._timeScale * (ctx.timeScale || 1),
      };

      // 临时映射：将 InputSnapshot 转换成 PhysicsInput
      updatePlayerMovementPure(
        this._player,
        {
          keysDown: input.keysDown,
          mouseScreenPos: input.mouseWorldPos, // 已在外部经过 Camera 反变换的世界鼠标坐标
          cameraPos: ctx.cameraPos || { x: 0, y: 0 },
          zoom: ctx.zoom || 1,
        },
        currentCtx,
        this.events
      );
    }
  }

  // =====================================================================
  // 内部辅助
  // =====================================================================


  private _createPlayer(characterClass: CharacterClass): PureEntity {
    return {
      id: 'player-001',
      type: 'player',
      pos: { x: 0, y: 0 },
      velocity: { x: 0, y: 0 },
      radius: 14,
      hp: 100,
      maxHp: 100,
      color: '#FFD700',
      characterClass,
      damage: 10,
      facing: 0,
      animFrame: 0,
      cooldowns: {},
      activeBuffs: {},
    };
  }

  private _cleanupDeadEntities(): void {
    const before = this._entities.length;
    this._entities = this._entities.filter(e => {
      // 玩家永不移除
      if (e.type === 'player') return true;
      // 标记死亡且死亡处理完毕的移除
      if (e.markedForDeath && e.deathProcessed) return false;
      // 超时粒子/投射物移除
      if (e.duration !== undefined && e.duration <= 0) return false;
      return true;
    });
    const removed = before - this._entities.length;
    if (removed > 0) {
      // 可选: 产生清理日志事件
    }
  }

  private _resetState(keepMap: boolean): void {
    this._entities = [];
    this._player = this._createPlayer(this._config.initialClass);
    this._entities.push(this._player);
    this._score = 0;
    this._wave = 1;
    this._enemiesKilled = 0;
    this._timeElapsed = 0;
    this._isGameOver = false;
    this._gameWon = false;
    this._bossActive = false;
    this._hitStopTimer = 0;
    if (!keepMap) {
      this._currentMap = this._config.initialMap;
    }
    console.log('[GameWorld] 状态已重置');
  }

  private _updateFps(dt: number): void {
    this._frameCount++;
    this._fpsAccumulator += dt;
    if (this._fpsAccumulator >= 1.0) {
      this._currentFps = Math.round(this._frameCount / this._fpsAccumulator);
      this._frameCount = 0;
      this._fpsAccumulator = 0;
    }
  }

  // =====================================================================
  // 公共只读访问器
  // =====================================================================

  get entities(): ReadonlyArray<PureEntity> { return this._entities; }
  get player(): PureEntity | null { return this._player; }
  get isPlaying(): boolean { return this._isPlaying; }
  get isPaused(): boolean { return this._isPaused; }
  get cheats(): Readonly<CheatFlags> { return this._cheats; }
}
