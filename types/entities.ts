/**
 * Entity Types - 实体类型定义 (扩展)
 * 
 * 新架构的实体配置类型，用于模块化的 Boss/NPC/Building 系统
 */

import { Vector2, ElementalType } from '../types';

// =====================================================================
// Boss 实体
// =====================================================================

export interface BossConfig {
    id: string;
    displayName: string;
    description?: string;

    // 基础属性
    health: number;
    damage: number;
    speed: number;
    size: { width: number; height: number };
    knockbackResistance?: number; // 0 to 1.0 (1.0 = Immune)

    // 掉落配置
    loot: {
        xp: number;
        drops: Array<{
            item: string;
            chance: number;
            quantity?: number;
        }>;
    };

    // 视觉配置
    visual?: {
        scale?: number;
        color?: string;
        palette?: Record<string, string>;
    };
}

export interface BossEntity {
    id: string;
    type: 'boss';
    bossId: string;
    config: BossConfig;

    // 运行时状态
    position: Vector2;
    velocity: Vector2;
    health: number;
    currentPhase: number;

    // AI 状态
    aiState?: string;
    target?: Vector2;
    attackCooldown?: number;
}

// =====================================================================
// NPC/Enemy 实体
// =====================================================================

export interface NPCConfig {
    id: string;
    displayName: string;
    type: 'enemy' | 'friendly' | 'neutral';

    // 基础属性
    health: number;
    damage: number;
    speed: number;
    size: { width: number; height: number };

    // 行为配置
    behavior: {
        aiType: 'chase' | 'patrol' | 'stationary' | 'flee';
        detectionRange: number;
        attackRange: number;
    };

    // 掉落配置
    loot?: {
        xp: number;
        drops: Array<{
            item: string;
            chance: number;
        }>;
    };
}

export interface NPCEntity {
    id: string;
    type: 'npc' | 'enemy';
    npcId: string;
    config: NPCConfig;

    position: Vector2;
    velocity: Vector2;
    health: number;

    aiState?: string;
    target?: Vector2;
}

// =====================================================================
// Building 实体
// =====================================================================

export interface BuildingConfig {
    id: string;
    displayName: string;
    type: 'altar' | 'dock' | 'portal' | 'decoration';

    size: { width: number; height: number };

    // 交互配置
    interactable?: boolean;
    interactionRange?: number;
    onInteract?: string; // 交互事件名称

    // 视觉配置
    visual?: {
        renderLayer?: number;
        rotation?: number;
    };
}

export interface BuildingEntity {
    id: string;
    type: 'building';
    buildingId: string;
    config: BuildingConfig;

    position: Vector2;
    rotation?: number;

    // 运行时状态
    isActive?: boolean;
    isBroken?: boolean;
}

// =====================================================================
// Character 实体 (玩家角色)
// =====================================================================

export interface CharacterConfig {
    id: string;
    displayName: string;
    class: 'iaido' | 'xuanmen' | 'gunslinger';

    // 基础属性
    baseHealth: number;
    baseDamage: number;
    baseSpeed: number;

    // 技能树
    skills: Array<{
        id: string;
        slot: number;
        unlockLevel: number;
    }>;
}

// =====================================================================
// Projectile 实体
// =====================================================================

export interface ProjectileConfig {
    id: string;
    displayName: string;

    damage: number;
    speed: number;
    lifetime: number;

    size: { width: number; height: number };

    // 行为
    behavior: {
        piercing?: boolean;
        homing?: boolean;
        explosive?: boolean;
        explosionRadius?: number;
    };

    // 视觉
    visual?: {
        color?: string;
        trailEffect?: boolean;
    };
}

export interface ProjectileEntity {
    id: string;
    type: 'projectile';
    projectileId: string;
    config: ProjectileConfig;

    position: Vector2;
    velocity: Vector2;

    owner: string; // 发射者ID
    lifetime: number;
}
