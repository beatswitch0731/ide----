import { GameMode, MapType } from '@/types';
import { MapSceneDefinition, MapSceneId } from './types';

export const MAP_SCENE_REGISTRY: Record<MapSceneId, MapSceneDefinition> = {
    [MapSceneId.DRAGON_PLATFORM]: {
        id: MapSceneId.DRAGON_PLATFORM,
        code: 'origin-00',
        category: 'ORIGIN',
        realmIndex: 0,
        displayName: '天龙台',
        shortName: '天龙台',
        subtitle: '飞升起点',
        terrainType: MapType.DRAGON_PLATFORM,
        gameMode: GameMode.ROGUE,
        nextSceneId: MapSceneId.STARFALL_VALLEY,
    },
    [MapSceneId.STARFALL_VALLEY]: {
        id: MapSceneId.STARFALL_VALLEY,
        code: 'realm-01',
        category: 'ROGUE_REALM',
        realmIndex: 1,
        displayName: '第一界 · 晴昼陨星谷',
        shortName: '晴昼陨星谷',
        subtitle: '归客初境',
        terrainType: MapType.GRASSLAND,
        gameMode: GameMode.ROGUE,
        previousSceneId: MapSceneId.DRAGON_PLATFORM,
        nextSceneId: MapSceneId.GLACIAL_WASTES,
    },
    [MapSceneId.GLACIAL_WASTES]: {
        id: MapSceneId.GLACIAL_WASTES,
        code: 'realm-02',
        category: 'ROGUE_REALM',
        realmIndex: 2,
        displayName: '第二界 · 极寒废土',
        shortName: '极寒废土',
        subtitle: '寒渊边境',
        terrainType: MapType.ICE_WORLD,
        gameMode: GameMode.ROGUE,
        previousSceneId: MapSceneId.STARFALL_VALLEY,
    },
    [MapSceneId.TRAINING_GRID]: {
        id: MapSceneId.TRAINING_GRID,
        code: 'system-training',
        category: 'SYSTEM',
        realmIndex: null,
        displayName: '演武校验场',
        shortName: '演武场',
        subtitle: '系统地图',
        terrainType: MapType.TRAINING_GRID,
        gameMode: GameMode.TRAINING,
    },
    [MapSceneId.STORY_VILLAGE]: {
        id: MapSceneId.STORY_VILLAGE,
        code: 'story-01',
        category: 'STORY',
        realmIndex: null,
        displayName: '隐叶村',
        shortName: '隐叶村',
        subtitle: '故事地图',
        terrainType: MapType.GRASSLAND,
        gameMode: GameMode.STORY,
    },
};

export const getMapScene = (sceneId: MapSceneId): MapSceneDefinition =>
    MAP_SCENE_REGISTRY[sceneId];

export const getDefaultSceneId = (mapType: MapType, gameMode: GameMode = GameMode.ROGUE): MapSceneId => {
    if (gameMode === GameMode.STORY) return MapSceneId.STORY_VILLAGE;
    if (gameMode === GameMode.TRAINING || mapType === MapType.TRAINING_GRID) {
        return MapSceneId.TRAINING_GRID;
    }

    switch (mapType) {
        case MapType.DRAGON_PLATFORM:
            return MapSceneId.DRAGON_PLATFORM;
        case MapType.ICE_WORLD:
            return MapSceneId.GLACIAL_WASTES;
        case MapType.GRASSLAND:
        default:
            return MapSceneId.STARFALL_VALLEY;
    }
};

export { MapSceneId } from './types';
