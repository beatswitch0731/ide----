import { Entity, Vector2 } from '@/types';
import { applyDamageToEnemy } from '@/src/features/combat/DamageLogic';
import { MAGE_COMBAT_TUNING } from './MageCombatTuning';

export interface MageUltimateReactionContext {
    center: Vector2;
    enemies: Entity[];
    projectiles: Entity[];
    baseDamage: number;
    damageMultiplier: number;
    radiusMultiplier: number;
    addFloatingText: (text: string, x: number, y: number, color: string, scale?: number) => void;
}

export interface MageUltimateReactionResult {
    consumedMarks: number;
    markedTargets: number;
    fieldDamage: number;
}

export interface MageUltimateReactionPreview {
    consumedMarks: number;
    markedTargets: number;
}

const selectMageUltimateMarkConsumption = (
    center: Vector2,
    enemies: readonly Entity[],
    radiusMultiplier: number,
): ReadonlyArray<{ enemy: Entity; stacks: number }> => {
    const tuning = MAGE_COMBAT_TUNING.ultimate;
    const radius = tuning.fieldRadiusPx * radiusMultiplier;
    const marked = enemies
        .filter(enemy => (
            !enemy.deathTimer
            && (enemy.talismanStacks || 0) > 0
            && Math.hypot(enemy.pos.x - center.x, enemy.pos.y - center.y) <= radius
        ))
        .sort((a, b) => (b.talismanStacks || 0) - (a.talismanStacks || 0));
    const selections: Array<{ enemy: Entity; stacks: number }> = [];
    let remainingBudget = tuning.maxConsumedMarks;
    for (const enemy of marked) {
        if (remainingBudget <= 0) break;
        const stacks = Math.min(
            remainingBudget,
            tuning.maxMarksPerTarget,
            enemy.talismanStacks || 0,
        );
        if (stacks <= 0) continue;
        selections.push({ enemy, stacks });
        remainingBudget -= stacks;
    }
    return selections;
};

/** Exact non-mutating promise shown by the S4 target preview. */
export const getMageUltimateReactionPreview = (
    center: Vector2,
    enemies: readonly Entity[],
    radiusMultiplier: number,
): MageUltimateReactionPreview => {
    const selections = selectMageUltimateMarkConsumption(
        center,
        enemies,
        radiusMultiplier,
    );
    return {
        consumedMarks: selections.reduce((sum, selection) => sum + selection.stacks, 0),
        markedTargets: selections.length,
    };
};

/**
 * 万符朝宗的唯一主动联动：消费普攻/技能 1 留下的符印。
 * 先对被标记者结算逐层共鸣，再按总消费层数为阵内所有敌人增加一次场域伤害。
 */
export const triggerMageUltimateReaction = ({
    center,
    enemies,
    projectiles,
    baseDamage,
    damageMultiplier,
    radiusMultiplier,
    addFloatingText,
}: MageUltimateReactionContext): MageUltimateReactionResult => {
    const tuning = MAGE_COMBAT_TUNING.ultimate;
    const radius = tuning.fieldRadiusPx * radiusMultiplier;
    const selections = selectMageUltimateMarkConsumption(
        center,
        enemies,
        radiusMultiplier,
    );
    let consumedMarks = 0;
    let markedTargets = 0;

    for (const { enemy, stacks } of selections) {
        const bossMultiplier = enemy.enemyType?.startsWith('BOSS')
            ? tuning.bossReactionMultiplier
            : 1;
        const damage = baseDamage
            * damageMultiplier
            * tuning.markedTargetDamagePerStackRatio
            * stacks
            * bossMultiplier;
        applyDamageToEnemy(enemy, damage);
        enemy.hitFlash = Math.max(enemy.hitFlash || 0, 18);
        enemy.talismanStacks = Math.max(0, (enemy.talismanStacks || 0) - stacks);
        consumedMarks += stacks;
        markedTargets += 1;

        addFloatingText(`共鸣 ${stacks}`, enemy.pos.x, enemy.pos.y - 55, '#E3B341', 1.25);
        projectiles.push({
            id: `MAGE_RESONANCE_${Date.now()}_${Math.random()}`,
            type: 'projectile',
            projectileType: 'MAGE_SOUL_EDICT_IMPACT',
            pos: { ...enemy.pos },
            velocity: { x: 0, y: 0 },
            radius: 72,
            color: '#B94B3F',
            hp: 1,
            maxHp: 1,
            damage: 0,
            duration: MAGE_COMBAT_TUNING.animation.skillImpactDurationTicks,
            maxDuration: MAGE_COMBAT_TUNING.animation.skillImpactDurationTicks,
            params: {
                mageVfxPhase: 'detonate',
                eventType: 'ultimate_mark_resonance_detonate',
                targetEntityId: enemy.id,
            },
        });
    }

    const fieldDamage = baseDamage
        * damageMultiplier
        * tuning.fieldDamagePerConsumedStackRatio
        * consumedMarks;

    if (fieldDamage > 0) {
        for (const enemy of enemies) {
            if (enemy.deathTimer) continue;
            if (Math.hypot(enemy.pos.x - center.x, enemy.pos.y - center.y) > radius) continue;
            const bossMultiplier = enemy.enemyType?.startsWith('BOSS')
                ? tuning.bossReactionMultiplier
                : 1;
            applyDamageToEnemy(enemy, fieldDamage * bossMultiplier);
            enemy.hitFlash = Math.max(enemy.hitFlash || 0, 12);
        }
    }

    return { consumedMarks, markedTargets, fieldDamage };
};
