/**
 * EventQueue - 游戏事件队列
 * 
 * 游戏逻辑核心 (GameWorld) 在每一帧物理 Tick 期间产生事件,
 * 通过 EventQueue 缓存后交由主线程渲染循环消费。
 * 
 * 保证:
 * 1. 事件不丢失 (在消费前一直保留)
 * 2. 事件按产生顺序消费 (FIFO)
 * 3. 每帧只消费一次 (drain 操作)
 */

import { GameEvent, SoundEvent, SoundName } from './events';

export class EventQueue {
  /** 内部事件缓冲区 */
  private _buffer: GameEvent[] = [];

  /** 本帧已产生的事件数量 (调试用) */
  private _frameCount = 0;

  // =====================================================================
  // 生产者 API (逻辑核心调用)
  // =====================================================================

  /** 推入一个通用游戏事件 */
  push(event: GameEvent): void {
    this._buffer.push(event);
    this._frameCount++;
  }

  /** 便捷方法: 推入音效事件 */
  emitSound(soundName: SoundName, ...args: any[]): void {
    const event: SoundEvent = {
      type: 'PLAY_SOUND',
      soundName,
      args: args.length > 0 ? args : undefined,
    };
    this._buffer.push(event);
    this._frameCount++;
  }

  /** 便捷方法: 推入屏幕震动事件 */
  emitShake(intensity: number, duration: number): void {
    this.push({ type: 'SCREEN_SHAKE', intensity, duration });
  }

  /** 便捷方法: 推入屏幕闪白事件 */
  emitFlash(duration: number): void {
    this.push({ type: 'SCREEN_FLASH', duration });
  }

  /** 便捷方法: 推入浮动文字事件 */
  emitFloatingText(text: string, x: number, y: number, color: string, scale?: number): void {
    this.push({ type: 'FLOATING_TEXT', text, x, y, color, scale });
  }

  /** 便捷方法: 推入粒子特效事件 */
  emitParticle(
    particleType: string,
    x: number, y: number,
    count: number, color: string,
    speed?: number, size?: number
  ): void {
    this.push({
      type: 'SPAWN_PARTICLE',
      particleType, x, y, count, color, speed, size,
    });
  }

  // =====================================================================
  // 消费者 API (渲染循环调用)
  // =====================================================================

  /**
   * 排空并返回所有已缓冲事件 (一次性消费)
   * 渲染循环应在每帧末尾调用一次
   */
  drain(): GameEvent[] {
    if (this._buffer.length === 0) return [];
    const events = this._buffer;
    this._buffer = [];
    this._frameCount = 0;
    return events;
  }

  /** 查看当前缓冲区中的事件数量 (只读, 调试用) */
  get pendingCount(): number {
    return this._buffer.length;
  }

  /** 本帧推入的事件数量 (调试用, drain 后重置) */
  get frameEventCount(): number {
    return this._frameCount;
  }
}
