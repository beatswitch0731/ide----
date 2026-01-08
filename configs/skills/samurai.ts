/**
 * Samurai (居合) Skills Configuration
 * 居合角色技能定义
 */

import { Skill } from '../../types';

export const SAMURAI_SKILLS: Skill[] = [
    {
        id: 's1',
        name: '墨流·断空',
        description: '挥出带有水墨剑气的圆斩，造成 280% 伤害并清除弹幕。',
        cooldown: 4000,
        unlockLevel: 1,
        icon: 'sword'
    },
    {
        id: 's2',
        name: '御剑·千机',
        description: '召唤 5 把灵体飞剑向外螺旋扩散，穿透沿途敌人。',
        cooldown: 8000,
        unlockLevel: 3,
        icon: 'zap'
    },
    {
        id: 's3',
        name: '风神腿',
        description: '化作疾风向前突进，并在路径上留下切割真空。',
        cooldown: 6000,
        unlockLevel: 5,
        icon: 'wind'
    },
    {
        id: 's4',
        name: '绝技·刹那芳华',
        description: '【时停斩】万物静止。进入黑白领域，期间冲刺无冷却。穿过敌人将施加【死线】。纳刀时引爆所有死线，造成次元崩坏伤害。',
        cooldown: 25000,
        unlockLevel: 7,
        icon: 'moon'
    },
];
