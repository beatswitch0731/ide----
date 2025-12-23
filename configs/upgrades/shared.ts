/**
 * Shared Upgrades - 通用升级
 * 所有角色都可以获得
 */

import { Upgrade } from '../../types';

export const SHARED_UPGRADES: Upgrade[] = [
    {
        id: 'dmg_boost',
        name: '强化合金',
        description: '伤害 +20%',
        rarity: 'COMMON',
        icon: 'sword',
        apply: (m) => m.damageMult += 0.2
    },
    {
        id: 'speed_boost',
        name: '赛博义肢',
        description: '移动速度 +15%',
        rarity: 'COMMON',
        icon: 'wind',
        apply: (m) => m.speedMult += 0.15
    },
    {
        id: 'hp_boost',
        name: '纳米外壳',
        description: '最大生命 +30% 并完全回复',
        rarity: 'RARE',
        icon: 'shield',
        stat: 'maxHp',
        apply: (m) => m.maxHpMult += 0.3
    },
    {
        id: 'glass_cannon',
        name: '玻璃大炮',
        description: '伤害 +100%, 最大生命 -50%',
        rarity: 'LEGENDARY',
        icon: 'sword',
        apply: (m) => { m.damageMult += 1.0; m.maxHpMult *= 0.5; }
    },
    {
        id: 'ricochet_rounds',
        name: '跳弹计算',
        description: '子弹命中后弹射 1 次',
        rarity: 'RARE',
        icon: 'copy',
        apply: (m) => m.ricochetCount = (m.ricochetCount || 0) + 1
    },
];
