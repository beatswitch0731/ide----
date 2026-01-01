/**
 * Player Mode Configurations
 * New Architecture: src/features/player/PlayerModes.ts
 * 
 * Defines special player states (Flying Mode, etc.) and their effects.
 */

export const FLYING_MODE_CONFIG = {
    /** Speed multiplier when flying */
    speedMultiplier: 3.0,

    /** Bypass tile-based terrain collision (water, mountain) */
    bypassTerrainCollision: true,

    /** Bypass decoration collision (trees, rocks) */
    bypassDecorationCollision: true,

    /** 
     * Maps where Flying Mode is effective.
     * Does NOT apply to Dragon Platform (tutorial/hub area).
     */
    effectiveMaps: ['GRASSLAND', 'ICE_WORLD', 'EAST_SEA', 'TRAINING'] as const,
};

/**
 * Check if Flying Mode should be active on a given map.
 * @param mapType Current map type string
 * @returns true if Flying Mode can bypass collisions on this map
 */
export const isFlyingModeEffective = (mapType: string): boolean => {
    return (FLYING_MODE_CONFIG.effectiveMaps as readonly string[]).includes(mapType);
};
