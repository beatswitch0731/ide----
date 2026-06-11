/**
 * GameEvent - 游戏事件总线类型定义
 * 
 * 逻辑核心 (GameWorld) 在物理 Tick 中不再直接调用 audioManager 或 Canvas API,
 * 而是向事件队列 (eventQueue) 中推送标准事件。
 * 主线程渲染循环在每帧末尾消费这些事件,保证音画时序 100% 对齐。
 * 
 * 设计原则:
 * - 逻辑核心只产生事件,不消费事件
 * - 事件是不可变数据,可以序列化传输 (Worker / WebSocket)
 * - 主线程是唯一的事件消费者
 */

// =====================================================================
// 音效名称枚举 (Sound Names)
// 映射到 audioManager / NewAudioManager 上的方法名
// =====================================================================

/**
 * 音效名称 - 对应两套音频管理器中的播放方法
 * 
 * audioManager (旧版, services/audioSystem.ts):
 *   playGrassWalk, playParry, playIaidoSlash, playShoot, playSkill,
 *   playImpact, playExplosion, playHighNoonBang, playChargeReady,
 *   playWesternSkill, playTalismanActivation
 * 
 * NewAudioManager (新版, services/AudioManager.ts):
 *   playFlyingSwordAttack, playChargeReady, playSwordUnsheathe,
 *   playGatlingShot, playHum, playShinraTensei, playChibakuTensei,
 *   playSFX
 */
export type SoundName =
  // === 物理运动段 ===
  | 'playGrassWalk'          // 玩家地面移动脚步声 (physicsSystem L171)

  // === 战斗格挡段 ===
  | 'playParry'              // 飞剑格挡子弹 (combatSystem L90, 概率触发)
  | 'playImpact'             // 近战击中敌人 / 斩杀 (combatSystem L1147)

  // === 居合 / 剑修技能段 ===
  | 'playIaidoSlash'         // 居合斩释放 (combatSystem L1034)
  | 'playChargeReady'        // 蓄力完成提示音 (combatSystem L358,366,550)
  | 'playSwordUnsheathe'     // 拔刀音效 (combatSystem L360,499)
  | 'playFlyingSwordAttack'  // 五行飞剑攻击 (combatSystem L221,260,288)

  // === 枪手技能段 ===
  | 'playGatlingShot'        // 加特林单次射击 (combatSystem L397)
  | 'playHighNoonBang'       // 午时已到大招爆发 (combatSystem L435, 原在setTimeout中)
  | 'playHum'                // 地狱枪管蓄力嗡鸣 (combatSystem L388)
  | 'playWesternSkill'       // 枪手通用技能音 (combatSystem L354)

  // === 玄门/法师技能段 ===
  | 'playShinraTensei'       // 神罗天征释放 (combatSystem L659)
  | 'playChibakuTensei'      // 万符朝宗释放 (combatSystem L729)
  | 'playTalismanActivation' // 符咒引爆 (combatSystem L601)

  // === 通用段 ===
  | 'playShoot'              // 通用射击 (需要参数: 'GUN' | 'MELEE' | 'MAGIC')
  | 'playSkill'              // 通用技能 (需要参数: slotIndex)
  | 'playExplosion'          // 爆炸 (combatSystem L1117)
  | 'playSFX';               // 新版通用SFX (需要参数: sfxName, volume, throttle)

// =====================================================================
// 游戏事件类型定义 (Game Event Types)
// =====================================================================

/** 音效播放事件 - 逻辑核心中发生的音效触发 */
export interface SoundEvent {
  type: 'PLAY_SOUND';
  soundName: SoundName;
  /** 传递给播放函数的参数, 例如 playShoot('GUN') 中的 'GUN' */
  args?: any[];
}

/** 粒子特效生成事件 - 逻辑核心中发生的视觉效果触发 */
export interface ParticleEvent {
  type: 'SPAWN_PARTICLE';
  particleType: string;   // 'SLASH' | 'DEBRIS' | 'LIGHT_PILLAR' | 'TARGETED' 等
  x: number;
  y: number;
  count: number;
  color: string;
  speed?: number;
  size?: number;
}

/** 浮动文字事件 - 伤害飘字、状态提示 */
export interface FloatingTextEvent {
  type: 'FLOATING_TEXT';
  text: string;
  x: number;
  y: number;
  color: string;
  scale?: number;
}

/** 屏幕震动事件 */
export interface ScreenShakeEvent {
  type: 'SCREEN_SHAKE';
  intensity: number;
  duration: number;
}

/** 屏幕闪白事件 (打击感) */
export interface ScreenFlashEvent {
  type: 'SCREEN_FLASH';
  duration: number;
}

/** 统一游戏事件联合类型 */
/** 统一游戏事件联合类型 */
export interface SpawnEnemyEvent {
  type: 'SPAWN_ENEMY';
  enemyType: string;
  isElite: boolean;
  affix?: string;
  count: number;
}

export interface TriggerBossEvent {
  type: 'TRIGGER_BOSS';
  bossType: string;
}

export interface UnlockSkillEvent {
  type: 'UNLOCK_SKILL';
  skillId: string;
  level?: number;
}

export interface GiveItemEvent {
  type: 'GIVE_ITEM';
  itemType: string;
  count: number;
}

export interface KillAllEnemiesEvent {
  type: 'KILL_ALL_ENEMIES';
}

export type GameEvent =
  | SoundEvent
  | ParticleEvent
  | FloatingTextEvent
  | ScreenShakeEvent
  | ScreenFlashEvent
  | SpawnEnemyEvent
  | TriggerBossEvent
  | UnlockSkillEvent
  | GiveItemEvent
  | KillAllEnemiesEvent;


