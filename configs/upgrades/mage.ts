/**
 * Mage (Xuanmen) Upgrades - 玄门升级
 * 玄门术士专属升级池
 */

import { Upgrade, CharacterClass } from '../../types';

// 普通升级池
export const MAGE_UPGRADES: Upgrade[] = [
    // Common
    {
        id: 'talisman_multi',
        name: '符箓倍增',
        description: '符咒数量 +1',
        rarity: 'COMMON',
        icon: 'copy',
        classSpecific: CharacterClass.MAGE,
        apply: (m) => m.extraProjectiles = (m.extraProjectiles || 0) + 1
    },
    {
        id: 'cosmic_insight',
        name: '宇宙洞见',
        description: '技能冷却缩短 15%',
        rarity: 'COMMON',
        icon: 'clock',
        classSpecific: CharacterClass.MAGE,
        apply: (m) => m.fireRateMult = (m.fireRateMult || 1) * 0.85
    },
    {
        id: 'gravity_mastery',
        name: '引力精通',
        description: '技能范围 +20%',
        rarity: 'COMMON',
        icon: 'globe',
        classSpecific: CharacterClass.MAGE,
        apply: (m) => m.rangeMult = (m.rangeMult || 1) + 0.2
    },

    // Rare - New Mechanics
    {
        id: 'void_armor',
        name: '虚空护甲',
        description: '受到伤害时 20% 几率免疫 (闪避)',
        rarity: 'RARE',
        icon: 'shield',
        classSpecific: CharacterClass.MAGE,
        apply: (m) => m.blockChance = (m.blockChance || 0) + 0.2
    },
    {
        id: 'paper_clone',
        name: '纸人替身',
        description: '闪避率 +15%，闪避时在原地留下一个嘲讽敌人的纸人。',
        rarity: 'RARE',
        icon: 'user',
        classSpecific: CharacterClass.MAGE,
        maxStacks: 1,
        apply: (m) => { m.blockChance = (m.blockChance || 0) + 0.15; m.paperDoll = true; }
    },

    // Epic - Playstyle Altering
    {
        id: 'mantra_chanting',
        name: '真言咏唱',
        description: '静止不动时，每秒提升 10% 伤害与范围 (最高 50%)，移动后重置。',
        rarity: 'EPIC',
        icon: 'mic',
        classSpecific: CharacterClass.MAGE,
        maxStacks: 1,
        apply: (m) => m.hasMantraChanting = true
    },
    {
        id: 'five_elements',
        name: '五行流转',
        description: '获得周期性元素Buff (金木水火土)，每 5 秒切换一次，提供不同增益。',
        rarity: 'EPIC',
        icon: 'star',
        classSpecific: CharacterClass.MAGE,
        maxStacks: 1,
        apply: (m) => m.hasFiveElements = true
    },
    {
        id: 'void_walker',
        name: '虚空行者',
        description: '冲刺变为短距离瞬移，并在起点留下一个小型黑洞牵引敌人。',
        rarity: 'EPIC',
        icon: 'wind',
        classSpecific: CharacterClass.MAGE,
        maxStacks: 1,
        apply: (m) => { /* Logic in GameCanvas */ }
    },
];

// 专属进化池 - Skill-Specific Branches
export const MAGE_EVOLUTIONS: Upgrade[] = [
    // S1 Evolutions (定魂咒) - skillSlot: 0
    {
        id: 'nine_seal',
        name: '临兵斗者·雷罚',
        description: '【技能1进化】定魂咒叠满9层触发【九字真言】，从天际劈下金色天雷，造成巨额范围伤害并眩晕1秒。',
        rarity: 'LEGENDARY',
        icon: 'zap',
        classSpecific: CharacterClass.MAGE,
        maxStacks: 1,
        skillSlot: 0,
        apply: (m) => m.hasSealingArray = true
    },
    {
        id: 'talisman_storm',
        name: '符咒风暴',
        description: '【技能1进化】定魂咒引爆时，每个标记向周围最近3个敌人释放连锁闪电，造成50%伤害。',
        rarity: 'LEGENDARY',
        icon: 'zap',
        classSpecific: CharacterClass.MAGE,
        maxStacks: 1,
        skillSlot: 0,
        apply: (m) => m.hasTalismanStorm = true
    },

    // S2 Evolutions (神罗天征) - skillSlot: 1
    {
        id: 'celestial_repel',
        name: '神罗天征·逆',
        description: '【技能2进化】神罗天征释放斥力波时，将敌人弹幕**反弹**为追踪紫色飞剑。',
        rarity: 'LEGENDARY',
        icon: 'shield',
        classSpecific: CharacterClass.MAGE,
        maxStacks: 1,
        skillSlot: 1,
        apply: (m) => m.hasVoidReflection = true
    },
    {
        id: 'gravity_crush',
        name: '万有引力·碎',
        description: '【技能2进化】神罗天征中心点产生压缩力场，敌人被持续吸向中心并受到挤压伤害。',
        rarity: 'LEGENDARY',
        icon: 'magnet',
        classSpecific: CharacterClass.MAGE,
        maxStacks: 1,
        skillSlot: 1,
        apply: (m) => m.hasGravityCrush = true
    },

    // S3 Evolutions (星落虚空印) - skillSlot: 2
    {
        id: 'void_gate',
        name: '虚空之门',
        description: '【技能3进化】星落虚空印演化为传送门，持续从中召唤自动索敌的紫色灵剑。',
        rarity: 'LEGENDARY',
        icon: 'magnet',
        classSpecific: CharacterClass.MAGE,
        maxStacks: 1,
        skillSlot: 2,
        apply: (m) => m.hasVoidGate = true
    },
    {
        id: 'dimension_rift',
        name: '次元裂隙',
        description: '【技能3进化】按下技能键可瞬移至虚空印位置，并在两点之间形成切割一切的空间裂缝。',
        rarity: 'LEGENDARY',
        icon: 'wind',
        classSpecific: CharacterClass.MAGE,
        maxStacks: 1,
        skillSlot: 2,
        apply: (m) => m.hasDimensionRift = true
    },

    // S4 Evolutions (地爆天星) - skillSlot: 3
    {
        id: 'nebula_genesis',
        name: '星云创生',
        description: '【技能4进化】地爆天星爆炸后残留一片紫色星云领域，敌人持续受损，自身速度大幅提升。',
        rarity: 'LEGENDARY',
        icon: 'globe',
        classSpecific: CharacterClass.MAGE,
        maxStacks: 1,
        skillSlot: 3,
        apply: (m) => m.hasNebulaField = true
    },
    {
        id: 'celestial_wrath',
        name: '天罚陨石雨',
        description: '【技能4进化】地爆天星爆炸后，在原位置召唤持续3秒的陨石雨轰炸敌人。',
        rarity: 'LEGENDARY',
        icon: 'flame',
        classSpecific: CharacterClass.MAGE,
        maxStacks: 1,
        skillSlot: 3,
        apply: (m) => m.hasCelestialWrath = true
    },

    // Passive Evolutions (被动) - skillSlot: 4
    {
        id: 'soul_harvest',
        name: '灵魂收割',
        description: '【被动进化】击杀敌人时吸收其灵魂，每10个灵魂永久提升1%伤害(最高50%)。灵魂环绕玩家形成护盾。',
        rarity: 'LEGENDARY',
        icon: 'skull',
        classSpecific: CharacterClass.MAGE,
        maxStacks: 1,
        skillSlot: 4,
        apply: (m) => m.hasSoulHarvest = true
    },
    {
        id: 'chaos_barrier',
        name: '混沌护盾',
        description: '【被动进化】受到致命伤害时触发混沌护盾，免疫2秒并对周围敌人造成反伤。冷却60秒。',
        rarity: 'LEGENDARY',
        icon: 'shield',
        classSpecific: CharacterClass.MAGE,
        maxStacks: 1,
        skillSlot: 4,
        apply: (m) => m.hasChaosBarrier = true
    },
];
