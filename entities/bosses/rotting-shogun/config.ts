/**
 * Rotting Shogun Boss - Configuration
 * 腐朽将军 Boss 配置
 */

import { BossConfig } from '../../../types/entities';

export const rottingShogunConfig: BossConfig = {
    id: 'rotting-shogun',
    displayName: '腐朽将军',
    description: '古老战场上的怨灵将军，精通居合之术与灵魂掌控',

    health: 6000,
    damage: 40,
    speed: 2.0,
    size: { width: 70, height: 100 },

    loot: {
        xp: 600,
        drops: [
            { item: 'cursed-blade', chance: 0.15 },
            { item: 'soul-fragment', chance: 0.4 },
            { item: 'shogun-mask', chance: 0.05 }
        ]
    },

    visual: {
        scale: 2.6,
        palette: {
            goldLight: '#fcd34d',
            goldDark: '#92400e',
            armorHigh: '#334155',
            armorLow: '#020617',
            mail: '#171717',
            soulCore: '#7c3aed',
            soulCorePhase2: '#dc2626',
            runes: '#22d3ee'
        }
    }
};
