/**
 * Boss Registry - Boss 注册表
 * 
 * 集中管理所有 Boss 实体的配置和逻辑
 * 使用动态导入实现按需加载
 */

import { devilBoyConfig } from './devil-boy/config';
import { rottingShogunConfig } from './rotting-shogun/config';
import { toxicTitanConfig } from './toxic-titan/config';
import { frostHeteromorphConfig } from './frost-heteromorph/config';

export interface BossRegistryEntry {
    config: any;
    logic: () => Promise<any>;
    render: () => Promise<any>;
    attacks: () => Promise<any>;
}

export const bossRegistry: Record<string, BossRegistryEntry> = {
    'devil-boy': {
        config: devilBoyConfig,
        logic: () => import('./devil-boy/logic'),
        render: () => import('./devil-boy/render'),
        attacks: () => import('./devil-boy/attacks')
    },

    'rotting-shogun': {
        config: rottingShogunConfig,
        logic: () => import('./rotting-shogun/logic'),
        render: () => import('./rotting-shogun/render'),
        attacks: () => import('./rotting-shogun/attacks')
    },

    'toxic-titan': {
        config: toxicTitanConfig,
        logic: () => import('./toxic-titan/logic'),
        render: () => import('./toxic-titan/render'),
        attacks: () => import('./toxic-titan/attacks')
    },

    'frost-heteromorph': {
        config: frostHeteromorphConfig,
        logic: () => import('./frost-heteromorph/logic'),
        render: () => import('./frost-heteromorph/render'),
        attacks: () => import('./frost-heteromorph/attacks')
    },
};

/**
 * 根据 ID 获取 Boss 配置
 */
export const getBossConfig = (bossId: string) => {
    const entry = bossRegistry[bossId];
    if (!entry) {
        throw new Error(`Boss not found: ${bossId}`);
    }
    return entry.config;
};

/**
 * 动态加载 Boss 逻辑
 */
export const loadBossLogic = async (bossId: string) => {
    const entry = bossRegistry[bossId];
    if (!entry) {
        throw new Error(`Boss not found: ${bossId}`);
    }
    return await entry.logic();
};

/**
 * 动态加载 Boss 渲染
 */
export const loadBossRender = async (bossId: string) => {
    const entry = bossRegistry[bossId];
    if (!entry) {
        throw new Error(`Boss not found: ${bossId}`);
    }
    return await entry.render();
};

/**
 * 获取所有已注册的 Boss ID
 */
export const getAllBossIds = () => {
    return Object.keys(bossRegistry);
};
