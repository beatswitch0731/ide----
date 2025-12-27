/**
 * Tree Renderer - 树木渲染模块
 * 
 * 职责: 渲染各类树木（橡树、松树、银杏、枯树等）
 * 特性: 程序化生成、缓存优化、2.5D 立体效果
 */

import { MapType } from '../../../types';

// 树木类型枚举
export enum TreeType {
    OAK = 'OAK',
    PINE = 'PINE',
    WILLOW = 'WILLOW',
    GINKGO = 'GINKGO',
    DEAD = 'DEAD',
    HOLLOW_TREE = 'HOLLOW_TREE',
    CHERRY_BLOSSOM_1 = 'CHERRY_BLOSSOM_1',
    CHERRY_BLOSSOM_2 = 'CHERRY_BLOSSOM_2'
}

// 树木渲染缓存
const treeCache: Map<string, HTMLCanvasElement> = new Map();

/**
 * 获取缓存的树木 Canvas（程序化生成）
 */
export const getCachedTree = (
    palette: any,
    mapType: MapType,
    treeType: TreeType = TreeType.OAK
): HTMLCanvasElement => {
    const key = `${palette.TREE_LIGHT}-${palette.TREE_DARK}-${palette.TREE_TRUNK}-${mapType}-${treeType}-v5`;
    if (treeCache.has(key)) return treeCache.get(key)!;

    const canvas = document.createElement('canvas');
    const size = 200;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const cx = size / 2;
    const cy = size - 30;

    // 调色板选择
    let trunkColor = palette.TREE_TRUNK || '#365314';
    let leafColor = palette.TREE_LIGHT || '#65a30d';
    let leafShadow = palette.TREE_DARK || '#1e293b';
    let leafHighlight = '#a3e635';

    if (treeType === TreeType.GINKGO) {
        trunkColor = '#57534e';
        leafColor = '#fbbf24';
        leafShadow = '#b45309';
        leafHighlight = '#fcd34d';
    }

    // 辅助函数：绘制自然树干
    const drawNaturalTrunk = (w: number, h: number) => {
        ctx.fillStyle = trunkColor;
        ctx.beginPath();
        const rootSpread = w * 1.5;
        ctx.moveTo(cx - w * 0.4, cy - h);
        ctx.quadraticCurveTo(cx - w * 0.5, cy - h * 0.5, cx - rootSpread, cy + 10);
        ctx.lineTo(cx + rootSpread, cy + 10);
        ctx.quadraticCurveTo(cx + w * 0.5, cy - h * 0.5, cx + w * 0.4, cy - h);
        ctx.closePath();
        ctx.fill();

        // 树皮纹理
        ctx.strokeStyle = 'rgba(0,0,0,0.2)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - w * 0.3, cy - h * 0.8);
        ctx.lineTo(cx - w * 0.4, cy + 5);
        ctx.stroke();
    };

    // 辅助函数：绘制体积感树冠
    const drawFoliageClump = (x: number, y: number, r: number, color: string, shadow: string, highlight: string) => {
        ctx.save();
        ctx.translate(x, y);

        // 阴影层
        ctx.fillStyle = shadow;
        ctx.beginPath();
        ctx.arc(5, 5, r, 0, Math.PI * 2);
        ctx.fill();

        // 主体积渐变
        const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.2, 0, 0, r);
        grad.addColorStop(0, highlight);
        grad.addColorStop(0.4, color);
        grad.addColorStop(1, shadow);
        ctx.fillStyle = grad;

        ctx.beginPath();
        const segments = 8;
        ctx.moveTo(r, 0);
        for (let i = 0; i <= segments; i++) {
            const angle = (i / segments) * Math.PI * 2;
            const wobble = Math.sin(angle * 5) * (r * 0.05);
            ctx.lineTo(Math.cos(angle) * (r + wobble), Math.sin(angle) * (r + wobble));
        }
        ctx.fill();

        // 叶片纹理
        ctx.fillStyle = highlight;
        for (let i = 0; i < 6; i++) {
            const angle = Math.random() * Math.PI * 2;
            const dist = Math.random() * r * 0.7;
            ctx.beginPath();
            ctx.arc(Math.cos(angle) * dist, Math.sin(angle) * dist, Math.random() * 2 + 1, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    };

    // 地面阴影
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 5, 24, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // 根据类型渲染
    if (treeType === TreeType.PINE) {
        drawNaturalTrunk(10, 80);
        const layers = 6;
        const baseW = 50, topW = 10, startY = cy - 20, endY = cy - 110;
        for (let i = 0; i < layers; i++) {
            const progress = i / layers;
            const layerY = startY - (startY - endY) * progress;
            const layerW = baseW - (baseW - topW) * progress;
            ctx.fillStyle = '#064e3b';
            ctx.beginPath();
            ctx.moveTo(cx, layerY - 15);
            ctx.lineTo(cx + layerW, layerY + 10);
            ctx.lineTo(cx, layerY + 20);
            ctx.lineTo(cx - layerW, layerY + 10);
            ctx.closePath();
            ctx.fill();
        }
    } else if (treeType === TreeType.WILLOW) {
        drawNaturalTrunk(10, 50);
        ctx.strokeStyle = leafColor;
        ctx.lineWidth = 2;
        for (let i = 0; i < 30; i++) {
            ctx.beginPath();
            ctx.moveTo(cx + (Math.random() - 0.5) * 20, cy - 50);
            ctx.bezierCurveTo(
                cx + (Math.random() - 0.5) * 60, cy - 30,
                cx + (Math.random() - 0.5) * 60, cy + 20,
                cx + (Math.random() - 0.5) * 10, cy + 30
            );
            ctx.stroke();
        }
    } else {
        // 橡树 & 银杏
        drawNaturalTrunk(16, 50);
        const clumps = [
            { x: -40, y: -70, r: 35 }, { x: 40, y: -70, r: 35 }, { x: 0, y: -95, r: 40 },
            { x: -25, y: -50, r: 35 }, { x: 25, y: -50, r: 35 }, { x: 0, y: -65, r: 45 }
        ];
        clumps.forEach(c => drawFoliageClump(cx + c.x, cy + c.y, c.r, leafColor, leafShadow, leafHighlight));

        // 冰雪覆盖
        if (mapType === MapType.ICE_WORLD && treeType !== TreeType.GINKGO) {
            ctx.fillStyle = '#f8fafc';
            clumps.forEach(c => {
                ctx.beginPath();
                ctx.arc(cx + c.x, cy + c.y - c.r * 0.7, c.r * 0.5, Math.PI, 0);
                ctx.fill();
            });
        }
    }

    treeCache.set(key, canvas);
    return canvas;
};

/**
 * 绘制枯树
 */
export const renderDeadTree = (
    ctx: CanvasRenderingContext2D,
    pos: { x: number; y: number },
    scale: number = 1.0
): void => {
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.scale(scale, scale);

    // 阴影
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(0, 5, 12, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // 树干
    ctx.fillStyle = '#292524';
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(4, 0);
    ctx.lineTo(2, -30);
    ctx.lineTo(-2, -30);
    ctx.fill();

    // 枝条
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#292524';
    ctx.lineCap = 'round';

    ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(-10, -25); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(12, -22); ctx.lineTo(14, -28); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -25); ctx.lineTo(-6, -38); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -28); ctx.lineTo(5, -40); ctx.stroke();

    ctx.restore();
};

/**
 * 绘制冰晶
 */
export const renderIceCrystal = (
    ctx: CanvasRenderingContext2D,
    pos: { x: number; y: number },
    time: number,
    scale: number = 1.0
): void => {
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.scale(scale, scale);

    const t = time * 0.002;
    const pulse = 0.9 + Math.sin(t) * 0.1;

    // 阴影
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath();
    ctx.ellipse(2, 8, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // 主晶体
    ctx.shadowColor = '#7dd3fc';
    ctx.shadowBlur = 15 * pulse;
    ctx.fillStyle = 'rgba(186, 230, 253, 0.6)';
    ctx.beginPath();
    ctx.moveTo(0, -40);
    ctx.lineTo(10, -10);
    ctx.lineTo(8, 5);
    ctx.lineTo(-8, 5);
    ctx.lineTo(-10, -10);
    ctx.closePath();
    ctx.fill();

    // 高光
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.beginPath();
    ctx.moveTo(-3, -35);
    ctx.lineTo(0, -15);
    ctx.lineTo(-5, -10);
    ctx.closePath();
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.restore();
};

/**
 * 绘制资源图片树木
 */
export const renderAssetTree = (
    ctx: CanvasRenderingContext2D,
    pos: { x: number; y: number },
    image: HTMLImageElement,
    scale: number = 1.0
): void => {
    if (!image || !image.complete || image.naturalWidth === 0) return;

    ctx.save();
    ctx.translate(pos.x, pos.y);
    const baseScale = 3.0;
    const finalScale = scale * baseScale;
    ctx.scale(finalScale, finalScale);

    // 1. 禁用图像平滑，保持像素风格
    ctx.imageSmoothingEnabled = false;

    // 2. 绘制自然阴影 (更小、更淡、更自然的过渡)
    // 减小尺寸并调淡透明度 (从 0.45 降至 0.2)，使其不再像个“黑圈”
    ctx.fillStyle = 'rgba(10, 25, 15, 0.22)';
    ctx.beginPath();
    // 尺寸从 32x12 缩减为 22x8，更紧凑地贴合树根
    ctx.ellipse(0, 2, 22, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3. 仿色调处理 (模仿原版 Tree1a 的光影感)
    // 增加亮度以适应地图，同时通过 sepia(0.2) 引入原版那种暖木头的棕黄调
    ctx.filter = 'brightness(1.1) sepia(0.25) contrast(1.1)';

    // 4. 绘制图片
    const imgW = image.naturalWidth;
    const imgH = image.naturalHeight;
    // 扎根落地
    ctx.drawImage(image, -imgW / 2, -imgH + 12, imgW, imgH);

    ctx.restore();
};

/**
 * 清除树木缓存 (用于切换调色板时)
 */
export const clearTreeCache = (): void => {
    treeCache.clear();
};
