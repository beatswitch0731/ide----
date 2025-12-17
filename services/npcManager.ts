

import { StoryNPC, NPCActivity } from '../types';
import { TILE_SIZE } from '../constants';

// Central Location Offsets (Relative to Spawn at 70,90 now)
// Original 50,50. Shift +20, +40.
const CENTER = { x: 70 * TILE_SIZE, y: 90 * TILE_SIZE };

// Locations
const BLACKSMITH_SHOP = { x: CENTER.x - 5 * TILE_SIZE, y: CENTER.y + 5 * TILE_SIZE };
const TAVERN = { x: CENTER.x - 2 * TILE_SIZE, y: CENTER.y + 8 * TILE_SIZE };
const ELDER_HOME = { x: CENTER.x + 5 * TILE_SIZE, y: CENTER.y };
const MARKET = { x: CENTER.x - 2 * TILE_SIZE, y: CENTER.y - 2 * TILE_SIZE };
const BARRACKS = { x: CENTER.x + 2 * TILE_SIZE, y: CENTER.y + 2 * TILE_SIZE };
const SHRINE = { x: CENTER.x + 8 * TILE_SIZE, y: CENTER.y - 5 * TILE_SIZE };

export class NPCManager {
    private npcs: Map<string, StoryNPC> = new Map();

    constructor() {
        this.initializeNPCs();
    }

    private initializeNPCs() {
        const npcList: StoryNPC[] = [
            {
                id: 'ELDER_NPC',
                name: '村庄长老',
                title: '隐叶村守护者',
                description: '年迈的长者，知晓江湖往事。',
                faction: 'VILLAGE',
                attitude: 'FRIENDLY',
                visualType: 'BASIC',
                color: '#d97706',
                defaultPos: ELDER_HOME,
                factionQuests: [],
                schedule: [
                    { startHour: 6, activity: NPCActivity.WANDER, targetPos: SHRINE }, // Morning prayer
                    { startHour: 9, activity: NPCActivity.IDLE, targetPos: ELDER_HOME }, // Stay home
                    { startHour: 18, activity: NPCActivity.WANDER, targetPos: CENTER }, // Evening walk
                    { startHour: 21, activity: NPCActivity.SLEEP, targetPos: ELDER_HOME }
                ]
            },
            {
                id: 'BLACKSMITH_NPC',
                name: '铁手张',
                title: '隐退的铸剑师',
                description: '不仅能修补农具，似乎也懂得铸造神兵。',
                faction: 'NEUTRAL',
                attitude: 'FRIENDLY',
                visualType: 'TANK',
                color: '#475569',
                defaultPos: BLACKSMITH_SHOP,
                factionQuests: [],
                schedule: [
                    { startHour: 7, activity: NPCActivity.WORK, targetPos: BLACKSMITH_SHOP },
                    { startHour: 19, activity: NPCActivity.TALK, targetPos: TAVERN }, // Drink at night
                    { startHour: 23, activity: NPCActivity.SLEEP, targetPos: BLACKSMITH_SHOP }
                ]
            },
            {
                id: 'MERCHANT_NPC',
                name: '玉玲珑',
                title: '流浪商贩',
                description: '总是带着稀奇古怪的玩意儿，笑容背后藏着精明。',
                faction: 'MERCHANT_GUILD',
                attitude: 'NEUTRAL',
                visualType: 'SHOOTER',
                color: '#10b981',
                defaultPos: MARKET,
                factionQuests: [],
                schedule: [
                    { startHour: 8, activity: NPCActivity.WORK, targetPos: MARKET },
                    { startHour: 17, activity: NPCActivity.WANDER, targetPos: TAVERN }, // Business dinner
                    { startHour: 22, activity: NPCActivity.SLEEP, targetPos: MARKET } // Sleeps in wagon
                ]
            },
            {
                id: 'GUARD_CAPTAIN_NPC',
                name: '雷教头',
                title: '护村教头',
                description: '前朝军官，因厌倦战争而隐居于此。',
                faction: 'VILLAGE',
                attitude: 'NEUTRAL',
                visualType: 'TANK',
                color: '#2563eb',
                defaultPos: BARRACKS,
                factionQuests: [],
                schedule: [
                    { startHour: 6, activity: NPCActivity.WANDER, targetPos: CENTER }, // Patrol
                    { startHour: 12, activity: NPCActivity.IDLE, targetPos: BARRACKS }, // Lunch
                    { startHour: 14, activity: NPCActivity.WANDER, targetPos: MARKET }, // Patrol Market
                    { startHour: 20, activity: NPCActivity.IDLE, targetPos: BARRACKS }
                ]
            },
            {
                id: 'DRUNKARD_NPC',
                name: '醉仙',
                title: '乞帮长老',
                description: '整日醉醺醺的乞丐，但身法诡异莫测。',
                faction: 'BEGGAR_SECT',
                attitude: 'NEUTRAL',
                visualType: 'BASIC',
                color: '#854d0e',
                defaultPos: TAVERN,
                factionQuests: [],
                schedule: [
                    { startHour: 10, activity: NPCActivity.IDLE, targetPos: TAVERN },
                    { startHour: 2, activity: NPCActivity.SLEEP, targetPos: {x: TAVERN.x + 50, y: TAVERN.y} } // Sleeps outside tavern
                ]
            },
            // Other NPCs with default static behavior
            {
                id: 'HEALER_NPC',
                name: '素问',
                title: '药王谷弟子',
                description: '心地善良的医者，正在收集草药。',
                faction: 'MEDICINE_VALLEY',
                attitude: 'FRIENDLY',
                visualType: 'BASIC',
                color: '#f472b6', 
                defaultPos: { x: CENTER.x + 4 * TILE_SIZE, y: CENTER.y - 2 * TILE_SIZE }, 
                factionQuests: []
            },
            {
                id: 'ASSASSIN_NPC',
                name: '无影',
                title: '赏金猎人',
                description: '沉默寡言，似乎在等待某个目标。',
                faction: 'SHADOW_LEAGUE',
                attitude: 'NEUTRAL',
                visualType: 'SHOOTER',
                color: '#000000',
                defaultPos: { x: CENTER.x + 10 * TILE_SIZE, y: CENTER.y + 10 * TILE_SIZE },
                factionQuests: []
            },
            {
                id: 'SCOUT_ENEMY_NPC',
                name: '魔教密探',
                title: '先锋斥候',
                description: '行踪诡秘，正在绘制村庄地图。',
                faction: 'DEMON_CULT',
                attitude: 'HOSTILE',
                visualType: 'SHOOTER',
                color: '#7f1d1d',
                defaultPos: { x: CENTER.x + 5 * TILE_SIZE, y: CENTER.y + 15 * TILE_SIZE },
                factionQuests: []
            },
            {
                id: 'SWORD_SAINT_NPC',
                name: '独孤',
                title: '失踪的剑圣',
                description: '传说中早已飞升的剑术宗师。',
                faction: 'LEGEND',
                attitude: 'NEUTRAL',
                visualType: 'BOSS',
                color: '#ffffff',
                defaultPos: { x: 0, y: 0 },
                factionQuests: []
            },
            {
                id: 'CULT_PRIEST_NPC',
                name: '幽冥使者',
                title: '魔教护法',
                description: '为了寻找古老的神器而来。',
                faction: 'DEMON_CULT',
                attitude: 'HOSTILE',
                visualType: 'BOSS',
                color: '#581c87',
                defaultPos: { x: 0, y: 0 },
                factionQuests: []
            }
        ];

        npcList.forEach(npc => {
            this.npcs.set(npc.id, npc);
        });
    }

    public getNPC(id: string): StoryNPC | undefined {
        return this.npcs.get(id);
    }

    public getAllNPCs(): StoryNPC[] {
        return Array.from(this.npcs.values());
    }
}

export const npcManager = new NPCManager();