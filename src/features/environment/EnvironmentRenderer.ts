/**
 * Environment Renderer - 环境渲染模块
 * 
 * 职责: 渲染地形、天气效果
 * 注意: 水面渲染已迁移到 WaterRenderer.ts
 */

import { WeatherType, TileType } from '../../../types';

/**
 * 渲染天气粒子
 */
export const renderWeatherParticles = (
    ctx: CanvasRenderingContext2D,
    particles: Array<{ x: number; y: number; speed: number; len: number }>,
    weather: WeatherType,
    time: number
): void => {
    // TODO: 从 GameCanvas.tsx 迁移天气渲染逻辑
};
