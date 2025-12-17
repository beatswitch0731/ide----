

import { QuestStep, DialogueLine, Vector2 } from '../types';
import { TILE_SIZE, MAP_WIDTH, MAP_HEIGHT } from '../constants';

// Define fixed locations
// Based on NPCManager defaults
// Shifted by +20X, +40Y
export const LOCATIONS = {
    SPAWN: { x: 70 * TILE_SIZE, y: 90 * TILE_SIZE },
    ELDER: { x: 75 * TILE_SIZE, y: 90 * TILE_SIZE }, 
    DUMMY: { x: 65 * TILE_SIZE, y: 95 * TILE_SIZE },
    DOCK: { x: 80 * TILE_SIZE, y: 80 * TILE_SIZE },
    BLACKSMITH: { x: 65 * TILE_SIZE, y: 95 * TILE_SIZE },
    GUARD: { x: 72 * TILE_SIZE, y: 92 * TILE_SIZE },
    MERCHANT: { x: 68 * TILE_SIZE, y: 88 * TILE_SIZE },
};

// Define Plot Script
export const CAMPAIGN_STEPS: Record<string, QuestStep> = {
    'INTRO': {
        id: 'INTRO',
        title: '初入江湖',
        description: '你从昏迷中醒来，周围是熟悉的村落。去找长老谈谈。',
        objective: {
            type: 'TALK',
            targetId: 'ELDER_NPC',
            targetName: '村庄长老',
            location: LOCATIONS.ELDER
        },
        startDialogue: [
            { speaker: 'Player', text: '头好痛... 这里是... 隐叶村？' },
            { speaker: 'Narrator', text: '空气中弥漫着潮湿的泥土味。远处的钟声敲响了。' },
            { speaker: 'Player', text: '我必须搞清楚发生了什么。长老应该在东边的祭坛附近。' }
        ],
        endDialogue: [
            { speaker: 'Elder', text: '年轻人，你终于醒了。那一夜的火光... 我们都以为你挺不过来了。' },
            { speaker: 'Player', text: '长老，那些黑衣人是谁？我的剑...' },
            { speaker: 'Elder', text: '嘘。现在不是谈论这个的时候。你经脉初愈，先去村西找“铁手张”取把趁手的兵器吧。' }
        ],
        nextStepId: 'PREPARATION'
    },
    'PREPARATION': {
        id: 'PREPARATION',
        title: '整备',
        description: '在村西找到铁匠“铁手张”，询问武器的事。',
        objective: {
            type: 'TALK',
            targetId: 'BLACKSMITH_NPC',
            targetName: '铁手张',
            location: LOCATIONS.BLACKSMITH
        },
        startDialogue: [
            { speaker: 'Player', text: '铁手张脾气古怪，希望他不要为难我。' }
        ],
        endDialogue: [
            { speaker: '铁手张', text: '哼，还能站起来？命够硬的。你的剑我修好了，虽然不如从前，但凑合能用。' },
            { speaker: '铁手张', text: '去旁边的木桩练练手。别把你那点三脚猫功夫都忘光了。' }
        ],
        nextStepId: 'TRAINING'
    },
    'TRAINING': {
        id: 'TRAINING',
        title: '恢复身手',
        description: '在南边的训练场打碎 3 个木桩 (Dummy)。',
        objective: {
            type: 'KILL',
            targetId: 'TRAINING_DUMMY',
            targetName: '木桩',
            count: 3,
            current: 0,
            location: LOCATIONS.DUMMY
        },
        startDialogue: [
            { speaker: 'Player', text: '手有点生。希望能找回感觉。' }
        ],
        endDialogue: [
            { speaker: 'Player', text: '呼... 剑气还在。' },
            { speaker: 'Narrator', text: '远处传来急促的马蹄声。似乎有人正在村口争执。' }
        ],
        nextStepId: 'ALERT'
    },
    'ALERT': {
        id: 'ALERT',
        title: '警报',
        description: '去找正在巡逻的“雷教头”询问情况。',
        objective: {
            type: 'TALK',
            targetId: 'GUARD_CAPTAIN_NPC',
            targetName: '雷教头',
            location: LOCATIONS.GUARD
        },
        startDialogue: [],
        endDialogue: [
            { speaker: '雷教头', text: '站住！前方发现可疑踪迹。看来魔教的斥候已经摸进来了。' },
            { speaker: '雷教头', text: '我得去守卫粮仓。那边的斥候交给你了，没问题吧？' }
        ],
        nextStepId: 'INTRUDER'
    },
    'INTRUDER': {
        id: 'INTRUDER',
        title: '不速之客',
        description: '击败突然出现的侦察兵。',
        objective: {
            type: 'KILL',
            targetId: 'SCOUT_ENEMY',
            targetName: '魔教侦察兵',
            count: 1,
            current: 0,
            location: { x: LOCATIONS.ELDER.x, y: LOCATIONS.ELDER.y + 200 }
        },
        startDialogue: [
            { speaker: 'Scout', text: '哈哈！终于找到你了，余孽！' },
            { speaker: 'Player', text: '是魔教的人！' }
        ],
        endDialogue: [
            { speaker: 'Player', text: '只是个探子。大部队可能就在后面。' },
            { speaker: 'Elder', text: '村子不再安全了。去码头吧，那里有一艘船能带你去极寒之地，寻找传说中的剑圣。' }
        ],
        nextStepId: 'SUPPLIES'
    },
    'SUPPLIES': {
        id: 'SUPPLIES',
        title: '物资',
        description: '离开前，去集市找“玉玲珑”买些补给。',
        objective: {
            type: 'TALK',
            targetId: 'MERCHANT_NPC',
            targetName: '玉玲珑',
            location: LOCATIONS.MERCHANT
        },
        startDialogue: [],
        endDialogue: [
            { speaker: '玉玲珑', text: '哎哟，这不是大英雄吗？这几瓶药水算姐姐送你的。' },
            { speaker: '玉玲珑', text: '路上小心，最近世道可不太平。听说那个醉鬼乞丐也在往码头跑。' }
        ],
        nextStepId: 'DEPARTURE'
    },
    'DEPARTURE': {
        id: 'DEPARTURE',
        title: '远行',
        description: '前往东北方的码头，离开村庄。',
        objective: {
            type: 'GOTO',
            targetId: 'DOCK_AREA',
            targetName: '渡口',
            location: LOCATIONS.DOCK
        },
        startDialogue: [],
        endDialogue: [
            { speaker: 'Player', text: '别了，故乡。待我神功大成，定回来斩尽妖魔。' },
            { speaker: 'Narrator', text: '—— 序章 完 ——' }
        ],
        nextStepId: null
    }
};