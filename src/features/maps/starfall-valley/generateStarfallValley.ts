import { MAP_HEIGHT, MAP_WIDTH, TILE_SIZE } from '@/constants';
import {
    BossTriggerState,
    Decoration,
    DecorationType,
    Entity,
    InteractionType,
    ItemType,
    PropType,
    ShrineType,
    TileType,
    TreeType,
    WeatherType,
} from '@/types';
import { getMapScene, MapSceneId } from '../registry';
import { GeneratedMapData, MapCollisionVolume } from '../types';
import {
    STARFALL_ANCHORS,
    STARFALL_BOSS,
    STARFALL_BOSS_GATE_TILES,
    STARFALL_DEFAULT_SEED,
    STARFALL_MAIN_ROUTES,
    STARFALL_REGIONS,
    TilePoint,
} from './config';
import { validateStarfallValley } from './validation';

const worldPos = (tile: TilePoint) => ({
    x: tile.x * TILE_SIZE + TILE_SIZE / 2,
    y: tile.y * TILE_SIZE + TILE_SIZE / 2,
});

const mulberry32 = (seed: number) => {
    let state = seed >>> 0;
    return () => {
        state += 0x6d2b79f5;
        let value = state;
        value = Math.imul(value ^ (value >>> 15), value | 1);
        value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
        return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
};

const hash2d = (x: number, y: number, seed: number): number => {
    let value = Math.imul(x + seed, 374761393) ^ Math.imul(y - seed, 668265263);
    value = (value ^ (value >>> 13)) * 1274126177;
    return ((value ^ (value >>> 16)) >>> 0) / 4294967295;
};

const linePoints = (from: TilePoint, to: TilePoint): TilePoint[] => {
    const steps = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y));
    if (steps === 0) return [from];
    return Array.from({ length: steps + 1 }, (_, index) => {
        const t = index / steps;
        return {
            x: Math.round(from.x + (to.x - from.x) * t),
            y: Math.round(from.y + (to.y - from.y) * t),
        };
    });
};

const createEntity = (
    id: string,
    type: Entity['type'],
    tile: TilePoint,
    extras: Partial<Entity> & Record<string, unknown>,
): Entity => ({
    id,
    type,
    pos: worldPos(tile),
    velocity: { x: 0, y: 0 },
    radius: 24,
    color: '#d6c59b',
    hp: 999,
    maxHp: 999,
    ...extras,
});

export const generateStarfallValley = (
    _weather: WeatherType,
    generationSeed: number = STARFALL_DEFAULT_SEED,
): GeneratedMapData => {
    const random = mulberry32(generationSeed);
    const map: TileType[][] = [];
    const elevation: number[][] = [];
    const seeds: number[][] = [];
    const groundDetails: Decoration[][] = [];
    const trees: Entity[] = [];
    const props: Entity[] = [];
    const boats: Entity[] = [];
    const shrines: Entity[] = [];
    const enemies: Entity[] = [];
    const items: Entity[] = [];
    const puddles: { x: number; y: number; w: number; h: number }[] = [];
    const waterRegions: { minX: number; minY: number; maxX: number; maxY: number }[] = [];
    const collisionVolumes: MapCollisionVolume[] = [];

    for (let y = 0; y < MAP_HEIGHT; y++) {
        const row: TileType[] = [];
        const elevationRow: number[] = [];
        const seedRow: number[] = [];
        const detailRow: Decoration[] = [];
        for (let x = 0; x < MAP_WIDTH; x++) {
            row.push(TileType.GRASS);
            elevationRow.push(0);
            seedRow.push(hash2d(x, y, generationSeed));
            detailRow.push(null as unknown as Decoration);
        }
        map.push(row);
        elevation.push(elevationRow);
        seeds.push(seedRow);
        groundDetails.push(detailRow);
    }

    const inBounds = (x: number, y: number) =>
        x >= 0 && y >= 0 && x < MAP_WIDTH && y < MAP_HEIGHT;

    const setTile = (x: number, y: number, tile: TileType) => {
        if (inBounds(x, y)) map[y][x] = tile;
    };

    const paintDisk = (
        center: TilePoint,
        radius: number,
        painter: (x: number, y: number, distance: number) => void,
    ) => {
        for (let offsetY = -radius; offsetY <= radius; offsetY++) {
            for (let offsetX = -radius; offsetX <= radius; offsetX++) {
                const distance = Math.hypot(offsetX, offsetY);
                if (distance <= radius) painter(center.x + offsetX, center.y + offsetY, distance);
            }
        }
    };

    const clearSite = (center: TilePoint, radius: number, floor: TileType) => {
        paintDisk(center, radius, (x, y, distance) => {
            if (!inBounds(x, y)) return;
            map[y][x] = distance <= radius - 1 ? floor : TileType.GRASS;
            groundDetails[y][x] = null as unknown as Decoration;
        });
    };

    const paintPath = (points: TilePoint[], radius = 2) => {
        for (let index = 0; index < points.length - 1; index++) {
            linePoints(points[index], points[index + 1]).forEach(point => {
                paintDisk(point, radius, (x, y) => {
                    if (!inBounds(x, y)) return;
                    map[y][x] = map[y][x] === TileType.WATER
                        ? TileType.WOOD_FLOOR
                        : TileType.DIRT_PATH;
                    groundDetails[y][x] = null as unknown as Decoration;
                });
            });
        }
    };

    // 1. Basin frame: broad mountain silhouettes define the world edge.
    for (let y = 0; y < MAP_HEIGHT; y++) {
        for (let x = 0; x < MAP_WIDTH; x++) {
            const edge = Math.min(x, y, MAP_WIDTH - 1 - x, MAP_HEIGHT - 1 - y);
            const edgeWidth = 7 + Math.floor(hash2d(x >> 2, y >> 2, generationSeed + 11) * 5);
            if (edge < edgeWidth) setTile(x, y, TileType.MOUNTAIN);
        }
    }

    // 2. The northern ridge is one connected basin wall, not dozens of short
    // floating "shelves". Long authored terraces keep the visible cliff face
    // continuous and make the mountain collision self-explanatory.
    const northernRidgeSouthY = 19;
    for (let x = 8; x < MAP_WIDTH - 8; x++) {
        for (let y = 0; y <= northernRidgeSouthY; y++) {
            setTile(x, y, TileType.MOUNTAIN);
        }
    }

    // 3. Reflection Lake and its feeder river.
    const lake = { x: 76, y: 111 };
    paintDisk(lake, 22, (x, y, distance) => {
        const raggedEdge = hash2d(x, y, generationSeed + 31) * 3.2;
        if (distance < 19 + raggedEdge) setTile(x, y, TileType.WATER);
    });
    const riverSpine = [
        { x: 13, y: 75 },
        { x: 31, y: 83 },
        { x: 51, y: 96 },
        lake,
        { x: 87, y: 134 },
        { x: 101, y: 161 },
        { x: 108, y: 190 },
    ];
    for (let index = 0; index < riverSpine.length - 1; index++) {
        linePoints(riverSpine[index], riverSpine[index + 1]).forEach((point, pointIndex) => {
            const width = 3 + Math.round(Math.sin((pointIndex + index * 7) * 0.22));
            paintDisk(point, width, (x, y) => {
                if (map[y]?.[x] !== TileType.MOUNTAIN) setTile(x, y, TileType.WATER);
            });
        });
    }

    // 4. Boss basin: a sealed corrupted endpoint with one deliberate north-west gate.
    const bossCenter = STARFALL_ANCHORS.boss;
    paintDisk(bossCenter, 27, (x, y, distance) => {
        if (!inBounds(x, y)) return;
        if (distance <= 21) map[y][x] = TileType.SWAMP;
        if (distance >= 23 && distance <= 27) map[y][x] = TileType.MOUNTAIN;
    });

    // 5. Main routes are painted after terrain so the structural grammar is reliable.
    STARFALL_MAIN_ROUTES.forEach(route => paintPath(route, 2));

    // 6. Purpose-built clearings. These are gameplay sites, not random prop coordinates.
    clearSite(STARFALL_ANCHORS.spawn, 5, TileType.STONE_FLOOR);
    clearSite(STARFALL_ANCHORS.hub, 7, TileType.DIRT);
    clearSite(STARFALL_ANCHORS.pineLeyline, 4, TileType.STONE_FLOOR);
    clearSite(STARFALL_ANCHORS.waterLeyline, 4, TileType.WOOD_FLOOR);
    clearSite(STARFALL_ANCHORS.steleLeyline, 5, TileType.STONE_FLOOR);
    clearSite(STARFALL_ANCHORS.ascensionCourt, 5, TileType.STONE_FLOOR);
    clearSite(STARFALL_ANCHORS.bossStaging, 6, TileType.DIRT);
    clearSite(STARFALL_ANCHORS.boss, 9, TileType.SWAMP);

    // Reception altar height field: the circular top is elevated, while only
    // the front stair strip changes height in walkable six-pixel increments.
    paintDisk(STARFALL_ANCHORS.spawn, 3, (x, y) => {
        if (elevation[y]?.[x] !== undefined) elevation[y][x] = 24;
    });
    [
        { offsetY: 4, height: 6 },
        { offsetY: 3, height: 12 },
        { offsetY: 2, height: 18 },
        { offsetY: 1, height: 24 },
    ].forEach(step => {
        for (let offsetX = -2; offsetX <= 2; offsetX++) {
            const x = STARFALL_ANCHORS.spawn.x + offsetX;
            const y = STARFALL_ANCHORS.spawn.y + step.offsetY;
            if (elevation[y]?.[x] !== undefined) elevation[y][x] = step.height;
        }
    });

    // Reapply the closed seal after the road is cut through the boss ring.
    STARFALL_BOSS_GATE_TILES.forEach(({ x, y }) => setTile(x, y, TileType.MOUNTAIN));

    // 7. Stable interaction sites.
    props.push(createEntity(
        'starfall_reception_altar',
        'prop',
        STARFALL_ANCHORS.spawn,
        {
            subtype: DecorationType.RECEPTION_ALTAR,
            propType: PropType.ALTAR,
            propActive: true,
            radius: 62,
            color: '#d5c18d',
            sortY: worldPos(STARFALL_ANCHORS.spawn).y + 85,
        },
    ));

    // The circular altar is a raised platform. Its perimeter is solid except
    // for the broad south-facing stair opening. This prevents entering the
    // high platform through a flat side wall while preserving normal stair
    // traversal and the authored height steps.
    const receptionPos = worldPos(STARFALL_ANCHORS.spawn);
    const perimeterRadius = 122;
    const colliderRadius = 13;
    for (let index = 0; index < 32; index++) {
        const angle = (index / 32) * Math.PI * 2;
        const degrees = (angle * 180) / Math.PI;
        // Match the actual 5-tile stair strip. The old 90-degree opening also
        // admitted the player through both diagonal side walls.
        const isSouthStairOpening = degrees >= 72 && degrees <= 108;
        if (isSouthStairOpening) continue;
        collisionVolumes.push({
            id: `starfall_reception_wall_${index}`,
            shape: 'CIRCLE',
            x: receptionPos.x + Math.cos(angle) * perimeterRadius,
            y: receptionPos.y + Math.sin(angle) * perimeterRadius,
            radius: colliderRadius,
        });
    }

    props.push(createEntity(
        'camp_starfall_hub',
        'prop',
        STARFALL_ANCHORS.hub,
        {
            subtype: DecorationType.CAMPFIRE_SAFE,
            propActive: true,
            radius: 28,
            color: '#e17836',
            campId: 'starfall_hub',
            locked: false,
            campState: 'UNLOCKED',
            interactionType: InteractionType.PRESS,
        },
    ));

    const leylineSites = [
        { id: 'pine', tile: STARFALL_ANCHORS.pineLeyline, name: '听松岭 · 剑痕阵眼' },
        { id: 'water', tile: STARFALL_ANCHORS.waterLeyline, name: '照水渡 · 水符阵眼' },
        { id: 'stele', tile: STARFALL_ANCHORS.steleLeyline, name: '藏碑林 · 碑文阵眼' },
    ];

    leylineSites.forEach((site, index) => {
        props.push(createEntity(
            `starfall_node_${site.id}`,
            'prop',
            site.tile,
            {
                subtype: DecorationType.SPIRIT_CONSOLE,
                propType: PropType.ALTAR,
                propActive: true,
                radius: 42,
                color: '#55b8a7',
                interactionType: InteractionType.PRESS,
                swordArrayActive: false,
                customState: 'SEALED',
                npcName: site.name,
                targetId: 'starfall_boss_gate',
            },
        ));
        const nodePos = worldPos(site.tile);
        collisionVolumes.push({
            id: `starfall_node_${site.id}_solid`,
            shape: 'CIRCLE',
            x: nodePos.x,
            y: nodePos.y + 4,
            radius: 27,
        });

        props.push(createEntity(
            `starfall_upgrade_${site.id}`,
            'prop',
            { x: site.tile.x + (index === 1 ? -4 : 4), y: site.tile.y + 2 },
            {
                subtype: DecorationType.LEVEL_ALTAR,
                propType: PropType.ALTAR,
                propActive: true,
                radius: 30,
                color: '#5bb7a9',
            },
        ));
    });

    props.push(createEntity(
        'starfall_ascension_court',
        'prop',
        STARFALL_ANCHORS.ascensionCourt,
        {
            subtype: DecorationType.ASCENSION_ALTAR,
            propType: PropType.ALTAR,
            propActive: true,
            radius: 100,
            color: '#7dc7be',
            chargeProgress: 0,
        },
    ));

    const bossAltar = createEntity(
        'starfall_boss_shogun_seal',
        'prop',
        STARFALL_ANCHORS.boss,
        {
            subtype: DecorationType.SHOGUN_SHRINE,
            propType: PropType.ALTAR,
            propActive: true,
            radius: 72,
            hp: 800,
            maxHp: 800,
            color: '#73564a',
            locked: true,
            customState: 'SEALED',
            bossTriggerState: BossTriggerState.IDLE,
            relatedBossType: STARFALL_BOSS,
            triggerHealth: 800,
            triggerMaxHealth: 800,
            interactionType: InteractionType.ATTACK,
        },
    );
    props.push(bossAltar);
    groundDetails[STARFALL_ANCHORS.boss.y][STARFALL_ANCHORS.boss.x] = {
        type: DecorationType.SHOGUN_SHRINE,
        x: TILE_SIZE / 2,
        y: TILE_SIZE / 2,
        scale: 1,
        active: true,
        pos: bossAltar.pos,
    } as Decoration & { pos: Entity['pos'] };

    // 8. Camps sit at route forks or staging points; no arbitrary full-map scatter.
    const sideCamps = [
        { id: 'north', tile: { x: 74, y: 35 } },
        { id: 'lake', tile: { x: 71, y: 131 } },
        { id: 'ruins', tile: { x: 128, y: 100 } },
        { id: 'staging', tile: STARFALL_ANCHORS.bossStaging },
    ];
    sideCamps.forEach((camp, index) => {
        const jittered = {
            x: camp.tile.x + Math.floor(random() * 3) - 1,
            y: camp.tile.y + Math.floor(random() * 3) - 1,
        };
        clearSite(jittered, 3, TileType.DIRT);
        props.push(createEntity(
            `camp_starfall_${camp.id}`,
            'prop',
            jittered,
            {
                subtype: DecorationType.CAMPFIRE_SAFE,
                propActive: true,
                radius: 24,
                color: '#d8682e',
                campId: `starfall_${camp.id}_${index}`,
                locked: true,
                campState: 'LOCKED',
                interactionType: InteractionType.PRESS,
            },
        ));
        const campPos = worldPos(jittered);
        collisionVolumes.push({
            id: `camp_starfall_${camp.id}_solid`,
            shape: 'CIRCLE',
            x: campPos.x - 12,
            y: campPos.y + 4,
            radius: 24,
        });
    });

    const hubCampPos = worldPos(STARFALL_ANCHORS.hub);
    collisionVolumes.push({
        id: 'camp_starfall_hub_solid',
        shape: 'CIRCLE',
        x: hubCampPos.x - 12,
        y: hubCampPos.y + 4,
        radius: 24,
    });

    // 9. Ferry loop gives water traversal a clear reason and a visible shortcut.
    const westDock = { x: 53, y: 108 };
    const eastDock = { x: 97, y: 112 };
    [westDock, eastDock].forEach((dock, index) => {
        props.push(createEntity(
            `starfall_dock_${index + 1}`,
            'prop',
            dock,
            {
                subtype: DecorationType.DOCK,
                propActive: true,
                radius: 34,
                color: '#7d5638',
            },
        ));
    });
    boats.push(
        createEntity('starfall_boat_west', 'boat', { x: 56, y: 109 }, {
            radius: 30,
            color: '#765035',
            rotation: 0,
        }),
        createEntity('starfall_boat_east', 'boat', { x: 94, y: 112 }, {
            radius: 30,
            color: '#765035',
            rotation: Math.PI,
        }),
    );

    // 10. Optional side rewards sit in readable pockets near, but not on, the main road.
    [
        { id: 'heal', tile: { x: 38, y: 63 }, type: ShrineType.HEAL },
        { id: 'gamble', tile: { x: 116, y: 55 }, type: ShrineType.GAMBLE },
        { id: 'cooldown', tile: { x: 116, y: 119 }, type: ShrineType.COOLDOWN },
    ].forEach(site => {
        clearSite(site.tile, 2, TileType.STONE_FLOOR);
        shrines.push(createEntity(`starfall_shrine_${site.id}`, 'shrine', site.tile, {
            shrineType: site.type,
            shrineUsed: false,
            radius: 28,
            hp: 1,
            maxHp: 1,
        }));
    });

    for (let index = 0; index < 12; index++) {
        const base = index % 2 === 0 ? STARFALL_ANCHORS.waterLeyline : STARFALL_ANCHORS.steleLeyline;
        const tile = {
            x: Math.max(12, Math.min(MAP_WIDTH - 12, base.x + Math.floor((random() - 0.5) * 38))),
            y: Math.max(12, Math.min(MAP_HEIGHT - 12, base.y + Math.floor((random() - 0.5) * 34))),
        };
        if (map[tile.y][tile.x] === TileType.GRASS) {
            items.push(createEntity(`starfall_resource_${index}`, 'item', tile, {
                itemType: ItemType.XP_CRYSTAL,
                radius: 13,
                value: 20,
                life: 9999,
                hp: 1,
                maxHp: 1,
                color: '#79c9b7',
            }));
        }
    }

    // 11. Ecology follows named regions and preserves clearings/path readability.
    const protectedCenters = [
        STARFALL_ANCHORS.spawn,
        STARFALL_ANCHORS.hub,
        STARFALL_ANCHORS.pineLeyline,
        STARFALL_ANCHORS.waterLeyline,
        STARFALL_ANCHORS.steleLeyline,
        STARFALL_ANCHORS.ascensionCourt,
        STARFALL_ANCHORS.bossStaging,
        STARFALL_ANCHORS.boss,
    ];
    const isProtected = (x: number, y: number) =>
        protectedCenters.some(center => Math.hypot(x - center.x, y - center.y) < 8);

    for (let y = 10; y < MAP_HEIGHT - 10; y++) {
        for (let x = 10; x < MAP_WIDTH - 10; x++) {
            const tile = map[y][x];
            const roll = hash2d(x, y, generationSeed + 101);
            if (isProtected(x, y)) continue;

            const nearPine = Math.hypot(x - 92, y - 34) < 34;
            const nearRuins = Math.hypot(x - 137, y - 82) < 37;
            const nearLake = Math.hypot(x - 76, y - 111) < 31;

            if (tile === TileType.GRASS) {
                // Sparse authored clusters read as woodland; uniform random
                // repetition reads as a prop stamp. Keep background ecology
                // light and let the explicit clusters below shape the scene.
                const density = nearRuins ? 0.02 : nearPine ? 0.014 : nearLake ? 0.009 : 0.0025;
                if (roll < density) {
                    const treeType = nearLake
                        ? TreeType.WILLOW
                        : nearPine
                            ? TreeType.PINE
                            : TreeType.OAK;
                    const variantRoll = hash2d(x, y, generationSeed + 619);
                    const customState = variantRoll < 0.52
                        ? 'STARFALL_PINE_YOUNG'
                        : 'STARFALL_PINE_MEDIUM';
                    trees.push(createEntity(`starfall_tree_${x}_${y}`, 'tree', { x, y }, {
                        treeType,
                        radius: 20,
                        hp: 420,
                        maxHp: 420,
                        scale: 0.9 + hash2d(x, y, generationSeed + 303) * 0.16,
                        customState,
                        color: nearPine ? '#556b4d' : '#647552',
                    }));
                } else if (roll < density + 0.036) {
                    const detailRoll = hash2d(x, y, generationSeed + 211);
                    groundDetails[y][x] = {
                        type: detailRoll < 0.34
                            ? DecorationType.GRASS_TUFT
                            : detailRoll < 0.68
                                ? DecorationType.PEBBLE
                                : DecorationType.FLOWER_YELLOW,
                        x: hash2d(x, y, generationSeed + 401) * TILE_SIZE,
                        y: hash2d(x, y, generationSeed + 503) * TILE_SIZE,
                        scale: 0.55 + detailRoll * 0.35,
                    };
                }
            }
        }
    }

    // Hand-composed silhouettes around the first two authored chunks. They
    // frame the road and camp rather than filling the playable center.
    const authoredPines = [
        { x: 24, y: 26, state: 'STARFALL_PINE_MEDIUM', scale: 0.96 },
        { x: 27, y: 43, state: 'STARFALL_PINE_YOUNG', scale: 0.94 },
        { x: 39, y: 25, state: 'STARFALL_PINE_YOUNG', scale: 1.02 },
        { x: 47, y: 30, state: 'STARFALL_PINE_MEDIUM', scale: 0.92 },
        { x: 54, y: 47, state: 'STARFALL_PINE_MEDIUM', scale: 0.98 },
        { x: 55, y: 66, state: 'STARFALL_PINE_YOUNG', scale: 0.96 },
        { x: 67, y: 43, state: 'STARFALL_PINE_YOUNG', scale: 1.0 },
        { x: 75, y: 48, state: 'STARFALL_PINE_MEDIUM', scale: 0.93 },
        // One rare blossom landmark reuses the project's accepted cutout.
        { x: 76, y: 62, state: 'STARFALL_CHERRY', scale: 0.92 },
        { x: 69, y: 67, state: 'STARFALL_PINE_MEDIUM', scale: 0.95 },
    ];
    authoredPines.forEach((pine, index) => {
        if (!inBounds(pine.x, pine.y) || map[pine.y][pine.x] !== TileType.GRASS) return;
        trees.push(createEntity(`starfall_tree_authored_${index}`, 'tree', pine, {
            treeType: TreeType.PINE,
            radius: pine.state === 'STARFALL_CHERRY' ? 22 : 20,
            hp: 420,
            maxHp: 420,
            scale: pine.scale,
            customState: pine.state,
            color: '#5d7252',
        }));
    });

    // Ordered dead trees make the corruption boundary legible without filling the arena.
    for (let index = 0; index < 18; index++) {
        const angle = (index / 18) * Math.PI * 2;
        const radius = 17 + (index % 3);
        const tile = {
            x: Math.round(bossCenter.x + Math.cos(angle) * radius),
            y: Math.round(bossCenter.y + Math.sin(angle) * radius),
        };
        trees.push(createEntity(`starfall_dead_tree_${index}`, 'tree', tile, {
            treeType: TreeType.HOLLOW_TREE,
            radius: 21,
            hp: 500,
            maxHp: 500,
            scale: 0.78 + (index % 4) * 0.07,
            color: '#4f4a3d',
        }));
    }

    // 12. Cache connected water bounds for the existing water renderer.
    const visited = new Set<string>();
    for (let y = 0; y < MAP_HEIGHT; y++) {
        for (let x = 0; x < MAP_WIDTH; x++) {
            const key = `${x},${y}`;
            if (map[y][x] !== TileType.WATER || visited.has(key)) continue;

            const queue: TilePoint[] = [{ x, y }];
            visited.add(key);
            let head = 0;
            let minX = x;
            let maxX = x;
            let minY = y;
            let maxY = y;

            while (head < queue.length) {
                const point = queue[head++];
                minX = Math.min(minX, point.x);
                maxX = Math.max(maxX, point.x);
                minY = Math.min(minY, point.y);
                maxY = Math.max(maxY, point.y);
                [
                    { x: point.x + 1, y: point.y },
                    { x: point.x - 1, y: point.y },
                    { x: point.x, y: point.y + 1 },
                    { x: point.x, y: point.y - 1 },
                ].forEach(neighbor => {
                    const neighborKey = `${neighbor.x},${neighbor.y}`;
                    if (
                        inBounds(neighbor.x, neighbor.y) &&
                        map[neighbor.y][neighbor.x] === TileType.WATER &&
                        !visited.has(neighborKey)
                    ) {
                        visited.add(neighborKey);
                        queue.push(neighbor);
                    }
                });
            }

            waterRegions.push({
                minX: minX * TILE_SIZE - TILE_SIZE,
                minY: minY * TILE_SIZE - TILE_SIZE,
                maxX: (maxX + 1) * TILE_SIZE + TILE_SIZE,
                maxY: (maxY + 1) * TILE_SIZE + TILE_SIZE,
            });
        }
    }

    const validation = validateStarfallValley(map);
    if (!validation.passed) {
        console.warn('[StarfallValley] Connectivity validation failed', validation.messages);
    }

    return {
        map,
        elevation,
        collisionVolumes,
        seeds,
        trees,
        puddles,
        groundDetails,
        boats,
        shrines,
        props,
        waterRegions,
        playerSpawn: worldPos(STARFALL_ANCHORS.spawn),
        enemies,
        items,
        scene: getMapScene(MapSceneId.STARFALL_VALLEY),
        regions: STARFALL_REGIONS,
        generationSeed,
        validation,
    };
};
