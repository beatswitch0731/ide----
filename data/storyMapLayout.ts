
import { BuildingType, TileType } from '../types';

export interface BuildingConfig {
    type: BuildingType;
    x: number; // Grid X (0-99)
    y: number; // Grid Y (0-99)
    width: number; // Width in tiles
    height: number; // Height in tiles (Visual height mainly for renderer)
    entranceOffset?: { x: number, y: number }; // Offset from top-left for "door" tile
    label: string;
}

export interface RoadSegment {
    x: number;
    y: number;
    width: number;
    height: number;
    type: TileType.DIRT_PATH | TileType.STONE_FLOOR | TileType.WOOD_FLOOR;
}

export interface ZoneConfig {
    x: number;
    y: number;
    width: number;
    height: number;
    baseTile: TileType;
}

// --- CONFIGURATION ---
// OFFSETS APPLIED: X +20, Y +40 (To center in 160x160 map and provide expansion)

// 1. ZONES (Regions)
export const ZONES: ZoneConfig[] = [
    // Central Plaza (Paved)
    { x: 65, y: 85, width: 10, height: 10, baseTile: TileType.STONE_FLOOR },
    // North Temple Area (High ground)
    { x: 60, y: 50, width: 20, height: 20, baseTile: TileType.STONE_FLOOR },
    // West Industrial (Stone Floor for Cyber feel)
    { x: 30, y: 80, width: 25, height: 25, baseTile: TileType.STONE_FLOOR },
    // East Market (Wood/Dock)
    { x: 85, y: 80, width: 25, height: 25, baseTile: TileType.WOOD_FLOOR },
    // South-West Grand Plaza (Cultivation Ground) - Expanded
    { x: 22, y: 95, width: 40, height: 35, baseTile: TileType.STONE_FLOOR },
];

// 2. ROADS (Connections)
// Creating a "Town Grid" feel
export const ROADS: RoadSegment[] = [
    // Main North-South Avenue (Stone Pavement) - Center
    { x: 68, y: 0, width: 4, height: 160, type: TileType.STONE_FLOOR },
    
    // Main East-West Avenue (Stone Pavement) - Center
    { x: 0, y: 88, width: 160, height: 4, type: TileType.STONE_FLOOR },
    
    // Northern Loop (Temple access)
    { x: 60, y: 70, width: 20, height: 2, type: TileType.STONE_FLOOR },

    // Plaza Connection Road
    { x: 50, y: 100, width: 18, height: 4, type: TileType.STONE_FLOOR },

    // Library Access Road (North West) - Expanded to Grand Avenue
    { x: 35, y: 63, width: 10, height: 27, type: TileType.STONE_FLOOR },

    // Connector: Link Library Access Road to Main North-South Avenue
    { x: 45, y: 70, width: 25, height: 4, type: TileType.STONE_FLOOR },
    
    // Dock Road (Connect Market to Sea)
    // Extended to cover the entire market street (approx x=78 to x=112)
    { x: 78, y: 88, width: 34, height: 4, type: TileType.WOOD_FLOOR }
];

// 3. BUILDINGS (Static Structures)
// Adjusted for better spacing and verticality
export const BUILDINGS: BuildingConfig[] = [
    // The Tavern (South-West) - "醉生梦死楼"
    { 
        type: BuildingType.TAVERN, 
        x: 62, y: 98, 
        width: 10, height: 8, 
        label: 'Tavern' 
    },
    // The Smithy (West End) - "洪炉工坊"
    { 
        type: BuildingType.SMITHY, 
        x: 35, y: 82, 
        width: 10, height: 8, 
        label: 'Smithy' 
    },
    // The Elder Hall (North) - "天道阁"
    { 
        type: BuildingType.ELDER_HALL, 
        x: 62, y: 48, 
        width: 16, height: 12, 
        label: 'ElderHall' 
    },
    
    // The Grand Plaza (Taiji Square)
    {
        type: BuildingType.GRAND_PLAZA,
        x: 22, y: 95,
        width: 38, height: 32,
        label: 'GrandPlaza'
    },

    // Grand Library (藏经阁)
    {
        type: BuildingType.LIBRARY,
        x: 22, y: 45,
        width: 35, height: 18,
        label: 'Library'
    },

    // --- GRAND DOCK (East Sea Connection) ---
    // Moved further into sea (Starts ~125). Connected by stone bridge in renderer.
    {
        type: BuildingType.GRAND_DOCK,
        x: 125, y: 68, // Moved up 10 units
        width: 35, // Width +5
        height: 44, // Height +20 (10 up, 10 down)
        label: 'GrandDock'
    },

    // --- MARKET STALLS (East) ---
    // North Row
    { type: BuildingType.MARKET_STALL, x: 82, y: 82, width: 5, height: 4, label: 'Stall_Food' },
    { type: BuildingType.MARKET_STALL, x: 88, y: 82, width: 5, height: 4, label: 'Stall_Pottery' },
    { type: BuildingType.MARKET_STALL, x: 94, y: 82, width: 5, height: 4, label: 'Stall_Cloth' },

    // South Row
    { type: BuildingType.MARKET_STALL, x: 82, y: 94, width: 5, height: 4, label: 'Stall_Weapons' },
    { type: BuildingType.MARKET_STALL, x: 88, y: 94, width: 5, height: 4, label: 'Stall_Scrolls' },
    { type: BuildingType.MARKET_STALL, x: 94, y: 94, width: 5, height: 4, label: 'Stall_Herbs' },
    
    // Gate (South Exit)
    { 
        type: BuildingType.GATE, 
        x: 62, y: 130, 
        width: 16, height: 8, 
        label: 'SouthGate' 
    }
];
