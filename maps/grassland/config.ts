/**
 * Grassland Map Configuration
 * 翠绿草原地图配置
 * 
 * 数据驱动的地图定义示例
 */

import { MapConfig } from '../../types/maps';
import { TILE_SIZE } from '../../constants';

export const grasslandMapConfig: MapConfig = {
    id: 'grassland-rogue',
    displayName: '翠绿草原',
    description: '生机勃勃的草原，适合初学者探索',

    // 地图尺寸（格子数）
    size: {
        width: 100,    // 100 tiles wide
        height: 100    // 100 tiles high
    },

    // 刷新点（像素坐标）
    spawnPoints: {
        player: { x: 10 * TILE_SIZE, y: 10 * TILE_SIZE },

        bossAltar: { x: 50 * TILE_SIZE, y: 50 * TILE_SIZE },

        levelAltars: [
            { x: 30 * TILE_SIZE, y: 30 * TILE_SIZE },
            { x: 70 * TILE_SIZE, y: 70 * TILE_SIZE },
            { x: 30 * TILE_SIZE, y: 70 * TILE_SIZE }
        ]
    },

    // 建筑物配置
    buildings: [
        {
            type: 'boss-altar',
            position: { x: 50 * TILE_SIZE, y: 50 * TILE_SIZE },
            rotation: 0,
            props: {
                isActive: true,
                bossId: 'devil-boy'  // <- 关联到 Devil Boy Boss
            }
        },
        {
            type: 'level-altar',
            position: { x: 30 * TILE_SIZE, y: 30 * TILE_SIZE },
            rotation: 0,
            props: { isActive: true }
        },
        {
            type: 'level-altar',
            position: { x: 70 * TILE_SIZE, y: 70 * TILE_SIZE },
            rotation: 0,
            props: { isActive: true }
        },
        {
            type: 'dock',
            position: { x: 80 * TILE_SIZE, y: 40 * TILE_SIZE },
            rotation: 0,
            props: {}
        }
    ],

    // 区域定义
    zones: [
        {
            name: '出生安全区',
            type: 'safe',
            bounds: {
                x: 0,
                y: 0,
                width: 20,
                height: 20
            },
            props: {
                noEnemySpawn: true,
                specialEffects: ['heal_aura']
            }
        },
        {
            name: 'Boss 领域',
            type: 'boss',
            bounds: {
                x: 40,
                y: 40,
                width: 20,
                height: 20
            },
            props: {
                noEnemySpawn: true,
                specialEffects: ['ominous_fog']
            }
        },
        {
            name: '危险森林',
            type: 'danger',
            bounds: {
                x: 60,
                y: 60,
                width: 30,
                height: 30
            },
            props: {
                enemyMultiplier: 2.0,
                specialEffects: ['dark_ambiance']
            }
        }
    ],

    // 配色方案
    palette: {
        GRASS_BASE: '#166534',
        GRASS_LIGHT: '#22c55e',
        GRASS_DARK: '#14532d',
        GRASS_SHADOW: '#052e16',

        TREE_TRUNK: '#365314',
        TREE_LIGHT: '#65a30d',
        TREE_DARK: '#1e3a0f',

        DIRT_LIGHT: '#92400e',
        DIRT_DARK: '#78350f',

        WATER: '#0ea5e9',
        WATER_DARK: '#0284c7',

        SKY: '#0ea5e9',

        ACCENT: '#fbbf24',
        PEBBLE: '#78716c'
    }
};
