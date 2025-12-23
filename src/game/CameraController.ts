/**
 * Camera Controller - 摄像机控制模块
 * 
 * 职责: 管理游戏摄像机位置、缩放、边界约束
 */

export interface ICameraState {
    x: number;
    y: number;
    zoom: number;
    targetX: number;
    targetY: number;
    shakeIntensity: number;
    shakeTimer: number;
}

export interface ICameraConfig {
    smoothing: number;       // 跟随平滑度 (0-1)
    minZoom: number;
    maxZoom: number;
    boundaryPadding: number;
}

/**
 * 创建摄像机状态
 */
export const createCameraState = (): ICameraState => ({
    x: 0,
    y: 0,
    zoom: 1,
    targetX: 0,
    targetY: 0,
    shakeIntensity: 0,
    shakeTimer: 0
});

/**
 * 摄像机控制器类
 */
export class CameraController {
    private state: ICameraState;
    private config: ICameraConfig;
    private viewWidth: number;
    private viewHeight: number;
    private worldWidth: number;
    private worldHeight: number;

    constructor(
        viewWidth: number,
        viewHeight: number,
        worldWidth: number,
        worldHeight: number,
        config: Partial<ICameraConfig> = {}
    ) {
        this.viewWidth = viewWidth;
        this.viewHeight = viewHeight;
        this.worldWidth = worldWidth;
        this.worldHeight = worldHeight;
        this.state = createCameraState();
        this.config = {
            smoothing: 0.1,
            minZoom: 0.5,
            maxZoom: 2,
            boundaryPadding: 50,
            ...config
        };
    }

    /**
     * 设置跟踪目标
     */
    setTarget(x: number, y: number): void {
        this.state.targetX = x - this.viewWidth / 2;
        this.state.targetY = y - this.viewHeight / 2;
    }

    /**
     * 触发屏幕震动
     */
    shake(intensity: number, duration: number): void {
        this.state.shakeIntensity = intensity;
        this.state.shakeTimer = duration;
    }

    /**
     * 更新摄像机
     */
    update(deltaTime: number): void {
        // 平滑跟随
        this.state.x += (this.state.targetX - this.state.x) * this.config.smoothing;
        this.state.y += (this.state.targetY - this.state.y) * this.config.smoothing;

        // 边界约束
        this.state.x = Math.max(0, Math.min(this.worldWidth - this.viewWidth, this.state.x));
        this.state.y = Math.max(0, Math.min(this.worldHeight - this.viewHeight, this.state.y));

        // 震动衰减
        if (this.state.shakeTimer > 0) {
            this.state.shakeTimer -= deltaTime;
            if (this.state.shakeTimer <= 0) {
                this.state.shakeIntensity = 0;
            }
        }
    }

    /**
     * 获取当前摄像机位置 (包含震动偏移)
     */
    getPosition(): { x: number; y: number } {
        let x = this.state.x;
        let y = this.state.y;

        if (this.state.shakeIntensity > 0) {
            x += (Math.random() - 0.5) * this.state.shakeIntensity * 2;
            y += (Math.random() - 0.5) * this.state.shakeIntensity * 2;
        }

        return { x, y };
    }

    /**
     * 获取摄像机状态
     */
    getState(): ICameraState {
        return { ...this.state };
    }

    /**
     * 设置缩放
     */
    setZoom(zoom: number): void {
        this.state.zoom = Math.max(this.config.minZoom, Math.min(this.config.maxZoom, zoom));
    }
}
