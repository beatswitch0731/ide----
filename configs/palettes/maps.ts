/**
 * Map Palettes
 * 地图调色板配置
 */

import { MapType, WeatherType } from '../../types';

export const MAP_PALETTES: Record<MapType, Record<WeatherType, any>> = {
    [MapType.GRASSLAND]: {
        [WeatherType.SUNNY]: {
            BG: '#3b82f6',
            GRASS_VARIANTS: ['#4d7c0f', '#528014', '#47730e', '#568418', '#4f7d11'],
            GRASS: '#4d7c0f', GRASS_LIGHT: '#65a30d', GRASS_SHADOW: '#365314',
            DIRT: '#b45309', DIRT_LIGHT: '#d97706', DIRT_SPEC: '#57534e', PEBBLE: '#78716c',
            LEAF_VARIANTS: ['#d97706', '#b45309', '#65a30d', '#a16207', '#84cc16'],
            FLOWER_VARIANTS: ['#fef08a', '#fecaca', '#e9d5ff', '#fed7aa'],
            WATER: '#0ea5e9', WATER_LIGHT: '#7dd3fc', WATER_DEEP: '#0369a1', WATER_SHORE: '#7dd3fc', WATER_FOAM: 'rgba(255,255,255,0.3)',
            MOUNTAIN: '#475569', MOUNTAIN_SHADOW: '#334155', MOUNTAIN_LIGHT: '#64748b', MOUNTAIN_HIGHLIGHT: '#f1f5f9', MOUNTAIN_SIDE: '#475569', MOUNTAIN_TOP: '#64748b',
            TREE_DARK: '#1e293b', TREE_LIGHT: '#65a30d', TREE_TRUNK: '#365314',
            TINT: 'rgba(255, 240, 200, 0.05)'
        },
        [WeatherType.RAIN]: {
            BG: '#1e293b',
            GRASS_VARIANTS: ['#3f6212', '#3a5a11', '#426813'],
            GRASS: '#3f6212', GRASS_LIGHT: '#4d7c0f', GRASS_SHADOW: '#020617',
            DIRT: '#78350f', DIRT_LIGHT: '#92400e', DIRT_SPEC: '#1e293b', PEBBLE: '#475569',
            LEAF_VARIANTS: ['#3f6212', '#14532d'], FLOWER_VARIANTS: ['#93c5fd'],
            WATER: '#1d4ed8', WATER_LIGHT: '#3b82f6', WATER_DEEP: '#1e3a8a', WATER_SHORE: '#3b82f6', WATER_FOAM: 'rgba(255,255,255,0.2)',
            MOUNTAIN: '#1e293b', MOUNTAIN_SHADOW: '#0f172a', MOUNTAIN_LIGHT: '#334155', MOUNTAIN_HIGHLIGHT: '#94a3b8', MOUNTAIN_SIDE: '#1e293b', MOUNTAIN_TOP: '#334155',
            TREE_DARK: '#0f172a', TREE_LIGHT: '#3f6212', TREE_TRUNK: '#14532d',
            TINT: 'rgba(10, 20, 40, 0.3)'
        },
        [WeatherType.NEON_NIGHT]: {
            BG: '#020617',
            GRASS_VARIANTS: ['#0f172a', '#11192e', '#0d1526'],
            GRASS: '#0f172a', GRASS_LIGHT: '#1e293b', GRASS_SHADOW: '#000000',
            DIRT: '#334155', DIRT_LIGHT: '#475569', DIRT_SPEC: '#000', PEBBLE: '#1e293b',
            LEAF_VARIANTS: ['#1e1b4b', '#312e81'], FLOWER_VARIANTS: ['#4c1d95'],
            WATER: '#312e81', WATER_LIGHT: '#4338ca', WATER_DEEP: '#1e1b4b', WATER_SHORE: '#4338ca', WATER_FOAM: 'rgba(129, 140, 248, 0.1)',
            MOUNTAIN: '#0f172a', MOUNTAIN_SHADOW: '#020617', MOUNTAIN_LIGHT: '#1e293b', MOUNTAIN_HIGHLIGHT: '#374151', MOUNTAIN_SIDE: '#020617', MOUNTAIN_TOP: '#1e1b4b',
            TREE_DARK: '#000000', TREE_LIGHT: '#172554', TREE_TRUNK: '#020617',
            TINT: 'rgba(0, 0, 0, 0.5)'
        },
        [WeatherType.BLOOD_MOON]: {
            BG: '#2a0a0a',
            GRASS_VARIANTS: ['#450a0a', '#5c1010', '#3b0606'],
            GRASS: '#450a0a', GRASS_LIGHT: '#7f1d1d', GRASS_SHADOW: '#000000',
            DIRT: '#450a0a', DIRT_LIGHT: '#7f1d1d', DIRT_SPEC: '#991b1b', PEBBLE: '#222',
            LEAF_VARIANTS: ['#991b1b', '#ef4444'], FLOWER_VARIANTS: ['#ef4444'],
            WATER: '#7f1d1d', WATER_LIGHT: '#ef4444', WATER_DEEP: '#2a0a0a', WATER_SHORE: '#ef4444', WATER_FOAM: 'rgba(239, 68, 68, 0.2)',
            MOUNTAIN: '#2a0a0a', MOUNTAIN_SHADOW: '#000', MOUNTAIN_LIGHT: '#450a0a', MOUNTAIN_HIGHLIGHT: '#ef4444', MOUNTAIN_SIDE: '#2a0a0a', MOUNTAIN_TOP: '#450a0a',
            TREE_DARK: '#000', TREE_LIGHT: '#7f1d1d', TREE_TRUNK: '#2a0a0a',
            TINT: 'rgba(100, 0, 0, 0.3)'
        },
        [WeatherType.FOG]: {
            BG: '#94a3b8',
            GRASS_VARIANTS: ['#4d7c0f', '#528014', '#47730e'],
            GRASS: '#4d7c0f', GRASS_LIGHT: '#65a30d', GRASS_SHADOW: '#365314',
            GRASS_BASE: '#4d7c0f', GRASS_DARK: '#365314',
            DIRT: '#78350f', DIRT_LIGHT: '#92400e', DIRT_SPEC: '#57534e', PEBBLE: '#78716c',
            LEAF_VARIANTS: ['#92400e', '#a16207'], FLOWER_VARIANTS: ['#fef9c3', '#fecaca'],
            WATER: '#0ea5e9', WATER_LIGHT: '#7dd3fc', WATER_DEEP: '#0369a1', WATER_SHORE: '#7dd3fc', WATER_FOAM: 'rgba(255,255,255,0.2)',
            MOUNTAIN: '#475569', MOUNTAIN_SHADOW: '#334155', MOUNTAIN_LIGHT: '#64748b', MOUNTAIN_HIGHLIGHT: '#cbd5e1', MOUNTAIN_SIDE: '#475569', MOUNTAIN_TOP: '#64748b',
            TREE_DARK: '#1e293b', TREE_LIGHT: '#65a30d', TREE_TRUNK: '#365314',
            TINT: 'rgba(148, 163, 184, 0.15)'
        }
    },
    [MapType.ICE_WORLD]: {
        [WeatherType.SUNNY]: {
            BG: '#f0f9ff',
            GRASS_VARIANTS: ['#cbd5e1', '#d1d9e6', '#c4cbd9'],
            GRASS: '#cbd5e1', GRASS_SHADOW: '#94a3b8', GRASS_LIGHT: '#f1f5f9',
            DIRT: '#64748b', DIRT_LIGHT: '#94a3b8', DIRT_SPEC: '#475569', PEBBLE: '#334155',
            LEAF_VARIANTS: ['#94a3b8'], FLOWER_VARIANTS: ['#e0f2fe'],
            WATER: '#bae6fd', WATER_SHORE: '#e0f2fe', WATER_DEEP: '#7dd3fc', WATER_LIGHT: '#e0f2fe', WATER_FOAM: 'rgba(255,255,255,0.5)',
            MOUNTAIN: '#475569', MOUNTAIN_SHADOW: '#334155', MOUNTAIN_LIGHT: '#64748b', MOUNTAIN_HIGHLIGHT: '#ffffff', MOUNTAIN_SIDE: '#475569', MOUNTAIN_TOP: '#f8fafc',
            TREE_DARK: '#1e293b', TREE_LIGHT: '#cbd5e1', TREE_TRUNK: '#475569',
            TINT: 'rgba(255, 255, 255, 0.0)'
        },
        [WeatherType.RAIN]: {
            BG: '#e2e8f0',
            GRASS_VARIANTS: ['#94a3b8', '#99aabf', '#8f9db0'],
            GRASS: '#94a3b8', GRASS_SHADOW: '#64748b', GRASS_LIGHT: '#cbd5e1', DIRT_SPEC: '#334155', PEBBLE: '#1e293b',
            DIRT: '#475569', DIRT_LIGHT: '#64748b',
            LEAF_VARIANTS: ['#64748b'], FLOWER_VARIANTS: ['#bae6fd'],
            WATER: '#7dd3fc', WATER_SHORE: '#bae6fd', WATER_DEEP: '#38bdf8', WATER_LIGHT: '#bae6fd', WATER_FOAM: 'rgba(255,255,255,0.4)',
            MOUNTAIN: '#1e293b', MOUNTAIN_SHADOW: '#0f172a', MOUNTAIN_LIGHT: '#334155', MOUNTAIN_HIGHLIGHT: '#cbd5e1', MOUNTAIN_SIDE: '#1e293b', MOUNTAIN_TOP: '#334155',
            TREE_DARK: '#0f172a', TREE_LIGHT: '#94a3b8', TREE_TRUNK: '#1e293b',
            TINT: 'rgba(200, 220, 255, 0.1)'
        },
        [WeatherType.NEON_NIGHT]: {
            BG: '#020617',
            GRASS_VARIANTS: ['#0f172a', '#11192e'],
            GRASS: '#0f172a', GRASS_SHADOW: '#020617', GRASS_LIGHT: '#1e293b', DIRT_SPEC: '#000', PEBBLE: '#000',
            DIRT: '#334155', DIRT_LIGHT: '#475569',
            LEAF_VARIANTS: ['#1e1b4b'], FLOWER_VARIANTS: ['#172554'],
            WATER: '#1d4ed8', WATER_SHORE: '#3b82f6', WATER_DEEP: '#172554', WATER_LIGHT: '#3b82f6', WATER_FOAM: 'rgba(59, 130, 246, 0.2)',
            MOUNTAIN: '#020617', MOUNTAIN_SHADOW: '#000', MOUNTAIN_LIGHT: '#1e293b', MOUNTAIN_HIGHLIGHT: '#374151', MOUNTAIN_SIDE: '#020617', MOUNTAIN_TOP: '#1e3a8a',
            TREE_DARK: '#000000', TREE_LIGHT: '#1e3a8a', TREE_TRUNK: '#020617',
            TINT: 'rgba(2, 6, 23, 0.4)'
        },
        [WeatherType.BLOOD_MOON]: {
            BG: '#2a0a0a',
            GRASS_VARIANTS: ['#450a0a', '#5c1010'],
            GRASS: '#450a0a', GRASS_SHADOW: '#1a0505', GRASS_LIGHT: '#5c1010', DIRT_SPEC: '#000', PEBBLE: '#000',
            DIRT: '#2a0a0a', DIRT_LIGHT: '#450a0a',
            LEAF_VARIANTS: ['#7f1d1d'], FLOWER_VARIANTS: ['#ef4444'],
            WATER: '#450a0a', WATER_SHORE: '#7f1d1d', WATER_DEEP: '#2a0a0a', WATER_LIGHT: '#7f1d1d', WATER_FOAM: 'rgba(239, 68, 68, 0.4)',
            MOUNTAIN: '#1a0505', MOUNTAIN_SHADOW: '#000', MOUNTAIN_LIGHT: '#450a0a', MOUNTAIN_HIGHLIGHT: '#ef4444', MOUNTAIN_SIDE: '#1a0505', MOUNTAIN_TOP: '#450a0a',
            TREE_DARK: '#000', TREE_LIGHT: '#7f1d1d', TREE_TRUNK: '#1a0505',
            TINT: 'rgba(100, 0, 0, 0.3)'
        },
        [WeatherType.FOG]: {
            BG: '#cbd5e1',
            GRASS_VARIANTS: ['#cbd5e1', '#d1d9e6'],
            GRASS: '#cbd5e1', GRASS_SHADOW: '#94a3b8', GRASS_LIGHT: '#f1f5f9',
            DIRT: '#64748b', DIRT_LIGHT: '#94a3b8', DIRT_SPEC: '#475569', PEBBLE: '#334155',
            LEAF_VARIANTS: ['#94a3b8'], FLOWER_VARIANTS: ['#e0f2fe'],
            WATER: '#bae6fd', WATER_SHORE: '#e0f2fe', WATER_DEEP: '#7dd3fc', WATER_LIGHT: '#e0f2fe', WATER_FOAM: 'rgba(255,255,255,0.3)',
            MOUNTAIN: '#475569', MOUNTAIN_SHADOW: '#334155', MOUNTAIN_LIGHT: '#64748b', MOUNTAIN_HIGHLIGHT: '#ffffff', MOUNTAIN_SIDE: '#475569', MOUNTAIN_TOP: '#f8fafc',
            TREE_DARK: '#1e293b', TREE_LIGHT: '#cbd5e1', TREE_TRUNK: '#475569',
            TINT: 'rgba(203, 213, 225, 0.2)'
        }
    },
    [MapType.DRAGON_PLATFORM]: {
        [WeatherType.SUNNY]: {
            BG: '#e0f2fe', GRASS_VARIANTS: ['#e0f2fe', '#f0f9ff'], GRASS: '#e0f2fe', GRASS_LIGHT: '#f0f9ff', GRASS_SHADOW: '#bae6fd',
            DIRT: '#94a3b8', DIRT_LIGHT: '#cbd5e1', DIRT_SPEC: '#64748b', PEBBLE: '#475569',
            LEAF_VARIANTS: ['#7dd3fc'], FLOWER_VARIANTS: ['#a5f3fc'],
            WATER: '#38bdf8', WATER_LIGHT: '#7dd3fc', WATER_DEEP: '#0284c7', WATER_SHORE: '#bae6fd', WATER_FOAM: 'rgba(255,255,255,0.5)',
            MOUNTAIN: '#64748b', MOUNTAIN_SHADOW: '#475569', MOUNTAIN_LIGHT: '#94a3b8', MOUNTAIN_HIGHLIGHT: '#f1f5f9', MOUNTAIN_SIDE: '#64748b', MOUNTAIN_TOP: '#e2e8f0',
            TREE_DARK: '#334155', TREE_LIGHT: '#7dd3fc', TREE_TRUNK: '#475569',
            TINT: 'rgba(186, 230, 253, 0.1)'
        },
        [WeatherType.RAIN]: {
            BG: '#e0f2fe', GRASS_VARIANTS: ['#bae6fd'], GRASS: '#bae6fd', GRASS_LIGHT: '#e0f2fe', GRASS_SHADOW: '#7dd3fc',
            DIRT: '#64748b', DIRT_LIGHT: '#94a3b8', DIRT_SPEC: '#475569', PEBBLE: '#334155',
            LEAF_VARIANTS: ['#7dd3fc'], FLOWER_VARIANTS: ['#38bdf8'],
            WATER: '#0284c7', WATER_LIGHT: '#38bdf8', WATER_DEEP: '#0369a1', WATER_SHORE: '#7dd3fc', WATER_FOAM: 'rgba(255,255,255,0.3)',
            MOUNTAIN: '#475569', MOUNTAIN_SHADOW: '#334155', MOUNTAIN_LIGHT: '#64748b', MOUNTAIN_HIGHLIGHT: '#cbd5e1', MOUNTAIN_SIDE: '#475569', MOUNTAIN_TOP: '#94a3b8',
            TREE_DARK: '#1e293b', TREE_LIGHT: '#38bdf8', TREE_TRUNK: '#334155',
            TINT: 'rgba(186, 230, 253, 0.2)'
        },
        [WeatherType.NEON_NIGHT]: {
            BG: '#0f172a', GRASS_VARIANTS: ['#1e293b'], GRASS: '#1e293b', GRASS_LIGHT: '#334155', GRASS_SHADOW: '#0f172a',
            DIRT: '#1e293b', DIRT_LIGHT: '#334155', DIRT_SPEC: '#0f172a', PEBBLE: '#020617',
            LEAF_VARIANTS: ['#22d3ee'], FLOWER_VARIANTS: ['#06b6d4'],
            WATER: '#0891b2', WATER_LIGHT: '#22d3ee', WATER_DEEP: '#0e7490', WATER_SHORE: '#67e8f9', WATER_FOAM: 'rgba(34, 211, 238, 0.3)',
            MOUNTAIN: '#0f172a', MOUNTAIN_SHADOW: '#020617', MOUNTAIN_LIGHT: '#1e293b', MOUNTAIN_HIGHLIGHT: '#06b6d4', MOUNTAIN_SIDE: '#0f172a', MOUNTAIN_TOP: '#22d3ee',
            TREE_DARK: '#020617', TREE_LIGHT: '#22d3ee', TREE_TRUNK: '#0f172a',
            TINT: 'rgba(6, 182, 212, 0.15)'
        },
        [WeatherType.BLOOD_MOON]: {
            BG: '#e0f2fe', GRASS_VARIANTS: ['#e0f2fe'], GRASS: '#e0f2fe', GRASS_LIGHT: '#f0f9ff', GRASS_SHADOW: '#bae6fd',
            DIRT: '#94a3b8', DIRT_LIGHT: '#cbd5e1', DIRT_SPEC: '#64748b', PEBBLE: '#475569',
            LEAF_VARIANTS: ['#7dd3fc'], FLOWER_VARIANTS: ['#a5f3fc'],
            WATER: '#38bdf8', WATER_LIGHT: '#7dd3fc', WATER_DEEP: '#0284c7', WATER_SHORE: '#bae6fd', WATER_FOAM: 'rgba(255,255,255,0.5)',
            MOUNTAIN: '#64748b', MOUNTAIN_SHADOW: '#475569', MOUNTAIN_LIGHT: '#94a3b8', MOUNTAIN_HIGHLIGHT: '#f1f5f9', MOUNTAIN_SIDE: '#64748b', MOUNTAIN_TOP: '#e2e8f0',
            TREE_DARK: '#334155', TREE_LIGHT: '#7dd3fc', TREE_TRUNK: '#475569',
            TINT: 'rgba(186, 230, 253, 0.1)'
        },
        [WeatherType.FOG]: {
            BG: '#f0f9ff', GRASS_VARIANTS: ['#e0f2fe'], GRASS: '#e0f2fe', GRASS_LIGHT: '#f0f9ff', GRASS_SHADOW: '#bae6fd',
            DIRT: '#cbd5e1', DIRT_LIGHT: '#e2e8f0', DIRT_SPEC: '#94a3b8', PEBBLE: '#64748b',
            LEAF_VARIANTS: ['#bae6fd'], FLOWER_VARIANTS: ['#e0f2fe'],
            WATER: '#7dd3fc', WATER_LIGHT: '#bae6fd', WATER_DEEP: '#38bdf8', WATER_SHORE: '#e0f2fe', WATER_FOAM: 'rgba(255,255,255,0.6)',
            MOUNTAIN: '#94a3b8', MOUNTAIN_SHADOW: '#64748b', MOUNTAIN_LIGHT: '#cbd5e1', MOUNTAIN_HIGHLIGHT: '#ffffff', MOUNTAIN_SIDE: '#94a3b8', MOUNTAIN_TOP: '#f8fafc',
            TREE_DARK: '#475569', TREE_LIGHT: '#bae6fd', TREE_TRUNK: '#64748b',
            TINT: 'rgba(240, 249, 255, 0.3)'
        }
    },
    [MapType.TRAINING_GRID]: {
        [WeatherType.SUNNY]: {
            BG: '#0f172a', GRASS_VARIANTS: ['#1e293b'], GRASS: '#1e293b', GRASS_LIGHT: '#334155', GRASS_SHADOW: '#0f172a',
            DIRT: '#1e293b', DIRT_LIGHT: '#334155', DIRT_SPEC: '#0f172a', PEBBLE: '#020617',
            LEAF_VARIANTS: ['#22d3ee'], FLOWER_VARIANTS: ['#06b6d4'],
            WATER: '#0891b2', WATER_LIGHT: '#22d3ee', WATER_DEEP: '#0e7490', WATER_SHORE: '#67e8f9', WATER_FOAM: 'rgba(34, 211, 238, 0.3)',
            MOUNTAIN: '#0f172a', MOUNTAIN_SHADOW: '#020617', MOUNTAIN_LIGHT: '#1e293b', MOUNTAIN_HIGHLIGHT: '#06b6d4', MOUNTAIN_SIDE: '#0f172a', MOUNTAIN_TOP: '#22d3ee',
            TREE_DARK: '#020617', TREE_LIGHT: '#22d3ee', TREE_TRUNK: '#0f172a',
            TINT: 'rgba(6, 182, 212, 0.05)'
        },
        [WeatherType.RAIN]: {
            BG: '#0f172a', GRASS_VARIANTS: ['#1e293b'], GRASS: '#1e293b', GRASS_LIGHT: '#334155', GRASS_SHADOW: '#0f172a',
            DIRT: '#1e293b', DIRT_LIGHT: '#334155', DIRT_SPEC: '#0f172a', PEBBLE: '#020617',
            LEAF_VARIANTS: ['#22d3ee'], FLOWER_VARIANTS: ['#06b6d4'],
            WATER: '#0891b2', WATER_LIGHT: '#22d3ee', WATER_DEEP: '#0e7490', WATER_SHORE: '#67e8f9', WATER_FOAM: 'rgba(34, 211, 238, 0.3)',
            MOUNTAIN: '#0f172a', MOUNTAIN_SHADOW: '#020617', MOUNTAIN_LIGHT: '#1e293b', MOUNTAIN_HIGHLIGHT: '#06b6d4', MOUNTAIN_SIDE: '#0f172a', MOUNTAIN_TOP: '#22d3ee',
            TREE_DARK: '#020617', TREE_LIGHT: '#22d3ee', TREE_TRUNK: '#0f172a',
            TINT: 'rgba(6, 182, 212, 0.05)'
        },
        [WeatherType.NEON_NIGHT]: {
            BG: '#0f172a', GRASS_VARIANTS: ['#1e293b'], GRASS: '#1e293b', GRASS_LIGHT: '#334155', GRASS_SHADOW: '#0f172a',
            DIRT: '#1e293b', DIRT_LIGHT: '#334155', DIRT_SPEC: '#0f172a', PEBBLE: '#020617',
            LEAF_VARIANTS: ['#22d3ee'], FLOWER_VARIANTS: ['#06b6d4'],
            WATER: '#0891b2', WATER_LIGHT: '#22d3ee', WATER_DEEP: '#0e7490', WATER_SHORE: '#67e8f9', WATER_FOAM: 'rgba(34, 211, 238, 0.3)',
            MOUNTAIN: '#0f172a', MOUNTAIN_SHADOW: '#020617', MOUNTAIN_LIGHT: '#1e293b', MOUNTAIN_HIGHLIGHT: '#06b6d4', MOUNTAIN_SIDE: '#0f172a', MOUNTAIN_TOP: '#22d3ee',
            TREE_DARK: '#020617', TREE_LIGHT: '#22d3ee', TREE_TRUNK: '#0f172a',
            TINT: 'rgba(6, 182, 212, 0.05)'
        },
        [WeatherType.BLOOD_MOON]: {
            BG: '#0f172a', GRASS_VARIANTS: ['#1e293b'], GRASS: '#1e293b', GRASS_LIGHT: '#334155', GRASS_SHADOW: '#0f172a',
            DIRT: '#1e293b', DIRT_LIGHT: '#334155', DIRT_SPEC: '#0f172a', PEBBLE: '#020617',
            LEAF_VARIANTS: ['#22d3ee'], FLOWER_VARIANTS: ['#06b6d4'],
            WATER: '#0891b2', WATER_LIGHT: '#22d3ee', WATER_DEEP: '#0e7490', WATER_SHORE: '#67e8f9', WATER_FOAM: 'rgba(34, 211, 238, 0.3)',
            MOUNTAIN: '#0f172a', MOUNTAIN_SHADOW: '#020617', MOUNTAIN_LIGHT: '#1e293b', MOUNTAIN_HIGHLIGHT: '#06b6d4', MOUNTAIN_SIDE: '#0f172a', MOUNTAIN_TOP: '#22d3ee',
            TREE_DARK: '#020617', TREE_LIGHT: '#22d3ee', TREE_TRUNK: '#0f172a',
            TINT: 'rgba(6, 182, 212, 0.05)'
        },
        [WeatherType.FOG]: {
            BG: '#0f172a', GRASS_VARIANTS: ['#1e293b'], GRASS: '#1e293b', GRASS_LIGHT: '#334155', GRASS_SHADOW: '#0f172a',
            DIRT: '#1e293b', DIRT_LIGHT: '#334155', DIRT_SPEC: '#0f172a', PEBBLE: '#020617',
            LEAF_VARIANTS: ['#22d3ee'], FLOWER_VARIANTS: ['#06b6d4'],
            WATER: '#0891b2', WATER_LIGHT: '#22d3ee', WATER_DEEP: '#0e7490', WATER_SHORE: '#67e8f9', WATER_FOAM: 'rgba(34, 211, 238, 0.3)',
            MOUNTAIN: '#0f172a', MOUNTAIN_SHADOW: '#020617', MOUNTAIN_LIGHT: '#1e293b', MOUNTAIN_HIGHLIGHT: '#06b6d4', MOUNTAIN_SIDE: '#0f172a', MOUNTAIN_TOP: '#22d3ee',
            TREE_DARK: '#020617', TREE_LIGHT: '#22d3ee', TREE_TRUNK: '#0f172a',
            TINT: 'rgba(6, 182, 212, 0.05)'
        }
    }

};
