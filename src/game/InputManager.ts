/**
 * Input Manager - 输入管理模块
 * 
 * 职责: 统一处理键盘、鼠标、触摸输入
 */

export interface IInputState {
    keys: Set<string>;
    mouse: {
        x: number;
        y: number;
        left: boolean;
        right: boolean;
    };
    lastMousePos: { x: number; y: number };
}

/**
 * 创建初始输入状态
 */
export const createInputState = (): IInputState => ({
    keys: new Set(),
    mouse: { x: 0, y: 0, left: false, right: false },
    lastMousePos: { x: 0, y: 0 }
});

/**
 * 输入管理器类
 */
export class InputManager {
    private state: IInputState;
    private canvas: HTMLCanvasElement | null = null;
    private listeners: Map<string, (e: any) => void> = new Map();

    constructor() {
        this.state = createInputState();
    }

    /**
     * 绑定到 Canvas 元素
     */
    attach(canvas: HTMLCanvasElement): void {
        this.canvas = canvas;
        this.setupListeners();
    }

    /**
     * 解绑
     */
    detach(): void {
        this.removeListeners();
        this.canvas = null;
    }

    /**
     * 获取当前输入状态
     */
    getState(): IInputState {
        return this.state;
    }

    /**
     * 检查按键是否按下
     */
    isKeyDown(key: string): boolean {
        return this.state.keys.has(key.toLowerCase());
    }

    /**
     * 检查移动方向
     */
    getMovementVector(): { x: number; y: number } {
        let x = 0, y = 0;

        if (this.isKeyDown('w') || this.isKeyDown('arrowup')) y -= 1;
        if (this.isKeyDown('s') || this.isKeyDown('arrowdown')) y += 1;
        if (this.isKeyDown('a') || this.isKeyDown('arrowleft')) x -= 1;
        if (this.isKeyDown('d') || this.isKeyDown('arrowright')) x += 1;

        // 归一化对角线移动
        if (x !== 0 && y !== 0) {
            const len = Math.sqrt(x * x + y * y);
            x /= len;
            y /= len;
        }

        return { x, y };
    }

    /**
     * 设置监听器
     */
    private setupListeners(): void {
        const handleKeyDown = (e: KeyboardEvent) => {
            this.state.keys.add(e.key.toLowerCase());
        };

        const handleKeyUp = (e: KeyboardEvent) => {
            this.state.keys.delete(e.key.toLowerCase());
        };

        const handleMouseMove = (e: MouseEvent) => {
            if (!this.canvas) return;
            const rect = this.canvas.getBoundingClientRect();
            this.state.lastMousePos = { ...this.state.mouse };
            this.state.mouse.x = e.clientX - rect.left;
            this.state.mouse.y = e.clientY - rect.top;
        };

        const handleMouseDown = (e: MouseEvent) => {
            if (e.button === 0) this.state.mouse.left = true;
            if (e.button === 2) this.state.mouse.right = true;
        };

        const handleMouseUp = (e: MouseEvent) => {
            if (e.button === 0) this.state.mouse.left = false;
            if (e.button === 2) this.state.mouse.right = false;
        };

        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);
        this.canvas?.addEventListener('mousemove', handleMouseMove);
        this.canvas?.addEventListener('mousedown', handleMouseDown);
        this.canvas?.addEventListener('mouseup', handleMouseUp);

        this.listeners.set('keydown', handleKeyDown);
        this.listeners.set('keyup', handleKeyUp);
        this.listeners.set('mousemove', handleMouseMove);
        this.listeners.set('mousedown', handleMouseDown);
        this.listeners.set('mouseup', handleMouseUp);
    }

    /**
     * 移除监听器
     */
    private removeListeners(): void {
        window.removeEventListener('keydown', this.listeners.get('keydown')!);
        window.removeEventListener('keyup', this.listeners.get('keyup')!);
        this.canvas?.removeEventListener('mousemove', this.listeners.get('mousemove')!);
        this.canvas?.removeEventListener('mousedown', this.listeners.get('mousedown')!);
        this.canvas?.removeEventListener('mouseup', this.listeners.get('mouseup')!);
        this.listeners.clear();
    }
}
