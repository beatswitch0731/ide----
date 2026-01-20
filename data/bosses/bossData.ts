/**
 * Boss Data - 统一 Boss 数据配置
 * 
 * 兼容层：从新实体目录重导出，同时保持旧格式兼容
 */

import { BossType, MapType } from '../../types';

// 新架构配置
import { devilBoyConfig } from '../../src/features/bosses/devil-boy/config';
import { rottingShogunConfig } from '../../src/features/bosses/rotting-shogun/config';
import { toxicTitanConfig } from '../../src/features/bosses/toxic-titan/config';
import { frostHeteromorphConfig } from '../../src/features/bosses/frost-heteromorph/config';

export interface BossConfig {
    type: BossType;
    name: string;
    title: string;
    quote: string;
    hpMultiplier: number;
    baseDamage: number;
    color: string;
    radius: number;
    phases: number[];
    themeColor: string;
    description: string;
}

// 合并新架构配置到旧格式
export const BOSS_DEFINITIONS: Record<BossType, BossConfig> = {
    [BossType.SHOGUN]: {
        type: BossType.SHOGUN,
        name: rottingShogunConfig.displayName,
        title: 'THE ROTTING SHOGUN',
        quote: '尔等蝼蚁，竟敢踏入本将军之墓！',
        hpMultiplier: rottingShogunConfig.health,
        baseDamage: rottingShogunConfig.damage,
        color: '#4a0404',
        radius: 60,
        phases: [0.5],
        themeColor: '#ef4444',
        description: rottingShogunConfig.description || '被遗忘的古代武士，其剑刃依旧渴望鲜血。'
    },
    [BossType.CONSTRUCT]: {
        type: BossType.CONSTRUCT,
        name: frostHeteromorphConfig.name,
        title: 'THE FROST HETEROMORPH',
        quote: '现实...正在重组...',
        hpMultiplier: frostHeteromorphConfig.baseStats.health,
        baseDamage: frostHeteromorphConfig.baseStats.damage,
        color: frostHeteromorphConfig.palette.primary,
        radius: 70,
        phases: [0.6, 0.3],
        themeColor: frostHeteromorphConfig.palette.secondary,
        description: frostHeteromorphConfig.description
    },
    [BossType.TOXIC_TITAN]: {
        type: BossType.TOXIC_TITAN,
        name: toxicTitanConfig.name,
        title: 'THE TOXIC TITAN',
        quote: '万物皆归于腐土...',
        hpMultiplier: toxicTitanConfig.baseStats.health,
        baseDamage: toxicTitanConfig.baseStats.damage,
        color: toxicTitanConfig.palette.secondary,
        radius: 80,
        phases: [0.5, 0.25],
        themeColor: toxicTitanConfig.palette.primary,
        description: toxicTitanConfig.description
    },
    [BossType.DEVIL_BOY]: {
        type: BossType.DEVIL_BOY,
        name: devilBoyConfig.displayName,
        title: 'THE DEVIL BOY',
        quote: '欢迎来到地狱！我们要玩得开心点哦！',
        hpMultiplier: devilBoyConfig.health,
        baseDamage: devilBoyConfig.damage,
        color: '#ef4444',
        radius: 50,
        phases: [0.6, 0.3],
        themeColor: '#ef4444',
        description: devilBoyConfig.description || '地狱深处的调皮恶童，擅长使用烈焰与空间的禁忌力量。'
    },
    [BossType.NONE]: {
        type: BossType.NONE,
        name: 'Dummy',
        title: '',
        quote: '',
        hpMultiplier: 1,
        baseDamage: 1,
        color: '#fff',
        radius: 10,
        phases: [],
        themeColor: '#fff',
        description: ''
    }
};

export const getBossForMap = (mapType: MapType): BossType => {
    switch (mapType) {
        case MapType.GRASSLAND:
            const roll = Math.random();
            if (roll < 0.4) return BossType.SHOGUN;
            if (roll < 0.8) return BossType.TOXIC_TITAN;
            return BossType.DEVIL_BOY;
        case MapType.ICE_WORLD: return BossType.CONSTRUCT;
        default: return BossType.SHOGUN;
    }
};
