/**
 * 游戏辅助函数模块
 * 从 GameCanvas.tsx 提取的纯函数，便于复用和测试
 */

import { Entity, Vector2, FloatingText, WeatherType } from '../types';
import { INTERNAL_WIDTH, INTERNAL_HEIGHT } from '../constants';

/**
 * 检查实体是否在屏幕可视范围内
 */
export const isEntityOnScreen = (e: Entity, camera: Vector2): boolean => {
    return e.pos.x >= camera.x - 100 &&
        e.pos.x <= camera.x + INTERNAL_WIDTH + 100 &&
        e.pos.y >= camera.y - 100 &&
        e.pos.y <= camera.y + INTERNAL_HEIGHT + 100;
};

/**
 * 创建浮动文字的配置对象
 */
export const createFloatingText = (
    text: string,
    x: number,
    y: number,
    color: string,
    scale: number = 1
): FloatingText => {
    return {
        id: Math.random().toString(),
        text,
        x,
        y,
        color,
        life: 90,
        maxLife: 90,
        velocity: {
            x: (Math.random() - 0.5) * 1,
            y: -1.5 - Math.random() * scale
        }
    };
};

/**
 * 初始化天气粒子
 */
export interface WeatherParticle {
    x: number;
    y: number;
    speed: number;
    len: number;
    offset: number;
}

export interface LightShaft {
    x: number;
    width: number;
    alpha: number;
    speed: number;
}

export const initWeatherParticles = (
    weather: WeatherType
): { weatherParticles: WeatherParticle[], lightShafts: LightShaft[] } => {
    const weatherParticles: WeatherParticle[] = [];
    const lightShafts: LightShaft[] = [];

    if (weather === WeatherType.RAIN) {
        for (let i = 0; i < 300; i++) {
            weatherParticles.push({
                x: Math.random() * INTERNAL_WIDTH,
                y: Math.random() * INTERNAL_HEIGHT,
                speed: 25 + Math.random() * 10,
                len: 20 + Math.random() * 10,
                offset: Math.random() * 100
            });
        }
    } else if (weather === WeatherType.NEON_NIGHT) {
        for (let i = 0; i < 60; i++) {
            weatherParticles.push({
                x: Math.random() * INTERNAL_WIDTH,
                y: Math.random() * INTERNAL_HEIGHT,
                speed: 0.2 + Math.random() * 0.4,
                len: 2,
                offset: Math.random() * 100
            });
        }
    } else if (weather === WeatherType.SUNNY) {
        for (let i = 0; i < 8; i++) {
            lightShafts.push({
                x: Math.random() * INTERNAL_WIDTH,
                width: 80 + Math.random() * 150,
                alpha: 0.1 + Math.random() * 0.15,
                speed: 0.05 + Math.random() * 0.1
            });
        }
    }

    return { weatherParticles, lightShafts };
};

/**
 * 生成死亡粒子配置
 */
export interface DeathParticleConfig {
    shockwave: Entity;
    debris: Entity[];
}

export const createDeathParticles = (
    pos: Vector2,
    color: string,
    radius: number,
    isBoss: boolean = false
): DeathParticleConfig => {
    const shockwave: Entity = {
        id: Math.random().toString(),
        type: 'particle',
        particleType: 'SHOCKWAVE',
        pos: { ...pos },
        velocity: { x: 0, y: 0 },
        radius: 1,
        color: color,
        hp: 0,
        maxHp: 0,
        duration: isBoss ? 40 : 20,
        maxDuration: isBoss ? 40 : 20
    };

    const debris: Entity[] = [];
    const count = isBoss ? 30 : 10;
    const speed = isBoss ? 12 : 6;

    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * speed;
        debris.push({
            id: Math.random().toString(),
            type: 'particle',
            particleType: 'DEBRIS',
            pos: {
                x: pos.x + (Math.random() - 0.5) * radius,
                y: pos.y + (Math.random() - 0.5) * radius
            },
            velocity: {
                x: Math.cos(angle) * dist,
                y: Math.sin(angle) * dist
            },
            radius: Math.random() * (radius * 0.4) + 2,
            color: color,
            hp: 0,
            maxHp: 0,
            duration: 30 + Math.random() * 20,
            rotation: Math.random() * Math.PI * 2,
            rotationSpeed: (Math.random() - 0.5) * 0.5
        });
    }

    return { shockwave, debris };
};

/**
 * 生成普通粒子
 */
export const createParticles = (
    pos: Vector2,
    color: string,
    count: number,
    speed: number,
    size: number = 3
): Entity[] => {
    const particles: Entity[] = [];
    for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const vel = Math.random() * speed;
        particles.push({
            id: Math.random().toString(),
            type: 'particle',
            pos: { ...pos },
            velocity: { x: Math.cos(angle) * vel, y: Math.sin(angle) * vel },
            radius: Math.random() * size + 1,
            color: color,
            hp: 0,
            maxHp: 0,
            duration: 20 + Math.random() * 20,
            maxDuration: 40
        });
    }
    return particles;
};
