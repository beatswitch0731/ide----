/**
 * Samurai Upgrades - 居合升级
 * 居合专属升级池
 */

import { Upgrade, CharacterClass } from '../../types';

// 普通升级池
export const SAMURAI_UPGRADES: Upgrade[] = [
    // Common / Stat Tweaks
    {
        id: 'blade_hone',
        name: '名刀研磨',
        description: '攻击范围 +20%',
        rarity: 'COMMON',
        icon: 'sword',
        classSpecific: CharacterClass.SAMURAI,
        apply: (m) => m.rangeMult += 0.2
    },
    {
        id: 'lightweight_grip',
        name: '轻量化刀柄',
        description: '攻击速度 +15%',
        rarity: 'COMMON',
        icon: 'wind',
        classSpecific: CharacterClass.SAMURAI,
        apply: (m) => m.fireRateMult *= 0.85
    },

    // Rare Mechanics
    {
        id: 'zanshin',
        name: '残心 (格挡)',
        description: '15% 几率完全格挡伤害并反击',
        rarity: 'RARE',
        icon: 'shield',
        classSpecific: CharacterClass.SAMURAI,
        apply: (m) => m.blockChance = (m.blockChance || 0) + 0.15
    },

    // Epic Mechanics
    {
        id: 'seppuku_cull',
        name: '介错 (斩杀)',
        description: '立即处决生命值低于 20% 的非BOSS敌人',
        rarity: 'EPIC',
        icon: 'skull',
        classSpecific: CharacterClass.SAMURAI,
        maxStacks: 1,
        apply: (m) => m.executionThreshold = 0.2
    },
    {
        id: 'kendo_sweetspot',
        name: '剑道 (剑气)',
        description: '刀尖(外圈20%)造成 200% 暴击伤害',
        rarity: 'EPIC',
        icon: 'crosshair',
        classSpecific: CharacterClass.SAMURAI,
        maxStacks: 1,
        apply: (m) => m.hasSweetSpot = true
    },

    // Legendary Mechanics
    {
        id: 'ink_wave',
        name: '墨流 (剑气)',
        description: '挥刀时斩出飞行的墨水剑气 (继承攻击特效)',
        rarity: 'LEGENDARY',
        icon: 'wind',
        classSpecific: CharacterClass.SAMURAI,
        apply: (m) => m.hasBladeWave = true
    },
    {
        id: 'niten_ichiryu',
        name: '二天一流',
        description: '额外触发一次斩击 (多重攻击)',
        rarity: 'LEGENDARY',
        icon: 'copy',
        classSpecific: CharacterClass.SAMURAI,
        apply: (m) => m.extraProjectiles += 1
    },
];

// 专属进化池
export const SAMURAI_EVOLUTIONS: Upgrade[] = [
    {
        id: 'iaido_cyclone',
        name: '居合·龙卷',
        description: '【专属】居合状态下，【墨流·断空】化为一道向前移动的龙卷风，持续吸附并切割路径上的敌人。',
        rarity: 'LEGENDARY',
        icon: 'wind',
        classSpecific: CharacterClass.SAMURAI,
        maxStacks: 1,
        apply: (m) => m.iaidoCyclone = true
    },
    {
        id: 'blade_dance',
        name: '万剑归宗',
        description: '【专属】御剑数量 +5，大幅提升剑阵火力。',
        rarity: 'LEGENDARY',
        icon: 'sword',
        classSpecific: CharacterClass.SAMURAI,
        maxStacks: 1,
        apply: (m) => m.bladeDance = true
    },
    {
        id: 'wind_endures',
        name: '风难熄',
        description: '【专属】每造成 4 次伤害，触发一次风刃追击 (80% 伤害)。',
        rarity: 'LEGENDARY',
        icon: 'wind',
        classSpecific: CharacterClass.SAMURAI,
        apply: (m) => m.windEndures = true
    },
    {
        id: 'iaido_master',
        name: '居合·极意',
        description: '【专属】解锁居合架势：静止 2 秒后，下一次斩击造成 250% 伤害 (范围大幅提升)。',
        rarity: 'LEGENDARY',
        icon: 'target',
        classSpecific: CharacterClass.SAMURAI,
        maxStacks: 1,
        apply: (m) => m.iaidoMultiplier = 2.5
    },
];
