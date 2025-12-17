
import { MapType, WeatherType, GameMode } from '../types';
import { generateRogueGrassland } from './map/rogue/RogueGrassland';
import { generateRogueSnow } from './map/rogue/RogueSnow';
import { generateStoryVillage } from './map/story/StoryVillage';

/**
 * MAP FACTORY
 * Dispatches generation to specific files based on Mode and Type.
 */
export const generateMapData = (mapType: MapType, weather: WeatherType, gameMode: GameMode = GameMode.ROGUE) => {
    
    // 1. Story Mode Dispatch
    if (gameMode === GameMode.STORY) {
        // Currently only one story map exists, but this can switch on mapType if story expands to regions
        return generateStoryVillage(weather);
    }

    // 2. Rogue Mode Dispatch
    if (mapType === MapType.ICE_WORLD) {
        return generateRogueSnow(weather);
    }
    
    // Default Rogue: Grassland
    return generateRogueGrassland(weather);
};
