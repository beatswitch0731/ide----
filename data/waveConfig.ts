/**
 * Wave configuration for Timed Mode.
 * Total duration: 20 minutes (1200 seconds)
 * Each wave lasts ~3 minutes (180 seconds) except boss waves.
 */

import { BossType } from '../types';

export interface WaveConfig {
    waveNumber: number;
    startTime: number;      // In milliseconds
    endTime: number;        // In milliseconds
    hpMultiplier: number;   // Enemy HP scaling
    damageMultiplier: number; // Enemy damage scaling
    spawnInterval: number;  // Ms between spawns (lower = faster)
    maxEnemies: number;     // Max enemies on screen
    bossSpawns?: BossType[]; // Bosses to spawn at wave start
    description: string;    // For debug/UI
}

// Total game time: 20 minutes = 1,200,000 ms
export const TIMED_MODE_DURATION = 20 * 60 * 1000; // 1,200,000 ms

// Wave transition times (in ms)
const WAVE_DURATION = 3 * 60 * 1000; // 3 minutes = 180,000 ms

export const WAVE_CONFIGS: WaveConfig[] = [
    {
        waveNumber: 1,
        startTime: 0,
        endTime: WAVE_DURATION,
        hpMultiplier: 1.0,
        damageMultiplier: 1.0,
        spawnInterval: 2000,
        maxEnemies: 20,
        description: '开局热身'
    },
    {
        waveNumber: 2,
        startTime: WAVE_DURATION,
        endTime: WAVE_DURATION * 2,
        hpMultiplier: 1.2,
        damageMultiplier: 1.1,
        spawnInterval: 1800,
        maxEnemies: 30,
        description: '渐入佳境'
    },
    {
        waveNumber: 3,
        startTime: WAVE_DURATION * 2,
        endTime: WAVE_DURATION * 3,
        hpMultiplier: 1.5,
        damageMultiplier: 1.2,
        spawnInterval: 1500,
        maxEnemies: 45,
        description: '杀意渐浓'
    },
    {
        waveNumber: 4,
        startTime: WAVE_DURATION * 3,
        endTime: WAVE_DURATION * 4,
        hpMultiplier: 2.0,
        damageMultiplier: 1.4,
        spawnInterval: 1200,
        maxEnemies: 60,
        description: '尸海狂潮'
    },
    {
        waveNumber: 5,
        startTime: WAVE_DURATION * 4,
        endTime: WAVE_DURATION * 5,
        hpMultiplier: 3.0,
        damageMultiplier: 1.5,
        spawnInterval: 1000,
        maxEnemies: 80,
        description: '绝境试炼'
    },
    {
        waveNumber: 6,
        startTime: WAVE_DURATION * 5,
        endTime: WAVE_DURATION * 6,
        hpMultiplier: 2.5, // Slightly lower since boss is present
        damageMultiplier: 1.4,
        spawnInterval: 1500,
        maxEnemies: 50,
        bossSpawns: [BossType.TOXIC_TITAN],
        description: '剧毒领主·降临'
    },
    {
        waveNumber: 7,
        startTime: WAVE_DURATION * 6,
        endTime: TIMED_MODE_DURATION,
        hpMultiplier: 3.5,
        damageMultiplier: 1.6,
        spawnInterval: 800,
        maxEnemies: 100,
        bossSpawns: [BossType.TOXIC_TITAN, BossType.TOXIC_TITAN],
        description: '双煞齐临·终焉之战'
    }
];

/**
 * Get the current wave config based on elapsed time.
 */
export const getCurrentWave = (elapsedMs: number): WaveConfig => {
    for (let i = WAVE_CONFIGS.length - 1; i >= 0; i--) {
        if (elapsedMs >= WAVE_CONFIGS[i].startTime) {
            return WAVE_CONFIGS[i];
        }
    }
    return WAVE_CONFIGS[0];
};

/**
 * Check if a wave transition just occurred.
 */
export const checkWaveTransition = (prevTimeMs: number, currentTimeMs: number): WaveConfig | null => {
    const prevWave = getCurrentWave(prevTimeMs);
    const currentWave = getCurrentWave(currentTimeMs);
    if (currentWave.waveNumber > prevWave.waveNumber) {
        return currentWave;
    }
    return null;
};
