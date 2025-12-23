/**
 * Mountain Renderer - 山脉渲染模块
 * 
 * 职责: 渲染山脉、悬崖、岩石地形
 * 特性: 连续无缝渲染、像素艺术风格
 */

import { TILE_SIZE } from '../../../constants';

// 配色常量
const MOUNTAIN_PALETTE = {
    GRASS_BASE: '#5D9F45',    // 草地基色
    GRASS_LIGHT: '#9CCB5B',   // 草地高光
    ROCK_BASE: '#634938',     // 岩石基色
    ROCK_SHADOW: '#3E2D24',   // 岩石阴影
    ROCK_LIGHT: '#8D6F53'     // 岩石高光
};

export interface INeighbors {
    n: boolean;
    s: boolean;
    e: boolean;
    w: boolean;
    ne: boolean;
    nw: boolean;
    se: boolean;
    sw: boolean;
}

/**
 * 渲染山脉顶部（草地平台）
 */
export const renderMountain = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    seed: number,
    palette: any,
    neighbors?: INeighbors
): void => {
    const px = Math.floor(x);
    const py = Math.floor(y);
    const { GRASS_BASE, GRASS_LIGHT } = MOUNTAIN_PALETTE;

    // 草地平台基础
    ctx.fillStyle = GRASS_BASE;
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);

    // 草丛纹理
    const numTufts = 8;
    for (let i = 0; i < numTufts; i++) {
        const tx = px + (seed * 17 + i * 13) % (TILE_SIZE - 4);
        const ty = py + (seed * 23 + i * 7) % (TILE_SIZE - 4);

        ctx.fillStyle = GRASS_LIGHT;
        ctx.fillRect(tx, ty, 2, 2);
        ctx.fillRect(tx + 2, ty - 1, 1, 2);
    }

    // 南侧边缘高光
    if (neighbors && !neighbors.s) {
        ctx.fillStyle = GRASS_LIGHT;
        ctx.fillRect(px, py + TILE_SIZE - 3, TILE_SIZE, 3);

        ctx.fillStyle = '#C2D686';
        ctx.fillRect(px, py + TILE_SIZE - 4, TILE_SIZE, 1);
    }

    // 侧面阴影
    if (neighbors) {
        if (!neighbors.w) {
            ctx.fillStyle = 'rgba(0,0,0,0.2)';
            ctx.fillRect(px, py, 4, TILE_SIZE);
        }
        if (!neighbors.e) {
            ctx.fillStyle = 'rgba(0,0,0,0.2)';
            ctx.fillRect(px + TILE_SIZE - 4, py, 4, TILE_SIZE);
        }
    }
};

/**
 * 渲染悬崖（山脉南侧断面）
 */
export const renderCliff = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    seed: number
): void => {
    const px = Math.floor(x);
    const py = Math.floor(y);
    const { GRASS_BASE, GRASS_LIGHT, ROCK_BASE, ROCK_SHADOW, ROCK_LIGHT } = MOUNTAIN_PALETTE;

    const cliffHeight = TILE_SIZE * 0.6;
    const baseY = py + TILE_SIZE - cliffHeight;

    // 岩石基底
    ctx.fillStyle = ROCK_BASE;
    ctx.fillRect(px, baseY, TILE_SIZE, cliffHeight);

    // 柱状纹理
    const colWidth = 10;
    const cols = Math.floor(TILE_SIZE / colWidth);

    for (let i = 0; i < cols; i++) {
        const cx = px + i * colWidth;
        const colSeed = (seed + i * 13) % 100;
        const jitterY = (colSeed % 4) - 2;

        ctx.fillStyle = colSeed % 3 === 0 ? ROCK_LIGHT : ROCK_BASE;
        ctx.fillRect(cx, baseY + jitterY, colWidth, cliffHeight - jitterY);

        // 垂直裂缝
        ctx.fillStyle = ROCK_SHADOW;
        ctx.fillRect(cx + colWidth - 2, baseY, 2, cliffHeight);

        // 水平裂纹
        if (colSeed % 2 === 0) {
            const crackY = baseY + 10 + (colSeed % 20);
            ctx.fillRect(cx + 2, crackY, colWidth - 4, 2);
        }
    }

    // 草地悬挂边缘
    ctx.fillStyle = GRASS_BASE;
    const overhangCount = Math.floor(TILE_SIZE / 4);
    for (let i = 0; i < overhangCount; i++) {
        const ox = px + i * 4;
        const len = 2 + ((seed + i * 7) % 4);
        ctx.fillRect(ox, baseY, 4, len);
    }

    // 底部投影
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(px, baseY + cliffHeight - 5, TILE_SIZE, 10);
};

/**
 * 渲染废墟石柱
 */
export const renderRuinPillar = (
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
    ctx.ellipse(3, 10, 15, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 石柱主体
    ctx.fillStyle = '#78716c';
    ctx.beginPath();
    ctx.moveTo(-10, 5);
    ctx.lineTo(-8, -40);
    ctx.lineTo(8, -40);
    ctx.lineTo(10, 5);
    ctx.closePath();
    ctx.fill();

    // 暗面
    ctx.fillStyle = '#57534e';
    ctx.beginPath();
    ctx.moveTo(0, 5);
    ctx.lineTo(0, -40);
    ctx.lineTo(8, -40);
    ctx.lineTo(10, 5);
    ctx.closePath();
    ctx.fill();

    // 顶部破损
    ctx.fillStyle = '#a8a29e';
    ctx.beginPath();
    ctx.moveTo(-8, -40);
    ctx.lineTo(-5, -45);
    ctx.lineTo(3, -42);
    ctx.lineTo(8, -40);
    ctx.lineTo(-8, -40);
    ctx.closePath();
    ctx.fill();

    // 裂缝
    ctx.strokeStyle = '#292524';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-3, -35);
    ctx.lineTo(-5, -15);
    ctx.lineTo(-2, 0);
    ctx.stroke();

    ctx.restore();
};

/**
 * 向后兼容别名 - drawMountain
 * @deprecated 请使用 renderMountain
 */
export const drawMountain = renderMountain;

/**
 * 向后兼容别名 - drawCliff
 * @deprecated 请使用 renderCliff
 */
export const drawCliff = renderCliff;
