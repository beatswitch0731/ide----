import { Entity } from '@/types';
import { getXuanshiLocomotionSnapshot } from '../shared/rig/XuanshiLocomotionController';
import { MAGE_ART_DIRECTION, MageVisualDirection } from './MageArtDirection';

export interface MageAnimationSnapshot {
    direction: MageVisualDirection;
    horizontalFacing: 1 | -1;
    isMoving: boolean;
    walkFrame: number;
    walkPhase: number;
    idleFrame: number;
}

export const getMageAnimationSnapshot = (
    entity: Entity,
    time: number
): MageAnimationSnapshot => {
    const locomotion = getXuanshiLocomotionSnapshot(entity, time);
    const direction: MageVisualDirection =
        locomotion.direction === 'left' || locomotion.direction === 'right'
            ? 'side'
            : locomotion.direction;

    return {
        direction,
        horizontalFacing: locomotion.horizontalFacing,
        isMoving: locomotion.isMoving,
        walkFrame: locomotion.walkFrame,
        walkPhase: locomotion.walkPhase,
        idleFrame: Math.floor(
            time / MAGE_ART_DIRECTION.idleTicksPerFrame
        ) % MAGE_ART_DIRECTION.idleFrames
    };
};
