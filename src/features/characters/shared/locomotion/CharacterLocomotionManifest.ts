import manifestData from './character-locomotion-manifest.json';
import { XUANSHI_HUMANOID_RIG } from '../rig/XuanshiHumanoidRig';

export type CharacterLocomotionClassId = 'mage' | 'swordsman';
export type CharacterLocomotionBackend = 'sprite8f' | 'sharedRigV1';
export type AuthoredLocomotionDirection = 'down' | 'right' | 'up';
export type LocomotionAction = 'idle' | 'walk';
export type LocomotionIntegrityMode =
    | 'legacy-sheet-only'
    | 'sheet-frames-metadata'
    | 'atomic-package-v1';

export interface CharacterLocomotionAsset {
    readonly source: string;
    readonly sha256: string;
    readonly frames: number;
    readonly rows: number;
    readonly cols: number;
    readonly frameOrder: readonly number[];
    readonly anchorY: number;
    readonly integrityMode: LocomotionIntegrityMode;
    readonly artStatus?: string;
}

export interface CharacterLocomotionClassManifest {
    readonly classId: CharacterLocomotionClassId;
    readonly assetVersion: string;
    readonly mirrorLeftFromRight: boolean;
    readonly rigSkinManifest?: string;
    readonly idle: Readonly<Record<
        AuthoredLocomotionDirection,
        CharacterLocomotionAsset
    >>;
    readonly walk: Readonly<Record<
        AuthoredLocomotionDirection,
        CharacterLocomotionAsset
    >>;
}

export interface CharacterLocomotionManifest {
    readonly schemaVersion: 1;
    readonly releaseId: string;
    readonly activeBackend: CharacterLocomotionBackend;
    readonly runtime: {
        readonly runtimeScale: number;
        readonly walkFrames: number;
        readonly walkTicksPerFrame: number;
        readonly walkCycleDistance: number;
        readonly movementThreshold: number;
        readonly cellSize: number;
        readonly walkAnchorY: number;
        readonly idleAnchorY: number;
        readonly authoringFootLine: number;
    };
    readonly classes: Readonly<Record<
        CharacterLocomotionClassId,
        CharacterLocomotionClassManifest
    >>;
}

export const CHARACTER_LOCOMOTION_MANIFEST =
    manifestData as CharacterLocomotionManifest;

export const getCharacterLocomotionClass = (
    classId: CharacterLocomotionClassId
): CharacterLocomotionClassManifest =>
    CHARACTER_LOCOMOTION_MANIFEST.classes[classId];

export const XUANSHI_CANONICAL_WALK =
    CHARACTER_LOCOMOTION_MANIFEST.classes.mage.walk;

export const validateCharacterLocomotionRuntimeContract = (): readonly string[] => {
    const runtime = CHARACTER_LOCOMOTION_MANIFEST.runtime;
    const errors: string[] = [];
    const checks: readonly [string, number, number][] = [
        ['runtimeScale', runtime.runtimeScale, XUANSHI_HUMANOID_RIG.runtimeScale],
        ['walkFrames', runtime.walkFrames, XUANSHI_HUMANOID_RIG.walkFrames],
        [
            'walkTicksPerFrame',
            runtime.walkTicksPerFrame,
            XUANSHI_HUMANOID_RIG.walkTicksPerFrame
        ],
        [
            'walkCycleDistance',
            runtime.walkCycleDistance,
            XUANSHI_HUMANOID_RIG.walkCycleDistance
        ],
        [
            'movementThreshold',
            runtime.movementThreshold,
            XUANSHI_HUMANOID_RIG.movementThreshold
        ],
        ['cellSize', runtime.cellSize, XUANSHI_HUMANOID_RIG.cellSize],
        ['walkAnchorY', runtime.walkAnchorY, XUANSHI_HUMANOID_RIG.walkAnchorY],
        ['idleAnchorY', runtime.idleAnchorY, XUANSHI_HUMANOID_RIG.idleAnchorY]
    ];
    for (const [name, actual, expected] of checks) {
        if (actual !== expected) {
            errors.push(`${name}: manifest ${actual} != rig ${expected}`);
        }
    }
    if (runtime.authoringFootLine !== 224) {
        errors.push('authoringFootLine must be 224');
    }
    return errors;
};
