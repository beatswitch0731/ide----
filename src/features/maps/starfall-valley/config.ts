import { BossType } from '@/types';
import { MapRegionDefinition } from '../types';

export interface TilePoint {
    x: number;
    y: number;
}

export const STARFALL_VALLEY_VERSION = '1.0.0';
export const STARFALL_DEFAULT_SEED = 20260726;
export const STARFALL_REQUIRED_LEYLINES = 2;
export const STARFALL_BOSS = BossType.SHOGUN;

export const STARFALL_ANCHORS = {
    spawn: { x: 32, y: 34 },
    // The hub is aligned to the authored Returning Slope -> Returning Cloud
    // Camp macro-chunk sockets. Keeping this as gameplay data prevents the art
    // connection and the interaction anchors from drifting apart.
    hub: { x: 64, y: 55 },
    pineLeyline: { x: 92, y: 34 },
    waterLeyline: { x: 49, y: 111 },
    steleLeyline: { x: 137, y: 82 },
    ascensionCourt: { x: 100, y: 100 },
    bossStaging: { x: 137, y: 137 },
    bossGate: { x: 151, y: 151 },
    boss: { x: 168, y: 168 },
} satisfies Record<string, TilePoint>;

export const STARFALL_REGIONS: MapRegionDefinition[] = [
    {
        id: 'returning-slope',
        name: '归客坡',
        purpose: 'SPAWN',
        tile: STARFALL_ANCHORS.spawn,
        hint: '飞升者坠落之处，沿暖色土路可见营火烟柱。',
    },
    {
        id: 'cloud-return-camp',
        name: '归云营地',
        purpose: 'HUB',
        tile: STARFALL_ANCHORS.hub,
        hint: '第一处稳定补给点，也是三条探索路线的岔口。',
    },
    {
        id: 'pine-listening-ridge',
        name: '听松岭',
        purpose: 'LEYLINE',
        tile: STARFALL_ANCHORS.pineLeyline,
        hint: '北岭剑痕阵眼；山脊、松林与残剑指向此地。',
    },
    {
        id: 'reflection-ferry',
        name: '照水渡',
        purpose: 'LEYLINE',
        tile: STARFALL_ANCHORS.waterLeyline,
        hint: '湖岸水符阵眼；芦苇、木栈和水光构成近路。',
    },
    {
        id: 'hidden-stele-wood',
        name: '藏碑林',
        purpose: 'LEYLINE',
        tile: STARFALL_ANCHORS.steleLeyline,
        hint: '东林碑阵；破碎石阶和符灯把玩家引向遗迹。',
    },
    {
        id: 'starfall-court',
        name: '陨星庭',
        purpose: 'EXIT',
        tile: STARFALL_ANCHORS.ascensionCourt,
        hint: '本界后期飞升点，未完成历练时只作为远景地标。',
    },
    {
        id: 'sunken-star-marsh',
        name: '沉星泽',
        purpose: 'BOSS',
        tile: STARFALL_ANCHORS.boss,
        hint: '腐化水脉的终点；唤醒任意两处阵眼后封门才会解除。',
    },
];

export const STARFALL_MAIN_ROUTES: TilePoint[][] = [
    [STARFALL_ANCHORS.spawn, { x: 42, y: 42 }, STARFALL_ANCHORS.hub],
    [STARFALL_ANCHORS.hub, { x: 70, y: 45 }, STARFALL_ANCHORS.pineLeyline],
    [STARFALL_ANCHORS.hub, { x: 49, y: 79 }, STARFALL_ANCHORS.waterLeyline],
    [STARFALL_ANCHORS.hub, { x: 83, y: 65 }, { x: 111, y: 71 }, STARFALL_ANCHORS.steleLeyline],
    [STARFALL_ANCHORS.waterLeyline, { x: 78, y: 127 }, STARFALL_ANCHORS.bossStaging],
    [STARFALL_ANCHORS.steleLeyline, { x: 139, y: 106 }, STARFALL_ANCHORS.bossStaging],
    [STARFALL_ANCHORS.hub, { x: 79, y: 81 }, STARFALL_ANCHORS.ascensionCourt],
    [STARFALL_ANCHORS.bossStaging, STARFALL_ANCHORS.bossGate, STARFALL_ANCHORS.boss],
];

export const STARFALL_BOSS_GATE_TILES: TilePoint[] = (() => {
    const tiles: TilePoint[] = [];
    const center = STARFALL_ANCHORS.bossGate;
    for (let y = -3; y <= 3; y++) {
        for (let x = -3; x <= 3; x++) {
            if (x * x + y * y <= 10) tiles.push({ x: center.x + x, y: center.y + y });
        }
    }
    return tiles;
})();
