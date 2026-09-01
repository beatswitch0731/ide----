import { MAGE_COMBAT_TUNING } from './MageCombatTuning';

export const MAGE_VFX_ASSET_IDS = [
    'VFX_XUANSHI_BASIC_TALISMAN',
    'VFX_XUANSHI_BASIC_IMPACT',
    'VFX_XUANSHI_S1_EDICT',
    'VFX_XUANSHI_S2_KEY_STATES',
    'VFX_XUANSHI_S2_FLOW_MATERIALS',
    'VFX_XUANSHI_S2_LAYER_KIT',
    'VFX_XUANSHI_S2_LIANGYI',
    'VFX_XUANSHI_S3_STAR_TALISMAN_8D',
    'VFX_XUANSHI_S3_MATERIALS',
    'VFX_XUANSHI_S3_ELEMENT_NODES',
    'VFX_XUANSHI_S3_FORMATION_CONDUIT',
    'VFX_XUANSHI_S3_BEIDOU',
    'VFX_XUANSHI_S4_CORE',
    'VFX_XUANSHI_S4_ALTAR_INNER_RAIL',
    'VFX_XUANSHI_S4_TALISMAN_8D',
    'VFX_XUANSHI_S4_TALISMAN_FAMILY_12',
    'VFX_XUANSHI_S4_PAPER_BURN_FRONT',
    'VFX_XUANSHI_S4_LAMP_OIL_PLANE',
    'VFX_XUANSHI_S4_LAMP_FLAME_BODY',
    'VFX_XUANSHI_S4_INCENSE',
    'VFX_XUANSHI_S4_RITUAL_MOTES',
    'VFX_XUANSHI_S4_IMPACT',
    'VFX_XUANSHI_S4_WANFU',
    'VFX_XUANSHI_BRANCH_ENTITIES',
    'VFX_XUANSHI_UPGRADE_ENTITIES',
] as const;

export type MageVfxAssetId = (typeof MAGE_VFX_ASSET_IDS)[number];
export type MageVfxPlayback = 'once' | 'loop' | 'hold';
export type MageVfxDirection8 = 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW' | 'N' | 'NE';

export interface MageVfxPhaseDefinition {
    id: string;
    label: string;
    frames: readonly number[];
    frameDurationsMs: readonly number[];
    durationMs: number;
    playback: MageVfxPlayback;
    fallbackFrames?: readonly number[];
    fallbackPlayback?: MageVfxPlayback;
}

export interface MageVfxSourceOverride {
    source: string;
    grid?: Readonly<{
        rows: number;
        cols: number;
        frames: number;
    }>;
    phases?: readonly MageVfxPhaseDefinition[];
    pivot?: Readonly<{
        x: number;
        y: number;
    }>;
    worldBounds?: Readonly<{
        width: number;
        height: number;
    }>;
    blend?: GlobalCompositeOperation;
    directional?: Readonly<{
        order: readonly MageVfxDirection8[];
        frames: readonly number[];
    }> | null;
    frameGeometry?: readonly MageVfxFrameGeometry[] | null;
}

/**
 * Alpha-trim geometry measured inside one atlas cell. `pivot`, when present,
 * remains normalized against the untrimmed cell so trimming never moves the
 * gameplay anchor. Physical entity atlases use this metadata to preserve the
 * authored aspect ratio and pixel grain instead of stretching transparent
 * square cells into arbitrary rectangles.
 */
export interface MageVfxFrameGeometry {
    x: number;
    y: number;
    width: number;
    height: number;
    pivot?: Readonly<{
        x: number;
        y: number;
    }>;
}

export interface MageVfxAssetDefinition {
    assetId: MageVfxAssetId;
    skillId: 'basic' | 's1' | 's2' | 's3' | 's4' | 'branch' | 'upgrade';
    sources: readonly string[];
    grid: Readonly<{
        rows: number;
        cols: number;
        frames: number;
    }>;
    phases: readonly MageVfxPhaseDefinition[];
    pivot: Readonly<{
        x: number;
        y: number;
    }>;
    worldBounds: Readonly<{
        width: number;
        height: number;
    }>;
    blend: GlobalCompositeOperation;
    smoothing: false;
    optional?: boolean;
    fallbackAssetId?: MageVfxAssetId;
    sourceOverrides?: readonly MageVfxSourceOverride[];
    directional?: Readonly<{
        order: readonly MageVfxDirection8[];
        frames: readonly number[];
    }>;
    frameGeometry?: readonly MageVfxFrameGeometry[];
    studio: Readonly<{
        id: string;
        name: string;
        targetVfxId: string;
        scale: number;
        anchorX: number;
        anchorY: number;
    }>;
}

const V4_ROOT = '/assets/art/sunny-paper/vfx/xuanshi-v4';
const V5_GATE_A_ROOT = '/assets/art/sunny-paper/vfx/xuanshi-v5/gate-a';
const V5_PRODUCTION_ROOT = '/assets/art/sunny-paper/vfx/xuanshi-v5/production';
const V6_ROOT = '/assets/art/sunny-paper/vfx/xuanshi-v6';
const V7_ROOT = '/assets/art/sunny-paper/vfx/xuanshi-v7';
const V8_ROOT = '/assets/art/sunny-paper/vfx/xuanshi-v8';
const V9_ROOT = '/assets/art/sunny-paper/vfx/xuanshi-v9';
const V10_ROOT = '/assets/art/sunny-paper/vfx/xuanshi-v10';
const V12_ROOT = '/assets/art/sunny-paper/vfx/xuanshi-v12';
const V3_ROOT = '/assets/art/sunny-paper/vfx/xuanshi-v3/runtime';
const V2_ROOT = '/assets/art/sunny-paper/vfx/xuanshi-v2/runtime';
const S4_PHASE_DURATIONS = MAGE_COMBAT_TUNING.ultimate.phaseDurationsMs;

const uniformDurations = (count: number, durationMs: number): readonly number[] =>
    Array.from({ length: count }, () => durationMs);

type MageVfxAlphaBox = readonly [x: number, y: number, width: number, height: number];

const frameGeometryFromAlphaBoxes = (
    boxes: readonly MageVfxAlphaBox[],
    pivotOverrides: Readonly<Record<number, Readonly<{ x: number; y: number }>>> = {},
): readonly MageVfxFrameGeometry[] => boxes.map(([x, y, width, height], frame) => ({
    x,
    y,
    width,
    height,
    pivot: pivotOverrides[frame],
}));

// Values come from the checked-in processor metadata (`aligned_bbox`). They
// intentionally live beside the manifest so runtime rendering stays
// deterministic and never performs an expensive alpha scan during play.
const BASIC_TALISMAN_V6_V2_GEOMETRY = frameGeometryFromAlphaBoxes([
    [50, 98, 155, 45], [155, 21, 50, 190], [173, 17, 16, 187], [148, 21, 54, 190],
    [50, 112, 155, 44], [152, 49, 51, 191], [172, 44, 15, 188], [154, 49, 51, 191],
]);

const BASIC_TALISMAN_V5_GEOMETRY = frameGeometryFromAlphaBoxes([
    [44, 100, 167, 55], [97, 41, 62, 174], [114, 36, 27, 184], [95, 38, 65, 179],
    [44, 100, 167, 55], [97, 39, 62, 177], [115, 38, 26, 180], [97, 40, 62, 176],
]);

const BASIC_TALISMAN_V4_V2_GEOMETRY = frameGeometryFromAlphaBoxes([
    [39, 93, 177, 70], [46, 65, 163, 127], [90, 49, 76, 158], [47, 64, 162, 128],
    [41, 94, 172, 67], [52, 59, 151, 138], [91, 48, 74, 158], [52, 60, 151, 136],
]);

const BASIC_TALISMAN_V4_V1_GEOMETRY = frameGeometryFromAlphaBoxes([
    [47, 82, 99, 28], [53, 66, 87, 61], [80, 61, 31, 70], [53, 66, 86, 61],
    [46, 84, 99, 24], [53, 66, 87, 60], [80, 63, 33, 67], [53, 66, 86, 60],
]);

const STAR_TALISMAN_V5_GEOMETRY = frameGeometryFromAlphaBoxes([
    [70, 36, 115, 183], [77, 36, 101, 183], [101, 38, 54, 181], [83, 36, 90, 183],
    [70, 37, 116, 182], [77, 36, 101, 183], [101, 37, 54, 182], [80, 36, 95, 184],
]);

const STAR_TALISMAN_V4_GEOMETRY = frameGeometryFromAlphaBoxes([
    [99, 86, 59, 146], [100, 84, 52, 149], [120, 80, 15, 149], [100, 83, 50, 150],
    [99, 87, 59, 145], [105, 85, 51, 148], [121, 81, 14, 148], [102, 84, 54, 148],
]);

const BEIDOU_NODE_MATERIAL_GEOMETRY = frameGeometryFromAlphaBoxes([
    [36, 47, 184, 161], [36, 41, 184, 173], [36, 41, 184, 174], [36, 47, 184, 162],
    [36, 44, 184, 168], [70, 36, 115, 184], [41, 36, 173, 184], [36, 113, 184, 29],
]);

const S3_CONDUIT_V10_GEOMETRY = frameGeometryFromAlphaBoxes([
    [35, 180, 314, 25], [39, 181, 306, 23], [35, 180, 315, 25], [35, 180, 314, 24],
    [35, 179, 315, 26], [39, 180, 307, 24], [34, 180, 317, 25], [35, 179, 315, 26],
]);

const S4_TALISMAN_GEOMETRY = frameGeometryFromAlphaBoxes([
    [95, 34, 66, 192], [98, 32, 59, 194], [118, 34, 20, 192], [98, 34, 59, 192],
    [95, 35, 66, 191], [99, 32, 57, 194], [118, 34, 19, 192], [99, 33, 58, 193],
]);

const S4_TALISMAN_V2_GEOMETRY = frameGeometryFromAlphaBoxes([
    [90, 37, 75, 189], [92, 32, 71, 194], [115, 36, 26, 190], [95, 33, 66, 193],
    [90, 38, 75, 188], [93, 34, 70, 192], [115, 37, 25, 189], [92, 35, 72, 191],
]);

const S4_INCENSE_GEOMETRY = frameGeometryFromAlphaBoxes([
    [29, 7, 5, 53], [28, 7, 8, 53], [28, 7, 8, 53], [29, 5, 6, 55],
]);

const S4_RITUAL_MOTE_GEOMETRY = frameGeometryFromAlphaBoxes([
    [20, 14, 23, 35], [20, 12, 24, 39], [19, 20, 25, 23],
    [21, 14, 21, 36], [23, 19, 18, 26], [22, 21, 19, 21],
]);

const BRANCH_ENTITY_GEOMETRY = frameGeometryFromAlphaBoxes([
    [31, 31, 194, 193], [33, 42, 192, 172], [31, 34, 194, 187], [36, 31, 183, 194],
    [31, 31, 193, 194], [31, 46, 194, 163], [45, 31, 166, 194], [48, 31, 159, 194],
    // The processor included detached near-transparent flecks around both gate
    // pillars. Tighter visible-body boxes keep the authored pillars readable
    // instead of shrinking them into two unexplained needles in S3.
    [58, 31, 112, 194], [76, 31, 110, 194], [31, 37, 194, 181], [35, 31, 184, 194],
    [69, 31, 117, 194], [31, 40, 194, 176], [31, 38, 194, 179], [50, 31, 155, 194],
], {
    // Tags and pillars touch their gameplay position at the paper foot.
    3: { x: 0.5, y: 0.88 },
    8: { x: 0.5, y: 0.88 },
    9: { x: 0.5, y: 0.88 },
    12: { x: 0.5, y: 0.88 },
});

const UPGRADE_ENTITY_GEOMETRY = frameGeometryFromAlphaBoxes([
    [40, 31, 175, 194], [93, 31, 70, 194], [49, 31, 157, 194], [93, 31, 70, 194],
    [56, 31, 143, 194], [100, 31, 56, 194], [39, 31, 178, 194], [87, 31, 82, 194],
    [43, 31, 170, 194], [92, 31, 72, 194], [56, 31, 144, 194], [100, 31, 55, 194],
    [56, 31, 144, 194], [86, 31, 83, 194], [40, 31, 175, 194], [87, 31, 81, 194],
]);

export const MAGE_VFX_MANIFEST: Readonly<Record<MageVfxAssetId, MageVfxAssetDefinition>> = {
    VFX_XUANSHI_BASIC_TALISMAN: {
        assetId: 'VFX_XUANSHI_BASIC_TALISMAN',
        skillId: 'basic',
        sources: [
            V6_ROOT + '/production/s1/talisman-8-direction-v2/sheet-transparent.png',
            V5_PRODUCTION_ROOT + '/s1/talisman-8-direction-v1/sheet-transparent.png',
            V4_ROOT + '/s1/talisman-8-direction-v2/sheet-transparent.png',
            V4_ROOT + '/s1/talisman-8-direction/atlas-transparent.png',
            V2_ROOT + '/basic/spirit-talisman-12f/sheet-transparent.png',
        ],
        grid: { rows: 2, cols: 4, frames: 8 },
        phases: [
            {
                id: 'directions',
                label: '飞符八方实体',
                frames: [0, 1, 2, 3, 4, 5, 6, 7],
                frameDurationsMs: uniformDurations(8, 1000),
                durationMs: 8000,
                playback: 'hold',
            },
        ],
        pivot: { x: 0.5, y: 0.5 },
        // Bounds describe the visible paper body, not the transparent atlas cell.
        worldBounds: { width: 48, height: 48 },
        blend: 'source-over',
        smoothing: false,
        directional: {
            order: ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'],
            frames: [0, 1, 2, 3, 4, 5, 6, 7],
        },
        frameGeometry: BASIC_TALISMAN_V6_V2_GEOMETRY,
        sourceOverrides: [
            {
                source: V5_PRODUCTION_ROOT + '/s1/talisman-8-direction-v1/sheet-transparent.png',
                frameGeometry: BASIC_TALISMAN_V5_GEOMETRY,
            },
            {
                source: V4_ROOT + '/s1/talisman-8-direction-v2/sheet-transparent.png',
                frameGeometry: BASIC_TALISMAN_V4_V2_GEOMETRY,
            },
            {
                source: V4_ROOT + '/s1/talisman-8-direction/atlas-transparent.png',
                frameGeometry: BASIC_TALISMAN_V4_V1_GEOMETRY,
            },
            {
                source: V2_ROOT + '/basic/spirit-talisman-12f/sheet-transparent.png',
                grid: { rows: 4, cols: 3, frames: 12 },
                worldBounds: { width: 72, height: 72 },
                // V2 is a right-facing lifecycle strip, not an orientation atlas.
                // Keep one readable body frame as a non-animated emergency fallback.
                directional: {
                    order: ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'],
                    frames: [5, 5, 5, 5, 5, 5, 5, 5],
                },
                frameGeometry: null,
            },
        ],
        studio: {
            id: 'xuanshi-basic',
            name: '灵炁符 · 飞行',
            targetVfxId: 'SPIRIT_TALISMAN',
            scale: 0.72,
            anchorX: 0,
            anchorY: 0,
        },
    },
    VFX_XUANSHI_BASIC_IMPACT: {
        assetId: 'VFX_XUANSHI_BASIC_IMPACT',
        skillId: 'basic',
        sources: [
            V4_ROOT + '/shared/spirit-talisman-impact-12f/sheet-transparent.png',
            V2_ROOT + '/basic/spirit-talisman-impact-12f/sheet-transparent.png',
        ],
        grid: { rows: 4, cols: 3, frames: 12 },
        phases: [
            {
                id: 'impact',
                label: '命中落印',
                frames: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
                frameDurationsMs: uniformDurations(12, 50),
                durationMs: 600,
                playback: 'once',
            },
        ],
        pivot: { x: 0.5, y: 0.5 },
        worldBounds: { width: 104, height: 104 },
        blend: 'source-over',
        smoothing: false,
        studio: {
            id: 'xuanshi-basic-impact',
            name: '灵炁落印',
            targetVfxId: 'MAGE_TALISMAN_IMPACT',
            scale: 0.88,
            anchorX: 0,
            anchorY: 0,
        },
    },
    VFX_XUANSHI_S1_EDICT: {
        assetId: 'VFX_XUANSHI_S1_EDICT',
        skillId: 's1',
        sources: [
            V6_ROOT + '/production/s1/soul-edict-16f-v2/sheet-transparent.png',
            V6_ROOT + '/production/s1/soul-edict-16f-v1/sheet-transparent.png',
            V4_ROOT + '/s1/soul-edict-impact-12f/sheet-transparent.png',
            V2_ROOT + '/skill-1/soul-edict-impact-12f/sheet-transparent.png',
        ],
        grid: { rows: 4, cols: 4, frames: 16 },
        phases: [
            {
                id: 'stamp',
                label: '落符接触四态',
                frames: [0, 1, 2, 3],
                frameDurationsMs: [70, 80, 100, 170],
                durationMs: 420,
                playback: 'once',
            },
            {
                id: 'stacks',
                label: '一至三层叠印与压缩态',
                frames: [4, 5, 6, 7],
                frameDurationsMs: [1000, 1000, 1000, 1000],
                durationMs: 4000,
                playback: 'hold',
            },
            {
                id: 'detonate',
                label: '压印纸裂与落灰',
                frames: [8, 9, 10, 11, 12, 13, 14, 15],
                frameDurationsMs: [55, 60, 70, 85, 105, 135, 180, 250],
                durationMs: 940,
                playback: 'once',
            },
        ],
        pivot: { x: 0.5, y: 0.5 },
        worldBounds: { width: 176, height: 176 },
        // The paper seal is an opaque physical body. Screen blending would
        // wash its cinnabar detail into the background.
        blend: 'source-over',
        smoothing: false,
        sourceOverrides: [
            {
                source: V4_ROOT + '/s1/soul-edict-impact-12f/sheet-transparent.png',
                grid: { rows: 3, cols: 4, frames: 12 },
                phases: [
                    {
                        id: 'stamp',
                        label: '接触落印 V4 回退',
                        frames: [0, 1, 2, 3, 4, 5],
                        frameDurationsMs: [45, 50, 60, 80, 105, 140],
                        durationMs: 480,
                        playback: 'once',
                    },
                    {
                        id: 'detonate',
                        label: '压缩引爆 V4 回退',
                        frames: [6, 7, 8, 9, 10, 11],
                        frameDurationsMs: [55, 65, 80, 110, 160, 230],
                        durationMs: 700,
                        playback: 'once',
                    },
                ],
            },
            {
                source: V2_ROOT + '/skill-1/soul-edict-impact-12f/sheet-transparent.png',
                grid: { rows: 4, cols: 3, frames: 12 },
                blend: 'screen',
                phases: [
                    {
                        id: 'stamp',
                        label: '接触落印 V2 回退',
                        frames: [0, 1, 2, 3, 4, 5],
                        frameDurationsMs: [55, 55, 55, 70, 90, 105],
                        durationMs: 430,
                        playback: 'once',
                    },
                    {
                        id: 'detonate',
                        label: '镇魂敕爆 V2 回退',
                        frames: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
                        frameDurationsMs: [55, 55, 55, 70, 90, 105, 80, 65, 55, 55, 60, 55],
                        durationMs: 800,
                        playback: 'once',
                    },
                ],
            },
        ],
        studio: {
            id: 'xuanshi-s1',
            name: '御符·镇魂敕',
            targetVfxId: 'MAGE_SOUL_EDICT_IMPACT',
            scale: 1.08,
            anchorX: 0,
            anchorY: -12,
        },
    },
    VFX_XUANSHI_S2_KEY_STATES: {
        assetId: 'VFX_XUANSHI_S2_KEY_STATES',
        skillId: 's2',
        sources: [
            V4_ROOT + '/s2/liangyi-key-states-16f/sheet-transparent.png',
        ],
        grid: { rows: 4, cols: 4, frames: 16 },
        phases: [
            {
                id: 'open',
                label: '落点定仪',
                frames: [0, 1, 2, 3],
                frameDurationsMs: [80, 90, 105, 125],
                durationMs: 400,
                playback: 'once',
            },
            {
                id: 'sustain',
                label: '阴仪稳态底盘',
                frames: [7],
                frameDurationsMs: [1500],
                durationMs: 1500,
                playback: 'hold',
            },
            {
                id: 'repel',
                label: '阳仪反转',
                frames: [8, 9, 10, 11],
                frameDurationsMs: uniformDurations(4, 25),
                durationMs: 100,
                playback: 'once',
            },
            {
                id: 'close',
                label: '余炁收阵',
                frames: [12, 13, 14, 15],
                frameDurationsMs: [90, 110, 130, 170],
                durationMs: 500,
                playback: 'once',
            },
        ],
        pivot: { x: 0.5, y: 0.5 },
        worldBounds: { width: 384, height: 384 },
        blend: 'source-over',
        smoothing: false,
        optional: true,
        fallbackAssetId: 'VFX_XUANSHI_S2_LIANGYI',
        studio: {
            id: 'xuanshi-s2-key-states',
            name: '两仪·御气阵 V4 关键状态',
            targetVfxId: 'GRAVITY_VORTEX',
            scale: 1.2,
            anchorX: 0,
            anchorY: 0,
        },
    },
    VFX_XUANSHI_S2_FLOW_MATERIALS: {
        assetId: 'VFX_XUANSHI_S2_FLOW_MATERIALS',
        skillId: 's2',
        sources: [
            V4_ROOT + '/s2/liangyi-flow-materials/sheet-transparent.png',
        ],
        grid: { rows: 2, cols: 2, frames: 4 },
        phases: [
            {
                id: 'ink-qi',
                label: '墨炁运动材质',
                frames: [0],
                frameDurationsMs: [1000],
                durationMs: 1000,
                playback: 'hold',
            },
            {
                id: 'jade-qi',
                label: '玉炁运动材质',
                frames: [1],
                frameDurationsMs: [1000],
                durationMs: 1000,
                playback: 'hold',
            },
            {
                id: 'paper-dust',
                label: '纸尘运动材质',
                frames: [2],
                frameDurationsMs: [1000],
                durationMs: 1000,
                playback: 'hold',
            },
            {
                id: 'gold-eye',
                label: '金眼运动材质',
                frames: [3],
                frameDurationsMs: [1000],
                durationMs: 1000,
                playback: 'hold',
            },
        ],
        pivot: { x: 0.5, y: 0.5 },
        worldBounds: { width: 48, height: 48 },
        blend: 'source-over',
        smoothing: false,
        optional: true,
        fallbackAssetId: 'VFX_XUANSHI_S2_LIANGYI',
        studio: {
            id: 'xuanshi-s2-flow',
            name: '两仪·御气阵 V4 流场材质',
            targetVfxId: 'GRAVITY_VORTEX',
            scale: 1,
            anchorX: 0,
            anchorY: 0,
        },
    },
    VFX_XUANSHI_S2_LAYER_KIT: {
        assetId: 'VFX_XUANSHI_S2_LAYER_KIT',
        skillId: 's2',
        sources: [
            V10_ROOT + '/production/s2/liangyi-layer-kit-16f-v1/sheet-transparent.png?v=1',
            V7_ROOT + '/production/s2/liangyi-layer-kit-16f-v3/sheet-transparent.png',
            V6_ROOT + '/production/s2/liangyi-layer-kit-16f-v2/sheet-transparent.png',
            V6_ROOT + '/production/s2/liangyi-layer-kit-16f-v1/sheet-transparent.png',
        ],
        grid: { rows: 4, cols: 4, frames: 16 },
        phases: [
            {
                id: 'ground',
                label: '贴地两仪压痕',
                frames: [0, 1, 2, 3],
                frameDurationsMs: [90, 110, 140, 180],
                durationMs: 520,
                playback: 'once',
            },
            {
                id: 'paper',
                label: '双符牵引与反冲',
                frames: [4, 5, 6, 7],
                frameDurationsMs: [150, 150, 180, 120],
                durationMs: 600,
                playback: 'once',
            },
            {
                id: 'flow',
                label: '墨纸双气流',
                frames: [8, 9, 10, 11],
                frameDurationsMs: [130, 150, 130, 170],
                durationMs: 580,
                playback: 'loop',
            },
            {
                id: 'release',
                label: '阳仪外放与收势',
                frames: [12, 13, 14, 15],
                frameDurationsMs: [60, 70, 100, 170],
                durationMs: 400,
                playback: 'once',
            },
        ],
        pivot: { x: 0.5, y: 0.5 },
        worldBounds: { width: 336, height: 336 },
        blend: 'source-over',
        smoothing: false,
        studio: {
            id: 'xuanshi-s2-layer-kit',
            name: '两仪·地印符体气流分层',
            targetVfxId: 'GRAVITY_VORTEX',
            scale: 1,
            anchorX: 0,
            anchorY: 0,
        },
    },
    VFX_XUANSHI_S2_LIANGYI: {
        assetId: 'VFX_XUANSHI_S2_LIANGYI',
        skillId: 's2',
        sources: [
            V3_ROOT + '/skill-2/liangyi-field-12f/sheet-transparent.png',
            V2_ROOT + '/skill-2/liangyi-field-12f/sheet-transparent.png',
        ],
        grid: { rows: 4, cols: 3, frames: 12 },
        phases: [
            {
                id: 'open',
                label: '落点定仪',
                frames: [0, 1, 2, 3],
                frameDurationsMs: [80, 90, 105, 125],
                durationMs: 400,
                playback: 'once',
            },
            {
                id: 'sustain',
                label: '阴仪牵引',
                frames: [4, 5, 6, 7],
                frameDurationsMs: uniformDurations(4, 100),
                durationMs: 2100,
                playback: 'loop',
            },
            {
                id: 'repel',
                label: '阳仪震退',
                frames: [8, 9, 10, 11],
                frameDurationsMs: [80, 100, 140, 180],
                durationMs: 500,
                playback: 'once',
            },
        ],
        pivot: { x: 0.5, y: 0.5 },
        worldBounds: { width: 383, height: 383 },
        blend: 'source-over',
        smoothing: false,
        studio: {
            id: 'xuanshi-s2-legacy',
            name: '两仪·御气阵 V3 回退',
            targetVfxId: 'GRAVITY_VORTEX',
            scale: 1.2,
            anchorX: 0,
            anchorY: 0,
        },
    },
    VFX_XUANSHI_S3_STAR_TALISMAN_8D: {
        assetId: 'VFX_XUANSHI_S3_STAR_TALISMAN_8D',
        skillId: 's3',
        sources: [
            V5_PRODUCTION_ROOT + '/s3/star-talisman-8-direction-v1/sheet-transparent.png',
            V4_ROOT + '/s3/star-talisman-8-direction/atlas-transparent.png',
        ],
        grid: { rows: 2, cols: 4, frames: 8 },
        phases: [
            {
                id: 'directions',
                label: '北斗七星八方符体',
                frames: [0, 1, 2, 3, 4, 5, 6, 7],
                frameDurationsMs: uniformDurations(8, 625),
                durationMs: 5000,
                playback: 'hold',
            },
        ],
        // The processor aligns the feet near 90% of each source cell. Keeping
        // that pivot at ground level prevents the rigid seal from skating.
        pivot: { x: 0.5, y: 0.9 },
        // The source paintings are upright ritual tablets. Keep them near the
        // character's hand-prop scale so seven independent bodies read as one
        // constellation instead of seven unrelated foreground banners.
        worldBounds: { width: 44, height: 46 },
        blend: 'source-over',
        smoothing: false,
        optional: true,
        fallbackAssetId: 'VFX_XUANSHI_S3_BEIDOU',
        directional: {
            order: ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'],
            frames: [0, 1, 2, 3, 4, 5, 6, 7],
        },
        frameGeometry: STAR_TALISMAN_V5_GEOMETRY,
        sourceOverrides: [
            {
                source: V4_ROOT + '/s3/star-talisman-8-direction/atlas-transparent.png',
                worldBounds: { width: 52, height: 72 },
                directional: {
                    order: ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'],
                    frames: [7, 7, 0, 1, 1, 3, 4, 5],
                },
                frameGeometry: STAR_TALISMAN_V4_GEOMETRY,
            },
        ],
        studio: {
            id: 'xuanshi-s3-star-talisman-8d',
            name: '北斗·七星独立符体',
            targetVfxId: 'VOID_RIFT',
            scale: 1.35,
            anchorX: 0,
            anchorY: 0,
        },
    },
    VFX_XUANSHI_S3_MATERIALS: {
        assetId: 'VFX_XUANSHI_S3_MATERIALS',
        skillId: 's3',
        sources: [
            V5_PRODUCTION_ROOT + '/s3/beidou-node-materials-v1/sheet-transparent.png',
            V4_ROOT + '/s3/beidou-materials/sheet-transparent.png',
        ],
        grid: { rows: 2, cols: 4, frames: 8 },
        phases: [
            {
                id: 'nodes',
                label: '天枢至摇光七枚差异节点',
                frames: [0, 1, 2, 3, 4, 5, 6],
                frameDurationsMs: uniformDurations(7, 5000),
                durationMs: 5000,
                playback: 'hold',
            },
            {
                id: 'connection',
                label: '北斗墨金连线材质',
                frames: [7],
                frameDurationsMs: [5000],
                durationMs: 5000,
                playback: 'hold',
            },
        ],
        pivot: { x: 0.5, y: 0.5 },
        worldBounds: { width: 48, height: 48 },
        blend: 'source-over',
        smoothing: false,
        optional: true,
        fallbackAssetId: 'VFX_XUANSHI_S3_BEIDOU',
        frameGeometry: BEIDOU_NODE_MATERIAL_GEOMETRY,
        sourceOverrides: [
            {
                source: V4_ROOT + '/s3/beidou-materials/sheet-transparent.png',
                grid: { rows: 2, cols: 2, frames: 4 },
                phases: [
                    {
                        id: 'connection',
                        label: '北斗墨金连线材质 V4 回退',
                        frames: [0],
                        frameDurationsMs: [5000],
                        durationMs: 5000,
                        playback: 'hold',
                    },
                    {
                        id: 'nodes',
                        label: '落位星节点 V4 回退',
                        frames: [1],
                        frameDurationsMs: [5000],
                        durationMs: 5000,
                        playback: 'hold',
                    },
                ],
                frameGeometry: null,
            },
        ],
        studio: {
            id: 'xuanshi-s3-materials',
            name: '北斗·阵内运动材质',
            targetVfxId: 'VOID_RIFT',
            scale: 1,
            anchorX: 0,
            anchorY: 0,
        },
    },
    VFX_XUANSHI_S3_ELEMENT_NODES: {
        assetId: 'VFX_XUANSHI_S3_ELEMENT_NODES',
        skillId: 's3',
        sources: [
            V10_ROOT + '/production/s3/five-thunder-command-tablets-20f-v1/sheet-transparent.png?v=1',
            V9_ROOT + '/production/s3/wood-decree-tablets-20f-v1/sheet-transparent.png?v=1',
            V8_ROOT + '/production/s3/celestial-decree-nodes-20f-v1/sheet-transparent.png',
            V7_ROOT + '/production/s3/element-node-kit-10f-v3/sheet-transparent.png',
            V6_ROOT + '/production/s3/element-node-kit-10f-v2/sheet-transparent.png',
            V6_ROOT + '/production/s3/element-node-kit-10f-v1/sheet-transparent.png',
        ],
        grid: { rows: 4, cols: 5, frames: 20 },
        phases: [
            {
                id: 'decree',
                label: '五方天敕显位',
                frames: [0, 1, 2, 3, 4],
                frameDurationsMs: uniformDurations(5, 110),
                durationMs: 110,
                playback: 'hold',
            },
            {
                id: 'fall',
                label: '五方令简垂直敕降',
                frames: [5, 6, 7, 8, 9],
                frameDurationsMs: uniformDurations(5, 170),
                durationMs: 170,
                playback: 'hold',
            },
            {
                id: 'grounded',
                label: '五方令简镇入阵眼',
                frames: [10, 11, 12, 13, 14],
                frameDurationsMs: uniformDurations(5, 110),
                durationMs: 110,
                playback: 'hold',
            },
            {
                id: 'active',
                label: '五方令简受令激活',
                frames: [15, 16, 17, 18, 19],
                frameDurationsMs: uniformDurations(5, 1000),
                durationMs: 5000,
                playback: 'hold',
            },
        ],
        // V10 keeps one 128px cell per physical command tablet. The grounded
        // socket is authored at the cell foot, so no runtime aspect stretch is
        // needed to make the tablet read as a solid 2.5D object.
        pivot: { x: 0.5, y: 0.96 },
        worldBounds: { width: 96, height: 116 },
        blend: 'source-over',
        smoothing: false,
        sourceOverrides: [
            {
                source: V9_ROOT + '/production/s3/wood-decree-tablets-20f-v1/sheet-transparent.png?v=1',
                pivot: { x: 0.5, y: 0.96875 },
                worldBounds: { width: 104, height: 104 },
            },
            {
                source: V8_ROOT + '/production/s3/celestial-decree-nodes-20f-v1/sheet-transparent.png',
                pivot: { x: 0.5, y: 0.78 },
                worldBounds: { width: 92, height: 112 },
            },
            {
                source: V7_ROOT + '/production/s3/element-node-kit-10f-v3/sheet-transparent.png',
                grid: { rows: 2, cols: 5, frames: 10 },
                phases: [
                    {
                        id: 'idle',
                        label: '雷火冰水藤阵钉静态',
                        frames: [0, 1, 2, 3, 4],
                        frameDurationsMs: uniformDurations(5, 1000),
                        durationMs: 5000,
                        playback: 'hold',
                    },
                    {
                        id: 'active',
                        label: '雷火冰水藤阵钉激活',
                        frames: [5, 6, 7, 8, 9],
                        frameDurationsMs: uniformDurations(5, 1000),
                        durationMs: 5000,
                        playback: 'hold',
                    },
                ],
                pivot: { x: 0.5, y: 0.72 },
                worldBounds: { width: 104, height: 104 },
            },
            {
                source: V6_ROOT + '/production/s3/element-node-kit-10f-v2/sheet-transparent.png',
                grid: { rows: 2, cols: 5, frames: 10 },
                worldBounds: { width: 88, height: 88 },
            },
            {
                source: V6_ROOT + '/production/s3/element-node-kit-10f-v1/sheet-transparent.png',
                grid: { rows: 2, cols: 5, frames: 10 },
                worldBounds: { width: 88, height: 88 },
            },
        ],
        studio: {
            id: 'xuanshi-s3-element-nodes',
            name: '五方·镇坛敕令木牍',
            targetVfxId: 'VOID_RIFT',
            scale: 1,
            anchorX: 0,
            anchorY: 0,
        },
    },
    VFX_XUANSHI_S3_FORMATION_CONDUIT: {
        assetId: 'VFX_XUANSHI_S3_FORMATION_CONDUIT',
        skillId: 's3',
        sources: [
            V10_ROOT + '/production/s3/ink-register-conduits-8f-v1/sheet-transparent.png?v=1',
            V9_ROOT + '/production/s3/ground-register-groove-8f-v1/sheet-transparent.png?v=1',
            V8_ROOT + '/production/s3/decree-vein-conduit-8f-v1/sheet-transparent.png',
            V6_ROOT + '/production/s3/formation-conduit-8f-v1/sheet-transparent.png',
        ],
        grid: { rows: 2, cols: 4, frames: 8 },
        phases: [
            {
                id: 'quiet',
                label: '贴地纸纤维导脉',
                frames: [0, 1, 2, 3],
                frameDurationsMs: uniformDurations(4, 150),
                durationMs: 600,
                playback: 'loop',
            },
            {
                id: 'pulse',
                label: '朱砂闭阵传导',
                frames: [4, 5, 6, 7],
                frameDurationsMs: [80, 90, 110, 150],
                durationMs: 430,
                playback: 'once',
            },
        ],
        pivot: { x: 0.5, y: 0.5 },
        worldBounds: { width: 384, height: 64 },
        blend: 'source-over',
        smoothing: false,
        // V10 stores a 24px physical register ribbon in a 384px square cell.
        // Cropping to the authored body prevents runtime from shrinking it to
        // a one-pixel wire when the edge is stretched between two tablets.
        frameGeometry: S3_CONDUIT_V10_GEOMETRY,
        sourceOverrides: [
            {
                source: V9_ROOT + '/production/s3/ground-register-groove-8f-v1/sheet-transparent.png?v=1',
                frameGeometry: null,
            },
            {
                source: V8_ROOT + '/production/s3/decree-vein-conduit-8f-v1/sheet-transparent.png',
                frameGeometry: null,
            },
            {
                source: V6_ROOT + '/production/s3/formation-conduit-8f-v1/sheet-transparent.png',
                frameGeometry: null,
            },
        ],
        studio: {
            id: 'xuanshi-s3-formation-conduit',
            name: '五方·朱砂墨槽',
            targetVfxId: 'VOID_RIFT',
            scale: 1,
            anchorX: 0,
            anchorY: 0,
        },
    },
    VFX_XUANSHI_S3_BEIDOU: {
        assetId: 'VFX_XUANSHI_S3_BEIDOU',
        skillId: 's3',
        sources: [
            V3_ROOT + '/skill-3/beidou-seal-array-12f/sheet-transparent.png',
            V2_ROOT + '/skill-3/beidou-seal-array-12f/sheet-transparent.png',
        ],
        grid: { rows: 4, cols: 3, frames: 12 },
        phases: [
            {
                id: 'open',
                label: '七星开阵',
                frames: [0, 1, 2, 3],
                frameDurationsMs: [150, 180, 220, 250],
                durationMs: 800,
                playback: 'once',
            },
            {
                id: 'suppress',
                label: '北斗镇压',
                frames: [4, 5, 6, 7, 8],
                frameDurationsMs: uniformDurations(5, 120),
                durationMs: 3400,
                playback: 'loop',
            },
            {
                id: 'close',
                label: '逆序收阵',
                frames: [9, 10, 11],
                frameDurationsMs: [180, 260, 360],
                durationMs: 800,
                playback: 'once',
            },
        ],
        pivot: { x: 0.5, y: 0.5 },
        worldBounds: { width: 468, height: 468 },
        blend: 'source-over',
        smoothing: false,
        studio: {
            id: 'xuanshi-s3-legacy',
            name: '北斗·镇星符阵 V3 回退',
            targetVfxId: 'VOID_RIFT',
            scale: 1.2,
            anchorX: 0,
            anchorY: 0,
        },
    },
    VFX_XUANSHI_S4_CORE: {
        assetId: 'VFX_XUANSHI_S4_CORE',
        skillId: 's4',
        sources: [
            V4_ROOT + '/s4/core-talisman-free/sheet-transparent.png',
        ],
        grid: { rows: 1, cols: 1, frames: 1 },
        phases: [
            {
                id: 'rising',
                label: '空坛显形',
                frames: [0],
                frameDurationsMs: [1000],
                durationMs: S4_PHASE_DURATIONS.rising,
                playback: 'hold',
            },
            {
                id: 'active',
                label: '空坛行令',
                frames: [0],
                frameDurationsMs: [125],
                durationMs: S4_PHASE_DURATIONS.active,
                playback: 'hold',
            },
            {
                id: 'burning',
                label: '空坛聚炁',
                frames: [0],
                frameDurationsMs: [500],
                durationMs: S4_PHASE_DURATIONS.burning,
                playback: 'hold',
            },
            {
                id: 'ending',
                label: '空坛收墨',
                frames: [0],
                frameDurationsMs: [800],
                durationMs: S4_PHASE_DURATIONS.ending,
                playback: 'hold',
            },
        ],
        pivot: { x: 0.5, y: 0.5 },
        worldBounds: { width: 620, height: 620 },
        blend: 'source-over',
        smoothing: false,
        optional: true,
        fallbackAssetId: 'VFX_XUANSHI_S4_WANFU',
        studio: {
            id: 'xuanshi-s4-core',
            name: '天罡坛体 · 无符底盘',
            targetVfxId: 'TIANGANG_ARRAY',
            scale: 1.08,
            anchorX: 0,
            anchorY: -10,
        },
    },
    VFX_XUANSHI_S4_ALTAR_INNER_RAIL: {
        assetId: 'VFX_XUANSHI_S4_ALTAR_INNER_RAIL',
        skillId: 's4',
        sources: [
            V12_ROOT + '/production/s4/altar-inner-cloud-rail-8f-v1/sheet-transparent.png?v=1',
        ],
        grid: { rows: 2, cols: 4, frames: 8 },
        phases: [
            {
                id: 'rotate',
                label: '阵坛内轨顺位行令',
                frames: [0, 1, 2, 3, 4, 5, 6, 7],
                frameDurationsMs: uniformDurations(8, 240),
                durationMs: 1920,
                playback: 'loop',
            },
        ],
        pivot: { x: 0.5, y: 0.5 },
        // 144px native cells are drawn at an exact 2x scale.
        worldBounds: { width: 288, height: 288 },
        blend: 'source-over',
        smoothing: false,
        studio: {
            id: 'xuanshi-s4-altar-inner-rail',
            name: '两仪·坛内蓝釉行令轨',
            targetVfxId: 'TAIJI_DOMAIN',
            scale: 1,
            anchorX: 0,
            anchorY: 0,
        },
    },
    VFX_XUANSHI_S4_TALISMAN_8D: {
        assetId: 'VFX_XUANSHI_S4_TALISMAN_8D',
        skillId: 's4',
        sources: [
            V4_ROOT + '/s4/talisman-8-direction-v3/sheet-transparent.png',
            V4_ROOT + '/s4/talisman-8-direction-v2/sheet-transparent.png',
            V4_ROOT + '/s4/talisman-8-direction/atlas-transparent.png',
        ],
        grid: { rows: 2, cols: 4, frames: 8 },
        phases: [
            {
                id: 'directions',
                label: '八方竖符',
                frames: [0, 1, 2, 3, 4, 5, 6, 7],
                frameDurationsMs: uniformDurations(8, 250),
                durationMs: 2000,
                playback: 'hold',
            },
        ],
        // The brass weight is the physical pivot; the thinner V3 paper is
        // deliberately smaller than the caster so the ring never masks him.
        pivot: { x: 0.5, y: 0.8828125 },
        worldBounds: { width: 46, height: 70 },
        blend: 'source-over',
        smoothing: false,
        optional: true,
        fallbackAssetId: 'VFX_XUANSHI_S4_WANFU',
        directional: {
            order: ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'],
            // Source atlas is authored as front, front-left, left, back-left,
            // back, back-right, right, front-right. Runtime directions are
            // screen-space travel directions, so map them explicitly instead
            // of rotating a single front-facing talisman.
            frames: [6, 7, 0, 1, 2, 3, 4, 5],
        },
        frameGeometry: S4_TALISMAN_GEOMETRY,
        sourceOverrides: [
            {
                source: V4_ROOT + '/s4/talisman-8-direction-v2/sheet-transparent.png',
                pivot: { x: 0.5, y: 0.890625 },
                worldBounds: { width: 42, height: 62 },
                frameGeometry: S4_TALISMAN_V2_GEOMETRY,
            },
            {
                source: V4_ROOT + '/s4/talisman-8-direction/atlas-transparent.png',
                frameGeometry: null,
            },
        ],
        studio: {
            id: 'xuanshi-s4-talisman-8d',
            name: '万符朝宗 · 八方竖符',
            targetVfxId: 'TIANGANG_ARRAY',
            scale: 1.4,
            anchorX: 0,
            anchorY: 0,
        },
    },
    VFX_XUANSHI_S4_TALISMAN_FAMILY_12: {
        assetId: 'VFX_XUANSHI_S4_TALISMAN_FAMILY_12',
        skillId: 's4',
        sources: [
            V6_ROOT + '/s4/ritual-talisman-family-12/sheet-transparent.png',
        ],
        grid: { rows: 4, cols: 3, frames: 12 },
        phases: [
            {
                id: 'ritual-order',
                label: '七星主符与五方辅符',
                frames: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
                frameDurationsMs: uniformDurations(12, 1000),
                durationMs: 12000,
                playback: 'hold',
            },
        ],
        // The processor bottom-aligns every independently painted paper body
        // to y=119/128. Runtime replaces only the visible face; the existing
        // eight-direction atlas remains the back/profile fallback.
        pivot: { x: 0.5, y: 0.9296875 },
        worldBounds: { width: 54, height: 82 },
        blend: 'source-over',
        smoothing: false,
        optional: true,
        fallbackAssetId: 'VFX_XUANSHI_S4_TALISMAN_8D',
        studio: {
            id: 'xuanshi-s4-talisman-family-12',
            name: '万符朝宗 · 七星五方十二符',
            targetVfxId: 'TIANGANG_ARRAY',
            scale: 2.4,
            anchorX: 0,
            anchorY: 0,
        },
    },
    VFX_XUANSHI_S4_PAPER_BURN_FRONT: {
        assetId: 'VFX_XUANSHI_S4_PAPER_BURN_FRONT',
        skillId: 's4',
        sources: [
            V6_ROOT + '/s4/paper-burn-front-6f/sheet-transparent.png',
        ],
        grid: { rows: 2, cols: 3, frames: 6 },
        phases: [
            {
                id: 'burn',
                label: '符纸受火燃尽边界',
                frames: [0, 1, 2, 3, 4, 5],
                frameDurationsMs: [100, 120, 150, 170, 190, 230],
                durationMs: 960,
                playback: 'once',
            },
        ],
        pivot: { x: 0.5, y: 0.5 },
        worldBounds: { width: 58, height: 22 },
        blend: 'source-over',
        smoothing: false,
        studio: {
            id: 'xuanshi-s4-paper-burn-front',
            name: '万符朝宗 · 纸符燃烧边界',
            targetVfxId: 'TIANGANG_ARRAY',
            scale: 2.6,
            anchorX: 0,
            anchorY: 0,
        },
    },
    VFX_XUANSHI_S4_LAMP_OIL_PLANE: {
        assetId: 'VFX_XUANSHI_S4_LAMP_OIL_PLANE',
        skillId: 's4',
        sources: [
            V5_GATE_A_ROOT + '/s4-lamp-oil-plane-6f-v2/sheet-transparent.png',
        ],
        grid: { rows: 2, cols: 3, frames: 6 },
        phases: [
            {
                id: 'ignite',
                label: '十二辰灯 · 坛口油面六态',
                frames: [0, 1, 2, 3, 4, 5],
                frameDurationsMs: [90, 90, 90, 110, 160, 220],
                durationMs: 760,
                playback: 'hold',
            },
        ],
        pivot: { x: 0.5, y: 0.5 },
        // Keep the complete 128px cell so the authored oil ellipse stays
        // 27x10px after runtime down-sampling. Alpha-trim geometry would
        // enlarge every state to the same size and destroy the shared scale.
        worldBounds: { width: 36, height: 36 },
        blend: 'source-over',
        smoothing: false,
        optional: true,
        studio: {
            id: 'xuanshi-s4-lamp-oil-plane',
            name: '十二辰灯 · 坛口油面',
            targetVfxId: 'TIANGANG_ARRAY',
            scale: 5,
            anchorX: 0,
            anchorY: 0,
        },
    },
    VFX_XUANSHI_S4_LAMP_FLAME_BODY: {
        assetId: 'VFX_XUANSHI_S4_LAMP_FLAME_BODY',
        skillId: 's4',
        sources: [
            V5_GATE_A_ROOT + '/s4-lamp-flame-body-6f-v2/sheet-transparent.png',
        ],
        grid: { rows: 2, cols: 3, frames: 6 },
        phases: [
            {
                id: 'ignite',
                label: '十二辰灯 · 立体火体六态',
                frames: [0, 1, 2, 3, 4, 5],
                frameDurationsMs: [70, 70, 70, 70, 180, 240],
                durationMs: 700,
                playback: 'hold',
            },
        ],
        // The wick contact point is shared by all six frames at y=114/128.
        pivot: { x: 0.5, y: 0.890625 },
        // Full-cell bounds preserve the deliberate ember-to-steady-flame
        // growth. At perspective 0.82..1.06 the visible stable body becomes
        // roughly 32..46px high, matching the A3.2 GDD contract.
        worldBounds: { width: 86, height: 96 },
        blend: 'source-over',
        smoothing: false,
        optional: true,
        studio: {
            id: 'xuanshi-s4-lamp-flame-body',
            name: '十二辰灯 · 2.5D 火体',
            targetVfxId: 'TIANGANG_ARRAY',
            scale: 4,
            anchorX: 0,
            anchorY: 0,
        },
    },
    // V4 smoke remains an atomic fallback if either A3.2 layer is absent.
    VFX_XUANSHI_S4_INCENSE: {
        assetId: 'VFX_XUANSHI_S4_INCENSE',
        skillId: 's4',
        sources: [
            V4_ROOT + '/s4/incense-smoke-4f-v3/sheet-transparent.png',
        ],
        grid: { rows: 2, cols: 2, frames: 4 },
        phases: [
            {
                id: 'smolder',
                label: '十二炉口香火形变',
                frames: [0, 1, 2, 3],
                frameDurationsMs: [180, 210, 240, 210],
                durationMs: 840,
                playback: 'loop',
            },
        ],
        pivot: { x: 0.5, y: 0.9375 },
        worldBounds: { width: 14, height: 34 },
        blend: 'source-over',
        smoothing: false,
        optional: true,
        frameGeometry: S4_INCENSE_GEOMETRY,
        studio: {
            id: 'xuanshi-s4-incense',
            name: '天罡坛口 · 香火烟形',
            targetVfxId: 'TIANGANG_ARRAY',
            scale: 2,
            anchorX: 0,
            anchorY: 0,
        },
    },
    VFX_XUANSHI_S4_RITUAL_MOTES: {
        assetId: 'VFX_XUANSHI_S4_RITUAL_MOTES',
        skillId: 's4',
        sources: [
            V4_ROOT + '/s4/ritual-motes-v3/sheet-transparent.png',
        ],
        grid: { rows: 2, cols: 3, frames: 6 },
        phases: [
            {
                id: 'materials',
                label: '纸屑、敕金与墨灰实体',
                frames: [0, 1, 2, 3, 4, 5],
                frameDurationsMs: uniformDurations(6, 1000),
                durationMs: 6000,
                playback: 'hold',
            },
        ],
        pivot: { x: 0.5, y: 0.5 },
        worldBounds: { width: 12, height: 12 },
        blend: 'source-over',
        smoothing: false,
        optional: true,
        frameGeometry: S4_RITUAL_MOTE_GEOMETRY,
        studio: {
            id: 'xuanshi-s4-ritual-motes',
            name: '万符朝宗 · 同材质碎屑',
            targetVfxId: 'TIANGANG_ARRAY',
            scale: 4,
            anchorX: 0,
            anchorY: 0,
        },
    },
    VFX_XUANSHI_S4_IMPACT: {
        assetId: 'VFX_XUANSHI_S4_IMPACT',
        skillId: 's4',
        sources: [
            V4_ROOT + '/s4/impact-talisman-free-8f/sheet-transparent.png',
        ],
        grid: { rows: 2, cols: 4, frames: 8 },
        phases: [
            {
                id: 'burst',
                label: '雷敕爆心与纸裂',
                frames: [0, 1, 2, 3, 4, 5, 6, 7],
                frameDurationsMs: [60, 70, 80, 100, 130, 170, 240, 450],
                durationMs: 1300,
                playback: 'once',
            },
        ],
        pivot: { x: 0.5, y: 0.5 },
        worldBounds: { width: 420, height: 420 },
        blend: 'source-over',
        smoothing: false,
        optional: true,
        fallbackAssetId: 'VFX_XUANSHI_S4_WANFU',
        studio: {
            id: 'xuanshi-s4-impact',
            name: '雷敕收煞 · 无符爆心',
            targetVfxId: 'TIANGANG_ARRAY',
            scale: 1.08,
            anchorX: 0,
            anchorY: -10,
        },
    },
    VFX_XUANSHI_S4_WANFU: {
        assetId: 'VFX_XUANSHI_S4_WANFU',
        skillId: 's4',
        sources: [
            V3_ROOT + '/skill-4/wanfu-ultimate-16f/sheet-transparent.png',
            V2_ROOT + '/skill-4/wanfu-ultimate-16f/sheet-transparent.png',
        ],
        grid: { rows: 4, cols: 4, frames: 16 },
        phases: [
            {
                id: 'rising',
                label: '万符升坛',
                frames: [0, 1, 2, 3],
                frameDurationsMs: [160, 220, 280, 340],
                durationMs: S4_PHASE_DURATIONS.rising,
                playback: 'once',
            },
            {
                id: 'active',
                label: '天篆行令',
                frames: [7],
                frameDurationsMs: [125],
                durationMs: S4_PHASE_DURATIONS.active,
                playback: 'hold',
            },
            {
                id: 'burning',
                label: '雷敕收煞',
                frames: [8, 9, 10, 11],
                frameDurationsMs: [90, 100, 130, 180],
                durationMs: S4_PHASE_DURATIONS.burning,
                playback: 'once',
            },
            {
                id: 'ending',
                label: '墨灰余韵',
                frames: [12, 13, 14, 15],
                frameDurationsMs: [120, 180, 220, 280],
                durationMs: S4_PHASE_DURATIONS.ending,
                playback: 'once',
            },
        ],
        pivot: { x: 0.5, y: 0.5 },
        worldBounds: { width: 620, height: 620 },
        blend: 'source-over',
        smoothing: false,
        studio: {
            id: 'xuanshi-s4',
            name: '天罡·万符朝宗',
            targetVfxId: 'TIANGANG_ARRAY',
            scale: 1.08,
            anchorX: 0,
            anchorY: -10,
        },
    },
    VFX_XUANSHI_BRANCH_ENTITIES: {
        assetId: 'VFX_XUANSHI_BRANCH_ENTITIES',
        skillId: 'branch',
        sources: [
            V4_ROOT + '/branches/advanced-entity-atlas/sheet-transparent.png',
        ],
        grid: { rows: 4, cols: 4, frames: 16 },
        phases: [
            {
                id: 'entity-atlas',
                label: '分支物理实体索引（非序列帧）',
                frames: [0],
                frameDurationsMs: [1000],
                durationMs: 1000,
                playback: 'hold',
            },
        ],
        pivot: { x: 0.5, y: 0.5 },
        worldBounds: { width: 96, height: 96 },
        blend: 'source-over',
        smoothing: false,
        frameGeometry: BRANCH_ENTITY_GEOMETRY,
        optional: true,
        studio: {
            id: 'xuanshi-branch-entities',
            name: '玄士分支·物理实体图集',
            targetVfxId: 'MAGE_BRANCH_ENTITY',
            scale: 1,
            anchorX: 0,
            anchorY: 0,
        },
    },
    VFX_XUANSHI_UPGRADE_ENTITIES: {
        assetId: 'VFX_XUANSHI_UPGRADE_ENTITIES',
        skillId: 'upgrade',
        sources: [
            V4_ROOT + '/upgrades/physical-entity-atlas-v3/sheet-transparent.png',
        ],
        grid: { rows: 4, cols: 4, frames: 16 },
        phases: [
            {
                id: 'entity-atlas',
                label: '普通升级物理实体索引（非序列帧）',
                frames: [0],
                frameDurationsMs: [1000],
                durationMs: 1000,
                playback: 'hold',
            },
        ],
        pivot: { x: 0.5, y: 0.5 },
        worldBounds: { width: 80, height: 80 },
        blend: 'source-over',
        smoothing: false,
        frameGeometry: UPGRADE_ENTITY_GEOMETRY,
        studio: {
            id: 'xuanshi-upgrade-entities',
            name: '玄士普通升级·物理实体图集',
            targetVfxId: 'MAGE_UPGRADE_ENTITY',
            scale: 1,
            anchorX: 0,
            anchorY: 0,
        },
    },
};

export interface MageVfxPreloadEntry {
    id: MageVfxAssetId;
    src: string;
    fallbackSrcs: readonly string[];
    optional?: boolean;
}

export const MAGE_VFX_PRELOAD_ENTRIES: readonly MageVfxPreloadEntry[] =
    MAGE_VFX_ASSET_IDS.map((assetId) => {
        const definition = MAGE_VFX_MANIFEST[assetId];
        return {
            id: assetId,
            src: definition.sources[0],
            fallbackSrcs: definition.sources.slice(1),
            optional: definition.optional,
        };
    });

export const getMageVfxDefinition = (assetId: MageVfxAssetId): MageVfxAssetDefinition =>
    MAGE_VFX_MANIFEST[assetId];

export const getMageVfxDefinitionForSource = (
    assetId: MageVfxAssetId,
    resolvedSource?: string | null,
): MageVfxAssetDefinition => {
    const definition = MAGE_VFX_MANIFEST[assetId];
    if (!resolvedSource || resolvedSource === definition.sources[0]) return definition;
    if (!definition.sources.includes(resolvedSource)) return definition;

    const sourceOverride = definition.sourceOverrides?.find(
        (candidate) => candidate.source === resolvedSource,
    );
    const directional = sourceOverride && 'directional' in sourceOverride
        ? sourceOverride.directional || undefined
        : definition.directional;
    const frameGeometry = sourceOverride && 'frameGeometry' in sourceOverride
        ? sourceOverride.frameGeometry || undefined
        : definition.frameGeometry;

    return {
        ...definition,
        grid: sourceOverride?.grid || definition.grid,
        phases: sourceOverride?.phases || definition.phases.map((phase) => ({
            ...phase,
            frames: phase.fallbackFrames || phase.frames,
            playback: phase.fallbackPlayback || phase.playback,
        })),
        pivot: sourceOverride?.pivot || definition.pivot,
        worldBounds: sourceOverride?.worldBounds || definition.worldBounds,
        blend: sourceOverride?.blend || definition.blend,
        directional,
        frameGeometry,
    };
};

export const getNextMageVfxSource = (currentSource: string): string | undefined => {
    for (const assetId of MAGE_VFX_ASSET_IDS) {
        const sources = MAGE_VFX_MANIFEST[assetId].sources;
        const currentIndex = sources.indexOf(currentSource);
        if (currentIndex >= 0) return sources[currentIndex + 1];
    }
    return undefined;
};

export interface MageVfxStudioPreset {
    id: string;
    assetId: MageVfxAssetId;
    phaseId: string;
    name: string;
    role: string;
    imageSrc: string;
    sourceCandidates: readonly string[];
    rows: number;
    cols: number;
    fps: number;
    scale: number;
    anchorX: number;
    anchorY: number;
    blendMode: GlobalCompositeOperation;
    targetVfxId: string;
    frames: readonly number[];
}

export const MAGE_VFX_STUDIO_PRESETS: readonly MageVfxStudioPreset[] =
    MAGE_VFX_ASSET_IDS.flatMap((assetId) => {
        const definition = MAGE_VFX_MANIFEST[assetId];
        return definition.phases.map((phase) => {
            const averageFrameMs = phase.frameDurationsMs.reduce((sum, value) => sum + value, 0)
                / Math.max(1, phase.frameDurationsMs.length);
            return {
                id: [definition.studio.id, phase.id].join('-'),
                assetId,
                phaseId: phase.id,
                name: definition.studio.name,
                role: phase.label + ' / ' + phase.frames.length + ' 帧',
                imageSrc: definition.sources[0],
                sourceCandidates: definition.sources,
                rows: definition.grid.rows,
                cols: definition.grid.cols,
                fps: Math.max(1, Math.round(1000 / averageFrameMs)),
                scale: definition.studio.scale,
                anchorX: definition.studio.anchorX,
                anchorY: definition.studio.anchorY,
                blendMode: definition.blend,
                targetVfxId: definition.studio.targetVfxId,
                frames: phase.frames,
            };
        });
    });
