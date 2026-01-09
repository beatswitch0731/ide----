/**
 * Samurai Upgrades - 居合升级 (V5)
 * 居合专属升级池
 */

import { Upgrade, CharacterClass } from '../../types';

// 普通升级池 (Common Improvements)
export const SAMURAI_UPGRADES: Upgrade[] = [
    // Common / Stat Tweaks
    {
        id: 'blade_hone',
        name: '名刀研磨',
        description: '攻击范围 +20%',
        rarity: 'COMMON',
        icon: 'sword',
        classSpecific: CharacterClass.SAMURAI,
        apply: (m) => m.rangeMult = (m.rangeMult || 1) + 0.2
    },
    {
        id: 'lightweight_grip',
        name: '轻量化刀柄',
        description: '攻击速度 +15%',
        rarity: 'COMMON',
        icon: 'wind',
        classSpecific: CharacterClass.SAMURAI,
        apply: (m) => m.fireRateMult = (m.fireRateMult || 1) * 0.85 // Lower delay = faster
    },
    {
        id: 'zanshin',
        name: '残心 (格挡)',
        description: '15% 几率完全格挡伤害并反击',
        rarity: 'RARE',
        icon: 'shield',
        classSpecific: CharacterClass.SAMURAI,
        apply: (m) => m.blockChance = (m.blockChance || 0) + 0.15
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
];

// 专属进化池 (Skill Evolutions - V5)
// skillSlot: 0=S1, 1=S2, 2=S3, 3=S4
export const SAMURAI_EVOLUTIONS: Upgrade[] = [
    // S1: Dash Branches (skillSlot: 0)
    {
        id: 'shadow_echo',
        name: '影·双生 (Shadow)',
        description: '【S1分支】冲刺留下残影，并在3秒内可再次激活回到残影位置。',
        rarity: 'LEGENDARY',
        icon: 'users',
        classSpecific: CharacterClass.SAMURAI,
        skillSlot: 0,
        maxStacks: 1,
        apply: (m) => m.shadowEcho = true
    },
    {
        id: 'ink_rider',
        name: '墨·踏浪 (Surfer)',
        description: '【S1分支】冲刺变为持续踏浪状态，移动速度大幅提升并撞击敌人。',
        rarity: 'LEGENDARY',
        icon: 'wind',
        classSpecific: CharacterClass.SAMURAI,
        skillSlot: 0,
        maxStacks: 1,
        apply: (m) => m.inkRider = true
    },

    // S2: Spirit Blades Branches (skillSlot: 1)
    // [REMOVED] Five Elements - Pending New Design
    {
        id: 's2_placeholder_1',
        name: '御剑·精通 (Coming Soon)',
        description: 'S2 分支机制正在重构中...',
        rarity: 'LEGENDARY',
        icon: 'lock',
        classSpecific: CharacterClass.SAMURAI,
        skillSlot: 1,
        maxStacks: 1,
        apply: (m) => { }
    },
    {
        id: 's2_placeholder_2',
        name: '御剑·极意 (Coming Soon)',
        description: 'S2 分支机制正在重构中...',
        rarity: 'LEGENDARY',
        icon: 'lock',
        classSpecific: CharacterClass.SAMURAI,
        skillSlot: 1,
        maxStacks: 1,
        apply: (m) => { }
    },

    // S3: Dragon Ascent Branches (skillSlot: 2)
    {
        id: 'wind_god',
        name: '秘剑·风神 (Tornado)',
        description: '【S3分支】升龙斩化为巨大的风暴，持续吸附并切割周围敌人。',
        rarity: 'LEGENDARY',
        icon: 'wind',
        classSpecific: CharacterClass.SAMURAI,
        skillSlot: 2,
        maxStacks: 1,
        apply: (m) => m.windGod = true
    },
    {
        id: 'thunder_god',
        name: '秘剑·雷神 (Thunder)',
        description: '【S3分支】升龙斩伴随落雷，对大范围敌人造成瞬间爆发伤害与眩晕。',
        rarity: 'LEGENDARY',
        icon: 'zap',
        classSpecific: CharacterClass.SAMURAI,
        skillSlot: 2,
        maxStacks: 1,
        apply: (m) => m.thunderGod = true
    },

    // S4: Ultimate Branches (skillSlot: 3)
    {
        id: 'ink_landscape',
        name: '绝景·水墨江山',
        description: '【S4分支】展开水墨山水领域，迟滞并持续杀伤范围内敌人，最后收卷造成终结伤害。',
        rarity: 'LEGENDARY',
        icon: 'image',
        classSpecific: CharacterClass.SAMURAI,
        skillSlot: 3,
        maxStacks: 1,
        apply: (m) => m.inkLandscape = true
    },
    {
        id: 'sword_tomb',
        name: '绝景·无量剑冢',
        description: '【S4分支】大招召唤无数神剑从天而降，轰炸鼠标指向的区域。',
        rarity: 'LEGENDARY',
        icon: 'download',
        classSpecific: CharacterClass.SAMURAI,
        skillSlot: 3,
        maxStacks: 1,
        apply: (m) => m.swordTomb = true
    },
    {
        id: 'heavenly_sword',
        name: '绝景·天剑降临',
        description: '【S4分支】聚集万剑化为一柄巨型天剑，跟随鼠标碾碎路径上的一切。持续期间无敌。',
        rarity: 'LEGENDARY',
        icon: 'sword',
        classSpecific: CharacterClass.SAMURAI,
        skillSlot: 3,
        maxStacks: 1,
        apply: (m) => m.heavenlySword = true
    }
];
