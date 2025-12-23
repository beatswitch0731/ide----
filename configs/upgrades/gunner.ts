/**
 * Gunner Upgrades - 枪手升级
 * 赏金猎人专属升级池
 */

import { Upgrade, CharacterClass } from '../../types';

// 普通升级池
export const GUNNER_UPGRADES: Upgrade[] = [
    {
        id: 'rate_boost',
        name: '极速扳机',
        description: '射速 +15%',
        rarity: 'COMMON',
        icon: 'zap',
        classSpecific: CharacterClass.GUNNER,
        apply: (m) => m.fireRateMult *= 0.85
    },
    {
        id: 'range_boost',
        name: '智能瞄准镜',
        description: '射程 +25%',
        rarity: 'COMMON',
        icon: 'crosshair',
        classSpecific: CharacterClass.GUNNER,
        apply: (m) => m.rangeMult += 0.25
    },
    {
        id: 'multi_shot',
        name: '分裂膛室',
        description: '投射物 +1, 伤害 -15%',
        rarity: 'EPIC',
        icon: 'copy',
        classSpecific: CharacterClass.GUNNER,
        apply: (m) => { m.extraProjectiles += 1; m.damageMult *= 0.85; }
    },
    {
        id: 'sniper',
        name: '磁轨炮模组',
        description: '伤害 +50%, 射速 -20%',
        rarity: 'EPIC',
        icon: 'target',
        classSpecific: CharacterClass.GUNNER,
        apply: (m) => { m.damageMult += 0.5; m.fireRateMult *= 1.2; }
    },
    {
        id: 'depleted_uranium',
        name: '贫铀穿甲弹',
        description: '伤害 +40%, 击退大幅提升',
        rarity: 'EPIC',
        icon: 'bomb',
        classSpecific: CharacterClass.GUNNER,
        apply: (m) => { m.damageMult += 0.4; m.knockbackMult = (m.knockbackMult || 1.0) + 1.5; }
    },

    // Legendary: Funnel System
    {
        id: 'funnel_system',
        name: '浮游炮阵列',
        description: '增加 1 个悬浮僚机 (自动索敌)',
        rarity: 'LEGENDARY',
        icon: 'zap',
        classSpecific: CharacterClass.GUNNER,
        maxStacks: 5,
        apply: (m) => m.funnelCount = (m.funnelCount || 0) + 1
    },

    // Funnel Upgrades (Require Funnel System)
    {
        id: 'funnel_overclock',
        name: '智械超频',
        description: '浮游炮攻速 +50%',
        rarity: 'RARE',
        icon: 'wind',
        classSpecific: CharacterClass.GUNNER,
        prerequisite: 'funnel_system',
        apply: (m) => m.funnelFireRateMult = (m.funnelFireRateMult || 1.0) * 1.5
    },
    {
        id: 'funnel_tesla',
        name: '特斯拉线圈',
        description: '浮游炮附带 30% 麻痹几率',
        rarity: 'EPIC',
        icon: 'zap',
        classSpecific: CharacterClass.GUNNER,
        prerequisite: 'funnel_system',
        maxStacks: 3,
        apply: (m) => m.funnelElectricChance = (m.funnelElectricChance || 0) + 0.3
    },
    {
        id: 'funnel_napalm',
        name: '白磷弹头',
        description: '浮游炮附带 30% 灼烧几率',
        rarity: 'EPIC',
        icon: 'flame',
        classSpecific: CharacterClass.GUNNER,
        prerequisite: 'funnel_system',
        maxStacks: 3,
        apply: (m) => m.funnelBurnChance = (m.funnelBurnChance || 0) + 0.3
    },
];

// 专属进化池
export const GUNNER_EVOLUTIONS: Upgrade[] = [
    {
        id: 'explosive_rounds',
        name: '亡命徒协议',
        description: '【专属】普通射击有几率触发爆炸(AoE)。子弹命中敌人后产生小范围爆破。',
        rarity: 'LEGENDARY',
        icon: 'bomb',
        classSpecific: CharacterClass.GUNNER,
        maxStacks: 1,
        apply: (m) => m.explosiveShots = true
    },
    {
        id: 'inferno_fan',
        name: '地狱枪管',
        description: '【专属】亡命连射变为100发穿透弹幕，模拟14发弹夹伤害循环(含暴击)，附带动态火光。',
        rarity: 'LEGENDARY',
        icon: 'flame',
        classSpecific: CharacterClass.GUNNER,
        maxStacks: 1,
        apply: (m) => m.fanFire = true
    },
    {
        id: 'tesla_lasso',
        name: '雷霆警长',
        description: '【专属】电磁套索持续放电，结束时引爆电磁场造成180%范围伤害 (白黄紫特效)。',
        rarity: 'LEGENDARY',
        icon: 'zap',
        classSpecific: CharacterClass.GUNNER,
        maxStacks: 1,
        apply: (m) => m.lassoShock = true
    },
    {
        id: 'quick_draw_prep',
        name: '速射准备',
        description: '【专属】冲刺后立即填装 3 发极速射击子弹，且 3 秒内换弹时间减半。',
        rarity: 'LEGENDARY',
        icon: 'wind',
        classSpecific: CharacterClass.GUNNER,
        maxStacks: 1,
        apply: (m) => { } // Logic handled in GameCanvas
    },
];
