/**
 * Xuanshi renderer for the sunny paper-painted wuxia character set.
 *
 * Locomotion is authored in the sprite sheets. The animation controller
 * advances the gait by travelled world distance so the planted foot does not
 * skate when movement speed changes.
 */

import { Entity } from '@/types';
import {
    CHARACTER_LOCOMOTION_MANIFEST,
    getCharacterLocomotionClass
} from '../shared/locomotion/CharacterLocomotionManifest';
import {
    CharacterSpriteGridAsset,
    createCharacterSpriteGridAsset,
    drawCharacterSpriteGridFrame,
    loadCharacterSpriteGridAsset
} from '../shared/locomotion/CharacterSpriteGrid';
import { getMageAnimationSnapshot } from './MageAnimationController';
import { getMageCombatBodyMotion } from './MageCombatBodyMotion';
import { MAGE_ART_DIRECTION, MageVisualDirection } from './MageArtDirection';
import {
    getMageUltimateRitualIgnitionAtMs,
    MAGE_COMBAT_TUNING,
} from './MageCombatTuning';
import {
    MAGE_BODY_ACTION_MANIFEST,
    resolveMageBodyActionFrame,
} from './MageBodyActionManifest';
import type { MageUltimateBodyPhase } from './MageBodyActionManifest';
import { prefersReducedMageVfxMotion } from './MageVfxAccessibility';

type MageAction = 'idle' | 'walk';
type MageAssetKey = `${MageAction}-${MageVisualDirection}`;

const MAGE_LOCOMOTION = getCharacterLocomotionClass('mage');
const LOCOMOTION_RUNTIME = CHARACTER_LOCOMOTION_MANIFEST.runtime;
const makeSpriteAsset = (
    asset: Parameters<typeof createCharacterSpriteGridAsset>[0]
): CharacterSpriteGridAsset =>
    createCharacterSpriteGridAsset(asset, LOCOMOTION_RUNTIME.runtimeScale);

const CHAR_ASSETS: Record<MageAssetKey, CharacterSpriteGridAsset> = {
    'idle-down': makeSpriteAsset(MAGE_LOCOMOTION.idle.down),
    'idle-side': makeSpriteAsset(MAGE_LOCOMOTION.idle.right),
    'idle-up': makeSpriteAsset(MAGE_LOCOMOTION.idle.up),
    'walk-down': makeSpriteAsset(MAGE_LOCOMOTION.walk.down),
    'walk-side': makeSpriteAsset(MAGE_LOCOMOTION.walk.right),
    'walk-up': makeSpriteAsset(MAGE_LOCOMOTION.walk.up)
};

const ULTIMATE_BODY_ASSETS: Readonly<Record<
    MageUltimateBodyPhase,
    CharacterSpriteGridAsset
>> = {
    opening: makeSpriteAsset(MAGE_BODY_ACTION_MANIFEST.opening.asset),
    hold: makeSpriteAsset(MAGE_BODY_ACTION_MANIFEST.hold.asset),
    closing: makeSpriteAsset(MAGE_BODY_ACTION_MANIFEST.closing.asset),
};

const ULTIMATE_IGNITION_BEATS = Array.from(
    { length: 12 },
    (_, sequenceOrdinal) => getMageUltimateRitualIgnitionAtMs(sequenceOrdinal),
);

let assetsLoaded = false;

const initAssets = () => {
    if (assetsLoaded) return;

    for (const asset of Object.values(CHAR_ASSETS)) {
        loadCharacterSpriteGridAsset(asset);
    }
    for (const asset of Object.values(ULTIMATE_BODY_ASSETS)) {
        loadCharacterSpriteGridAsset(asset);
    }
    assetsLoaded = true;
};

const drawGroundShadow = (ctx: CanvasRenderingContext2D) => {
    ctx.save();
    ctx.fillStyle = 'rgba(36, 55, 47, 0.2)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 17, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
};

const getUltimateBodySelection = (entity: Entity): Readonly<{
    asset: CharacterSpriteGridAsset;
    frame: number;
}> => {
    const elapsedMs = Math.max(0, entity.mageS4CastElapsedMs || 0);
    const durations = MAGE_COMBAT_TUNING.ultimate.phaseDurationsMs;
    if (entity.mageS4CastPhase === 'RISING') {
        return {
            asset: ULTIMATE_BODY_ASSETS.opening,
            frame: resolveMageBodyActionFrame(
                MAGE_BODY_ACTION_MANIFEST.opening,
                elapsedMs,
            ),
        };
    }
    if (entity.mageS4CastPhase === 'ENDING') {
        const endingStart = durations.rising + durations.active + durations.burning;
        return {
            asset: ULTIMATE_BODY_ASSETS.closing,
            frame: resolveMageBodyActionFrame(
                MAGE_BODY_ACTION_MANIFEST.closing,
                Math.max(0, elapsedMs - endingStart),
            ),
        };
    }
    return {
        asset: ULTIMATE_BODY_ASSETS.hold,
        frame: 0,
    };
};

const getUltimateBodyScale = (entity: Entity): Readonly<{
    x: number;
    y: number;
}> => {
    if (prefersReducedMageVfxMotion()) return { x: 1, y: 1 };
    const elapsedMs = Math.max(0, entity.mageS4CastElapsedMs || 0);
    const durations = MAGE_COMBAT_TUNING.ultimate.phaseDurationsMs;
    const breath = Math.sin(elapsedMs * 0.0046);
    let response = 0;

    if (entity.mageS4CastPhase === 'RISING') {
        // A restrained body response on each ordered ignition. The sprite is
        // scaled around its planted-foot origin, so it never drifts off the
        // central dais while the upper body visibly answers the altar.
        response = ULTIMATE_IGNITION_BEATS.reduce((strongest, beatAtMs) => {
            const beatProgress = (elapsedMs - beatAtMs) / 118;
            if (beatProgress < 0 || beatProgress > 1) return strongest;
            return Math.max(
                strongest,
                Math.sin(beatProgress * Math.PI) * 0.006,
            );
        }, 0);
    } else if (entity.mageS4CastPhase === 'BURNING') {
        const burningStart = durations.rising + durations.active;
        const burstProgress = Math.min(
            1,
            Math.max(0, (elapsedMs - burningStart) / 360),
        );
        response = Math.sin(burstProgress * Math.PI) * 0.01;
    }

    return {
        x: 1 + breath * 0.003 + response,
        y: 1 - breath * 0.002 - response * 0.7,
    };
};

export const drawXuanmenSprite = (
    ctx: CanvasRenderingContext2D,
    entity: Entity,
    time: number
) => {
    initAssets();

    const animation = getMageAnimationSnapshot(entity, time);
    const isAttacking = Boolean(entity.attackAnim && entity.attackAnim > 0);
    const skillState = entity.skillState;
    const isSkillActive = Boolean(
        skillState &&
        (skillState.state === 'CHARGING' || skillState.state === 'AIMING')
    );
    const isUltimateCasting = Boolean(entity.mageS4Casting);
    const combatMotion = getMageCombatBodyMotion(
        entity,
        time,
        prefersReducedMageVfxMotion(),
    );

    ctx.save();
    drawGroundShadow(ctx);

    if (isUltimateCasting) {
        const selection = getUltimateBodySelection(entity);
        const bodyScale = getUltimateBodyScale(entity);
        ctx.scale(bodyScale.x, bodyScale.y);
        drawCharacterSpriteGridFrame(
            ctx,
            selection.asset,
            selection.frame,
        );
        ctx.restore();
        return;
    }

    const action: MageAction =
        animation.isMoving && !isSkillActive && !isAttacking ? 'walk' : 'idle';
    const asset = CHAR_ASSETS[`${action}-${animation.direction}`];
    const frameIndex = action === 'walk'
        ? Math.floor(
            animation.walkFrame *
            asset.asset.frames /
            MAGE_ART_DIRECTION.walkFrames
        )
        : animation.idleFrame;

    // S1-S3 currently share the accepted locomotion body. Their combat layer
    // is a planted-foot anticipation/action/recovery transform driven by real
    // skill state, never by the unrelated legacy blue-armour cast sheets.
    ctx.translate(combatMotion.offsetX, combatMotion.offsetY);
    ctx.rotate(combatMotion.rotation);
    ctx.scale(combatMotion.scaleX, combatMotion.scaleY);

    // Only the side view is mirrored. Front and back keep their authored
    // asymmetry, so talismans and sword placement do not jump between sides.
    if (animation.direction === 'side') {
        ctx.scale(animation.horizontalFacing, 1);
    }

    drawCharacterSpriteGridFrame(ctx, asset, frameIndex);
    ctx.restore();
};
