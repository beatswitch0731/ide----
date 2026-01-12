
import { MapType, WeatherType, GameMode } from '../types';
import { generateRogueSnow } from './map/rogue/RogueSnow';
import { generateStoryVillage } from './map/story/StoryVillage';
import { generateDragonPlatform } from './map/DragonPlatformMap';
import { generateForgottenValley } from './map/rogue/ForgottenValley';
import { generateTrainingGrid } from './map/rogue/TrainingGrid';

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
    if (mapType === MapType.DRAGON_PLATFORM) {
        return generateDragonPlatform();
    }

    // [NEW] Training Grid (Flat)
    if (mapType === MapType.TRAINING_GRID) {
        return generateTrainingGrid();
    }

    // [NEW] Default Rogue Map Upgrade: Forgotten Valley
    return generateForgottenValley(weather);
};
