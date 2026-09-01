/**
 * 玄士升级池。
 *
 * 普通升级只强化职业循环，不替换技能身份；传奇进化从
 * MageSkillSystem 的唯一分支定义派生，确保 UI、运行时开关和制图合同一致。
 */

import { CharacterClass, Upgrade } from '../../types';
import {
    MAGE_PASSIVE_EVOLUTIONS,
    MAGE_SKILL_SYSTEM,
    MageEvolutionDefinition,
    MageEvolutionModifier,
} from '../../src/features/characters/mage/MageSkillSystem';

type MagePhysicalUpgradeModifiers = {
    hasVoidArmor?: boolean;
    voidArmorStacks?: number;
    hasPaperClone?: boolean;
};

export const MAGE_UPGRADES: Upgrade[] = [
    {
        id: 'talisman_multi',
        name: '一气化符',
        description: '普攻灵炁符数量 +1；整轮总伤害每层提高35%，再由全部符均分（最多3层）。',
        rarity: 'COMMON',
        icon: 'copy',
        classSpecific: CharacterClass.MAGE,
        maxStacks: 3,
        apply: modifiers => {
            modifiers.extraProjectiles = (modifiers.extraProjectiles || 0) + 1;
        },
    },
    {
        id: 'cosmic_insight',
        name: '掐诀纯熟',
        description: '技能冷却缩短12%（乘算，最多3层）。',
        rarity: 'COMMON',
        icon: 'clock',
        classSpecific: CharacterClass.MAGE,
        maxStacks: 3,
        apply: modifiers => {
            modifiers.fireRateMult = (modifiers.fireRateMult || 1) * 0.88;
        },
    },
    {
        id: 'gravity_mastery',
        name: '步罡扩阵',
        description: '阵法与符术作用范围 +18%（最多3层）。',
        rarity: 'COMMON',
        icon: 'globe',
        classSpecific: CharacterClass.MAGE,
        maxStacks: 3,
        apply: modifiers => {
            modifiers.rangeMult = (modifiers.rangeMult || 1) + 0.18;
        },
    },
    {
        id: 'void_armor',
        name: '金光护体',
        description: '获得12%格挡率（最多2层）。',
        rarity: 'RARE',
        icon: 'shield',
        classSpecific: CharacterClass.MAGE,
        maxStacks: 2,
        apply: modifiers => {
            const mageModifiers = modifiers as typeof modifiers & MagePhysicalUpgradeModifiers;
            mageModifiers.blockChance = (mageModifiers.blockChance || 0) + 0.12;
            mageModifiers.hasVoidArmor = true;
            mageModifiers.voidArmorStacks = Math.min(
                2,
                (mageModifiers.voidArmorStacks || 0) + 1,
            );
        },
    },
    {
        id: 'paper_clone',
        name: '纸甲替命',
        description: '额外获得15%格挡率；不再承诺尚未实现的纸人召唤物。',
        rarity: 'RARE',
        icon: 'user',
        classSpecific: CharacterClass.MAGE,
        maxStacks: 1,
        apply: modifiers => {
            const mageModifiers = modifiers as typeof modifiers & MagePhysicalUpgradeModifiers;
            mageModifiers.blockChance = (mageModifiers.blockChance || 0) + 0.15;
            mageModifiers.hasPaperClone = true;
        },
    },
    {
        id: 'mantra_chanting',
        name: '静坛诵诀',
        description: '静止时每秒获得10%伤害与范围，最多叠加至50%；移动后清空。',
        rarity: 'EPIC',
        icon: 'mic',
        classSpecific: CharacterClass.MAGE,
        maxStacks: 1,
        apply: modifiers => {
            modifiers.hasMantraChanting = true;
        },
    },
    {
        id: 'five_elements',
        name: '五行轮转',
        description: '每5秒轮转法相：金火增伤、木回复、水使技能冷却缩短20%、土增加20%格挡率。',
        rarity: 'EPIC',
        icon: 'star',
        classSpecific: CharacterClass.MAGE,
        maxStacks: 1,
        apply: modifiers => {
            modifiers.hasFiveElements = true;
        },
    },
    {
        id: 'void_walker',
        name: '奇门遁甲',
        description: '冲刺改为短距离移宫，并在起点留下牵引敌人的小型阵眼。',
        rarity: 'EPIC',
        icon: 'wind',
        classSpecific: CharacterClass.MAGE,
        maxStacks: 1,
        apply: modifiers => {
            // 修复旧配置只写文案、不写运行时开关的问题。
            modifiers.voidWalker = true;
        },
    },
];

const EVOLUTION_ICON_BY_MODIFIER: Record<MageEvolutionModifier, string> = {
    hasSealingArray: 'zap',
    hasTalismanStorm: 'copy',
    hasVoidReflection: 'shield',
    hasGravityCrush: 'magnet',
    hasVoidGate: 'scroll',
    hasDimensionRift: 'wind',
    hasTaijiDomain: 'globe',
    hasTiangangArray: 'zap',
    hasSoulHarvest: 'scroll',
    hasChaosBarrier: 'shield',
};

const toUpgrade = (branch: MageEvolutionDefinition): Upgrade => ({
    id: branch.id,
    name: branch.name,
    description: `【${branch.combatAxis}分支】${branch.summary}`,
    rarity: 'LEGENDARY',
    icon: EVOLUTION_ICON_BY_MODIFIER[branch.modifier],
    classSpecific: CharacterClass.MAGE,
    maxStacks: 1,
    skillSlot: branch.skillSlot,
    apply: modifiers => {
        modifiers[branch.modifier] = true;
    },
});

export const MAGE_EVOLUTIONS: Upgrade[] = [
    ...MAGE_SKILL_SYSTEM.flatMap(skill => skill.evolutions.map(toUpgrade)),
    ...MAGE_PASSIVE_EVOLUTIONS.map(toUpgrade),
];
