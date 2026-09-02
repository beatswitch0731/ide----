import type { CharacterLocomotionAsset } from '../shared/locomotion/CharacterLocomotionManifest';

export type MageUltimateBodyPhase = 'opening' | 'hold' | 'closing';

export const MAGE_SPRITE_BODY_ACTION_IDS = [
    'mage_cast_ultimate_open',
    'mage_cast_ultimate_hold',
    'mage_cast_ultimate_close',
] as const;

export interface MageBodyActionDefinition {
    readonly asset: CharacterLocomotionAsset;
    readonly frameDurationsMs: readonly number[];
    readonly playback: 'once' | 'hold';
}

const bodyAsset = (
    source: string,
    frames: number,
    rows: number,
    cols: number,
): CharacterLocomotionAsset => ({
    source,
    sha256: '',
    frames,
    rows,
    cols,
    frameOrder: Array.from({ length: frames }, (_, frame) => frame),
    anchorY: 15,
    integrityMode: 'legacy-sheet-only',
    artStatus: 'accepted-s4-v3-canonical-frame-edit',
});

/**
 * S4 body actions are versioned separately from locomotion. The body contains
 * no altar, talisman, smoke or impact; those remain independent VFX entities.
 */
export const MAGE_BODY_ACTION_MANIFEST: Readonly<Record<
    MageUltimateBodyPhase,
    MageBodyActionDefinition
>> = {
    opening: {
        asset: bodyAsset(
            '/assets/art/sunny-paper/characters/xuanshi/cast-ultimate-open-v3/sheet-transparent.png',
            6,
            2,
            3,
        ),
        // A deliberate seal-forming action that fills most of the ordered
        // ignition pass instead of snapping to the hold pose in one second.
        frameDurationsMs: [220, 260, 300, 360, 420, 520],
        playback: 'once',
    },
    hold: {
        asset: bodyAsset(
            '/assets/art/sunny-paper/characters/xuanshi/cast-ultimate-hold-v3/sheet-transparent.png',
            1,
            1,
            1,
        ),
        frameDurationsMs: [1],
        playback: 'hold',
    },
    closing: {
        asset: bodyAsset(
            '/assets/art/sunny-paper/characters/xuanshi/cast-ultimate-close-v3/sheet-transparent.png',
            4,
            2,
            2,
        ),
        frameDurationsMs: [170, 210, 250, 330],
        playback: 'once',
    },
};

export const resolveMageBodyActionFrame = (
    definition: MageBodyActionDefinition,
    elapsedMs: number,
): number => {
    if (definition.playback === 'hold') return 0;
    const durations = definition.frameDurationsMs;
    const totalDuration = durations.reduce((sum, duration) => sum + duration, 0);
    const normalizedElapsed = Math.min(
        Math.max(0, elapsedMs),
        Math.max(0, totalDuration - Number.EPSILON),
    );
    let cursor = 0;
    for (let frame = 0; frame < durations.length; frame += 1) {
        cursor += durations[frame];
        if (normalizedElapsed < cursor) return frame;
    }
    return Math.max(0, durations.length - 1);
};
