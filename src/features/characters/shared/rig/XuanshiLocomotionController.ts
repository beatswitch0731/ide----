import { Entity } from '@/types';
import { CHARACTER_LOCOMOTION_MANIFEST } from '../locomotion/CharacterLocomotionManifest';
import { XUANSHI_HUMANOID_RIG } from './XuanshiHumanoidRig';

const LOCOMOTION_RUNTIME = CHARACTER_LOCOMOTION_MANIFEST.runtime;

export type XuanshiLocomotionDirection = 'down' | 'left' | 'right' | 'up';

export interface XuanshiLocomotionSnapshot {
    readonly direction: XuanshiLocomotionDirection;
    readonly horizontalFacing: 1 | -1;
    readonly isMoving: boolean;
    readonly walkFrame: number;
    readonly walkPhase: number;
}

interface XuanshiLocomotionState {
    lastTime: number;
    lastX: number;
    lastY: number;
    direction: XuanshiLocomotionDirection;
    horizontalFacing: 1 | -1;
    walkPhase: number;
    wasMoving: boolean;
}

const stateByEntity = new WeakMap<Entity, XuanshiLocomotionState>();

const resolveDirection = (
    velocityX: number,
    velocityY: number,
    previous: XuanshiLocomotionDirection
): XuanshiLocomotionDirection => {
    const absX = Math.abs(velocityX);
    const absY = Math.abs(velocityY);

    if (
        absX < LOCOMOTION_RUNTIME.movementThreshold &&
        absY < LOCOMOTION_RUNTIME.movementThreshold
    ) {
        return previous;
    }

    if (absX > absY * XUANSHI_HUMANOID_RIG.directionBias) {
        return velocityX < 0 ? 'left' : 'right';
    }

    if (absY > absX * XUANSHI_HUMANOID_RIG.directionBias) {
        return velocityY < 0 ? 'up' : 'down';
    }

    // Preserve the previous visual axis around 45 degrees, but always update
    // its sign. This is the accepted Xuanshi diagonal-direction hysteresis.
    if (previous === 'left' || previous === 'right') {
        return velocityX < 0 ? 'left' : 'right';
    }
    return velocityY < 0 ? 'up' : 'down';
};

/**
 * Single locomotion clock for every Xuanshi-humanoid player skin.
 *
 * Phase is limited by both travelled distance and the canonical 64-tick
 * cadence. Speed boosts therefore cannot accelerate the feet or cause slide.
 */
export const getXuanshiLocomotionSnapshot = (
    entity: Entity,
    time: number
): XuanshiLocomotionSnapshot => {
    const velocityX = entity.velocity?.x ?? 0;
    const velocityY = entity.velocity?.y ?? 0;
    const speed = Math.hypot(velocityX, velocityY);
    const isMoving = speed >= LOCOMOTION_RUNTIME.movementThreshold;

    let state = stateByEntity.get(entity);
    if (!state) {
        state = {
            lastTime: time,
            lastX: entity.pos.x,
            lastY: entity.pos.y,
            direction: 'down',
            horizontalFacing: 1,
            walkPhase: 0,
            wasMoving: false
        };
        stateByEntity.set(entity, state);
    }

    state.direction = resolveDirection(
        velocityX,
        velocityY,
        state.direction
    );
    if (Math.abs(velocityX) >= LOCOMOTION_RUNTIME.movementThreshold) {
        state.horizontalFacing = velocityX < 0 ? -1 : 1;
    }

    const distance = Math.hypot(
        entity.pos.x - state.lastX,
        entity.pos.y - state.lastY
    );
    const elapsedTicks = Math.max(
        0,
        Math.min(
            XUANSHI_HUMANOID_RIG.maxAnimationTickDelta,
            time - state.lastTime
        )
    );
    const isTeleport = distance > XUANSHI_HUMANOID_RIG.teleportDistance;

    if (isMoving) {
        if (!state.wasMoving) {
            state.walkPhase = 0;
        } else if (!isTeleport) {
            const distancePhase =
                distance / LOCOMOTION_RUNTIME.walkCycleDistance;
            const cadencePhase =
                elapsedTicks /
                (
                    LOCOMOTION_RUNTIME.walkFrames *
                    LOCOMOTION_RUNTIME.walkTicksPerFrame
                );
            state.walkPhase = (
                state.walkPhase + Math.min(distancePhase, cadencePhase)
            ) % 1;
        }
    }

    state.lastX = entity.pos.x;
    state.lastY = entity.pos.y;
    state.lastTime = time;
    state.wasMoving = isMoving;

    return {
        direction: state.direction,
        horizontalFacing: state.horizontalFacing,
        isMoving,
        walkFrame: Math.floor(
            state.walkPhase * LOCOMOTION_RUNTIME.walkFrames
        ) % LOCOMOTION_RUNTIME.walkFrames,
        walkPhase: state.walkPhase
    };
};
