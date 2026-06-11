/**
 * CombatEventBridge - 战斗系统事件桥接层 (V2.0 Step 3)
 * 
 * 策略: combatSystem.ts 有 1300+ 行和 30+ 处音效调用，
 * 全量重写风险太大。采用"注入代理"模式:
 * 
 * 1. 创建一个实现了 AudioSystem 接口的代理对象 (AudioProxy)
 * 2. 代理对象在被调用时，将音效调用转换为 EventQueue 事件
 * 3. 同时创建 addFloatingText 和 triggerShake 的代理
 * 4. 将代理注入 CombatContext，替代原 audioManager
 * 
 * 优势:
 * - combatSystem.ts 零修改 (原有 audioManager.playXxx() 调用不变)
 * - 音效事件自动流入 EventQueue
 * - 可以随时回退 (只需换回原 audioManager)
 * - 渐进迁移，降低风险
 */

import { EventQueue } from './EventQueue';
import { SoundName } from './events';

// =====================================================================
// AudioProxy - 音效代理 (实现与 AudioSystem 同形接口)
// =====================================================================

/**
 * 创建一个音效代理对象，拦截所有 audioManager 方法调用，
 * 并将它们转换为 EventQueue 中的 PLAY_SOUND 事件。
 * 
 * 使用方式:
 * ```ts
 * const audioProxy = createAudioProxy(eventQueue);
 * combatContext.audioManager = audioProxy;
 * // 现在 combatSystem 中的 audioManager.playParry() 
 * // 会自动变成 eventQueue.emitSound('playParry')
 * ```
 */
export function createAudioProxy(eventQueue: EventQueue): any {
  // 使用 Proxy 拦截所有方法调用
  return new Proxy({}, {
    get(_target, prop: string) {
      // 返回一个函数，该函数将方法名和参数转发到 EventQueue
      return (...args: any[]) => {
        eventQueue.emitSound(prop as SoundName, ...args);
      };
    }
  });
}

// =====================================================================
// VisualProxy - 视觉效果代理
// =====================================================================

/**
 * 创建 addFloatingText 代理函数
 * 原接口: (text: string, x: number, y: number, color: string, scale?: number) => void
 */
export function createFloatingTextProxy(eventQueue: EventQueue) {
  return (text: string, x: number, y: number, color: string, scale?: number): void => {
    eventQueue.emitFloatingText(text, x, y, color, scale);
  };
}

/**
 * 创建 triggerShake 代理函数
 * 原接口: (intensity: number, duration: number) => void
 */
export function createShakeProxy(eventQueue: EventQueue) {
  return (intensity: number, duration: number): void => {
    eventQueue.emitShake(intensity, duration);
  };
}

// =====================================================================
// CombatContext 桥接工厂
// =====================================================================

/**
 * 将原始 CombatContext 包装为事件驱动版本。
 * 
 * 核心变更:
 * - audioManager → AudioProxy (通过 EventQueue)
 * - addFloatingText → FloatingTextProxy (通过 EventQueue)
 * - triggerShake → ShakeProxy (通过 EventQueue)
 * - 其余字段透传
 * 
 * @param originalCtx 原始的 CombatContext (来自 GameCanvas)
 * @param eventQueue  事件队列
 * @returns 包装后的 CombatContext (音效/视觉效果改为事件驱动)
 */
export function bridgeCombatContext(originalCtx: any, eventQueue: EventQueue): any {
  return {
    ...originalCtx,
    audioManager: createAudioProxy(eventQueue),
    addFloatingText: createFloatingTextProxy(eventQueue),
    triggerShake: createShakeProxy(eventQueue),
  };
}

// =====================================================================
// 事件消费器 - 将 EventQueue 中的事件转发到实际系统
// =====================================================================

/**
 * 消费 EventQueue 中的事件并执行实际操作。
 * 在渲染循环的每帧末尾调用。
 * 
 * @param eventQueue 事件队列
 * @param audioManager 实际的音频管理器
 * @param newAudioManager 新版音频管理器 (NewAudioManager)
 * @param addFloatingText 实际的浮动文字函数
 * @param triggerShake 实际的屏幕震动函数
 * @param ripples 涟漪数组 (用于水面效果)
 */
export function consumeEvents(
  eventQueue: EventQueue,
  audioManager: any,
  newAudioManager: any,
  addFloatingText: (text: string, x: number, y: number, color: string, scale?: number) => void,
  triggerShake: (intensity: number, duration: number) => void,
  ripples?: any[],
  customHandlers?: {
    onSpawnEnemy?: (type: string, isElite: boolean, count: number) => void;
    onTriggerBoss?: (bossType: string) => void;
    onUnlockSkill?: (skillId: string, level?: number) => void;
    onGiveItem?: (itemType: string, count: number) => void;
    onKillAll?: () => void;
  }
): void {
  const events = eventQueue.drain();
  
  for (const event of events) {
    switch (event.type) {

      case 'PLAY_SOUND': {
        const { soundName, args = [] } = event;
        
        // 新版 AudioManager 方法 (静态调用)
        const newAudioMethods = new Set([
          'playFlyingSwordAttack', 'playChargeReady', 'playSwordUnsheathe',
          'playGatlingShot', 'playHum', 'playShinraTensei', 'playChibakuTensei',
          'playSFX'
        ]);
        
        if (newAudioMethods.has(soundName)) {
          // 转发到 NewAudioManager (静态方法)
          if (newAudioManager && typeof newAudioManager[soundName] === 'function') {
            newAudioManager[soundName](...args);
          }
        } else {
          // 转发到旧版 audioManager (实例方法)
          if (audioManager && typeof audioManager[soundName] === 'function') {
            audioManager[soundName](...args);
          }
        }
        break;
      }

      case 'FLOATING_TEXT':
        addFloatingText(event.text, event.x, event.y, event.color, event.scale);
        break;

      case 'SCREEN_SHAKE':
        triggerShake(event.intensity, event.duration);
        break;

      case 'SCREEN_FLASH':
        // TODO: 实现屏幕闪白效果
        break;

      case 'SPAWN_PARTICLE':
        if (event.particleType === 'WATER_RIPPLE' && ripples) {
          ripples.push({
            x: event.x,
            y: event.y,
            r: 0,
            maxR: event.speed || 10,
            life: event.size || 30,
          });
        }
        // TODO: 其他粒子类型
        break;

      case 'SPAWN_ENEMY':
        if (customHandlers?.onSpawnEnemy) {
          customHandlers.onSpawnEnemy(event.enemyType, event.isElite, event.count);
        }
        break;

      case 'TRIGGER_BOSS':
        if (customHandlers?.onTriggerBoss) {
          customHandlers.onTriggerBoss(event.bossType);
        }
        break;

      case 'UNLOCK_SKILL':
        if (customHandlers?.onUnlockSkill) {
          customHandlers.onUnlockSkill(event.skillId, event.level);
        }
        break;

      case 'GIVE_ITEM':
        if (customHandlers?.onGiveItem) {
          customHandlers.onGiveItem(event.itemType, event.count);
        }
        break;

      case 'KILL_ALL_ENEMIES':
        if (customHandlers?.onKillAll) {
          customHandlers.onKillAll();
        }
        break;
    }
  }

}
