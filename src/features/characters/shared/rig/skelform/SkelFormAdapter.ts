/**
 * Stable Canvas2D IR consumed by the game after a SkelForm v0.7 import.
 *
 * Format/editor: https://github.com/Retropaint/SkelForm (GPL-3.0)
 * Algorithm reference: https://github.com/Retropaint/skelform-js
 * Pinned reference commit: 9bf4b6c14df5e3e59370606434161c4914d82e25 (MIT)
 * SPDX-License-Identifier: MIT
 */

export const SKELFORM_REFERENCE_COMMIT =
    '9bf4b6c14df5e3e59370606434161c4914d82e25' as const;

export type CanvasRigProperty =
    | 'PositionX'
    | 'PositionY'
    | 'Rotation'
    | 'ScaleX'
    | 'ScaleY'
    | 'Hidden';

export interface CanvasRigTransform {
    readonly x: number;
    readonly y: number;
    readonly rotation: number;
    readonly scaleX: number;
    readonly scaleY: number;
}

export interface CanvasRigBonePose extends CanvasRigTransform {
    readonly hidden: boolean;
}

export interface CanvasRigBone {
    readonly id: number;
    readonly name: string;
    readonly parentId: number;
    readonly setup: CanvasRigBonePose;
}

export interface CanvasRigSlot {
    readonly id: string;
    readonly boneId: number;
    readonly attachmentKey: string;
    readonly zIndex: number;
    readonly sourceOrder: number;
    readonly hidden: boolean;
    readonly pivot: CanvasRigTransform;
}

export interface CanvasRigAtlas {
    readonly id: number;
    readonly file: string;
    readonly width: number;
    readonly height: number;
}

export interface CanvasRigAttachment {
    readonly atlasId: number;
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
}

export interface CanvasRigSkin {
    readonly id: string;
    readonly name: string;
    readonly attachments: Readonly<Record<string, CanvasRigAttachment>>;
}

export interface CanvasRigKeyframe {
    readonly frame: number;
    readonly boneId: number;
    readonly property: CanvasRigProperty;
    readonly value: number | boolean;
    readonly interpolation: 'linear' | 'step';
}

export interface CanvasRigClip {
    readonly name: string;
    readonly fps: number;
    readonly durationFrames: number;
    readonly keyframes: readonly CanvasRigKeyframe[];
}

export interface CanvasRigIR {
    readonly schemaVersion: 2;
    readonly kind: 'canvas-rig-ir';
    readonly rigId: string;
    readonly rigProfile: string;
    readonly coordinateSpace: {
        readonly cellWidth: number;
        readonly cellHeight: number;
        readonly originX: number;
        readonly groundY: number;
        readonly runtimeScale: number;
    };
    readonly source: {
        readonly format: 'skelform-armature';
        readonly formatVersion: string;
        readonly sha256: string;
        readonly algorithmReference: typeof SKELFORM_REFERENCE_COMMIT;
        readonly role: 'motion-and-rigid-regions';
    };
    readonly bones: readonly CanvasRigBone[];
    readonly slots: readonly CanvasRigSlot[];
    readonly atlases: readonly CanvasRigAtlas[];
    readonly skins: readonly CanvasRigSkin[];
    readonly clips: readonly CanvasRigClip[];
}

interface CompiledTrack {
    readonly boneId: number;
    readonly property: CanvasRigProperty;
    readonly keyframes: readonly CanvasRigKeyframe[];
}

interface CompiledClip extends CanvasRigClip {
    readonly tracks: readonly CompiledTrack[];
}

export interface CanvasRigAsset {
    readonly ir: CanvasRigIR;
    readonly bonesById: ReadonlyMap<number, CanvasRigBone>;
    readonly bonesByName: ReadonlyMap<string, CanvasRigBone>;
    readonly clipsByName: ReadonlyMap<string, CompiledClip>;
    readonly skinsById: ReadonlyMap<string, CanvasRigSkin>;
    readonly sortedSlots: readonly CanvasRigSlot[];
}

export interface CanvasRigCompileResult {
    readonly asset?: CanvasRigAsset;
    readonly errors: readonly string[];
}

export type CanvasRigPose = ReadonlyMap<number, CanvasRigBonePose>;

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

const isFiniteNumber = (value: unknown): value is number =>
    typeof value === 'number' && Number.isFinite(value);

const isInteger = (value: unknown): value is number =>
    isFiniteNumber(value) && Number.isInteger(value);

const isSafeBasename = (value: unknown): value is string =>
    typeof value === 'string' &&
    value.length > 0 &&
    !value.includes('/') &&
    !value.includes('\\') &&
    value !== '.' &&
    value !== '..';

const TRANSFORM_PROPERTIES = new Set<CanvasRigProperty>([
    'PositionX', 'PositionY', 'Rotation', 'ScaleX', 'ScaleY', 'Hidden'
]);

const validateTransform = (
    value: unknown,
    label: string,
    errors: string[],
    requireHidden: boolean
) => {
    if (!isRecord(value)) {
        errors.push(`${label} must be an object`);
        return;
    }
    for (const key of ['x', 'y', 'rotation', 'scaleX', 'scaleY']) {
        if (!isFiniteNumber(value[key])) errors.push(`${label}.${key} must be finite`);
    }
    if (requireHidden && typeof value.hidden !== 'boolean') {
        errors.push(`${label}.hidden must be boolean`);
    }
};

const compileTracks = (clip: CanvasRigClip): readonly CompiledTrack[] => {
    const grouped = new Map<string, CanvasRigKeyframe[]>();
    for (const keyframe of clip.keyframes) {
        const key = `${keyframe.boneId}:${keyframe.property}`;
        const track = grouped.get(key) ?? [];
        track.push(keyframe);
        grouped.set(key, track);
    }
    return [...grouped.values()].map(keyframes => ({
        boneId: keyframes[0].boneId,
        property: keyframes[0].property,
        keyframes: [...keyframes].sort((left, right) => left.frame - right.frame)
    }));
};

export const compileCanvasRigIR = (input: unknown): CanvasRigCompileResult => {
    const errors: string[] = [];
    if (!isRecord(input)) return { errors: ['rig root must be an object'] };
    if (input.schemaVersion !== 2) errors.push('canvas rig schemaVersion must be 2');
    if (input.kind !== 'canvas-rig-ir') errors.push('canvas rig kind must be canvas-rig-ir');
    if (typeof input.rigId !== 'string' || input.rigId.length === 0) errors.push('rigId is required');
    if (typeof input.rigProfile !== 'string' || input.rigProfile.length === 0) errors.push('rigProfile is required');

    const coordinateSpace = input.coordinateSpace;
    if (!isRecord(coordinateSpace)) {
        errors.push('coordinateSpace must be an object');
    } else {
        for (const key of ['cellWidth', 'cellHeight', 'originX', 'groundY', 'runtimeScale']) {
            if (!isFiniteNumber(coordinateSpace[key])) errors.push(`coordinateSpace.${key} must be finite`);
        }
        if (isFiniteNumber(coordinateSpace.cellWidth) && coordinateSpace.cellWidth <= 0) errors.push('cellWidth must be positive');
        if (isFiniteNumber(coordinateSpace.cellHeight) && coordinateSpace.cellHeight <= 0) errors.push('cellHeight must be positive');
        if (isFiniteNumber(coordinateSpace.runtimeScale) && coordinateSpace.runtimeScale <= 0) errors.push('runtimeScale must be positive');
    }

    const source = input.source;
    if (!isRecord(source)) {
        errors.push('source must be an object');
    } else {
        if (source.format !== 'skelform-armature') errors.push('source.format must be skelform-armature');
        if (typeof source.formatVersion !== 'string' || !source.formatVersion.startsWith('0.7.')) {
            errors.push('source.formatVersion must be SkelForm 0.7.x');
        }
        if (typeof source.sha256 !== 'string' || !/^[a-f0-9]{64}$/i.test(source.sha256)) {
            errors.push('source.sha256 must be a SHA-256 hex digest');
        }
        if (source.algorithmReference !== SKELFORM_REFERENCE_COMMIT) {
            errors.push('source.algorithmReference differs from the pinned MIT reference');
        }
        if (source.role !== 'motion-and-rigid-regions') {
            errors.push('source.role must be motion-and-rigid-regions');
        }
    }

    const bones = input.bones;
    const boneIds = new Set<number>();
    const boneNames = new Set<string>();
    if (!Array.isArray(bones) || bones.length === 0) {
        errors.push('bones must be a non-empty array');
    } else {
        for (const [index, candidate] of bones.entries()) {
            if (!isRecord(candidate)) {
                errors.push(`bones[${index}] must be an object`);
                continue;
            }
            if (!isInteger(candidate.id) || candidate.id < 0) errors.push(`bones[${index}].id must be a non-negative integer`);
            if (isInteger(candidate.id)) {
                if (boneIds.has(candidate.id)) errors.push(`duplicate bone id ${candidate.id}`);
                boneIds.add(candidate.id);
            }
            if (typeof candidate.name !== 'string' || candidate.name.length === 0) {
                errors.push(`bones[${index}].name is required`);
            } else {
                if (boneNames.has(candidate.name)) errors.push(`duplicate bone name ${candidate.name}`);
                boneNames.add(candidate.name);
            }
            if (!isInteger(candidate.parentId) || candidate.parentId < -1) errors.push(`bones[${index}].parentId is invalid`);
            validateTransform(candidate.setup, `bones[${index}].setup`, errors, true);
        }
        for (const candidate of bones) {
            if (!isRecord(candidate) || !isInteger(candidate.parentId)) continue;
            if (candidate.parentId !== -1 && !boneIds.has(candidate.parentId)) {
                errors.push(`bone ${String(candidate.name)} references unknown parent ${candidate.parentId}`);
            }
        }
    }

    const atlases = input.atlases;
    const atlasIds = new Set<number>();
    if (!Array.isArray(atlases)) {
        errors.push('atlases must be an array');
    } else {
        for (const [index, atlas] of atlases.entries()) {
            if (!isRecord(atlas)) {
                errors.push(`atlases[${index}] must be an object`);
                continue;
            }
            if (!isInteger(atlas.id) || atlas.id < 0) errors.push(`atlases[${index}].id is invalid`);
            if (isInteger(atlas.id)) {
                if (atlasIds.has(atlas.id)) errors.push(`duplicate atlas id ${atlas.id}`);
                atlasIds.add(atlas.id);
            }
            if (!isSafeBasename(atlas.file)) errors.push(`atlases[${index}].file must be a safe basename`);
            if (!isFiniteNumber(atlas.width) || atlas.width <= 0) errors.push(`atlases[${index}].width must be positive`);
            if (!isFiniteNumber(atlas.height) || atlas.height <= 0) errors.push(`atlases[${index}].height must be positive`);
        }
    }

    const slots = input.slots;
    const slotIds = new Set<string>();
    if (!Array.isArray(slots)) {
        errors.push('slots must be an array');
    } else {
        for (const [index, slot] of slots.entries()) {
            if (!isRecord(slot)) {
                errors.push(`slots[${index}] must be an object`);
                continue;
            }
            if (typeof slot.id !== 'string' || slot.id.length === 0) errors.push(`slots[${index}].id is required`);
            if (typeof slot.id === 'string') {
                if (slotIds.has(slot.id)) errors.push(`duplicate slot id ${slot.id}`);
                slotIds.add(slot.id);
            }
            if (!isInteger(slot.boneId) || !boneIds.has(slot.boneId)) errors.push(`slots[${index}].boneId is unknown`);
            if (typeof slot.attachmentKey !== 'string' || slot.attachmentKey.length === 0) errors.push(`slots[${index}].attachmentKey is required`);
            if (!isFiniteNumber(slot.zIndex)) errors.push(`slots[${index}].zIndex must be finite`);
            if (!isInteger(slot.sourceOrder) || slot.sourceOrder < 0) errors.push(`slots[${index}].sourceOrder is invalid`);
            if (typeof slot.hidden !== 'boolean') errors.push(`slots[${index}].hidden must be boolean`);
            validateTransform(slot.pivot, `slots[${index}].pivot`, errors, false);
        }
    }

    const skins = input.skins;
    const skinIds = new Set<string>();
    if (!Array.isArray(skins)) {
        errors.push('skins must be an array');
    } else {
        for (const [skinIndex, skin] of skins.entries()) {
            if (!isRecord(skin)) {
                errors.push(`skins[${skinIndex}] must be an object`);
                continue;
            }
            if (typeof skin.id !== 'string' || skin.id.length === 0) errors.push(`skins[${skinIndex}].id is required`);
            if (typeof skin.id === 'string') {
                if (skinIds.has(skin.id)) errors.push(`duplicate skin id ${skin.id}`);
                skinIds.add(skin.id);
            }
            if (typeof skin.name !== 'string' || skin.name.length === 0) errors.push(`skins[${skinIndex}].name is required`);
            if (!isRecord(skin.attachments)) {
                errors.push(`skins[${skinIndex}].attachments must be an object`);
                continue;
            }
            for (const [key, attachment] of Object.entries(skin.attachments)) {
                if (key.length === 0 || !isRecord(attachment)) {
                    errors.push(`skins[${skinIndex}] has an invalid attachment`);
                    continue;
                }
                if (!isInteger(attachment.atlasId) || !atlasIds.has(attachment.atlasId)) {
                    errors.push(`skin ${String(skin.name)} attachment ${key} references unknown atlas`);
                }
                for (const field of ['x', 'y', 'width', 'height']) {
                    if (!isFiniteNumber(attachment[field])) errors.push(`attachment ${key}.${field} must be finite`);
                }
                if (isFiniteNumber(attachment.width) && attachment.width <= 0) errors.push(`attachment ${key}.width must be positive`);
                if (isFiniteNumber(attachment.height) && attachment.height <= 0) errors.push(`attachment ${key}.height must be positive`);
            }
        }
    }

    const clips = input.clips;
    const clipNames = new Set<string>();
    if (!Array.isArray(clips) || clips.length === 0) {
        errors.push('clips must be a non-empty array');
    } else {
        for (const [clipIndex, clip] of clips.entries()) {
            if (!isRecord(clip)) {
                errors.push(`clips[${clipIndex}] must be an object`);
                continue;
            }
            if (typeof clip.name !== 'string' || clip.name.length === 0) errors.push(`clips[${clipIndex}].name is required`);
            if (typeof clip.name === 'string') {
                if (clipNames.has(clip.name)) errors.push(`duplicate clip name ${clip.name}`);
                clipNames.add(clip.name);
            }
            if (!isFiniteNumber(clip.fps) || clip.fps <= 0) errors.push(`clip ${String(clip.name)} fps must be positive`);
            if (!isFiniteNumber(clip.durationFrames) || clip.durationFrames <= 0) errors.push(`clip ${String(clip.name)} durationFrames must be positive`);
            if (!Array.isArray(clip.keyframes)) {
                errors.push(`clip ${String(clip.name)} keyframes must be an array`);
                continue;
            }
            const trackFrames = new Set<string>();
            for (const [keyIndex, keyframe] of clip.keyframes.entries()) {
                if (!isRecord(keyframe)) {
                    errors.push(`clip ${String(clip.name)} keyframes[${keyIndex}] must be an object`);
                    continue;
                }
                if (!isFiniteNumber(keyframe.frame) || keyframe.frame < 0) errors.push(`clip ${String(clip.name)} has invalid frame`);
                if (!isInteger(keyframe.boneId) || !boneIds.has(keyframe.boneId)) errors.push(`clip ${String(clip.name)} references unknown bone`);
                if (typeof keyframe.property !== 'string' || !TRANSFORM_PROPERTIES.has(keyframe.property as CanvasRigProperty)) {
                    errors.push(`clip ${String(clip.name)} has unsupported property`);
                }
                const isHidden = keyframe.property === 'Hidden';
                if (isHidden ? typeof keyframe.value !== 'boolean' : !isFiniteNumber(keyframe.value)) {
                    errors.push(`clip ${String(clip.name)} has invalid ${String(keyframe.property)} value`);
                }
                if (keyframe.interpolation !== (isHidden ? 'step' : 'linear')) {
                    errors.push(`clip ${String(clip.name)} has invalid ${String(keyframe.property)} interpolation`);
                }
                const duplicateKey = `${String(keyframe.boneId)}:${String(keyframe.property)}:${String(keyframe.frame)}`;
                if (trackFrames.has(duplicateKey)) errors.push(`clip ${String(clip.name)} has duplicate key ${duplicateKey}`);
                trackFrames.add(duplicateKey);
            }
        }
    }

    if (errors.length > 0) return { errors };
    const ir = input as unknown as CanvasRigIR;
    const bonesById = new Map(ir.bones.map(bone => [bone.id, bone]));
    const visitState = new Map<number, 'visiting' | 'done'>();
    const visit = (bone: CanvasRigBone) => {
        const state = visitState.get(bone.id);
        if (state === 'visiting') {
            errors.push(`bone parent cycle includes ${bone.name}`);
            return;
        }
        if (state === 'done') return;
        visitState.set(bone.id, 'visiting');
        if (bone.parentId !== -1) visit(bonesById.get(bone.parentId)!);
        visitState.set(bone.id, 'done');
    };
    for (const bone of ir.bones) visit(bone);
    if (errors.length > 0) return { errors };

    const clipsByName = new Map<string, CompiledClip>(ir.clips.map(clip => [
        clip.name,
        { ...clip, tracks: compileTracks(clip) }
    ]));
    const skinsById = new Map<string, CanvasRigSkin>();
    for (const skin of ir.skins) {
        skinsById.set(skin.id, skin);
        if (!skinsById.has(skin.name)) skinsById.set(skin.name, skin);
    }
    return {
        errors,
        asset: {
            ir,
            bonesById,
            bonesByName: new Map(ir.bones.map(bone => [bone.name, bone])),
            clipsByName,
            skinsById,
            sortedSlots: [...ir.slots].sort((left, right) =>
                left.zIndex - right.zIndex || left.sourceOrder - right.sourceOrder
            )
        }
    };
};

const sampleTrack = (
    keyframes: readonly CanvasRigKeyframe[],
    frame: number
): number | boolean => {
    let from = keyframes[0];
    let to = keyframes[keyframes.length - 1];
    for (let index = 1; index < keyframes.length; index += 1) {
        to = keyframes[index];
        if (to.frame >= frame) break;
        from = to;
    }
    if (from.property === 'Hidden' || to.frame === from.frame) return from.value;
    const amount = Math.max(0, Math.min(1, (frame - from.frame) / (to.frame - from.frame)));
    return (from.value as number) + ((to.value as number) - (from.value as number)) * amount;
};

const setProperty = (
    transform: CanvasRigBonePose,
    property: CanvasRigProperty,
    value: number | boolean
): CanvasRigBonePose => {
    switch (property) {
        case 'PositionX': return { ...transform, x: value as number };
        case 'PositionY': return { ...transform, y: value as number };
        case 'Rotation': return { ...transform, rotation: value as number };
        case 'ScaleX': return { ...transform, scaleX: value as number };
        case 'ScaleY': return { ...transform, scaleY: value as number };
        case 'Hidden': return { ...transform, hidden: value as boolean };
    }
};

const combineTransforms = (
    parent: CanvasRigBonePose,
    local: CanvasRigBonePose
): CanvasRigBonePose => {
    const scaledX = local.x * parent.scaleX;
    const scaledY = local.y * parent.scaleY;
    const cosine = Math.cos(parent.rotation);
    const sine = Math.sin(parent.rotation);
    return {
        x: parent.x + scaledX * cosine - scaledY * sine,
        y: parent.y + scaledX * sine + scaledY * cosine,
        rotation: parent.rotation + local.rotation,
        scaleX: parent.scaleX * local.scaleX,
        scaleY: parent.scaleY * local.scaleY,
        hidden: parent.hidden || local.hidden
    };
};

export const sampleCanvasRigPose = (
    asset: CanvasRigAsset,
    clipName: string,
    phase: number
): CanvasRigPose | undefined => {
    const clip = asset.clipsByName.get(clipName);
    if (!clip) return undefined;
    const wrappedPhase = ((phase % 1) + 1) % 1;
    const frame = wrappedPhase * clip.durationFrames;
    const local = new Map<number, CanvasRigBonePose>(asset.ir.bones.map(bone => [
        bone.id,
        { ...bone.setup }
    ]));
    for (const track of clip.tracks) {
        const transform = local.get(track.boneId);
        if (!transform) continue;
        local.set(track.boneId, setProperty(
            transform,
            track.property,
            sampleTrack(track.keyframes, frame)
        ));
    }

    const global = new Map<number, CanvasRigBonePose>();
    const construct = (bone: CanvasRigBone): CanvasRigBonePose => {
        const cached = global.get(bone.id);
        if (cached) return cached;
        const own = local.get(bone.id) ?? bone.setup;
        const result = bone.parentId === -1
            ? own
            : combineTransforms(construct(asset.bonesById.get(bone.parentId)!), own);
        global.set(bone.id, result);
        return result;
    };
    for (const bone of asset.ir.bones) construct(bone);
    return global;
};

export const resolveRigAttachment = (
    asset: CanvasRigAsset,
    activeSkinIds: readonly string[],
    attachmentKey: string
): CanvasRigAttachment | undefined => {
    const requested = activeSkinIds.length > 0
        ? activeSkinIds
        : asset.ir.skins.slice(0, 1).map(skin => skin.id);
    for (const skinId of requested) {
        const attachment = asset.skinsById.get(skinId)?.attachments[attachmentKey];
        if (attachment) return attachment;
    }
    return undefined;
};
