export const XUANSHI_RIG_ID = 'xuanshi-humanoid-v1' as const;
export const XUANSHI_RIG_PROFILE = 'xuanshi-rigid-cutout-mvp-v1' as const;

export type XuanshiRigDirection = 'down' | 'right' | 'up';
export type XuanshiProtectedLegSlot =
    | 'body/shin_l'
    | 'body/foot_l'
    | 'body/shin_r'
    | 'body/foot_r';

export interface XuanshiRigPoint {
    readonly x: number;
    readonly y: number;
}

export interface XuanshiCutoutSlot {
    readonly slot: XuanshiProtectedLegSlot;
    readonly pivot: XuanshiRigPoint;
    readonly mask: readonly XuanshiRigPoint[];
}

export interface XuanshiWalkKey {
    readonly x: number;
    readonly y: number;
}

export interface XuanshiDirectionSetup {
    readonly source: string;
    readonly root: XuanshiRigPoint;
    readonly cutouts: readonly XuanshiCutoutSlot[];
    readonly hemOccluderMask: readonly XuanshiRigPoint[];
    readonly outerRobeTintMask: readonly XuanshiRigPoint[];
    readonly rightLegKeys: readonly XuanshiWalkKey[];
}

export type XuanshiSkelFormElement =
    | 'PositionX'
    | 'PositionY'
    | 'Rotation'
    | 'ScaleX'
    | 'ScaleY';

export interface XuanshiSkelFormBone {
    readonly id: number;
    readonly name: 'root' | 'body' | 'shin_l' | 'foot_l' | 'shin_r' | 'foot_r';
    readonly parent_id: number;
    readonly pos: XuanshiRigPoint;
    readonly scale: XuanshiRigPoint;
    readonly rot: number;
    readonly init_pos: XuanshiRigPoint;
    readonly init_scale: XuanshiRigPoint;
    readonly init_rot: number;
    readonly ik_family_id: -1;
    readonly physics_id: -1;
    readonly visuals_id: -1;
}

export interface XuanshiSkelFormKeyframe {
    readonly frame: number;
    readonly bone_id: number;
    readonly element: XuanshiSkelFormElement;
    readonly value: number;
    readonly start_handle: XuanshiRigPoint;
    readonly end_handle: XuanshiRigPoint;
    readonly next_kf: number;
    readonly handle_preset: 'Linear';
}

export interface XuanshiSkelFormAnimation {
    readonly id: number;
    readonly name: `walk_${XuanshiRigDirection}`;
    readonly fps: 60;
    readonly duration_frames: 64;
    readonly keyframes: readonly XuanshiSkelFormKeyframe[];
}

const shiftedHalfCycle = (keys: readonly XuanshiWalkKey[]): readonly XuanshiWalkKey[] =>
    [...keys.slice(4), ...keys.slice(0, 4)];

const downRightLegKeys = [
    { x: 4, y: 0 }, { x: 4, y: 0 }, { x: 0, y: -2 }, { x: -4, y: -3 },
    { x: -4, y: 0 }, { x: -4, y: 0 }, { x: 0, y: -2 }, { x: 4, y: -3 }
] as const;

const sideRightLegKeys = [
    { x: 6, y: 0 }, { x: 6, y: 0 }, { x: 0, y: -2 }, { x: -6, y: -3 },
    { x: -6, y: 0 }, { x: -6, y: 0 }, { x: 0, y: -2 }, { x: 6, y: -3 }
] as const;

const upRightLegKeys = [
    { x: 4, y: 0 }, { x: 4, y: 0 }, { x: 0, y: -2 }, { x: -4, y: -3 },
    { x: -4, y: 0 }, { x: -4, y: 0 }, { x: 0, y: -2 }, { x: 4, y: -3 }
] as const;

/**
 * Canonical, dependency-free v1 cutout manifest.
 *
 * Every image source is an accepted Xuanshi master. The masks only separate
 * already-authored pixels; class skins may not replace these body slots.
 */
export const XUANSHI_SHARED_RIG_V1 = {
    schemaVersion: 1,
    kind: 'canvas-cutout-preview',
    rigId: XUANSHI_RIG_ID,
    rigProfile: XUANSHI_RIG_PROFILE,
    skinId: 'xuanshi-base',
    isCanonical: true,
    backend: 'skelform-canvas',
    animationRuntime: {
        format: 'skelform-armature',
        formatVersion: '0.7.0',
        adapter: 'project-typescript-canvas-subset',
        upstream: 'https://github.com/Retropaint/skelform-js',
        upstreamCommit: '9bf4b6c14df5e3e59370606434161c4914d82e25',
        runtimeLicense: 'MIT',
        editor: 'https://github.com/Retropaint/SkelForm',
        editorVersion: '0.7.2',
        editorLicense: 'GPL-3.0',
        role: 'motion-and-rigid-regions'
    },
    cell: { width: 256, height: 256 },
    runtimeScale: 0.52,
    authoredOrigin: { x: 128, y: 224 },
    protectedSlots: [
        'body/head', 'body/neck', 'body/torso',
        'body/upper_arm_l', 'body/forearm_l', 'body/hand_l',
        'body/upper_arm_r', 'body/forearm_r', 'body/hand_r',
        'body/thigh_l', 'body/shin_l', 'body/foot_l',
        'body/thigh_r', 'body/shin_r', 'body/foot_r'
    ],
    rootBobKeys: [0, 2, 1, 0, 0, 2, 1, 0],
    directions: {
        down: {
            source: '/assets/art/sunny-paper/characters/xuanshi/master-front/master-front-1.png',
            root: { x: 128, y: 224 },
            cutouts: [
                { slot: 'body/shin_l', pivot: { x: 105, y: 201 }, mask: [{ x: 91, y: 198 }, { x: 120, y: 198 }, { x: 120, y: 216 }, { x: 91, y: 216 }] },
                { slot: 'body/foot_l', pivot: { x: 105, y: 211 }, mask: [{ x: 89, y: 208 }, { x: 121, y: 208 }, { x: 121, y: 227 }, { x: 89, y: 227 }] },
                { slot: 'body/shin_r', pivot: { x: 143, y: 201 }, mask: [{ x: 131, y: 198 }, { x: 158, y: 198 }, { x: 158, y: 216 }, { x: 131, y: 216 }] },
                { slot: 'body/foot_r', pivot: { x: 143, y: 211 }, mask: [{ x: 130, y: 207 }, { x: 157, y: 207 }, { x: 157, y: 227 }, { x: 130, y: 227 }] }
            ],
            hemOccluderMask: [{ x: 112, y: 187 }, { x: 139, y: 187 }, { x: 136, y: 211 }, { x: 115, y: 211 }],
            outerRobeTintMask: [{ x: 88, y: 94 }, { x: 165, y: 94 }, { x: 169, y: 195 }, { x: 145, y: 207 }, { x: 128, y: 185 }, { x: 108, y: 207 }, { x: 87, y: 193 }],
            rightLegKeys: downRightLegKeys
        },
        right: {
            source: '/assets/art/sunny-paper/characters/xuanshi/master-side/master-side-1.png',
            root: { x: 128, y: 224 },
            cutouts: [
                { slot: 'body/shin_l', pivot: { x: 117, y: 202 }, mask: [{ x: 102, y: 198 }, { x: 131, y: 198 }, { x: 131, y: 216 }, { x: 102, y: 216 }] },
                { slot: 'body/foot_l', pivot: { x: 118, y: 211 }, mask: [{ x: 106, y: 207 }, { x: 132, y: 207 }, { x: 132, y: 227 }, { x: 106, y: 227 }] },
                { slot: 'body/shin_r', pivot: { x: 148, y: 202 }, mask: [{ x: 132, y: 198 }, { x: 163, y: 198 }, { x: 163, y: 216 }, { x: 132, y: 216 }] },
                { slot: 'body/foot_r', pivot: { x: 149, y: 209 }, mask: [{ x: 132, y: 204 }, { x: 163, y: 204 }, { x: 163, y: 222 }, { x: 132, y: 222 }] }
            ],
            hemOccluderMask: [{ x: 105, y: 184 }, { x: 151, y: 184 }, { x: 146, y: 208 }, { x: 119, y: 208 }],
            outerRobeTintMask: [{ x: 94, y: 94 }, { x: 151, y: 93 }, { x: 160, y: 187 }, { x: 143, y: 205 }, { x: 116, y: 202 }, { x: 88, y: 191 }],
            rightLegKeys: sideRightLegKeys
        },
        up: {
            source: '/assets/art/sunny-paper/characters/xuanshi/master-back/master-back-1.png',
            root: { x: 128, y: 224 },
            cutouts: [
                { slot: 'body/shin_l', pivot: { x: 112, y: 205 }, mask: [{ x: 98, y: 202 }, { x: 129, y: 202 }, { x: 129, y: 217 }, { x: 98, y: 217 }] },
                { slot: 'body/foot_l', pivot: { x: 111, y: 212 }, mask: [{ x: 98, y: 209 }, { x: 126, y: 209 }, { x: 126, y: 227 }, { x: 98, y: 227 }] },
                { slot: 'body/shin_r', pivot: { x: 146, y: 205 }, mask: [{ x: 129, y: 202 }, { x: 164, y: 202 }, { x: 164, y: 217 }, { x: 129, y: 217 }] },
                { slot: 'body/foot_r', pivot: { x: 145, y: 212 }, mask: [{ x: 130, y: 209 }, { x: 161, y: 209 }, { x: 161, y: 227 }, { x: 130, y: 227 }] }
            ],
            hemOccluderMask: [{ x: 102, y: 185 }, { x: 159, y: 185 }, { x: 153, y: 212 }, { x: 118, y: 212 }],
            outerRobeTintMask: [{ x: 85, y: 91 }, { x: 162, y: 91 }, { x: 165, y: 193 }, { x: 151, y: 211 }, { x: 103, y: 207 }, { x: 91, y: 190 }],
            rightLegKeys: upRightLegKeys
        }
    } satisfies Record<XuanshiRigDirection, XuanshiDirectionSetup>
} as const;

export const getXuanshiLeftLegKeys = (direction: XuanshiRigDirection): readonly XuanshiWalkKey[] =>
    shiftedHalfCycle(XUANSHI_SHARED_RIG_V1.directions[direction].rightLegKeys);

const createSkelFormBone = (
    id: number,
    name: XuanshiSkelFormBone['name'],
    parentId: number
): XuanshiSkelFormBone => ({
    id,
    name,
    parent_id: parentId,
    pos: { x: 0, y: 0 },
    scale: { x: 1, y: 1 },
    rot: 0,
    init_pos: { x: 0, y: 0 },
    init_scale: { x: 1, y: 1 },
    init_rot: 0,
    ik_family_id: -1,
    physics_id: -1,
    visuals_id: -1
});

const createSkelFormWalkAnimation = (
    direction: XuanshiRigDirection,
    id: number
): XuanshiSkelFormAnimation => {
    const rightKeys = XUANSHI_SHARED_RIG_V1.directions[direction].rightLegKeys;
    const leftKeys = getXuanshiLeftLegKeys(direction);
    const tracks: readonly {
        bone_id: number;
        element: XuanshiSkelFormElement;
        values: readonly number[];
    }[] = [
        { bone_id: 1, element: 'PositionY', values: XUANSHI_SHARED_RIG_V1.rootBobKeys },
        { bone_id: 2, element: 'PositionX', values: leftKeys.map(key => key.x) },
        { bone_id: 2, element: 'PositionY', values: leftKeys.map(key => key.y) },
        { bone_id: 4, element: 'PositionX', values: rightKeys.map(key => key.x) },
        { bone_id: 4, element: 'PositionY', values: rightKeys.map(key => key.y) }
    ];
    const drafts: Omit<XuanshiSkelFormKeyframe, 'next_kf'>[] = [];
    for (let phase = 0; phase <= 8; phase += 1) {
        const valueIndex = phase % 8;
        for (const track of tracks) {
            drafts.push({
                frame: phase * 8,
                bone_id: track.bone_id,
                element: track.element,
                value: track.values[valueIndex],
                start_handle: { x: 0, y: 0 },
                end_handle: { x: 1, y: 1 },
                handle_preset: 'Linear'
            });
        }
    }
    drafts.sort((a, b) =>
        a.frame - b.frame ||
        a.bone_id - b.bone_id ||
        a.element.localeCompare(b.element)
    );
    const keyframes = drafts.map((keyframe, index) => {
        const nextIndex = drafts.findIndex((candidate, candidateIndex) =>
            candidateIndex > index &&
            candidate.bone_id === keyframe.bone_id &&
            candidate.element === keyframe.element
        );
        return { ...keyframe, next_kf: nextIndex };
    });
    return {
        id,
        name: `walk_${direction}`,
        fps: 60,
        duration_frames: 64,
        keyframes
    };
};

/**
 * SkelForm v0.7 compatible animation subset exported for open authoring.
 * Textures remain in the project cutout manifest so the current Canvas world
 * can keep its painterly draw order without introducing a second renderer.
 */
export const XUANSHI_SKELFORM_ARMATURE_V07 = {
    project_meta: {
        kind: 'xuanshi-skelform-armature',
        rigId: XUANSHI_RIG_ID,
        rigProfile: XUANSHI_RIG_PROFILE,
        role: 'motion-and-rigid-regions',
        sourceCanonical: 'canonical-cutout-rig.json',
        upstreamCommit: XUANSHI_SHARED_RIG_V1.animationRuntime.upstreamCommit
    },
    version: '0.7.0',
    baked_ik: false,
    img_format: 'PNG',
    bones: [
        createSkelFormBone(0, 'root', -1),
        createSkelFormBone(1, 'body', 0),
        createSkelFormBone(2, 'shin_l', 0),
        createSkelFormBone(3, 'foot_l', 2),
        createSkelFormBone(4, 'shin_r', 0),
        createSkelFormBone(5, 'foot_r', 4)
    ],
    animations: [
        createSkelFormWalkAnimation('down', 0),
        createSkelFormWalkAnimation('right', 1),
        createSkelFormWalkAnimation('up', 2)
    ],
    atlases: [],
    styles: [],
    inverse_kinematics: [],
    visuals: [],
    physics: []
} as const;

/** Runtime cadence shared by every Xuanshi-humanoid skin. */
export const XUANSHI_HUMANOID_RIG = {
    rigId: XUANSHI_RIG_ID,
    cellSize: XUANSHI_SHARED_RIG_V1.cell.width,
    runtimeScale: XUANSHI_SHARED_RIG_V1.runtimeScale,
    walkFrames: 8,
    walkCycleDistance: 220,
    walkTicksPerFrame: 8,
    maxAnimationTickDelta: 2,
    movementThreshold: 0.08,
    directionBias: 1.15,
    teleportDistance: 96,
    idleTicksPerFrame: 11,
    walkAnchorY: 16,
    idleAnchorY: 15
} as const;

export const validateXuanshiSharedRigV1 = (): readonly string[] => {
    const errors: string[] = [];
    if (XUANSHI_SHARED_RIG_V1.rigId !== XUANSHI_RIG_ID) errors.push('rigId mismatch');
    if (XUANSHI_SHARED_RIG_V1.backend !== 'skelform-canvas') errors.push('open SkelForm Canvas backend required');
    if (
        XUANSHI_SHARED_RIG_V1.animationRuntime.runtimeLicense !== 'MIT' ||
        XUANSHI_SHARED_RIG_V1.animationRuntime.editorLicense !== 'GPL-3.0'
    ) {
        errors.push('SkelForm license metadata mismatch');
    }
    if (XUANSHI_SHARED_RIG_V1.rootBobKeys.length !== 8) errors.push('walk requires 8 root keys');
    for (const [name, setup] of Object.entries(XUANSHI_SHARED_RIG_V1.directions)) {
        if (!setup.source.includes('/characters/xuanshi/master-')) errors.push(`${name}: body source is not a Xuanshi master`);
        if (setup.root.x !== 128 || setup.root.y !== 224) errors.push(`${name}: root must be (128,224)`);
        if (setup.cutouts.length !== 4) errors.push(`${name}: four protected lower-leg/foot slots required`);
        if (setup.rightLegKeys.length !== 8) errors.push(`${name}: walk requires 8 leg keys`);
        const maxStride = Math.max(...setup.rightLegKeys.map(key => Math.abs(key.x)));
        const expectedStride = name === 'right' ? 6 : 4;
        if (maxStride !== expectedStride) errors.push(`${name}: stride must be ${expectedStride}px`);
        if (Math.max(...setup.rightLegKeys.map(key => Math.abs(key.y))) > 3) {
            errors.push(`${name}: foot lift exceeds 3 source pixels`);
        }
        for (let index = 0; index < 4; index += 1) {
            const first = setup.rightLegKeys[index];
            const second = setup.rightLegKeys[index + 4];
            if (first.x !== -second.x || first.y !== second.y) {
                errors.push(`${name}: walk half-cycles are not symmetric at phase ${index}`);
            }
        }
    }
    if (Math.max(...XUANSHI_SHARED_RIG_V1.rootBobKeys) > 2) errors.push('root/head bob exceeds 2 source pixels');
    if (
        XUANSHI_SHARED_RIG_V1.rootBobKeys[1] !== 2 ||
        XUANSHI_SHARED_RIG_V1.rootBobKeys[5] !== 2
    ) {
        errors.push('root load/down keys must align with phases 1 and 5');
    }
    return errors;
};
