/**
 * Skills Types - 技能和升级类型 (扩展)
 * 
 * 详细的技能配置类型，用于新架构
 */

import { CharacterClass } from '../types';

export interface Skill {
    id: string;
    name: string;
    description: string;
    cooldown: number;
    unlockLevel: number;
    icon: string;
}

export interface PlayerStats {
    maxHp: number;
    speed: number;
    damage: number;
    fireRate: number;
    range: number;
    cooldown: number;
    skillName: string;
    description: string;
    color: string;
    skills: Skill[];
}

export interface PlayerModifiers {
    damageMult: number;
    fireRateMult: number;
    speedMult: number;
    rangeMult: number;
    maxHpMult: number;
    extraProjectiles: number;
    blockChance?: number;
    executionThreshold?: number;
    funnelCount?: number;
    funnelFireRateMult?: number;
    funnelElectricChance?: number;
    funnelBurnChance?: number;
    knockbackMult?: number;
    ricochetCount?: number;
    iaidoMultiplier?: number;
    explosiveShots?: boolean;
    fanFire?: boolean;
    lassoShock?: boolean;
    hasSweetSpot?: boolean;
    hasBladeWave?: boolean;
    iaidoCyclone?: boolean;
    bladeDance?: boolean;
    windEndures?: boolean;
    // S2 Branches
    starArray?: boolean;
    mindBlade?: boolean;
    bladeAnchor?: boolean;
    bladeStorm?: boolean;
    inkTrail?: boolean;
    dragonFury?: boolean;
    // Xuanmen (Mage) Modifiers
    hasSealingArray?: boolean;
    hasVoidReflection?: boolean;
    hasVoidGate?: boolean;
    hasNebulaField?: boolean;
    hasMantraChanting?: boolean;
    hasFiveElements?: boolean;
    hasDualCultivation?: boolean;
    hasTalismanStorm?: boolean;
    hasGravityCrush?: boolean;
    hasDimensionRift?: boolean;
    hasCelestialWrath?: boolean;
    hasSpiritShield?: boolean;
    hasYinYangHarmony?: boolean;
    voidWalker?: boolean;
    // Deprecated / Legacy
    paperDoll?: boolean;
    crushingGravity?: boolean;
    starShatterer?: boolean;
    talismanStorm?: boolean;
    eventHorizon?: boolean;
    yinYangBalance?: boolean;
    essenceGrasp?: boolean;
    // Passive Evolutions
    hasSoulHarvest?: boolean;
    hasChaosBarrier?: boolean;
    soulCount?: number;
    chaosBarrierCooldown?: number;
}

export interface Upgrade {
    id: string;
    name: string;
    description: string;
    rarity: 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';
    icon: string;
    apply: (modifiers: any) => void;
    classSpecific?: CharacterClass;
    prerequisite?: string;
    maxStacks?: number;
    stat?: string;
    skillSlot?: number;
}
