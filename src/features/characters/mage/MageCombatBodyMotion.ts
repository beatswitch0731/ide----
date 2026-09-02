import type { Entity, MageCombatBodyAction } from '@/types';

export type { MageCombatBodyAction } from '@/types';

export const MAGE_RUNTIME_MOTION_BODY_ACTION_IDS = [
    'mage_channel_talisman',
    'mage_cast_release',
    'mage_cast_array',
] as const;

export interface MageCombatBodyMotion {
    action: MageCombatBodyAction | null;
    progress: number;
    offsetX: number;
    offsetY: number;
    rotation: number;
    scaleX: number;
    scaleY: number;
}

const neutralMotion = (): MageCombatBodyMotion => ({
    action: null,
    progress: 0,
    offsetX: 0,
    offsetY: 0,
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
});

const clampUnit = (value: number): number => Math.max(0, Math.min(1, value));

export const beginMageCastAction = (
    entity: Entity,
    action: MageCombatBodyAction,
    durationTicks: number,
): void => {
    const duration = Math.max(1, durationTicks);
    entity.mageCastAction = action;
    entity.mageCastActionTimer = duration;
    entity.mageCastActionDuration = duration;
};

export const clearMageCastAction = (entity: Entity): void => {
    entity.mageCastAction = undefined;
    entity.mageCastActionTimer = undefined;
    entity.mageCastActionDuration = undefined;
};

export const tickMageCastAction = (entity: Entity, timeScale: number): void => {
    if (!entity.mageCastActionTimer || entity.mageCastActionTimer <= 0) return;
    entity.mageCastActionTimer = Math.max(0, entity.mageCastActionTimer - timeScale);
    if (entity.mageCastActionTimer <= 0) clearMageCastAction(entity);
};

const resolveAction = (entity: Entity): MageCombatBodyAction | null => {
    if (entity.skillState?.skillId === 'x1' && entity.skillState.state === 'CHARGING') {
        return 'x1-channel';
    }
    if (entity.skillState?.skillId === 'x2' && entity.skillState.state === 'AIMING') {
        return 'x2-aim';
    }
    if ((entity.mageCastActionTimer || 0) > 0 && entity.mageCastAction) {
        return entity.mageCastAction;
    }
    if ((entity.attackAnim || 0) > 0) return 'basic-release';
    return null;
};

/**
 * Same-character combat motion used until dedicated S1-S3 pose sheets exist.
 * The transform is anchored at the planted feet and deliberately stays below
 * a few pixels/degrees: it supplies anticipation, action and recovery without
 * pretending the unrelated legacy blue-armour mage sheets are valid assets.
 */
export const getMageCombatBodyMotion = (
    entity: Entity,
    time: number,
    reducedMotion = false,
): MageCombatBodyMotion => {
    const action = resolveAction(entity);
    if (!action) return neutralMotion();

    const duration = Math.max(1, entity.mageCastActionDuration || entity.maxAttackAnim || 1);
    const remaining = Math.max(0, entity.mageCastActionTimer ?? entity.attackAnim ?? duration);
    const progress = clampUnit(1 - remaining / duration);
    const facing = entity.facing && entity.facing < 0 ? -1 : 1;
    const amount = reducedMotion ? 0.28 : 1;
    const result: MageCombatBodyMotion = {
        ...neutralMotion(),
        action,
        progress,
    };

    if (action === 'x1-channel') {
        const breath = Math.sin(time * 0.16);
        result.offsetX = facing * (1.2 + breath * 0.5) * amount;
        result.offsetY = (-1.4 - Math.abs(breath) * 0.8) * amount;
        result.rotation = facing * (0.012 + breath * 0.004) * amount;
        result.scaleX = 1 + 0.006 * amount;
        result.scaleY = 1 - 0.006 * amount;
    } else if (action === 'x1-release') {
        const strike = Math.sin(clampUnit(progress / 0.42) * Math.PI);
        const recovery = 1 - clampUnit((progress - 0.42) / 0.58);
        result.offsetX = facing * (2.8 * strike + 0.8 * recovery) * amount;
        result.offsetY = -1.6 * strike * amount;
        result.rotation = facing * 0.025 * strike * amount;
        result.scaleX = 1 + 0.014 * strike * amount;
        result.scaleY = 1 - 0.01 * strike * amount;
    } else if (action === 'x2-aim') {
        const settle = 1 - Math.exp(-Math.max(0, time) * 0.018);
        result.offsetY = 1.4 * settle * amount;
        result.rotation = -facing * 0.01 * settle * amount;
        result.scaleX = 1 + 0.01 * settle * amount;
        result.scaleY = 1 - 0.014 * settle * amount;
    } else if (action === 'x2-release') {
        const active = Math.sin(clampUnit(progress / 0.36) * Math.PI);
        result.offsetX = -facing * 2.2 * active * amount;
        result.offsetY = -2.6 * active * amount;
        result.rotation = -facing * 0.022 * active * amount;
        result.scaleX = 1 + 0.018 * active * amount;
        result.scaleY = 1 - 0.012 * active * amount;
    } else if (action === 'x3-place') {
        const anticipation = progress < 0.28
            ? Math.sin(progress / 0.28 * Math.PI * 0.5)
            : 0;
        const contactProgress = clampUnit((progress - 0.28) / 0.26);
        const contact = Math.sin(contactProgress * Math.PI);
        result.offsetY = (1.8 * anticipation - 3.2 * contact) * amount;
        result.rotation = facing * (0.012 * anticipation - 0.03 * contact) * amount;
        result.scaleX = 1 + 0.018 * contact * amount;
        result.scaleY = 1 - 0.016 * contact * amount;
    } else {
        const release = Math.sin(clampUnit(progress / 0.5) * Math.PI);
        result.offsetX = facing * 1.5 * release * amount;
        result.rotation = facing * 0.012 * release * amount;
    }

    return result;
};
