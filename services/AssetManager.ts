import {
    MAGE_VFX_PRELOAD_ENTRIES,
    type MageVfxAssetId,
} from '../src/features/characters/mage/MageVfxManifest';

/**
 * AssetManager - 全局资源管理器
 * 
 * 负责在游戏开始前预加载所有必要资源
 * 解决中途加载导致的卡顿问题
 */

export type AssetId =
    | MageVfxAssetId
    // Boss Sprites
    | 'BOSS_DEVIL_BOY_P1'
    | 'BOSS_DEVIL_BOY_P2'
    | 'BOSS_ROTTING_SHOGUN'
    | 'BOSS_TOXIC_TITAN'
    // VFX
    | 'VFX_TRIDENT'
    | 'VFX_RUNE'
    | 'VFX_VOID_SHRIEK'
    // Map
    | 'MAP_TREE1'
    | 'MAP_BUSH1'
    | 'MAP_CHERRY1'
    | 'MAP_CHERRY2'
    | 'MAP_GREEN_BUSH'
    | 'MAP_HOLLOW_TREE'
    // Effects
    | 'EFFECT_JIU_QI_SWORD'
    // Swordsman VFX
    | 'VFX_S1_SLASH'
    | 'VFX_S1_GATHERING'
    | 'VFX_S1_IMPACT'
    | 'VFX_HEAVENLY_SWORD'
    | 'VFX_S4_SCROLL'
    | 'VFX_S2_SWORD'
    | 'VFX_MAGE_S2_REPULSION'
    | 'VFX_MAGE_S2_RUNE'
    | 'VFX_MAGE_S3_GALAXY'
    | 'VFX_MAGE_S3_TEAR'
    | 'VFX_VOID_KANJI'
    | 'VFX_MAGE_S3_VOID_GALAXY'
    | 'VFX_MAGE_S3_TILE'
    | 'VFX_MAGE_S4_TAIJI'
    | 'ENEMY_THUNDER_DRUMMER'
    | 'VFX_MAGE_S4_SWORD'
    | 'VFX_MAGE_S4_SWORD_V2'
    | 'VFX_TAOIST_ATLAS'
    | 'ENV_DRAGON_BG'
    // Toxic Titan Skills
    | 'VFX_TOXIC_RAD_RING'
    | 'VFX_SLUDGE_BUBBLE'
    | 'VFX_SLUDGE_COLUMN'
    | 'VFX_SLUDGE_DROPLET'
    | 'VFX_TOXIC_GEYSER_V3';

interface AssetEntry {
    id: AssetId;
    src: string;
    fallbackSrcs?: readonly string[];
    optional?: boolean;
    chromaKey?: 'magenta' | 'black' | 'corner' | 'white'; // Type of transparency processing
}

// Asset Manifest - All resources to preload
const ASSET_MANIFEST: AssetEntry[] = [
    // Devil Boy
    { id: 'BOSS_DEVIL_BOY_P1', src: '/assets/bosses/devil-boy/sprites.png', chromaKey: 'magenta' },
    { id: 'BOSS_DEVIL_BOY_P2', src: '/assets/恶魔小子/1766134813261.jpg', chromaKey: 'corner' },
    { id: 'VFX_TRIDENT', src: '/assets/恶魔小子/三叉戟.jpg', chromaKey: 'corner' },
    { id: 'VFX_RUNE', src: '/assets/bosses/devil-boy/vfx/rune_impact.png', chromaKey: 'corner' },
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

    // Swordsman VFX
    { id: 'VFX_S1_SLASH', src: '/assets/vfx/s1_slash_v2.png' },
    { id: 'VFX_S1_GATHERING', src: '/assets/vfx/s1_gathering.png' },
    { id: 'VFX_S1_IMPACT', src: '/assets/vfx/s1_impact_sheet.png' },
    { id: 'VFX_HEAVENLY_SWORD', src: '/assets/mapplants/可用资产库/skysword_upscayl_5x_upscayl-standard-4x.png', chromaKey: 'white' },
    { id: 'VFX_S4_SCROLL', src: '/assets/mapplants/可用资产库/剑客/剑客s4/s4promax.png' },
    { id: 'VFX_S2_SWORD', src: '/assets/mapplants/可用资产库/剑客/剑客s2/飞剑建模.png' },

    // Mage VFX
    { id: 'VFX_MAGE_S2_REPULSION', src: '/assets/vfx/mage_s2_repulsion.png' },
    { id: 'VFX_MAGE_S2_RUNE', src: '/assets/vfx/mage_s2_rune.png' },
    { id: 'VFX_MAGE_S3_GALAXY', src: '/assets/vfx/mage_s3_galaxy_v2.png' },
    { id: 'VFX_MAGE_S3_TEAR', src: '/assets/vfx/mage_s3_tear_v2.png' },
    { id: 'VFX_VOID_KANJI', src: '/assets/vfx/void_kanji.png' },
    { id: 'VFX_MAGE_S3_VOID_GALAXY', src: '/assets/vfx/mage_s3_void_galaxy.png' },
    { id: 'VFX_MAGE_S3_TILE', src: '/assets/vfx/mage_s3_void_moon_tile.png' },
    { id: 'VFX_MAGE_S4_TAIJI', src: '/assets/vfx/mage_s4_taiji.png' },
    { id: 'ENEMY_THUNDER_DRUMMER', src: '/assets/enemies/thunder_drummer_final.png?v=3' },
    { id: 'VFX_MAGE_S4_SWORD', src: '/assets/vfx/mage_s4_sword.png' },
    { id: 'VFX_MAGE_S4_SWORD_V2', src: '/assets/vfx/tiangang_sword_v2.png' }, // 抠图脚本已除底色

    // Taoist VFX
    { id: 'VFX_TAOIST_ATLAS', src: '/assets/vfx/taoist/talisman_atlas.png' },
    ...MAGE_VFX_PRELOAD_ENTRIES,

    // Environment
    { id: 'ENV_DRAGON_BG', src: '/assets/dragon_platform/bg.png' },

    // Toxic Titan Skills
    // Toxic Titan Skills
    // Toxic Titan Skills
    { id: 'VFX_TOXIC_RAD_RING', src: '/assets/vfx/toxic_rad_wave.png' },
    { id: 'VFX_SLUDGE_BUBBLE', src: '/assets/vfx/toxic_hazard_zone.png' },
    { id: 'VFX_SLUDGE_COLUMN', src: '/assets/vfx/sludge_splash_3d.png' },
    { id: 'VFX_SLUDGE_DROPLET', src: '/assets/vfx/sludge_droplet.png' },
    { id: 'VFX_TOXIC_GEYSER_V3', src: '/assets/vfx/sludge_eruption_v6.png', chromaKey: 'corner' },
];

class AssetManagerClass {
    private static instance: AssetManagerClass;
    private cache: Map<AssetId, HTMLCanvasElement | HTMLImageElement> = new Map();
    private resolvedSources: Map<AssetId, string> = new Map();
    private loadingPromise: Promise<void> | null = null;
    private targetedLoadingPromises: Map<
        AssetId,
        Promise<HTMLCanvasElement | HTMLImageElement | null>
    > = new Map();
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

        // [OPTIMIZATION] Filter out already loaded assets to avoid redundant processing
        const remainingManifest = ASSET_MANIFEST.filter(entry => !this.cache.has(entry.id));
        const total = ASSET_MANIFEST.length;
        let loaded = total - remainingManifest.length;

        // If everything is already loaded, just fire the progress and return
        if (remainingManifest.length === 0) {
            this.progress = 100;
            this.onProgressCallback?.(100);
            return;
        }

        const loadAsset = async (entry: AssetEntry): Promise<void> => {
            // [OPTIMIZATION] Logging for significant assets
            const isLargeAsset = entry.src.includes('picked.png') || entry.src.includes('picking.mp4') || entry.id.includes('ATLAS');
            if (isLargeAsset) console.log(`[AssetManager] Processing heavy asset: ${entry.id}...`);

            try {
                const sourceCandidates = [entry.src, ...(entry.fallbackSrcs || [])];
                let img: HTMLImageElement | null = null;
                let resolvedSource: string | null = null;
                let lastError: unknown = null;
                for (const source of sourceCandidates) {
                    try {
                        img = await this.loadImage(source);
                        resolvedSource = source;
                        break;
                    } catch (error) {
                        lastError = error;
                    }
                }
                if (!img) {
                    throw lastError || new Error('No source candidates for ' + entry.id);
                }
                if (resolvedSource) this.resolvedSources.set(entry.id, resolvedSource);

                // Process transparency if needed
                if (entry.chromaKey) {
                    const processed = this.processTransparency(img, entry.chromaKey);
                    this.cache.set(entry.id, processed);
                } else {
                    this.cache.set(entry.id, img);
                }
            } catch (e) {
                if (!entry.optional) {
                    console.warn('[AssetManager] Failed to load ' + entry.id + ':', e);
                }
                // Still count as loaded (failed), don't block others
            }

            loaded++;
            this.progress = Math.round((loaded / total) * 100);
            this.onProgressCallback?.(this.progress);
        };

        // [OPTIMIZATION] Batch loading with increased concurrency control (12 parallel)
        this.loadingPromise = this.batchLoad(remainingManifest, loadAsset, 12);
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
            const timeout = window.setTimeout(() => {
                reject(new Error(`Asset load timed out: ${src}`));
            }, 8000);
            img.onload = () => {
                window.clearTimeout(timeout);
                resolve(img);
            };
            img.onerror = (e) => {
                window.clearTimeout(timeout);
                reject(e);
            };
            img.src = src;
        });
    }

    /**
     * Recover one manifest asset after a transient preload miss (for example a
     * cold dev-server timeout or an HMR session whose original loadAll() has
     * already completed). Concurrent callers share one request; renderers can
     * therefore ask for recovery without starting a request every frame.
     */
    public ensureLoaded(
        id: AssetId,
    ): Promise<HTMLCanvasElement | HTMLImageElement | null> {
        const cached = this.cache.get(id);
        if (cached) return Promise.resolve(cached);

        const pending = this.targetedLoadingPromises.get(id);
        if (pending) return pending;

        const entry = ASSET_MANIFEST.find(candidate => candidate.id === id);
        if (!entry) {
            console.warn('[AssetManager] Unknown targeted asset: ' + id);
            return Promise.resolve(null);
        }

        const request = (async (): Promise<HTMLCanvasElement | HTMLImageElement | null> => {
            const sourceCandidates = [entry.src, ...(entry.fallbackSrcs || [])];
            let lastError: unknown = null;

            for (const source of sourceCandidates) {
                // One immediate retry covers a single cold-server timeout while
                // keeping the recovery bounded and idempotent.
                for (let attempt = 0; attempt < 2; attempt += 1) {
                    try {
                        const image = await this.loadImage(source);
                        const resolved = entry.chromaKey
                            ? this.processTransparency(image, entry.chromaKey)
                            : image;
                        this.cache.set(entry.id, resolved);
                        this.resolvedSources.set(entry.id, source);
                        return resolved;
                    } catch (error) {
                        lastError = error;
                    }
                }
            }

            console.warn('[AssetManager] Failed to recover ' + entry.id + ':', lastError);
            return null;
        })();

        this.targetedLoadingPromises.set(id, request);
        const clearTargetedRequest = (): void => {
            if (this.targetedLoadingPromises.get(id) === request) {
                this.targetedLoadingPromises.delete(id);
            }
        };
        void request.then(clearTargetedRequest, clearTargetedRequest);
        return request;
    }

    /**
     * Process image transparency based on chroma key type
     */
    private processTransparency(
        img: HTMLImageElement,
        type: 'magenta' | 'black' | 'corner' | 'white'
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
        } else if (type === 'white') {
            // White background (Heavenly Sword logic)
            for (let i = 0; i < data.length; i += 4) {
                const r = data[i], g = data[i + 1], b = data[i + 2];
                // RGB > 200 considered "near white"
                if (r > 200 && g > 200 && b > 200) {
                    const minVal = Math.min(r, g, b);
                    if (minVal > 240) {
                        data[i + 3] = 0;
                    } else {
                        // Linear fade 200-240
                        const alpha = 255 - (minVal - 200) * 6;
                        data[i + 3] = Math.max(0, Math.min(255, alpha));
                    }
                }
            }
        } else {
            // Black background (Default)
            for (let i = 0; i < data.length; i += 4) {
                const r = data[i], g = data[i + 1], b = data[i + 2];
                if (r < 40 && g < 40 && b < 40) {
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

    public getResolvedSource(id: AssetId): string | null {
        return this.resolvedSources.get(id) || null;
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
