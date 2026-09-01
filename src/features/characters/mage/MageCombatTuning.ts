/**
 * 玄士战斗数值的唯一公式源。
 *
 * 所有倍率都以“当前基础伤害 × 通用伤害倍率”为单位，避免配置文案、
 * 普攻发射逻辑与技能联动各自维护一套魔法数字。
 */
export const MAGE_COMBAT_TUNING = {
    basicAttack: {
        volleyLength: 3,
        empoweredVolleyDamageMultiplier: 1.35,
        markCap: 5,
        projectileSpeed: 17,
        projectileDurationFrames: 90,
        homingTurnRate: 0.105,
        spreadRadians: 0.18,
        maxProjectiles: 4,
        extraProjectileTotalDamageGain: 0.35,
    },
    soulEdict: {
        markCap: 9,
        firstMarkDamageRatio: 1,
        extraMarkDamageRatio: 0.5,
        bossDamageMultiplier: 1.25,
    },
    ultimate: {
        baseDamageRatio: 10,
        fieldRadiusPx: 300,
        phaseDurationsMs: {
            // The twelve-seat rite needs enough time for a readable causal
            // chain: kindle at the bowl, singe the paper foot, lift into the
            // orbit, accelerate, then close. The previous 5.3 s budget made
            // all lamps appear to ignite at once.
            rising: 2600,
            active: 3600,
            burning: 1400,
            ending: 1000,
        },
        ritualTimingMs: {
            firstIgnition: 200,
            // A call-and-response cadence: the rear centre gives the order,
            // mirrored seats answer 74 ms apart, and each pair is separated
            // by a longer 230 ms breath. This reads as a rite instead of a
            // twelve-item timer loop.
            ignitionPairGap: 74,
            ignitionGroupGap: 230,
            registerPause: 280,
            flameGrowth: 320,
            paperSingeDelay: 260,
            liftDelay: 610,
            liftDuration: 980,
            burnDuration: 6000,
        },
        totalDurationMs: 8600,
        maxConsumedMarks: 12,
        maxMarksPerTarget: 5,
        markedTargetDamagePerStackRatio: 0.65,
        fieldDamagePerConsumedStackRatio: 0.45,
        bossReactionMultiplier: 0.75,
    },
    animation: {
        projectileLoopFrames: 12,
        projectileTicksPerFrame: 5,
        impactFrames: 12,
        impactDurationTicks: 18,
        skillImpactDurationTicks: 36,
        fieldFrames: 12,
        ultimateFrames: 16,
    },
} as const;

/**
 * Authoritative ignition beat for the twelve-seat S4 rite.
 *
 * 0: rear-centre command
 * 1..6: three mirrored principal pairs
 * 7..10: two mirrored auxiliary pairs after a register pause
 * 11: front-centre closing seal
 */
export const getMageUltimateRitualIgnitionAtMs = (
    sequenceOrdinal: number,
): number => {
    const ordinal = Math.max(0, Math.min(11, Math.floor(sequenceOrdinal)));
    const timing = MAGE_COMBAT_TUNING.ultimate.ritualTimingMs;
    if (ordinal === 0) return timing.firstIgnition;

    if (ordinal <= 6) {
        const pairIndex = Math.floor((ordinal - 1) / 2);
        const answerOffset = ordinal % 2 === 0 ? timing.ignitionPairGap : 0;
        return timing.firstIgnition
            + (pairIndex + 1) * timing.ignitionGroupGap
            + answerOffset;
    }

    const principalCloseAt = timing.firstIgnition
        + 3 * timing.ignitionGroupGap
        + timing.ignitionPairGap;
    if (ordinal <= 10) {
        const auxiliaryOrdinal = ordinal - 7;
        const pairIndex = Math.floor(auxiliaryOrdinal / 2);
        const answerOffset = auxiliaryOrdinal % 2 === 1
            ? timing.ignitionPairGap
            : 0;
        return principalCloseAt
            + timing.registerPause
            + pairIndex * timing.ignitionGroupGap
            + answerOffset;
    }

    return principalCloseAt
        + timing.registerPause
        + timing.ignitionGroupGap
        + timing.ignitionPairGap
        + (timing.ignitionGroupGap - timing.ignitionPairGap);
};

export const getMageVolleyDamage = (
    projectileCount: number,
    isEmpoweredVolley: boolean,
): { totalRatio: number; perProjectileRatio: number } => {
    const count = Math.max(
        1,
        Math.min(MAGE_COMBAT_TUNING.basicAttack.maxProjectiles, Math.floor(projectileCount)),
    );
    const splitGain = MAGE_COMBAT_TUNING.basicAttack.extraProjectileTotalDamageGain;
    const totalRatio = (1 + splitGain * (count - 1))
        * (isEmpoweredVolley
            ? MAGE_COMBAT_TUNING.basicAttack.empoweredVolleyDamageMultiplier
            : 1);

    return {
        totalRatio,
        perProjectileRatio: totalRatio / count,
    };
};
