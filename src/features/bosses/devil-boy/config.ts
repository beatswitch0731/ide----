/**
 * Devil Boy Boss - Configuration
 * 恶魔小子 Boss 配置
 */

import { BossConfig } from '@/types/entities';

export const devilBoyConfig: BossConfig = {
    id: 'devil-boy',
    displayName: '恶魔小子',
    description: '来自地狱的强大恶魔，拥有火焰和虚空力量',

    // 基础属性
    health: 5000,
    damage: 50,
    speed: 2.5,
    size: { width: 60, height: 80 },
    // [FIX] Jitter: Immune to knockback
    knockbackResistance: 1.0,

    // 掉落配置
    loot: {
        xp: 500,
        drops: [
            { item: 'devil-horn', chance: 0.1, quantity: 1 },
            { item: 'soul-crystal', chance: 0.3, quantity: 2 },
            { item: 'hellfire-gem', chance: 0.05, quantity: 1 }
        ]
    },

    // 视觉配置
    visual: {
        scale: 3.8,
        palette: {
            skinDark: '#7f0000',
            skinBase: '#b91c1c',
            skinHigh: '#ef4444',
            bone: '#f5f5f4',
            horn: '#1a1a1a',
            eye: '#facc15',
            wingMembrane: 'rgba(60, 0, 0, 0.9)',
            wingBone: '#7f1d1d'
        }
    }
};
