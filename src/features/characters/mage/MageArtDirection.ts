import { XUANSHI_HUMANOID_RIG } from '../shared/rig/XuanshiHumanoidRig';

export type MageVisualDirection = 'down' | 'side' | 'up';

/**
 * Runtime measurements for the accepted "sunny paper-painted wuxia" sprite set.
 *
 * The processed character occupies roughly 191 px inside a 256 px cell.
 * At 0.52 scale that becomes about 99 world pixels, which is the approved
 * size relative to the current 48 px map tile.
 */
export const MAGE_ART_DIRECTION = {
    ...XUANSHI_HUMANOID_RIG,
    idleFrames: 4,
    // Canonical eight-pose gait:
    // right contact/down/passing/up, then left contact/down/passing/up.
    // This removes the duplicated in-between poses that kept one foot forward.
    // Normal speed completes a full cycle in about 1.15 seconds. The cadence
    // cap also prevents speed upgrades from turning it back into small steps.
} as const;
