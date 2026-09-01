import { Entity, Vector2 } from '@/types';
import { MAGE_COMBAT_TUNING, getMageVolleyDamage } from './MageCombatTuning';

export interface FireMageBasicAttackParams {
    player: Entity;
    projectiles: Entity[];
    origin: Vector2;
    target: Vector2;
    baseDamage: number;
    damageMultiplier: number;
    rangeMultiplier: number;
    extraProjectiles: number;
}

export interface MageBasicHitResult {
    appliedMark: boolean;
    stacks: number;
}

/**
 * 普攻“灵炁符”：
 * - 每三轮中的第三轮为敕符，伤害提高并由中间符施加一层符印；
 * - 额外投射物提高整轮总伤害，但按数量分摊，避免数量升级指数膨胀；
 * - 分裂符不会重复叠印，保证标记速度可被技能 1 与大招平衡。
 */
export const fireMageBasicAttack = ({
    player,
    projectiles,
    origin,
    target,
    baseDamage,
    damageMultiplier,
    rangeMultiplier,
    extraProjectiles,
}: FireMageBasicAttackParams): { empowered: boolean; projectileCount: number } => {
    const tuning = MAGE_COMBAT_TUNING.basicAttack;
    const currentStep = ((player.mageBasicVolleyStep || 0) + 1) % tuning.volleyLength;
    player.mageBasicVolleyStep = currentStep;
    const empowered = currentStep === 0;
    const projectileCount = Math.max(
        1,
        Math.min(tuning.maxProjectiles, 1 + Math.floor(extraProjectiles || 0)),
    );
    const damage = getMageVolleyDamage(projectileCount, empowered);
    const baseAngle = Math.atan2(target.y - origin.y, target.x - origin.x);
    const primaryIndex = Math.floor((projectileCount - 1) / 2);

    for (let i = 0; i < projectileCount; i += 1) {
        const normalized = projectileCount === 1 ? 0 : i / (projectileCount - 1) - 0.5;
        const angle = baseAngle + normalized * tuning.spreadRadians;
        projectiles.push({
            id: `MAGE_BASIC_${Date.now()}_${Math.random()}`,
            type: 'projectile',
            projectileType: 'SPIRIT_TALISMAN',
            pos: { ...origin },
            velocity: {
                x: Math.cos(angle) * tuning.projectileSpeed,
                y: Math.sin(angle) * tuning.projectileSpeed,
            },
            radius: 10,
            color: '#D9CEB4',
            hp: 1,
            maxHp: 1,
            damage: baseDamage * damageMultiplier * damage.perProjectileRatio,
            duration: tuning.projectileDurationFrames * rangeMultiplier,
            maxDuration: tuning.projectileDurationFrames * rangeMultiplier,
            homing: true,
            turnRate: tuning.homingTurnRate,
            mageEmpoweredTalisman: empowered,
            mageAppliesMark: empowered && i === primaryIndex,
            mageVolleyIndex: i,
            mageVolleyCount: projectileCount,
        });
    }

    return { empowered, projectileCount };
};

export const applyMageBasicTalismanHit = (
    target: Entity,
    projectile: Entity,
): MageBasicHitResult => {
    if (!projectile.mageAppliesMark) {
        return { appliedMark: false, stacks: target.talismanStacks || 0 };
    }

    const cap = MAGE_COMBAT_TUNING.basicAttack.markCap;
    target.talismanPreviousStacks = target.talismanStacks || 0;
    target.talismanStacks = Math.min(cap, (target.talismanStacks || 0) + 1);
    target.talismanStackChangedAt = Date.now();
    return { appliedMark: true, stacks: target.talismanStacks };
};
