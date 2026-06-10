/**
 * TickScheduler - 基于逻辑帧的延迟执行器 (V2.0)
 * 
 * 替代 combatSystem.ts 中的 setTimeout / setInterval:
 * 
 * 原问题:
 * - setTimeout(callback, 1000) 在暂停/时间缩放时不受控
 * - setInterval 在帧率波动时会漂移
 * - 回调闭包捕获了过时的状态引用
 * 
 * 解决方案:
 * - 基于逻辑帧 Tick 计数器的调度器
 * - 暂停时 Tick 冻结 → 延迟自动暂停
 * - 时间缩放会影响 Tick 步进 → 延迟自动加速/减速
 * - 回调在 Tick 中同步执行 → 不存在过时引用问题
 */

export interface ScheduledTask {
  /** 唯一标识 */
  id: string;
  /** 在第几个 Tick 执行 (绝对帧号) */
  executeAtTick: number;
  /** 回调函数 */
  callback: () => void;
  /** 是否循环 (替代 setInterval) */
  recurring: boolean;
  /** 循环间隔 (Tick 数) */
  intervalTicks: number;
  /** 是否已取消 */
  cancelled: boolean;
}

/**
 * TickScheduler
 * 
 * 使用方式:
 * ```ts
 * const scheduler = new TickScheduler();
 * 
 * // 替代 setTimeout(() => { ... }, 1000)
 * // 假设 60fps, 1000ms ≈ 60 ticks
 * scheduler.delay('my-task', 60, () => { doSomething(); });
 * 
 * // 替代 setInterval(() => { ... }, 500)
 * // 500ms ≈ 30 ticks
 * scheduler.repeat('my-interval', 30, () => { doSomethingRepeatedly(); });
 * 
 * // 在每帧 Tick 中调用
 * scheduler.tick(currentTick);
 * 
 * // 取消
 * scheduler.cancel('my-task');
 * ```
 */
export class TickScheduler {
  private _tasks: Map<string, ScheduledTask> = new Map();
  private _currentTick = 0;

  /**
   * 延迟执行一次 (替代 setTimeout)
   * 
   * @param id 任务唯一ID (用于取消)
   * @param delayTicks 延迟的逻辑帧数
   * @param callback 回调
   */
  delay(id: string, delayTicks: number, callback: () => void): void {
    // 如果已存在同ID任务，覆盖
    this._tasks.set(id, {
      id,
      executeAtTick: this._currentTick + delayTicks,
      callback,
      recurring: false,
      intervalTicks: 0,
      cancelled: false,
    });
  }

  /**
   * 循环执行 (替代 setInterval)
   * 
   * @param id 任务唯一ID
   * @param intervalTicks 间隔逻辑帧数
   * @param callback 回调
   */
  repeat(id: string, intervalTicks: number, callback: () => void): void {
    this._tasks.set(id, {
      id,
      executeAtTick: this._currentTick + intervalTicks,
      callback,
      recurring: true,
      intervalTicks,
      cancelled: false,
    });
  }

  /**
   * 取消任务 (替代 clearTimeout / clearInterval)
   */
  cancel(id: string): void {
    const task = this._tasks.get(id);
    if (task) {
      task.cancelled = true;
      this._tasks.delete(id);
    }
  }

  /**
   * 检查任务是否存在且未取消
   */
  has(id: string): boolean {
    const task = this._tasks.get(id);
    return !!task && !task.cancelled;
  }

  /**
   * 每帧调用 - 检查并执行到期的任务
   * 
   * @param tickStep 本帧推进的 Tick 数 (通常为 1, 时间缩放时可能 > 1)
   */
  tick(tickStep: number = 1): void {
    this._currentTick += tickStep;
    
    const toRemove: string[] = [];
    
    for (const [id, task] of this._tasks) {
      if (task.cancelled) {
        toRemove.push(id);
        continue;
      }

      if (this._currentTick >= task.executeAtTick) {
        // 执行回调
        try {
          task.callback();
        } catch (err) {
          console.error(`[TickScheduler] 任务 ${id} 执行错误:`, err);
        }

        if (task.recurring && !task.cancelled) {
          // 重新调度
          task.executeAtTick = this._currentTick + task.intervalTicks;
        } else {
          toRemove.push(id);
        }
      }
    }

    // 清理已完成/已取消的任务
    for (const id of toRemove) {
      this._tasks.delete(id);
    }
  }

  /** 清除所有任务 */
  clear(): void {
    this._tasks.clear();
    this._currentTick = 0;
  }

  /** 当前活跃任务数 */
  get activeCount(): number {
    return this._tasks.size;
  }

  /** 当前逻辑帧号 */
  get currentTick(): number {
    return this._currentTick;
  }
}
