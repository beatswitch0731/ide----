/**
 * Game Loop - 游戏主循环模块
 * 
 * 职责: 管理游戏循环、时间步进、帧率控制
 */

export interface IGameLoopConfig {
    targetFPS: number;
    maxDeltaTime: number;
}

export interface IGameLoopState {
    isRunning: boolean;
    isPaused: boolean;
    deltaTime: number;
    totalTime: number;
    frameCount: number;
}

/**
 * 创建游戏循环状态
 */
export const createGameLoopState = (): IGameLoopState => ({
    isRunning: false,
    isPaused: false,
    deltaTime: 0,
    totalTime: 0,
    frameCount: 0
});

/**
 * 游戏循环类
 */
export class GameLoop {
    private config: IGameLoopConfig;
    private state: IGameLoopState;
    private lastTime: number = 0;
    private animationId: number | null = null;
    private updateCallback: (deltaTime: number, totalTime: number) => void;
    private renderCallback: (deltaTime: number, totalTime: number) => void;

    constructor(
        updateCallback: (deltaTime: number, totalTime: number) => void,
        renderCallback: (deltaTime: number, totalTime: number) => void,
        config: Partial<IGameLoopConfig> = {}
    ) {
        this.config = {
            targetFPS: 60,
            maxDeltaTime: 100,
            ...config
        };
        this.state = createGameLoopState();
        this.updateCallback = updateCallback;
        this.renderCallback = renderCallback;
    }

    /**
     * 启动游戏循环
     */
    start(): void {
        if (this.state.isRunning) return;

        this.state.isRunning = true;
        this.lastTime = performance.now();
        this.loop();
    }

    /**
     * 停止游戏循环
     */
    stop(): void {
        this.state.isRunning = false;
        if (this.animationId !== null) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }

    /**
     * 暂停/恢复
     */
    setPaused(paused: boolean): void {
        this.state.isPaused = paused;
    }

    /**
     * 获取当前状态
     */
    getState(): IGameLoopState {
        return { ...this.state };
    }

    /**
     * 主循环
     */
    private loop = (): void => {
        if (!this.state.isRunning) return;

        const currentTime = performance.now();
        let deltaTime = currentTime - this.lastTime;
        this.lastTime = currentTime;

        // 限制最大时间步长 (防止卡顿时跳跃)
        if (deltaTime > this.config.maxDeltaTime) {
            deltaTime = this.config.maxDeltaTime;
        }

        this.state.deltaTime = deltaTime;
        this.state.totalTime += deltaTime;
        this.state.frameCount++;

        // 只有在非暂停时才更新逻辑
        if (!this.state.isPaused) {
            this.updateCallback(deltaTime, this.state.totalTime);
        }

        // 始终渲染 (暂停时也需要显示)
        this.renderCallback(deltaTime, this.state.totalTime);

        this.animationId = requestAnimationFrame(this.loop);
    };
}
