/**
 * 玄士职业、技能分支与美术生产的统一契约。
 *
 * 这里描述“技能是什么、怎样操作、分支改变什么、需要哪些资产”。
 * 运行时兼容配置由 configs/skills/mage.ts 与 configs/upgrades/mage.ts
 * 从本文件派生，避免策划文案、升级开关和制图清单各写一套。
 */

import { MAGE_COMBAT_TUNING } from './MageCombatTuning';
import { MAGE_RUNTIME_MOTION_BODY_ACTION_IDS } from './MageCombatBodyMotion';
import { MAGE_SPRITE_BODY_ACTION_IDS } from './MageBodyActionManifest';

export type MageSkillId = 'x1' | 'x2' | 'x3' | 'x4';
export type MageSkillSlot = 0 | 1 | 2 | 3;
export type MageEvolutionSlot = MageSkillSlot | 4;
export type MageInputMode = 'HOLD_RELEASE' | 'AIM_RELEASE' | 'TARGET_INSTANT';
export type MageCombatRole =
    | 'MARK_DETONATE'
    | 'CONTROL_COUNTER'
    | 'ZONE_SUMMON'
    | 'ULTIMATE_DOMAIN';

export type MageEvolutionModifier =
    | 'hasSealingArray'
    | 'hasTalismanStorm'
    | 'hasVoidReflection'
    | 'hasGravityCrush'
    | 'hasVoidGate'
    | 'hasDimensionRift'
    | 'hasTaijiDomain'
    | 'hasTiangangArray'
    | 'hasSoulHarvest'
    | 'hasChaosBarrier';

export interface MageEvolutionDefinition {
    id: string;
    skillSlot: MageEvolutionSlot;
    name: string;
    doctrine: '雷箓' | '风箓' | '阳仪' | '阴仪' | '天门' | '遁甲' | '两仪' | '天罡' | '符命' | '护命';
    summary: string;
    modifier: MageEvolutionModifier;
    combatAxis: 'BURST' | 'SPREAD' | 'COUNTER' | 'CONTROL' | 'SUSTAIN' | 'MOBILITY' | 'SURVIVAL';
    runtimeStatus: 'IMPLEMENTED';
    assetIds: readonly string[];
}

export interface MageSkillDefinition {
    id: MageSkillId;
    slot: MageSkillSlot;
    name: string;
    shortName: string;
    description: string;
    inputMode: MageInputMode;
    combatRole: MageCombatRole;
    unlockLevel: number;
    cooldownMs: number;
    icon: string;
    tags: readonly ('符箓' | '炁法' | '两仪' | '阵法' | '雷法' | '身法')[];
    phases: readonly {
        id: string;
        name: string;
        durationMs?: number;
        purpose: string;
    }[];
    balance: Readonly<Record<string, number>>;
    bodyActionIds: readonly string[];
    baseAssetIds: readonly string[];
    evolutions: readonly MageEvolutionDefinition[];
}

export interface MageBodyActionContract {
    id: string;
    action: 'idle' | 'walk' | 'cast' | 'attack' | 'hurt' | 'dash';
    frames: number;
    grid: '1x1' | '2x2' | '2x3' | '2x4';
    loop: boolean;
    anchor: 'feet';
    directions: readonly ('down' | 'side' | 'up')[];
    bodyOnly: true;
    implementation: 'SPRITE_SHEET' | 'RUNTIME_MOTION' | 'PLANNED';
}

export interface MageFxAssetContract {
    id: string;
    kind: 'fx' | 'projectile' | 'impact';
    frames: number;
    grid: '2x2' | '2x3' | '2x4' | '3x4' | '4x3' | '4x4';
    anchor: 'center' | 'feet';
    layer: 'BEHIND_ACTOR' | 'BODY_ATTACHED' | 'WORLD' | 'FOREGROUND';
    palette: readonly string[];
    purpose: string;
}

export const MAGE_PROFESSION_CONTRACT = {
    id: 'mage',
    displayName: '玄士',
    title: '符炁敕令',
    fantasy: '以符定势、以炁行令，在标记、控场与择机引爆之间循环。',
    weapons: ['朱砂符箓', '随身法印'],
    strengths: ['中距离控场', '标记引爆', '弹幕反制', '阵法持续压制'],
    weaknesses: ['需要布置时间', '爆发依赖标记或阵位', '施法期间容易被贴身'],
    combatLoop: [
        '用灵炁符的第三轮敕符稳定建立符印',
        '用御符·镇魂敕加速布符或提前引爆',
        '用两仪·御气阵整理敌群并保护施法空间',
        '重复敕降五方令简，用阵廊封路或闭阵围杀',
        '在符印目标聚集时释放万符朝宗触发共鸣',
    ],
    visualIdentity: {
        worldHeightPx: [98, 102],
        cellSizePx: 256,
        processedBodyHeightPx: 191,
        runtimeScale: 0.52,
        bodyProportionHeads: [4.4, 4.7],
        primaryPalette: ['#344B64', '#D9CEB4', '#B88745'],
        magicPalette: ['#B94B3F', '#79C9B7', '#E3B341', '#566A9B'],
    },
} as const;

export const MAGE_BODY_ACTION_CONTRACTS: readonly MageBodyActionContract[] = [
    {
        id: 'mage_idle',
        action: 'idle',
        frames: 4,
        grid: '2x2',
        loop: true,
        anchor: 'feet',
        directions: ['down', 'side', 'up'],
        bodyOnly: true,
        implementation: 'SPRITE_SHEET',
    },
    {
        id: 'mage_walk',
        action: 'walk',
        frames: 8,
        grid: '2x4',
        loop: true,
        anchor: 'feet',
        directions: ['down', 'side', 'up'],
        bodyOnly: true,
        implementation: 'SPRITE_SHEET',
    },
    {
        id: 'mage_channel_talisman',
        action: 'cast',
        frames: 1,
        grid: '1x1',
        loop: true,
        anchor: 'feet',
        directions: ['down', 'side', 'up'],
        bodyOnly: true,
        implementation: 'RUNTIME_MOTION',
    },
    {
        id: 'mage_cast_release',
        action: 'attack',
        frames: 1,
        grid: '1x1',
        loop: false,
        anchor: 'feet',
        directions: ['down', 'side', 'up'],
        bodyOnly: true,
        implementation: 'RUNTIME_MOTION',
    },
    {
        id: 'mage_cast_array',
        action: 'cast',
        frames: 1,
        grid: '1x1',
        loop: false,
        anchor: 'feet',
        directions: ['down', 'side', 'up'],
        bodyOnly: true,
        implementation: 'RUNTIME_MOTION',
    },
    {
        id: 'mage_cast_ultimate_open',
        action: 'cast',
        frames: 6,
        grid: '2x3',
        loop: false,
        anchor: 'feet',
        directions: ['down'],
        bodyOnly: true,
        implementation: 'SPRITE_SHEET',
    },
    {
        id: 'mage_cast_ultimate_hold',
        action: 'cast',
        frames: 1,
        grid: '1x1',
        loop: false,
        anchor: 'feet',
        directions: ['down'],
        bodyOnly: true,
        implementation: 'SPRITE_SHEET',
    },
    {
        id: 'mage_cast_ultimate_close',
        action: 'cast',
        frames: 4,
        grid: '2x2',
        loop: false,
        anchor: 'feet',
        directions: ['down'],
        bodyOnly: true,
        implementation: 'SPRITE_SHEET',
    },
    {
        id: 'mage_hurt',
        action: 'hurt',
        frames: 4,
        grid: '2x2',
        loop: false,
        anchor: 'feet',
        directions: ['down', 'side', 'up'],
        bodyOnly: true,
        implementation: 'PLANNED',
    },
    {
        id: 'mage_qimen_dash',
        action: 'dash',
        frames: 6,
        grid: '2x3',
        loop: false,
        anchor: 'feet',
        directions: ['down', 'side', 'up'],
        bodyOnly: true,
        implementation: 'PLANNED',
    },
] as const;

export const MAGE_FX_ASSET_CONTRACTS: readonly MageFxAssetContract[] = [
    {
        id: 'mage_spirit_talisman_projectile',
        kind: 'projectile',
        frames: 8,
        grid: '2x4',
        anchor: 'center',
        layer: 'WORLD',
        palette: ['#D9CEB4', '#B94B3F', '#79C9B7', '#E3B341'],
        purpose: '八方向飞符实体；贴图只表达朝向，位置、追踪、转向与碰撞由投射物逻辑驱动。',
    },
    {
        id: 'mage_talisman_mark',
        kind: 'fx',
        frames: 12,
        grid: '3x4',
        anchor: 'center',
        layer: 'BODY_ATTACHED',
        palette: ['#B94B3F', '#79C9B7', '#E3B341'],
        purpose: '目标身上的九格朱砂印环由运行时绘制；完整纸符只存在于飞行阶段。',
    },
    {
        id: 'mage_talisman_detonation',
        kind: 'impact',
        frames: 12,
        grid: '3x4',
        anchor: 'feet',
        layer: 'FOREGROUND',
        palette: ['#FFF4C7', '#E3B341', '#B94B3F'],
        purpose: '共享图集第6至11帧：压缩、引爆与余韵，只由明确的爆炸事件触发。',
    },
    {
        id: 'mage_liangyi_target',
        kind: 'fx',
        frames: 4,
        grid: '2x2',
        anchor: 'feet',
        layer: 'WORLD',
        palette: ['#79C9B7', '#566A9B'],
        purpose: '两仪阵瞄准范围，低透明度，不遮挡地形。',
    },
    {
        id: 'mage_liangyi_vortex',
        kind: 'fx',
        frames: 12,
        grid: '4x3',
        anchor: 'feet',
        layer: 'WORLD',
        palette: ['#344B64', '#79C9B7', '#D9CEB4'],
        purpose: '程序化两仪地盘、聚拢刻度与纸符实体；不使用整层旋涡贴图。',
    },
    {
        id: 'mage_liangyi_repulse',
        kind: 'impact',
        frames: 6,
        grid: '2x3',
        anchor: 'center',
        layer: 'FOREGROUND',
        palette: ['#FFF4C7', '#79C9B7'],
        purpose: '角色周身阳仪斥力波，只表现一次扩散。',
    },
    {
        id: 'mage_five_element_formation',
        kind: 'fx',
        frames: 12,
        grid: '4x3',
        anchor: 'feet',
        layer: 'WORLD',
        palette: ['#344B64', '#566A9B', '#B88745'],
        purpose: '五行矮阵眼、固定阵轨和场内元素纹路由运行时按玩家点位生成；素材不作为整层特效。',
    },
    {
        id: 'mage_talisman_echo',
        kind: 'projectile',
        frames: 12,
        grid: '4x3',
        anchor: 'center',
        layer: 'WORLD',
        palette: ['#D9CEB4', '#79C9B7', '#B88745'],
        purpose: '天门分支自动索敌的追魂符影。',
    },
    {
        id: 'mage_qimen_trace',
        kind: 'fx',
        frames: 12,
        grid: '4x3',
        anchor: 'center',
        layer: 'FOREGROUND',
        palette: ['#D9CEB4', '#566A9B'],
        purpose: '遁甲换位后连接起点与终点的墨炁遁纹。',
    },
    {
        id: 'mage_wanfu_preview',
        kind: 'fx',
        frames: 4,
        grid: '2x2',
        anchor: 'feet',
        layer: 'WORLD',
        palette: ['#B94B3F', '#B88745'],
        purpose: '万符朝宗落阵预览。',
    },
    {
        id: 'mage_wanfu_array',
        kind: 'fx',
        frames: 16,
        grid: '4x4',
        anchor: 'feet',
        layer: 'WORLD',
        palette: ['#D9CEB4', '#B94B3F', '#B88745'],
        purpose: '万符升坛、天篆展开、符印共鸣与雷敕落阵的主体演出。',
    },
    {
        id: 'mage_wanfu_finale',
        kind: 'impact',
        frames: 16,
        grid: '4x4',
        anchor: 'feet',
        layer: 'FOREGROUND',
        palette: ['#FFF4C7', '#E3B341', '#B94B3F'],
        purpose: '无符印时结算基础雷敕；有符印时表现万符共鸣峰值。',
    },
    {
        id: 'mage_taiji_domain',
        kind: 'fx',
        frames: 8,
        grid: '2x4',
        anchor: 'feet',
        layer: 'WORLD',
        palette: ['#D9CEB4', '#344B64', '#79C9B7'],
        purpose: '两仪微尘界持续循环。',
    },
    {
        id: 'mage_tiangang_strike',
        kind: 'impact',
        frames: 12,
        grid: '4x3',
        anchor: 'feet',
        layer: 'FOREGROUND',
        palette: ['#FFF4C7', '#79C9B7', '#E3B341'],
        purpose: '天罡雷箓落地、命中和脆弱反馈。',
    },
] as const;

const PASSIVE_EVOLUTIONS: readonly MageEvolutionDefinition[] = [
    {
        id: 'soul_harvest',
        skillSlot: 4,
        name: '符命·归元',
        doctrine: '符命',
        summary: '击杀敌人收回散逸符命；每10点符命提高1%伤害，最多积累50点（5%），并形成五结护身符环。',
        modifier: 'hasSoulHarvest',
        combatAxis: 'SUSTAIN',
        runtimeStatus: 'IMPLEMENTED',
        assetIds: ['mage_talisman_mark'],
    },
    {
        id: 'chaos_barrier',
        skillSlot: 4,
        name: '太极·护命',
        doctrine: '护命',
        summary: '受到致命伤害时免疫2秒并震开周围敌人，冷却60秒。',
        modifier: 'hasChaosBarrier',
        combatAxis: 'SURVIVAL',
        runtimeStatus: 'IMPLEMENTED',
        assetIds: ['mage_liangyi_repulse'],
    },
] as const;

export const MAGE_SKILL_SYSTEM: readonly MageSkillDefinition[] = [
    {
        id: 'x1',
        slot: 0,
        name: '御符·镇魂敕',
        shortName: '镇魂敕',
        description: '短按引爆已有符印；按住连续书符，松开后引爆所有已标记目标。空符短按不进入冷却。',
        inputMode: 'HOLD_RELEASE',
        combatRole: 'MARK_DETONATE',
        unlockLevel: 1,
        cooldownMs: 6000,
        icon: 'scroll',
        tags: ['符箓', '雷法'],
        phases: [
            { id: 'inscribe', name: '书符', durationMs: 5000, purpose: '持续发射符箓并建立层数。' },
            { id: 'detonate', name: '敕爆', purpose: '松开后按层数结算标记。' },
        ],
        balance: {
            fireIntervalMs: MAGE_COMBAT_TUNING.soulEdict.projectileIntervalMs,
            quickDetonateThresholdMs: MAGE_COMBAT_TUNING.soulEdict.minChannelMs,
            echoDamageBasisRatio: MAGE_COMBAT_TUNING.soulEdict.echoDamageBasisRatio,
            firstMarkDamageRatio: 1,
            extraMarkDamageRatio: 0.5,
            maximumChannelCooldownMs: MAGE_COMBAT_TUNING.soulEdict.maximumChannelCooldownMs,
        },
        bodyActionIds: ['mage_channel_talisman', 'mage_cast_release'],
        baseAssetIds: ['mage_spirit_talisman_projectile', 'mage_talisman_mark', 'mage_talisman_detonation'],
        evolutions: [
            {
                id: 'nine_seal',
                skillSlot: 0,
                name: '雷箓·九字真言',
                doctrine: '雷箓',
                summary: '单体符印达到9层时自动降下雷罚，造成8倍基础伤害并眩晕1秒。',
                modifier: 'hasSealingArray',
                combatAxis: 'BURST',
                runtimeStatus: 'IMPLEMENTED',
                assetIds: ['mage_talisman_detonation'],
            },
            {
                id: 'talisman_storm',
                skillSlot: 0,
                name: '风箓·追魂散符',
                doctrine: '风箓',
                summary: '镇魂符命中后向最多3个近邻目标分出追魂符影，造成该枚符箓50%的伤害。',
                modifier: 'hasTalismanStorm',
                combatAxis: 'SPREAD',
                runtimeStatus: 'IMPLEMENTED',
                assetIds: ['mage_talisman_echo'],
            },
        ],
    },
    {
        id: 'x2',
        slot: 1,
        name: '两仪·御气阵',
        shortName: '御气阵',
        description: '按住选择阵心，松开生成阴仪牵引场，同时以阳仪斥开贴身敌人。',
        inputMode: 'AIM_RELEASE',
        combatRole: 'CONTROL_COUNTER',
        unlockLevel: 2,
        cooldownMs: 9000,
        icon: 'wind',
        tags: ['两仪', '阵法'],
        phases: [
            { id: 'aim', name: '定阵', purpose: '持续更新阵心位置。' },
            { id: 'pull', name: '阴仪', durationMs: 2500, purpose: '牵引阵内敌人并造成持续伤害。' },
            { id: 'repel', name: '阳仪', durationMs: 500, purpose: '斥开角色附近敌人并创造施法空间。' },
        ],
        balance: {
            radiusPx: 150,
            damageRatio: 2,
            selfRepelRadiusPx: 200,
            selfRepelForce: 35,
            selfRepelStunMs: 500,
            castRangePx: MAGE_COMBAT_TUNING.liangyi.castRangePx,
        },
        bodyActionIds: ['mage_cast_array', 'mage_cast_release'],
        baseAssetIds: ['mage_liangyi_target', 'mage_liangyi_vortex', 'mage_liangyi_repulse'],
        evolutions: [
            {
                id: 'celestial_repel',
                skillSlot: 1,
                name: '阳仪·返炁成箓',
                doctrine: '阳仪',
                summary: '御气阵中的敌方弹幕被改写为己方灵炁符，伤害提高50%。',
                modifier: 'hasVoidReflection',
                combatAxis: 'COUNTER',
                runtimeStatus: 'IMPLEMENTED',
                assetIds: ['mage_talisman_echo', 'mage_liangyi_repulse'],
            },
            {
                id: 'gravity_crush',
                skillSlot: 1,
                name: '阴仪·镇岳',
                doctrine: '阴仪',
                summary: '阵心增加持续压制伤害，适合固定精英与Boss。',
                modifier: 'hasGravityCrush',
                combatAxis: 'CONTROL',
                runtimeStatus: 'IMPLEMENTED',
                assetIds: ['mage_liangyi_vortex'],
            },
        ],
    },
    {
        id: 'x3',
        slot: 2,
        name: '五方·天敕镇阵',
        shortName: '天敕镇阵',
        description: '按节拍依次敕降雷、火、寒、水、木五令；相邻令简受连阵距离约束，一简镇点、二简成廊、三简以上封阵。',
        inputMode: 'TARGET_INSTANT',
        combatRole: 'ZONE_SUMMON',
        unlockLevel: 4,
        cooldownMs: 12000,
        icon: 'magnet',
        tags: ['符箓', '炁法', '阵法', '身法'],
        phases: [
            { id: 'station', name: '天敕', durationMs: 390, purpose: '天门显位后垂降一枚五方令简，镇地时触发敕压。' },
            { id: 'link', name: '连阵', durationMs: 12000, purpose: '一至五点分别形成单阵、线阵与封闭阵。' },
            { id: 'suppress', name: '场域', durationMs: 12000, purpose: '阵内按驻扎顺序轮换元素伤害与控制。' },
        ],
        balance: {
            radiusPx: 84,
            durationMs: 12000,
            maximumNodes: 5,
            elementCycleCount: 5,
            placementCadenceMs: MAGE_COMBAT_TUNING.formation.placementCadenceMs,
            maximumLinkDistancePx: MAGE_COMBAT_TUNING.formation.maxLinkDistancePx,
            castRangePx: MAGE_COMBAT_TUNING.formation.castRangePx,
        },
        bodyActionIds: ['mage_cast_array'],
        baseAssetIds: ['mage_five_element_formation'],
        evolutions: [
            {
                id: 'void_gate',
                skillSlot: 2,
                name: '天门·敕降',
                doctrine: '天门',
                summary: '令简落地敕压的范围与伤害提高，并使封闭阵内的五方轮转伤害提高15%。',
                modifier: 'hasVoidGate',
                combatAxis: 'SUSTAIN',
                runtimeStatus: 'IMPLEMENTED',
                assetIds: ['mage_five_element_formation'],
            },
            {
                id: 'dimension_rift',
                skillSlot: 2,
                name: '遁甲·移宫',
                doctrine: '遁甲',
                summary: '阵内敌人随每次元素脉冲向阵心移宫，强化封闭阵的控场稳定性。',
                modifier: 'hasDimensionRift',
                combatAxis: 'MOBILITY',
                runtimeStatus: 'IMPLEMENTED',
                assetIds: ['mage_five_element_formation'],
            },
        ],
    },
    {
        id: 'x4',
        slot: 3,
        name: '天罡·万符朝宗',
        shortName: '万符朝宗',
        description: '按住查看落阵范围与可共鸣符印，松开移宫入阵；定坛期间受伤减半，以光标偏转十二道万符敕令。',
        inputMode: 'AIM_RELEASE',
        combatRole: 'ULTIMATE_DOMAIN',
        unlockLevel: 7,
        cooldownMs: 35000,
        icon: 'globe',
        tags: ['符箓', '炁法', '阵法', '雷法', '身法'],
        phases: [
            { id: 'aim', name: '定坛', purpose: '选择最终落阵位置。' },
            {
                id: 'rising',
                name: '万符升坛',
                durationMs: MAGE_COMBAT_TUNING.ultimate.phaseDurationsMs.rising,
                purpose: '七星主符、五方辅符依次受火离坛，并聚拢敌群。',
            },
            {
                id: 'active',
                name: '天篆行令',
                durationMs: MAGE_COMBAT_TUNING.ultimate.phaseDurationsMs.active,
                purpose: '十二符入轨加速，持续牵引并压制阵内敌人。',
            },
            {
                id: 'burning',
                name: '符火归敕',
                durationMs: MAGE_COMBAT_TUNING.ultimate.phaseDurationsMs.burning,
                purpose: '符纸依序焚尽，并结算基础雷敕或符印共鸣。',
            },
            {
                id: 'ending',
                name: '收坛归位',
                durationMs: MAGE_COMBAT_TUNING.ultimate.phaseDurationsMs.ending,
                purpose: '余烬回卷，人物完成收势并解除定坛。',
            },
        ],
        balance: {
            effectiveRadiusPx: MAGE_COMBAT_TUNING.ultimate.fieldRadiusPx,
            baseDamageRatio: 10,
            totalDurationMs: MAGE_COMBAT_TUNING.ultimate.totalDurationMs,
            maxConsumedMarks: 12,
            markedTargetDamagePerStackRatio: 0.65,
            fieldDamagePerConsumedStackRatio: 0.45,
            castRangePx: MAGE_COMBAT_TUNING.ultimate.castRangePx,
            ritualDamageTakenMultiplier: MAGE_COMBAT_TUNING.ultimate.ritualDamageTakenMultiplier,
            commandCount: MAGE_COMBAT_TUNING.ultimate.commandCount,
            commandCadenceMs: MAGE_COMBAT_TUNING.ultimate.commandCadenceMs,
        },
        bodyActionIds: [
            'mage_cast_ultimate_open',
            'mage_cast_ultimate_hold',
            'mage_cast_ultimate_close',
        ],
        baseAssetIds: ['mage_wanfu_preview', 'mage_wanfu_array', 'mage_wanfu_finale'],
        evolutions: [
            {
                id: 'taiji_domain',
                skillSlot: 3,
                name: '两仪·微尘界',
                doctrine: '两仪',
                summary: '终结后留下6秒两仪领域，持续减速、伤害敌人并强化自身生存。',
                modifier: 'hasTaijiDomain',
                combatAxis: 'CONTROL',
                runtimeStatus: 'IMPLEMENTED',
                assetIds: ['mage_taiji_domain'],
            },
            {
                id: 'tiangang_array',
                skillSlot: 3,
                name: '天罡·雷箓令',
                doctrine: '天罡',
                summary: '终结后持续5秒降下天罡雷箓，并对命中目标施加3秒脆弱。',
                modifier: 'hasTiangangArray',
                combatAxis: 'BURST',
                runtimeStatus: 'IMPLEMENTED',
                assetIds: ['mage_tiangang_strike', 'mage_talisman_echo'],
            },
        ],
    },
] as const;

export const MAGE_PASSIVE_EVOLUTIONS = PASSIVE_EVOLUTIONS;

export const MAGE_EVOLUTION_LEVELS: Readonly<Record<MageEvolutionSlot, number>> = {
    0: 2,
    1: 4,
    2: 6,
    3: 8,
    4: 10,
};

export const validateMageSkillSystem = (): string[] => {
    const issues: string[] = [];
    const expectedSlots = new Set<MageSkillSlot>([0, 1, 2, 3]);
    const skillIds = new Set<string>();
    const evolutionIds = new Set<string>();
    const modifierIds = new Set<string>();
    const fxIds = new Set(MAGE_FX_ASSET_CONTRACTS.map(asset => asset.id));
    const bodyIds = new Set(MAGE_BODY_ACTION_CONTRACTS.map(asset => asset.id));
    const runtimeBodyIds = new Set<string>([
        ...MAGE_RUNTIME_MOTION_BODY_ACTION_IDS,
        ...MAGE_SPRITE_BODY_ACTION_IDS,
    ]);

    for (const skill of MAGE_SKILL_SYSTEM) {
        expectedSlots.delete(skill.slot);
        if (skillIds.has(skill.id)) issues.push(`技能 ID 重复: ${skill.id}`);
        skillIds.add(skill.id);
        if (skill.cooldownMs <= 0) issues.push(`技能冷却无效: ${skill.id}`);
        if (skill.evolutions.length !== 2) issues.push(`技能必须有且仅有两个进化分支: ${skill.id}`);

        for (const bodyId of skill.bodyActionIds) {
            if (!bodyIds.has(bodyId)) issues.push(`技能 ${skill.id} 缺少动作资产合同: ${bodyId}`);
            if (!runtimeBodyIds.has(bodyId)) issues.push(`技能 ${skill.id} 动作未接入运行时: ${bodyId}`);
        }
        for (const assetId of skill.baseAssetIds) {
            if (!fxIds.has(assetId)) issues.push(`技能 ${skill.id} 缺少特效资产合同: ${assetId}`);
        }
        for (const evolution of skill.evolutions) {
            if (evolution.skillSlot !== skill.slot) {
                issues.push(`分支槽位错误: ${evolution.id}`);
            }
            if (evolutionIds.has(evolution.id)) issues.push(`分支 ID 重复: ${evolution.id}`);
            if (modifierIds.has(evolution.modifier)) issues.push(`分支开关重复: ${evolution.modifier}`);
            evolutionIds.add(evolution.id);
            modifierIds.add(evolution.modifier);
            for (const assetId of evolution.assetIds) {
                if (!fxIds.has(assetId)) issues.push(`分支 ${evolution.id} 缺少特效资产合同: ${assetId}`);
            }
        }
    }

    for (const passive of MAGE_PASSIVE_EVOLUTIONS) {
        if (passive.skillSlot !== 4) issues.push(`被动分支槽位错误: ${passive.id}`);
        if (evolutionIds.has(passive.id)) issues.push(`分支 ID 重复: ${passive.id}`);
        if (modifierIds.has(passive.modifier)) issues.push(`分支开关重复: ${passive.modifier}`);
        evolutionIds.add(passive.id);
        modifierIds.add(passive.modifier);
    }

    if (expectedSlots.size > 0) {
        issues.push(`缺少技能槽位: ${Array.from(expectedSlots).join(', ')}`);
    }
    if (MAGE_PASSIVE_EVOLUTIONS.length !== 2) {
        issues.push('玄士必须有且仅有两个终局被动分支');
    }

    return issues;
};

const validationIssues = validateMageSkillSystem();
if (validationIssues.length > 0) {
    throw new Error(`玄士技能系统合同无效:\n${validationIssues.join('\n')}`);
}
