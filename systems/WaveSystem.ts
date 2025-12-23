/**
 * WaveSystem - Manages wave progression and enemy spawning for Timed Mode.
 * 
 * Design Goals:
 * 1. Decouple wave logic from GameCanvas.tsx
 * 2. Provide clean API for wave state queries
 * 3. Handle boss spawn triggers
 */

import { Entity, BossType, GameMode } from '../types';
import { WAVE_CONFIGS, WaveConfig, getCurrentWave, checkWaveTransition, TIMED_MODE_DURATION } from '../data/waveConfig';

export interface WaveState {
    gameMode: GameMode;
    currentWave: number;
    timeElapsedMs: number;
    timeRemainingMs: number;
    waveConfig: WaveConfig;
    isVictory: boolean;
    pendingBossSpawns: BossType[];
    waveJustChanged: boolean;
}

export class WaveSystem {
    private gameMode: GameMode;
    private startTime: number = 0;
    private currentWaveNumber: number = 1;
    private previousTimeMs: number = 0;
    private pendingBossSpawns: BossType[] = [];
    private waveJustChanged: boolean = false;
    private bossesSpawnedThisWave: boolean = false;

    constructor(gameMode: GameMode) {
        this.gameMode = gameMode;
        this.startTime = Date.now();
    }

    /**
     * Reset the wave system for a new game.
     */
    reset(gameMode: GameMode): void {
        this.gameMode = gameMode;
        this.startTime = Date.now();
        this.currentWaveNumber = 1;
        this.previousTimeMs = 0;
        this.pendingBossSpawns = [];
        this.waveJustChanged = false;
        this.bossesSpawnedThisWave = false;
    }

    /**
     * Update wave state based on elapsed time.
     * Should be called every game loop frame.
     */
    update(deltaMs: number): WaveState {
        const now = Date.now();
        const elapsedMs = now - this.startTime;

        // Clear flags from previous frame
        this.waveJustChanged = false;
        this.pendingBossSpawns = [];

        // For Endless/Rogue mode, just return basic state
        if (this.gameMode !== GameMode.TIMED) {
            return {
                gameMode: this.gameMode,
                currentWave: Math.floor(elapsedMs / 60000) + 1, // Simple wave based on minutes
                timeElapsedMs: elapsedMs,
                timeRemainingMs: Infinity,
                waveConfig: WAVE_CONFIGS[0], // Use base config
                isVictory: false,
                pendingBossSpawns: [],
                waveJustChanged: false
            };
        }

        // Timed Mode Logic
        const currentConfig = getCurrentWave(elapsedMs);
        const transition = checkWaveTransition(this.previousTimeMs, elapsedMs);

        if (transition) {
            this.waveJustChanged = true;
            this.currentWaveNumber = transition.waveNumber;
            this.bossesSpawnedThisWave = false;

            // Queue boss spawns for this wave
            if (transition.bossSpawns && transition.bossSpawns.length > 0) {
                this.pendingBossSpawns = [...transition.bossSpawns];
            }
        }

        this.previousTimeMs = elapsedMs;

        // Check victory condition
        const isVictory = elapsedMs >= TIMED_MODE_DURATION;

        return {
            gameMode: this.gameMode,
            currentWave: this.currentWaveNumber,
            timeElapsedMs: elapsedMs,
            timeRemainingMs: Math.max(0, TIMED_MODE_DURATION - elapsedMs),
            waveConfig: currentConfig,
            isVictory,
            pendingBossSpawns: this.pendingBossSpawns,
            waveJustChanged: this.waveJustChanged
        };
    }

    /**
     * Get current wave config for enemy spawning.
     */
    getSpawnConfig(): { hpMult: number; dmgMult: number; spawnInterval: number; maxEnemies: number } {
        const elapsedMs = Date.now() - this.startTime;
        const config = getCurrentWave(elapsedMs);
        return {
            hpMult: config.hpMultiplier,
            dmgMult: config.damageMultiplier,
            spawnInterval: config.spawnInterval,
            maxEnemies: config.maxEnemies
        };
    }

    /**
     * Consume pending boss spawns (should be called after spawning).
     */
    consumeBossSpawns(): void {
        this.pendingBossSpawns = [];
        this.bossesSpawnedThisWave = true;
    }

    /**
     * Format time remaining as MM:SS string.
     */
    static formatTime(ms: number): string {
        const totalSeconds = Math.max(0, Math.floor(ms / 1000));
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
}
