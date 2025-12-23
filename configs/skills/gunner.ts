/**
 * Gunner (赏金猎人) Skills Configuration
 * 枪手角色技能定义
 */

import { Skill } from '../../types';

export const GUNNER_SKILLS: Skill[] = [
    {
        id: 'g1',
        name: '电磁套索',
        description: '投掷力场陷阱，将敌人强行吸附至中心并眩晕。',
        cooldown: 8000,
        unlockLevel: 3,
        icon: 'zap'
    },
    {
        id: 'g2',
        name: '亡命连射',
        description: '扇形连发 12 枚重型子弹，清空前方区域。',
        cooldown: 6000,
        unlockLevel: 5,
        icon: 'crosshair'
    },
    {
        id: 'g3',
        name: 'TNT 快递',
        description: '投掷滚动的炸药桶，引发毁灭性大爆炸。',
        cooldown: 12000,
        unlockLevel: 7,
        icon: 'bomb'
    },
    {
        id: 'g4',
        name: '午时已到',
        description: '标记屏幕内所有敌人，一秒后造成 320% 的致命伤害。',
        cooldown: 15000,
        unlockLevel: 9,
        icon: 'skull'
    },
];
