/**
 * Game Types
 * 游戏状态和核心类型
 */

import { Vector2 } from './base';
import { WeatherType, MapType, GameEventType } from './enums';

export interface ActiveGameEvent {
    type: GameEventType;
    name: string;
    description: string;
    timeLeft: number;
    totalDuration: number;
    color: string;
}

export interface GameState {
    isPlaying: boolean;
    isPaused: boolean;
    isGameOver: boolean;
    score: number;
    wave: number;
    enemiesKilled: number;
    timeElapsed: number;
    level: number;
    xp: number;
    xpToNextLevel: number;
    weather: WeatherType;
    playerHp: number;
    playerMaxHp: number;
    activeCooldowns: Record<number, number>;
    currentDamage: number;
    currentMapType: MapType;
    bossHp: number;
    bossMaxHp: number;
    bossName?: string;
    bossElement?: string;
    dashCooldownPct: number;
    activeEvent?: ActiveGameEvent | null;
}

export interface FloatingText {
    id: string;
    text: string;
    x: number;
    y: number;
    color: string;
    life: number;
    maxLife: number;
    velocity: Vector2;
    size?: number;
}

export interface WorldTime {
    day: number;
    hour: number;
    minute: number;
}
