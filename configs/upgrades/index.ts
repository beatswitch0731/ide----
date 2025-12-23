/**
 * Upgrades Index
 * 升级系统统一导出
 */

import { Upgrade } from '../../types';

// Import from individual files
import { SHARED_UPGRADES } from './shared';
import { SAMURAI_UPGRADES, SAMURAI_EVOLUTIONS } from './samurai';
import { MAGE_UPGRADES, MAGE_EVOLUTIONS } from './mage';
import { GUNNER_UPGRADES, GUNNER_EVOLUTIONS } from './gunner';

// Re-export individual modules
export { SHARED_UPGRADES } from './shared';
export { SAMURAI_UPGRADES, SAMURAI_EVOLUTIONS } from './samurai';
export { MAGE_UPGRADES, MAGE_EVOLUTIONS } from './mage';
export { GUNNER_UPGRADES, GUNNER_EVOLUTIONS } from './gunner';

// Aggregated exports for convenience
export const ALL_UPGRADES: Upgrade[] = [
    ...SHARED_UPGRADES,
    ...GUNNER_UPGRADES,
    ...SAMURAI_UPGRADES,
    ...MAGE_UPGRADES
];

export const ALL_EVOLUTIONS: Upgrade[] = [
    ...GUNNER_EVOLUTIONS,
    ...SAMURAI_EVOLUTIONS,
    ...MAGE_EVOLUTIONS
];
