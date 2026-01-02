
import { CharacterClass, PlayerStats, WeatherType, Skill, MapType, Upgrade } from './types';
import { SAMURAI_SKILLS, GUNNER_SKILLS, MAGE_SKILLS } from './configs/skills';

// High Definition Pixel Art Scale
export const TILE_SIZE = 48;
export const MAP_WIDTH = 200; // Expanded Map Size (Requested by User)
export const MAP_HEIGHT = 200; // Expanded Map Size (Requested by User)

// HD Internal resolution (1080p for sharp graphics)
export const INTERNAL_WIDTH = 1920;
export const INTERNAL_HEIGHT = 1080;
export const CAMERA_ZOOM = 1.2; // Camera zoom factor (1.0 = normal, higher = closer)

export const IAIDO_CHARGE_FRAMES = 180; // 3.0 seconds at 60fps

// [V3.3] Ascension Visual Config
export const ASCENSION_CONFIG = {
  COLORS: { CYAN: '#22d3ee', GOLD: '#fbbf24', BEAM_CORE: '#ffffff' },
  DURATIONS: { DEPARTURE: 2500, ARRIVAL: 2000 }
};

// Rebalanced Stats
export const CLASS_STATS: Record<CharacterClass, PlayerStats> = {
  [CharacterClass.SAMURAI]: {
    maxHp: 200,
    speed: 3.8,
    damage: 55,
    fireRate: 450,
    range: 140,
    cooldown: 0,
    skillName: '',
    description: '东方剑客。以意御剑，以气化形。',
    color: '#0d9488',
    skills: SAMURAI_SKILLS
  },
  [CharacterClass.GUNNER]: {
    maxHp: 250,
    speed: 2.7,
    damage: 45,
    fireRate: 660,
    range: 600,
    cooldown: 0,
    skillName: '',
    description: '赏金猎人。来自荒野的西部双枪客。',
    color: '#d97706',
    skills: GUNNER_SKILLS
  },
  [CharacterClass.MAGE]: {
    maxHp: 180,
    speed: 3.2,
    damage: 60,
    fireRate: 350,
    range: 550,
    cooldown: 0,
    skillName: '',
    description: '玄门术士。参悟宇宙森罗万象，掌引力与符箓。',
    color: '#a855f7',
    skills: MAGE_SKILLS
  },
};

// --- 重导出配置 (向后兼容) ---
export { ALL_UPGRADES, GUNNER_EVOLUTIONS, SAMURAI_EVOLUTIONS, MAGE_EVOLUTIONS } from './configs/upgrades';
export { SPRITE_PALETTES } from './configs/palettes/sprites';
export { MAP_PALETTES } from './configs/palettes/maps';
export { BOSS_NARRATIVES } from './configs/narratives/boss';