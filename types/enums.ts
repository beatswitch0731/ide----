/**
 * Enums
 * 枚举类型定义
 */

export enum GameMode {
    ROGUE = 'ROGUE',
    STORY = 'STORY',
    ENDLESS = 'ENDLESS',
    TIMED = 'TIMED'
}

export enum CharacterClass {
    SAMURAI = 'SAMURAI',
    GUNNER = 'GUNNER',
    MAGE = 'MAGE'
}

export enum WeatherType {
    SUNNY = 'SUNNY',
    RAIN = 'RAIN',
    NEON_NIGHT = 'NEON_NIGHT',
    BLOOD_MOON = 'BLOOD_MOON',
    FOG = 'FOG'
}

export enum MapType {
    GRASSLAND = 'GRASSLAND',
    ICE_WORLD = 'ICE_WORLD',
    DRAGON_PLATFORM = 'DRAGON_PLATFORM'
}

export enum TileType {
    GRASS = 'GRASS',
    WATER = 'WATER',
    MOUNTAIN = 'MOUNTAIN',
    SNOW = 'SNOW',
    ICE = 'ICE',
    SAND = 'SAND',
    DIRT_PATH = 'DIRT_PATH',
    STONE_FLOOR = 'STONE_FLOOR',
    WOOD_FLOOR = 'WOOD_FLOOR',
    DIRT = 'DIRT'
}

export enum ItemType {
    HEALTH_POTION = 'HEALTH_POTION',
    XP_CRYSTAL = 'XP_CRYSTAL',
    COOLDOWN_ORB = 'COOLDOWN_ORB',
    BUFF_RED = 'BUFF_RED',     // Auto Heal
    BUFF_BLUE = 'BUFF_BLUE',   // CDR
    BUFF_SPEED = 'BUFF_SPEED'  // Move & Attack Speed
}

export enum DecorationType {
    FLOWER_RED = 'FLOWER_RED',
    FLOWER_YELLOW = 'FLOWER_YELLOW',
    PEBBLE = 'PEBBLE',
    ROCK = 'ROCK',
    GRASS_TUFT = 'GRASS_TUFT',
    BERRY_BUSH = 'BERRY_BUSH',
    ROSE_BUSH = 'ROSE_BUSH',
    BOSS_ALTAR = 'BOSS_ALTAR',
    LEVEL_ALTAR = 'LEVEL_ALTAR',
    DOCK = 'DOCK',
    ICE_CRYSTAL = 'ICE_CRYSTAL',
    RUIN_PILLAR = 'RUIN_PILLAR',
    DEAD_TREE = 'DEAD_TREE',
    BUILDING = 'BUILDING',
    LANTERN_POLE = 'LANTERN_POLE',
    FENCE = 'FENCE',
    SPIRIT_CONSOLE = 'SPIRIT_CONSOLE',
    CORRUPTED_HEART = 'CORRUPTED_HEART',
    WATER_PORTAL = 'WATER_PORTAL',
    TOXIC_REACTOR = 'TOXIC_REACTOR',
    SHOGUN_SHRINE = 'SHOGUN_SHRINE',
    HELLFIRE_TOTEM = 'HELLFIRE_TOTEM',
    GLACIAL_CORE = 'GLACIAL_CORE'
}

export enum InteractionType {
    PRESS = 'PRESS',
    HOLD = 'HOLD',
    ATTACK = 'ATTACK',
    SACRIFICE = 'SACRIFICE'
}

export enum TreeType {
    OAK = 'OAK',
    PINE = 'PINE',
    WILLOW = 'WILLOW',
    GINKGO = 'GINKGO'
}

export enum BuildingType {
    TAVERN = 'TAVERN',
    SMITHY = 'SMITHY',
    ELDER_HALL = 'ELDER_HALL',
    MARKET_STALL = 'MARKET_STALL',
    GATE = 'GATE',
    GRAND_DOCK = 'GRAND_DOCK',
    GRAND_PLAZA = 'GRAND_PLAZA',
    LIBRARY = 'LIBRARY',
    FISHERMAN_HUT = 'FISHERMAN_HUT',
    GUARDIAN_STATUE = 'GUARDIAN_STATUE',
    ANCIENT_RUINS = 'ANCIENT_RUINS',
    WINDMILL = 'WINDMILL'
}

export enum ShrineType {
    BLOOD = 'BLOOD',
    HEAL = 'HEAL',
    GAMBLE = 'GAMBLE',
    COOLDOWN = 'COOLDOWN',
    LEGENDARY = 'LEGENDARY'
}

export enum PropType {
    BARREL = 'BARREL',
    CHEST = 'CHEST',
    ALTAR = 'ALTAR'
}

export enum BossState {
    INTRO = 'INTRO',
    PHASE_1 = 'PHASE_1',
    PHASE_2 = 'PHASE_2',
    DYING = 'DYING'
}

export enum BossType {
    SHOGUN = 'SHOGUN',
    CONSTRUCT = 'CONSTRUCT',
    TOXIC_TITAN = 'TOXIC_TITAN',
    DEVIL_BOY = 'DEVIL_BOY',
    NONE = 'NONE'
}

export enum BossTriggerState {
    IDLE = 'IDLE',
    ACTIVE = 'ACTIVE',
    DISTURBED = 'DISTURBED',
    CRITICAL = 'CRITICAL',
    TRIGGERED = 'TRIGGERED'
}

export enum GameEventType {
    BLOOD_MOON_RISING = 'BLOOD_MOON_RISING',
    MONSTER_AMBUSH = 'MONSTER_AMBUSH',
    GOLDEN_RAIN = 'GOLDEN_RAIN'
}

export enum NPCActivity {
    IDLE = 'IDLE',
    WORK = 'WORK',
    SLEEP = 'SLEEP',
    WANDER = 'WANDER',
    TALK = 'TALK',
    COMBAT = 'COMBAT'
}

export type ElementalType = 'METAL' | 'WOOD' | 'WATER' | 'FIRE' | 'EARTH';
export type EntityTag = 'FLAMMABLE' | 'CONDUCTIVE' | 'HEAVY' | 'OWNED' | 'KEY_ITEM';
export type SwordState = 'ORBIT' | 'ATTACKING' | 'RETURNING';

export type EnemyType =
    | 'CHASER'
    | 'SHOOTER'
    | 'TANK'
    | 'ICE_SLIME'
    | 'YETI'
    | 'BOSS_GRASS'
    | 'BOSS_ICE'
    | 'ELITE_KNIGHT'
    | 'MIST_STALKER'
    | 'THUNDER_DRUMMER';

export enum BuffType {
    POISON = 'POISON',
    MIRE = 'MIRE',
    VITALITY = 'VITALITY',
    VIOLENCE = 'VIOLENCE',
    POLYMORPH = 'POLYMORPH',
    GOLD_RUSH = 'GOLD_RUSH'
}

