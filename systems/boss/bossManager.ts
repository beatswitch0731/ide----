/**
 * Boss Manager - 简化版 Boss 战系统
 * 
 * 触发流程：
 * 1. 击杀 50 敌人后，地图上的触发道具变为可交互状态
 * 2. 玩家走到道具位置并按 E 键交互
 * 3. 播放 1.5 秒全屏过场动画
 * 4. Boss 在玩家附近安全位置生成
 * 5. 进入战斗
 */

import { Entity, GameState, BossType, BossState, TileType, ShrineType, Vector2 } from '../../types';
import { BOSS_DEFINITIONS } from '../../data/bosses/bossData';
import { performBossAttack } from './bossAttacks';
import { TILE_SIZE, MAP_WIDTH, MAP_HEIGHT } from '../../constants';

// Use 'any' for audio manager to support different implementations
type AudioManagerType = any;

// Boss 管理器状态
export interface BossManagerState {
    propActivated: boolean;         // 道具是否已激活（击杀数 >= 50）
    introActive: boolean;           // 是否正在播放入场动画
    introProgress: number;          // 入场动画进度 (0-1)
    introStartTime: number;         // 入场动画开始时间
    bossSpawned: boolean;           // Boss 是否已生成
    bossDefeated: boolean;          // Boss 是否已被击杀
    bossName: string;               // Boss 名称
    bossQuote: string;              // Boss 登场台词
    currentBossType: BossType;      // 当前正在处理的 Boss 类型 [NEW]
}

const KILL_THRESHOLD = 50;          // 激活道具所需击杀数
const INTRO_DURATION = 1500;        // 入场动画时长 (毫秒)
const PROP_INTERACTION_RADIUS = 80; // 道具交互范围

// 创建初始状态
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

/**
 * 检查道具是否应该激活
 */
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

/**
 * 检查玩家是否可以与道具交互
 */
export const canInteractWithProp = (
    state: BossManagerState,
    player: Entity,
    propPos: Vector2
): boolean => {
    if (!state.propActivated || state.bossSpawned || state.introActive) return false;

    const dist = Math.hypot(player.pos.x - propPos.x, player.pos.y - propPos.y);
    return dist < PROP_INTERACTION_RADIUS;
};

/**
 * 开始 Boss 入场动画
 */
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
    state.currentBossType = bossType; // Store the type for spawning later
};

/**
 * 更新入场动画进度
 */
export const updateBossIntro = (
    state: BossManagerState,
    now: number
): boolean => {
    if (!state.introActive) return false;

    const elapsed = now - state.introStartTime;
    state.introProgress = Math.min(1, elapsed / INTRO_DURATION);

    if (state.introProgress >= 1) {
        state.introActive = false;
        return true; // 动画结束，应该生成 Boss
    }
    return false;
};

/**
 * 在安全位置生成 Boss
 */
export const findSafeSpawnPosition = (
    player: Entity,
    map: TileType[][]
): Vector2 => {
    // 在玩家周围 300-500px 范围内寻找安全位置
    for (let attempt = 0; attempt < 30; attempt++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = 300 + Math.random() * 200;
        const x = player.pos.x + Math.cos(angle) * dist;
        const y = player.pos.y + Math.sin(angle) * dist;

        // 检查该位置是否在陆地上
        const tileX = Math.floor(x / TILE_SIZE);
        const tileY = Math.floor(y / TILE_SIZE);

        // 边界检查
        if (tileX < 0 || tileX >= MAP_WIDTH || tileY < 0 || tileY >= MAP_HEIGHT) continue;

        const tile = map[tileY]?.[tileX];
        if (tile === TileType.GRASS || tile === TileType.SAND) {
            return { x, y };
        }
    }

    // 兜底：直接在玩家前方生成
    return { x: player.pos.x + 300, y: player.pos.y };
};

/**
 * 生成 Boss
 */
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
        enemyType: 'BOSS_GRASS', // 默认外观
        bossType: bossType,
        bossState: BossState.PHASE_1, // 直接进入战斗状态
        pos: { ...pos },
        velocity: { x: 0, y: 0 },
        radius: config.radius,
        color: config.color,
        hp: hp,
        maxHp: hp,
        facing: 1,
        deathTimer: 0,
        specialAttackTimer: 2000,
        alpha: 1 // 已经通过入场动画显示，不需要淡入
    });

    state.bossSpawned = true;
    stats.bossName = config.name;
    stats.bossHp = hp;
    stats.bossMaxHp = hp;
    stats.bossElement = 'UNDEAD';
};

/**
 * 更新 Boss 状态和 AI
 */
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
    timeScale: number = 1.0 // NEW: Pause support
): void => {
    // CRITICAL: Early exit if paused
    if (timeScale <= 0) return;

    const boss = enemies.find(e => e.bossType && e.bossType !== BossType.NONE);
    if (!boss) return;

    // 阶段切换
    const hpPct = boss.hp / boss.maxHp;
    const config = BOSS_DEFINITIONS[boss.bossType!];

    if (boss.bossState === BossState.PHASE_1 && config?.phases[0] && hpPct < config.phases[0]) {
        boss.bossState = BossState.PHASE_2;
        addFloatingText("第二阶段!", boss.pos.x, boss.pos.y - 100, '#facc15', 2.5);
        triggerShake(30, 30);
        audioManager.playLevelUp();

        // 推开玩家
        const angle = Math.atan2(player.pos.y - boss.pos.y, player.pos.x - boss.pos.x);
        player.velocity.x += Math.cos(angle) * 30;
        player.velocity.y += Math.sin(angle) * 30;
    }

    // 检查 Boss 死亡
    if (boss.hp <= 0 && !state.bossDefeated) {
        state.bossDefeated = true;
        addFloatingText("BOSS 击杀!", boss.pos.x, boss.pos.y - 120, '#22c55e', 3.0);
        return;
    }

    // AI 攻击 - NOW PASSES timeScale
    if (boss.hp > 0) {
        performBossAttack(boss, player, projectiles, particles, audioManager, addFloatingText, triggerShake, timeScale);
    }
};

/**
 * 生成 Boss 奖励
 */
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

/**
 * 渲染 Boss 入场动画（在 GameCanvas 中调用）
 */
export const renderBossIntro = (
    ctx: CanvasRenderingContext2D,
    state: BossManagerState,
    width: number,
    height: number
): void => {
    if (!state.introActive) return;

    const progress = state.introProgress;

    // 1. 全屏暗化遮罩
    const overlayAlpha = Math.min(0.8, progress * 2); // 快速达到 80%
    ctx.fillStyle = `rgba(0, 0, 0, ${overlayAlpha})`;
    ctx.fillRect(0, 0, width, height);

    // 2. Boss 名称（超大字体）
    if (progress > 0.1) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // 名称缩放动画
        const nameScale = Math.min(1, (progress - 0.1) * 3);
        ctx.font = `bold ${64 * nameScale}px Arial`;
        ctx.fillStyle = '#ef4444';
        ctx.shadowColor = '#ef4444';
        ctx.shadowBlur = 20;
        ctx.fillText(`⚠ ${state.bossName} ⚠`, width / 2, height / 2 - 60);

        ctx.restore();
    }

    // 3. 登场台词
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

    // 4. 进度提示
    if (progress > 0.7) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.font = '24px Arial';
        ctx.fillStyle = `rgba(255, 255, 255, ${(progress - 0.7) * 3})`;
        ctx.fillText('准备战斗...', width / 2, height / 2 + 120);
        ctx.restore();
    }
};
