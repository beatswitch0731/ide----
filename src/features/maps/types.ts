import {
    Decoration,
    Entity,
    GameMode,
    MapType,
    TileType,
} from '@/types';

export enum MapSceneId {
    DRAGON_PLATFORM = 'origin/dragon-platform',
    STARFALL_VALLEY = 'realm-01/starfall-valley',
    GLACIAL_WASTES = 'realm-02/glacial-wastes',
    TRAINING_GRID = 'system/training-grid',
    STORY_VILLAGE = 'story/hidden-leaf-village',
}

export type MapSceneCategory = 'ORIGIN' | 'ROGUE_REALM' | 'STORY' | 'SYSTEM';

export interface MapSceneDefinition {
    id: MapSceneId;
    code: string;
    category: MapSceneCategory;
    realmIndex: number | null;
    displayName: string;
    shortName: string;
    subtitle: string;
    terrainType: MapType;
    gameMode: GameMode;
    previousSceneId?: MapSceneId;
    nextSceneId?: MapSceneId;
}

export interface MapRegionDefinition {
    id: string;
    name: string;
    purpose: 'SPAWN' | 'HUB' | 'LEYLINE' | 'TRAVERSAL' | 'BOSS' | 'EXIT';
    tile: { x: number; y: number };
    hint: string;
}

export interface MapValidationReport {
    passed: boolean;
    spawnCanReachHub: boolean;
    reachableLeylineCount: number;
    bossSealedBeforeObjectives: boolean;
    bossReachableAfterGateOpens: boolean;
    messages: string[];
}

export interface MapCollisionVolume {
    id: string;
    shape: 'CIRCLE';
    x: number;
    y: number;
    radius: number;
}

export interface GeneratedMapData {
    map: TileType[][];
    elevation?: number[][];
    collisionVolumes?: MapCollisionVolume[];
    seeds: number[][];
    trees: Entity[];
    puddles: { x: number; y: number; w: number; h: number }[];
    groundDetails: Decoration[][];
    boats: Entity[];
    shrines: Entity[];
    props: Entity[];
    waterRegions: { minX: number; minY: number; maxX: number; maxY: number }[];
    playerSpawn?: { x: number; y: number };
    enemies?: Entity[];
    items?: Entity[];
    scene?: MapSceneDefinition;
    regions?: MapRegionDefinition[];
    generationSeed?: number;
    validation?: MapValidationReport;
}
