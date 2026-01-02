import { Vector2 } from '@/types';
import { INTERNAL_WIDTH, INTERNAL_HEIGHT } from '@/constants';

type InputCallback = (e: KeyboardEvent | MouseEvent) => void;

class InputManager {
    private static instance: InputManager;

    public keys: Set<string> = new Set();
    public mouse: Vector2 = { x: 0, y: 0 };
    public mouseButtons: Set<string> = new Set(); // MOUSE_LEFT, MOUSE_RIGHT

    // Event Subscriptions
    private keyDownListeners: Set<(code: string) => void> = new Set();
    private keyUpListeners: Set<(code: string) => void> = new Set();

    private boundKeyDown: (e: KeyboardEvent) => void;
    private boundKeyUp: (e: KeyboardEvent) => void;
    private boundMouseMove: (e: MouseEvent) => void;
    private boundMouseDown: (e: MouseEvent) => void;
    private boundMouseUp: (e: MouseEvent) => void;
    private boundContextMenu: (e: MouseEvent) => void;

    private canvas: HTMLCanvasElement | null = null;
    private isPaused: boolean = false;

    private constructor() {
        this.boundKeyDown = this.handleKeyDown.bind(this);
        this.boundKeyUp = this.handleKeyUp.bind(this);
        this.boundMouseMove = this.handleMouseMove.bind(this);
        this.boundMouseDown = this.handleMouseDown.bind(this);
        this.boundMouseUp = this.handleMouseUp.bind(this);
        this.boundContextMenu = (e) => e.preventDefault();
    }

    public static getInstance(): InputManager {
        if (!InputManager.instance) {
            InputManager.instance = new InputManager();
        }
        return InputManager.instance;
    }

    public init(canvas: HTMLCanvasElement) {
        if (this.canvas) this.cleanup(); // Re-init safety
        this.canvas = canvas;

        window.addEventListener('keydown', this.boundKeyDown);
        window.addEventListener('keyup', this.boundKeyUp);
        window.addEventListener('mousemove', this.boundMouseMove);
        window.addEventListener('mousedown', this.boundMouseDown);
        window.addEventListener('mouseup', this.boundMouseUp);
        window.addEventListener('contextmenu', this.boundContextMenu);
    }

    public cleanup() {
        window.removeEventListener('keydown', this.boundKeyDown);
        window.removeEventListener('keyup', this.boundKeyUp);
        window.removeEventListener('mousemove', this.boundMouseMove);
        window.removeEventListener('mousedown', this.boundMouseDown);
        window.removeEventListener('mouseup', this.boundMouseUp);
        window.removeEventListener('contextmenu', this.boundContextMenu);
        this.canvas = null;
        this.keys.clear();
        this.mouseButtons.clear();
        this.keyDownListeners.clear();
        this.keyUpListeners.clear();
    }

    public setPaused(paused: boolean) {
        this.isPaused = paused;
    }

    // --- Event Handlers ---

    private handleKeyDown(e: KeyboardEvent) {
        // Always track keys even if paused (sometimes needed for unpause), 
        // but Logic usually ignores state if paused.
        this.keys.add(e.code);

        // Notify listeners (Action Bindings)
        // We clone to allow removal during iteration if needed
        this.keyDownListeners.forEach(listener => listener(e.code));
    }

    private handleKeyUp(e: KeyboardEvent) {
        this.keys.delete(e.code);
        this.keyUpListeners.forEach(listener => listener(e.code));
    }

    private handleMouseMove(e: MouseEvent) {
        if (!this.canvas) return;
        const rect = this.canvas.getBoundingClientRect();
        this.mouse = {
            x: (e.clientX - rect.left) * (INTERNAL_WIDTH / rect.width),
            y: (e.clientY - rect.top) * (INTERNAL_HEIGHT / rect.height)
        };
    }

    private handleMouseDown(e: MouseEvent) {
        if (e.button === 0) this.mouseButtons.add('MOUSE_LEFT');
        if (e.button === 2) this.mouseButtons.add('MOUSE_RIGHT');

        // Treat mouse clicks as keys for unifying checks?
        if (e.button === 0) this.keys.add('MOUSE_LEFT'); // Legacy compatibility
        if (e.button === 2) this.keys.add('MOUSE_RIGHT');
    }

    private handleMouseUp(e: MouseEvent) {
        if (e.button === 0) {
            this.mouseButtons.delete('MOUSE_LEFT');
            this.keys.delete('MOUSE_LEFT');
        }
        if (e.button === 2) {
            this.mouseButtons.delete('MOUSE_RIGHT');
            this.keys.delete('MOUSE_RIGHT');
        }
    }

    // --- API ---

    public isKeyDown(code: string): boolean {
        return this.keys.has(code);
    }

    public onKeyDown(callback: (code: string) => void) {
        this.keyDownListeners.add(callback);
        return () => this.keyDownListeners.delete(callback);
    }

    public onKeyUp(callback: (code: string) => void) {
        this.keyUpListeners.add(callback);
        return () => this.keyUpListeners.delete(callback);
    }
}

export const inputManager = InputManager.getInstance();
