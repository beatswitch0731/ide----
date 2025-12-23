/**
 * Map Types - 地图类型定义
 */

import { Vector2 } from './base';
import { DecorationType } from './enums';

export interface Decoration {
    type: DecorationType;
    x: number;
    y: number;
    scale: number;
}

export interface MapConfig {
    id: string;
    displayName: string;
    description?: string;

    // 地图尺寸（格子数）
    size: {
        width: number;
        height: number;
    };

    // 刷新点
    spawnPoints: {
        player: Vector2;
        bossAltar?: Vector2;
        levelAltars?: Vector2[];
    };

    // 建筑物配置
    buildings: Array<{
        type: string;
        position: Vector2;
        rotation?: number;
        props?: Record<string, any>;
    }>;

    // 区域定义
    zones?: Array<{
        name: string;
        type: 'safe' | 'danger' | 'boss' | 'treasure';
        bounds: {
            x: number;
            y: number;
            width: number;
            height: number;
        };
        props?: {
            noEnemySpawn?: boolean;
            enemyMultiplier?: number;
            specialEffects?: string[];
        };
    }>;

    // 配色方案
    palette: {
        GRASS_BASE?: string;
        GRASS_LIGHT?: string;
        GRASS_DARK?: string;
        TREE_TRUNK?: string;
        TREE_LIGHT?: string;
        TREE_DARK?: string;
        SKY?: string;
        [key: string]: string | undefined;
    };
}

export interface MapGenerationConfig {
    seed?: number;
    biome: 'grassland' | 'snow' | 'desert' | 'volcanic';
    treeCount?: number;
    rockCount?: number;
    waterBodies?: number;
}
