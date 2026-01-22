/**
 * Boss Manager - Boss 战管理器
 * 
 * 从 systems/boss/bossManager.ts 迁移
 */

import { Entity, GameState, BossType, BossState, TileType, ShrineType, Vector2 } from '@/types';
import { BOSS_DEFINITIONS } from '@/data/bosses/bossData';
import { performBossAttack } from './BossAttacks';
import { TILE_SIZE, MAP_WIDTH, MAP_HEIGHT } from '@/constants';

type AudioManagerType = any;

export interface BossManagerState {
    propActivated: boolean;
    introActive: boolean;
    introProgress: number;
    introStartTime: number;
    bossSpawned: boolean;
    bossDefeated: boolean;
    bossName: string;
    bossQuote: string;
    currentBossType: BossType;
}

const KILL_THRESHOLD = 50;
const INTRO_DURATION = 1500;
const PROP_INTERACTION_RADIUS = 80;

export const createBossManagerState = (): BossManagerState => ({
    propActivated: false,
    introActive: false,
    introProgress: 0,
    introStartTime: 0,
    bossSpawned: false,
    bossDefeated: false,
    bossName: '',
    bossQuote: '',
    currentBossType: BossType.NONE
});

export const checkPropActivation = (
    state: BossManagerState,
    killCount: number
): boolean => {
    if (state.propActivated) return true;
    if (killCount >= KILL_THRESHOLD) {
        state.propActivated = true;
        return true;
    }
    return false;
};

export const canInteractWithProp = (
    state: BossManagerState,
    player: Entity,
    propPos: Vector2
): boolean => {
    if (!state.propActivated || state.bossSpawned || state.introActive) return false;

    const dist = Math.hypot(player.pos.x - propPos.x, player.pos.y - propPos.y);
    return dist < PROP_INTERACTION_RADIUS;
};

export const startBossIntro = (
    state: BossManagerState,
    bossType: BossType,
    now: number
): void => {
    const config = BOSS_DEFINITIONS[bossType];

    state.introActive = true;
    state.introStartTime = now;
    state.introProgress = 0;
    state.bossName = config?.name || '未知 Boss';
    state.bossQuote = config?.quote || '感受愤怒吧！';
    state.currentBossType = bossType;
};

export const updateBossIntro = (
    state: BossManagerState,
    now: number
): boolean => {
    if (!state.introActive) return false;

    const elapsed = now - state.introStartTime;
    state.introProgress = Math.min(1, elapsed / INTRO_DURATION);

    if (state.introProgress >= 1) {
        state.introActive = false;
        return true;
    }
    return false;
};

export const findSafeSpawnPosition = (
    player: Entity,
    map: TileType[][]
): Vector2 => {
    for (let attempt = 0; attempt < 30; attempt++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = 300 + Math.random() * 200;
        const x = player.pos.x + Math.cos(angle) * dist;
        const y = player.pos.y + Math.sin(angle) * dist;

        const tileX = Math.floor(x / TILE_SIZE);
        const tileY = Math.floor(y / TILE_SIZE);

        if (tileX < 0 || tileX >= MAP_WIDTH || tileY < 0 || tileY >= MAP_HEIGHT) continue;

        const tile = map[tileY]?.[tileX];
        if (tile === TileType.GRASS || tile === TileType.SAND) {
            return { x, y };
        }
    }

    return { x: player.pos.x + 300, y: player.pos.y };
};

export const spawnBoss = (
    state: BossManagerState,
    bossType: BossType,
    pos: Vector2,
    enemies: Entity[],
    stats: GameState,
    triggerShake: (intensity: number, duration: number) => void,
    addFloatingText: (text: string, x: number, y: number, color: string, scale: number) => void,
    audioManager: AudioManagerType
): void => {
    const config = BOSS_DEFINITIONS[bossType];
    if (!config) {
        console.error('[BossManager] Unknown boss type:', bossType);
        return;
    }

    const scaleMult = 1 + (stats.level * 0.5) + (Math.pow(stats.level, 2) * 0.05);
    const hp = config.hpMultiplier * scaleMult;

    triggerShake(60, 60);
    audioManager.playExplosion();

    enemies.push({
        id: `BOSS_${Date.now()}`,
        type: 'enemy',
        enemyType: 'BOSS_GRASS',
        bossType: bossType,
        bossState: BossState.PHASE_1,
        pos: { ...pos },
        velocity: { x: 0, y: 0 },
        radius: config.radius,
        color: config.color,
        hp: hp,
        maxHp: hp,
        facing: 1,
        deathTimer: 0,
        specialAttackTimer: 2000,
        alpha: 1,
        modifiers: {} as any // [FIX] Initialize modifiers to prevent render crash
    });

    state.bossSpawned = true;
    stats.bossName = config.name;
    stats.bossHp = hp;
    stats.bossMaxHp = hp;
    stats.bossElement = 'UNDEAD';
};

export const updateBoss = (
    state: BossManagerState,
    enemies: Entity[],
    player: Entity,
    projectiles: Entity[],
    particles: Entity[],
    stats: GameState,
    audioManager: AudioManagerType,
    addFloatingText: (text: string, x: number, y: number, color: string, scale: number) => void,
    triggerShake: (intensity: number, duration: number) => void,
    timeScale: number = 1.0
): void => {
    if (timeScale <= 0) return;

    const boss = enemies.find(e => e.bossType && e.bossType !== BossType.NONE);
    if (!boss) return;

    const hpPct = boss.hp / boss.maxHp;
    const config = BOSS_DEFINITIONS[boss.bossType!];

    if (boss.bossState === BossState.PHASE_1 && config?.phases[0] && hpPct < config.phases[0]) {
        boss.bossState = BossState.PHASE_2;
        addFloatingText("第二阶段!", boss.pos.x, boss.pos.y - 100, '#facc15', 2.5);
        triggerShake(30, 30);
        audioManager.playLevelUp();

        const angle = Math.atan2(player.pos.y - boss.pos.y, player.pos.x - boss.pos.x);
        player.velocity.x += Math.cos(angle) * 30;
        player.velocity.y += Math.sin(angle) * 30;
    }

    if (boss.hp <= 0 && !state.bossDefeated) {
        state.bossDefeated = true;
        addFloatingText("BOSS 击杀!", boss.pos.x, boss.pos.y - 120, '#22c55e', 3.0);
        return;
    }

    if (boss.hp > 0) {
        // [REMOVED] Redundant performBossAttack call.
        // Boss logic is already being updated by BossSystem.updateBosses() in GameCanvas.tsx.
        // Keeping this one causes 2x speed and jitter.
    }
};

export const spawnBossReward = (pos: Vector2, shrines: Entity[]): void => {
    shrines.push({
        id: `shrine_legendary_${Date.now()}`,
        type: 'shrine',
        shrineType: ShrineType.LEGENDARY,
        pos: { ...pos },
        velocity: { x: 0, y: 0 },
        radius: 30,
        color: '#facc15',
        hp: 1, maxHp: 1,
        shrineUsed: false
    });
};

export const renderBossIntro = (
    ctx: CanvasRenderingContext2D,
    state: BossManagerState,
    width: number,
    height: number
): void => {
    if (!state.introActive) return;

    const progress = state.introProgress;

    const overlayAlpha = Math.min(0.8, progress * 2);
    ctx.fillStyle = `rgba(0, 0, 0, ${overlayAlpha})`;
    ctx.fillRect(0, 0, width, height);

    if (progress > 0.1) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const nameScale = Math.min(1, (progress - 0.1) * 3);
        ctx.font = `bold ${64 * nameScale}px Arial`;
        ctx.fillStyle = '#ef4444';
        ctx.shadowColor = '#ef4444';
        ctx.shadowBlur = 20;
        ctx.fillText(`⚠ ${state.bossName} ⚠`, width / 2, height / 2 - 60);

        ctx.restore();
    }

    if (progress > 0.3) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        const quoteAlpha = Math.min(1, (progress - 0.3) * 2);
        ctx.font = '32px Arial';
        ctx.fillStyle = `rgba(255, 255, 255, ${quoteAlpha})`;
        ctx.fillText(`"${state.bossQuote}"`, width / 2, height / 2 + 40);

        ctx.restore();
    }

    if (progress > 0.7) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.font = '24px Arial';
        ctx.fillStyle = `rgba(255, 255, 255, ${(progress - 0.7) * 3})`;
        ctx.fillText('准备战斗...', width / 2, height / 2 + 120);
        ctx.restore();
    }
};
