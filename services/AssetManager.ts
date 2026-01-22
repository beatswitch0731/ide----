/**
 * AssetManager - 全局资源管理器
 * 
 * 负责在游戏开始前预加载所有必要资源
 * 解决中途加载导致的卡顿问题
 */

export type AssetId =
    // Boss Sprites
    | 'BOSS_DEVIL_BOY_P1'
    | 'BOSS_DEVIL_BOY_P2'
    | 'BOSS_ROTTING_SHOGUN'
    | 'BOSS_TOXIC_TITAN'
    // VFX
    | 'VFX_TRIDENT'
    | 'VFX_RUNE'
    | 'VFX_CRATER'
    | 'VFX_VOID_SHRIEK'
    // Map
    | 'MAP_TREE1'
    | 'MAP_BUSH1'
    | 'MAP_CHERRY1'
    | 'MAP_CHERRY2'
    | 'MAP_GREEN_BUSH'
    | 'MAP_HOLLOW_TREE'
    // Effects
    | 'EFFECT_JIU_QI_SWORD';

interface AssetEntry {
    id: AssetId;
    src: string;
    chromaKey?: 'magenta' | 'black' | 'corner'; // Type of transparency processing
}

// Asset Manifest - All resources to preload
const ASSET_MANIFEST: AssetEntry[] = [
    // Devil Boy
    { id: 'BOSS_DEVIL_BOY_P1', src: '/assets/bosses/devil-boy/sprites.png', chromaKey: 'magenta' },
    { id: 'BOSS_DEVIL_BOY_P2', src: '/assets/恶魔小子/1766134813261.jpg', chromaKey: 'corner' },
    { id: 'VFX_TRIDENT', src: '/assets/恶魔小子/三叉戟.jpg', chromaKey: 'corner' },
    { id: 'VFX_RUNE', src: '/assets/bosses/devil-boy/vfx/rune_impact.png', chromaKey: 'corner' },
    { id: 'VFX_CRATER', src: '/assets/bosses/devil-boy/vfx/crater_impact.png', chromaKey: 'corner' },
    { id: 'VFX_VOID_SHRIEK', src: '/assets/bosses/devil-boy/vfx/void_shriek.png', chromaKey: 'corner' },

    // Rotting Shogun
    { id: 'BOSS_ROTTING_SHOGUN', src: '/assets/bosses/rotting-shogun/sprites.png', chromaKey: 'corner' },

    // Toxic Titan
    { id: 'BOSS_TOXIC_TITAN', src: '/assets/bosses/toxic-titan/sprites.png', chromaKey: 'corner' },

    // Map Assets
    { id: 'MAP_TREE1', src: '/assets/mapplants/Tree1a.png' },
    { id: 'MAP_BUSH1', src: '/assets/mapplants/Brush2a.png' },
    { id: 'MAP_CHERRY1', src: '/assets/mapplants/CherryBlossom1_processed.png' },
    { id: 'MAP_CHERRY2', src: '/assets/mapplants/可用资产库/CherryBlossom2.png' },
    { id: 'MAP_GREEN_BUSH', src: '/assets/mapplants/树丛_processed.png' },
    { id: 'MAP_HOLLOW_TREE', src: '/assets/mapplants/Tree1a.png' },

    // Effects
    { id: 'EFFECT_JIU_QI_SWORD', src: '/assets/effects/jiu_qi_sword.png' },
];

class AssetManagerClass {
    private static instance: AssetManagerClass;
    private cache: Map<AssetId, HTMLCanvasElement | HTMLImageElement> = new Map();
    private loadingPromise: Promise<void> | null = null;
    private progress: number = 0;
    private onProgressCallback: ((progress: number) => void) | null = null;

    private constructor() { }

    public static getInstance(): AssetManagerClass {
        if (!AssetManagerClass.instance) {
            AssetManagerClass.instance = new AssetManagerClass();
        }
        return AssetManagerClass.instance;
    }

    /**
     * Load all assets in manifest
     * @param onProgress Callback with progress 0-100
     */
    public async loadAll(onProgress?: (progress: number) => void): Promise<void> {
        if (this.loadingPromise) {
            return this.loadingPromise;
        }

        this.onProgressCallback = onProgress || null;
        this.progress = 0;

        const total = ASSET_MANIFEST.length;
        let loaded = 0;

        const loadAsset = async (entry: AssetEntry): Promise<void> => {
            try {
                const img = await this.loadImage(entry.src);

                // Process transparency if needed
                if (entry.chromaKey) {
                    const processed = this.processTransparency(img, entry.chromaKey);
                    this.cache.set(entry.id, processed);
                } else {
                    this.cache.set(entry.id, img);
                }
            } catch (e) {
                console.warn(`[AssetManager] Failed to load ${entry.id}:`, e);
                // Still count as loaded (failed), don't block others
            }

            loaded++;
            this.progress = Math.round((loaded / total) * 100);
            this.onProgressCallback?.(this.progress);
        };

        // Batch loading with concurrency control (5 parallel)
        this.loadingPromise = this.batchLoad(ASSET_MANIFEST, loadAsset, 5);
        await this.loadingPromise;

        console.log('[AssetManager] All assets loaded!');
        this.loadingPromise = null;
    }

    private async batchLoad<T>(
        items: T[],
        processFn: (item: T) => Promise<void>,
        concurrency: number
    ): Promise<void> {
        const queue = [...items];
        const executing: Promise<void>[] = [];

        while (queue.length > 0 || executing.length > 0) {
            while (executing.length < concurrency && queue.length > 0) {
                const item = queue.shift()!;
                const p = processFn(item).then(() => {
                    executing.splice(executing.indexOf(p), 1);
                });
                executing.push(p);
            }
            if (executing.length > 0) {
                await Promise.race(executing);
            }
        }
    }

    private loadImage(src: string): Promise<HTMLImageElement> {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = (e) => reject(e);
            img.src = src;
        });
    }

    /**
     * Process image transparency based on chroma key type
     */
    private processTransparency(
        img: HTMLImageElement,
        type: 'magenta' | 'black' | 'corner'
    ): HTMLCanvasElement {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(img, 0, 0);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;

        if (type === 'magenta') {
            // Remove Magenta (#FF00FF)
            for (let i = 0; i < data.length; i += 4) {
                const r = data[i], g = data[i + 1], b = data[i + 2];
                if (r > 230 && g < 30 && b > 230) {
                    data[i + 3] = 0;
                }
            }
        } else if (type === 'corner') {
            // Auto-detect from top-left corner
            const bgR = data[0], bgG = data[1], bgB = data[2];
            const limit = 40;
            for (let i = 0; i < data.length; i += 4) {
                const r = data[i], g = data[i + 1], b = data[i + 2];
                const diff = Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);
                if (diff < limit) {
                    data[i + 3] = 0;
                } else if (diff < limit * 3) {
                    data[i + 3] = Math.floor(((diff - limit) / (limit * 2)) * 255);
                }
            }
        } else {
            // Black background
            for (let i = 0; i < data.length; i += 4) {
                const r = data[i], g = data[i + 1], b = data[i + 2];
                if (r < 40 && g < 40 && b < 40) { // [FIX] Relaxed from 20 to 40
                    data[i + 3] = 0;
                }
            }
        }

        ctx.putImageData(imageData, 0, 0);
        return canvas;
    }

    /**
     * Get a preloaded asset
     */
    public get(id: AssetId): HTMLCanvasElement | HTMLImageElement | null {
        return this.cache.get(id) || null;
    }

    /**
     * Check if all assets are loaded
     */
    public isLoaded(): boolean {
        return this.progress >= 100;
    }

    /**
     * Get current progress (0-100)
     */
    public getProgress(): number {
        return this.progress;
    }
}

export const AssetManager = AssetManagerClass.getInstance();
