import { TILE_SIZE } from '@/constants';
import { TileType } from '@/types';

/**
 * TileCache - 瓦片离屏渲染缓存系统
 * 
 * 核心逻辑：
 * 1. 针对静态地形（草地、雪地等）生成一次性缓存
 * 2. 动态地形（如水面、带有实时动画的地块）依然保持实时渲染
 */
export class TileCache {
    private static cache: Map<string, HTMLCanvasElement> = new Map();

    /**
     * 获取或创建瓦片缓存
     */
    static getTile(
        tile: TileType,
        seed: number,
        palette: any,
        extraKey: string,
        renderFn: (ctx: CanvasRenderingContext2D) => void
    ): HTMLCanvasElement {
        const key = `${tile}_${seed.toFixed(10)}_${extraKey}_${palette.GRASS_BASE || palette.SNOW_BASE}`;

        if (this.cache.has(key)) {
            return this.cache.get(key)!;
        }

        // 创建离屏 Canvas
        const canvas = document.createElement('canvas');
        canvas.width = TILE_SIZE;
        canvas.height = TILE_SIZE;
        const ctx = canvas.getContext('2d', { alpha: false }); // 优化：禁用 Alpha 以提升性能

        if (ctx) {
            // 将原有的渲染逻辑应用于此上下文
            // 注意：此时 px/py 应为 0，因为是局部绘制
            ctx.save();
            renderFn(ctx);
            ctx.restore();
        }

        this.cache.set(key, canvas);
        return canvas;
    }

    /**
     * 清理缓存（在切换地图或调色板时调用）
     */
    static clear() {
        this.cache.clear();
    }
}
