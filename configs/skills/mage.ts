/**
 * Mage (玄门) Skills Configuration
 * 玄门角色技能定义
 */

import { Skill } from '../../types';

export const MAGE_SKILLS: Skill[] = [
    {
        id: 'x1',
        name: '定魂咒',
        description: '【蓄力】按住持续发射符咒标记敌人，松开引爆所有标记目标造成连锁伤害。',
        cooldown: 300,
        unlockLevel: 1,
        icon: 'scroll'
    },
    {
        id: 'x2',
        name: '神罗天征',
        description: '【瞄准】按住选择目标区域，松开释放重力漩涡并触发自身斥力波击退敌人。',
        cooldown: 8000,
        unlockLevel: 3,
        icon: 'wind'
    },
    {
        id: 'x3',
        name: '星落虚空印',
        description: '【召唤】召唤虚空裂隙，3阶段演变：开启→引力吸附→毁灭爆炸。',
        cooldown: 12000,
        unlockLevel: 5,
        icon: 'magnet'
    },
    {
        id: 'x4',
        name: '地爆天星',
        description: '【绝技】制造黑色奇点，吸附全屏敌人封印于巨岩球体内，随后引发毁灭性崩坏。',
        cooldown: 35000,
        unlockLevel: 9,
        icon: 'globe'
    },
];
