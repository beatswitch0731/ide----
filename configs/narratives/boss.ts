/**
 * Boss Narratives
 * Boss 叙事文本配置
 */

import { BossType, CharacterClass, NarrativeEvent } from '../../types';

export const BOSS_NARRATIVES: Record<BossType, {
    discovery: Record<CharacterClass, NarrativeEvent>,
    disturbance: NarrativeEvent[],
    arrival: NarrativeEvent
}> = {
    [BossType.TOXIC_TITAN]: {
        discovery: {
            [CharacterClass.SAMURAI]: {
                id: 'disc_titan_sam', text: '"大地深处传来的律动...这股恶意令人作呕。"', speakerName: '剑宗', speakerType: 'PLAYER', duration: 4000, priority: 1, color: '#22d3ee'
            },
            [CharacterClass.GUNNER]: {
                id: 'disc_titan_gun', text: '"盖格计数器爆表了！这家伙是有毒的。"', speakerName: '赏金猎人', speakerType: 'PLAYER', duration: 4000, priority: 1, color: '#facc15'
            },
            [CharacterClass.MAGE]: {
                id: 'disc_titan_mag', text: '"腐化的根源已苏醒...必须将其净化。"', speakerName: '术士', speakerType: 'PLAYER', duration: 4000, priority: 1, color: '#a855f7'
            }
        },
        disturbance: [
            { id: 'disturb_titan_1', text: '"谁敢...打扰...长眠..."', speakerName: '剧毒泰坦', speakerType: 'BOSS', duration: 3000, priority: 2, color: '#a855f7' },
            { id: 'disturb_titan_2', text: '"腐化...将吞噬...一切..."', speakerName: '剧毒泰坦', speakerType: 'BOSS', duration: 3000, priority: 2, color: '#a855f7' },
            { id: 'disturb_titan_3', text: '"你们...将成为...养料..."', speakerName: '剧毒泰坦', speakerType: 'BOSS', duration: 3000, priority: 2, color: '#ef4444' }
        ],
        arrival: {
            id: 'arrival_titan', text: '"感受万古的剧毒与愤怒吧！！"', speakerName: '剧毒泰坦', speakerType: 'BOSS', duration: 5000, priority: 3, color: '#a855f7'
        }
    },
    [BossType.SHOGUN]: {
        discovery: {
            [CharacterClass.SAMURAI]: {
                id: 'disc_samurai', text: '"此地妖气冲天...剑身在颤抖。"', speakerName: '剑宗', speakerType: 'PLAYER', duration: 4000, priority: 1, color: '#22d3ee'
            },
            [CharacterClass.GUNNER]: {
                id: 'disc_gunner', text: '"侦测到异常生物读数。这可是个大单子。"', speakerName: '赏金猎人', speakerType: 'PLAYER', duration: 4000, priority: 1, color: '#facc15'
            },
            [CharacterClass.MAGE]: {
                id: 'disc_mage', text: '"自然能量在...尖叫？这里不对劲。"', speakerName: '术士', speakerType: 'PLAYER', duration: 4000, priority: 1, color: '#a855f7'
            }
        },
        disturbance: [
            { id: 'disturb_1', text: '"离开...这里..."', speakerName: '???', speakerType: 'BOSS', duration: 3000, priority: 2, color: '#22c55e' },
            { id: 'disturb_2', text: '"你...竟敢..."', speakerName: '???', speakerType: 'BOSS', duration: 3000, priority: 2, color: '#22c55e' },
            { id: 'disturb_3', text: '"这是你自找的！！"', speakerName: '???', speakerType: 'BOSS', duration: 3000, priority: 2, color: '#ef4444' }
        ],
        arrival: {
            id: 'arrival', text: '"感受大地的愤怒吧！！"', speakerName: '剧毒泰坦', speakerType: 'BOSS', duration: 5000, priority: 3, color: '#22c55e'
        }
    },
    [BossType.CONSTRUCT]: {
        discovery: {
            [CharacterClass.SAMURAI]: { id: 'disc_ice_sam', text: '"好冷的杀气...看来来者不善。"', speakerName: '剑宗', speakerType: 'PLAYER', duration: 4000, priority: 1, color: '#22d3ee' },
            [CharacterClass.GUNNER]: { id: 'disc_ice_gun', text: '"系统警告：环境温度急剧下降。"', speakerName: '赏金猎人', speakerType: 'PLAYER', duration: 4000, priority: 1, color: '#facc15' },
            [CharacterClass.MAGE]: { id: 'disc_ice_mag', text: '"这不是自然形成的冰雪...是魔法。"', speakerName: '术士', speakerType: 'PLAYER', duration: 4000, priority: 1, color: '#a855f7' }
        },
        disturbance: [
            { id: 'disturb_ice_1', text: '"冻结..."', speakerName: '极寒领主', speakerType: 'BOSS', duration: 3000, priority: 2, color: '#bae6fd' },
        ],
        arrival: {
            id: 'arrival_ice', text: '"永恒的冬日...降临。"', speakerName: '极寒领主', speakerType: 'BOSS', duration: 5000, priority: 3, color: '#bae6fd'
        }
    },
    [BossType.DEVIL_BOY]: {
        discovery: {
            [CharacterClass.SAMURAI]: { id: 'disc_db_sam', text: '"这种炙热而浑浊的气息...这就是地狱的恶童吗？"', speakerName: '剑宗', speakerType: 'PLAYER', duration: 4000, priority: 1, color: '#22d3ee' },
            [CharacterClass.GUNNER]: { id: 'disc_db_gun', text: '"热能特征不符合常理...嘿，这小家伙看起来挺凶的。"', speakerName: '赏金猎人', speakerType: 'PLAYER', duration: 4000, priority: 1, color: '#facc15' },
            [CharacterClass.MAGE]: { id: 'disc_db_mag', text: '"扭曲的虚空与邪火...它的存在本身就是对法则的亵渎。"', speakerName: '术士', speakerType: 'PLAYER', duration: 4000, priority: 1, color: '#a855f7' }
        },
        disturbance: [
            { id: 'disturb_db_1', text: '"嘻嘻...又有新的玩具了..."', speakerName: '恶魔小子', speakerType: 'BOSS', duration: 3000, priority: 2, color: '#ef4444' },
            { id: 'disturb_db_2', text: '"我会一点一点...把你撕碎..."', speakerName: '恶魔小子', speakerType: 'BOSS', duration: 3000, priority: 2, color: '#ef4444' },
        ],
        arrival: {
            id: 'arrival_db', text: '"欢迎来到地狱！我们要玩得开心点哦！"', speakerName: '恶魔小子', speakerType: 'BOSS', duration: 5000, priority: 3, color: '#ef4444'
        }
    },
    [BossType.NONE]: { discovery: {} as any, disturbance: [], arrival: {} as any }
};
