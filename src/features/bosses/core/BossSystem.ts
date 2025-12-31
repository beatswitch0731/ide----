/**
 * Boss System - Boss 战系统核心
 * 
 * 从 systems/boss/bossSystem.ts 迁移
 */

import { Entity, GameState, DecorationType, BossType, BossState, TileType, ShrineType } from '../../../../types';
import { BOSS_DEFINITIONS, getBossForMap } from '../../../../data/bosses/bossData';
import { performBossAttack } from './BossAttacks';
import { AudioSystem } from '../../../../services/audioSystem';

export const checkBossTriggers = (
    player: Entity,
    decorations: Entity[],
    enemies: Entity[],
    stats: GameState,
    triggerShake: any,
    addFloatingText: any,
    audioManager: AudioSystem
) => {
    if (enemies.some(e => e.bossType && e.bossType !== BossType.NONE)) return;
};

export const spawnBoss = (
    bossType: BossType,
    pos: { x: number, y: number },
    enemies: Entity[],
    stats: GameState,
    triggerShake: any,
    addFloatingText: any,
    audioManager: AudioSystem
) => {
    const config = BOSS_DEFINITIONS[bossType];
    const scaleMult = 1 + (stats.level * 0.5) + (Math.pow(stats.level, 2) * 0.05);
    const hp = config.hpMultiplier * scaleMult;

    addFloatingText(`⚠ ${config.title} ⚠`, pos.x, pos.y - 120, config.themeColor, 3.0);
    triggerShake(60, 60);
    audioManager.playExplosion();

    enemies.push({
        id: `BOSS_${Math.random()}`,
        type: 'enemy',
        enemyType: bossType === BossType.SHOGUN ? 'BOSS_GRASS' : (bossType === BossType.DEVIL_BOY ? 'BOSS_GRASS' : 'BOSS_ICE'),
        bossType: bossType,
        bossState: BossState.INTRO,
        pos: { ...pos },
        velocity: { x: 0, y: 0 },
        radius: config.radius,
        color: config.color,
        hp: hp,
        maxHp: hp,
        facing: 1,
        deathTimer: 0,
        specialAttackTimer: 2000,
        alpha: 0
    });

    stats.bossName = config.name;
    stats.bossHp = hp;
    stats.bossMaxHp = hp;
    stats.bossElement = bossType === BossType.SHOGUN ? 'UNDEAD' : (bossType === BossType.DEVIL_BOY ? 'VOID' : 'MACHINE');
};

export const updateBosses = (
    enemies: Entity[],
    player: Entity,
    projectiles: Entity[],
    particles: Entity[],
    stats: GameState,
    audioManager: AudioSystem,
    addFloatingText: any,
    triggerShake: any,
    timeScale: number = 1.0
) => {
    const boss = enemies.find(e => e.bossType && e.bossType !== BossType.NONE);
    if (!boss) return;

    if (boss.bossState === BossState.INTRO) {
        if (boss.alpha === undefined) boss.alpha = 0;
        boss.alpha += 0.02;
        if (boss.alpha >= 1) {
            boss.alpha = 1;
            boss.bossState = BossState.PHASE_1;
            addFloatingText("开战!", boss.pos.x, boss.pos.y - 100, '#fff', 2.0);
        }
        return;
    }

    const hpPct = boss.hp / boss.maxHp;
    const config = BOSS_DEFINITIONS[boss.bossType!];

    if (boss.bossState === BossState.PHASE_1 && config.phases[0] && hpPct < config.phases[0]) {
        boss.bossState = BossState.PHASE_2;
        addFloatingText("第二阶段!", boss.pos.x, boss.pos.y - 100, '#facc15', 2.5);
        triggerShake(30, 30);
        audioManager.playLevelUp();

        const angle = Math.atan2(player.pos.y - boss.pos.y, player.pos.x - boss.pos.x);
        player.velocity.x += Math.cos(angle) * 30;
        player.velocity.y += Math.sin(angle) * 30;
    }

    performBossAttack(boss, player, projectiles, particles, audioManager, addFloatingText, triggerShake, timeScale);
};

export const spawnBossReward = (pos: { x: number, y: number }, shrines: Entity[]) => {
    shrines.push({
        id: `shrine_legendary_${Math.random()}`,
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
