import type { Entity, Vector2 } from '@/types';
import { clampMageCastTarget, MAGE_COMBAT_TUNING } from './MageCombatTuning';

export const MAGE_ELEMENT_FORMATION_TYPE = 'MAGE_ELEMENT_FORMATION';
export const MAGE_FORMATION_MAX_NODES = MAGE_COMBAT_TUNING.formation.maxNodes;
export const MAGE_FORMATION_DURATION_TICKS = 720;
export const MAGE_FORMATION_DAMAGE_INTERVAL_TICKS = 12;
export const MAGE_FORMATION_PULSES_PER_ELEMENT = 6;
export const MAGE_FORMATION_PLACEMENT_SETTLE_TICKS = 18;

export type MageFormationElement = 'THUNDER' | 'FIRE' | 'ICE' | 'WATER' | 'VINE';

export const MAGE_FORMATION_ELEMENT_ORDER: readonly MageFormationElement[] = [
    'THUNDER',
    'FIRE',
    'ICE',
    'WATER',
    'VINE',
];

export interface MageFormationNode {
    id: string;
    position: Vector2;
    element: MageFormationElement;
    sequence: number;
    placedAtMs: number;
}

export interface MageElementFormationParams {
    nodes: MageFormationNode[];
    nextSequence: number;
    formedAtMs: number;
    lastPlacementAtMs: number;
    damageClockTicks: number;
    pulseIndex: number;
    placementSettleTicks: number;
    nodeRadius: number;
    hasVoidGate?: boolean;
    hasDimensionRift?: boolean;
    essenceGrasp?: boolean;
}

export type MageFormationPlacementRejection =
    | 'COMPLETE'
    | 'CADENCE'
    | 'TOO_CLOSE';

export interface MageFormationPlacementDecision {
    accepted: boolean;
    position: Vector2;
    rejection?: MageFormationPlacementRejection;
}

export interface MageFormationElementStyle {
    ground: string;
    accent: string;
    dark: string;
    glyph: string;
    damageMultiplier: number;
}

export const MAGE_FORMATION_ELEMENT_STYLES: Record<
    MageFormationElement,
    MageFormationElementStyle
> = {
    THUNDER: {
        ground: '#88764e',
        accent: '#c2a45f',
        dark: '#55492f',
        glyph: '雷',
        damageMultiplier: 1.12,
    },
    FIRE: {
        ground: '#8b4333',
        accent: '#bd6741',
        dark: '#572f29',
        glyph: '火',
        damageMultiplier: 1.24,
    },
    ICE: {
        ground: '#647984',
        accent: '#a4b4b8',
        dark: '#40545c',
        glyph: '冰',
        damageMultiplier: 0.9,
    },
    WATER: {
        ground: '#496c75',
        accent: '#789aa0',
        dark: '#304d55',
        glyph: '水',
        damageMultiplier: 0.96,
    },
    VINE: {
        ground: '#56694a',
        accent: '#81906a',
        dark: '#384733',
        glyph: '藤',
        damageMultiplier: 0.86,
    },
};

const clampRangeMultiplier = (rangeMultiplier: number): number =>
    Math.max(0.78, Math.min(1.5, rangeMultiplier));

const getFormationRangeMultiplier = (
    params: MageElementFormationParams,
): number => clampRangeMultiplier(params.nodeRadius / 84);

/**
 * Resolve one S3 placement before mutating the field. The first clamp keeps
 * every decree within caster reach; the second keeps the authored conduit
 * between adjacent decrees short enough to stay readable and query-safe.
 */
export const resolveMageFormationPlacement = (
    field: Entity,
    requestedPosition: Vector2,
    casterPosition: Vector2,
    nowMs: number,
): MageFormationPlacementDecision => {
    const params = getMageElementFormationParams(field);
    if (!params || params.nodes.length >= MAGE_FORMATION_MAX_NODES) {
        return {
            accepted: false,
            position: { ...requestedPosition },
            rejection: 'COMPLETE',
        };
    }

    if (nowMs - params.lastPlacementAtMs < MAGE_COMBAT_TUNING.formation.placementCadenceMs) {
        return {
            accepted: false,
            position: { ...requestedPosition },
            rejection: 'CADENCE',
        };
    }

    const rangeMultiplier = getFormationRangeMultiplier(params);
    const casterClamped = clampMageCastTarget(
        casterPosition,
        requestedPosition,
        MAGE_COMBAT_TUNING.formation.castRangePx * rangeMultiplier,
    );
    const previousNode = params.nodes[params.nodes.length - 1];
    const linkedPosition = clampMageCastTarget(
        previousNode.position,
        casterClamped,
        MAGE_COMBAT_TUNING.formation.maxLinkDistancePx * rangeMultiplier,
    );
    if (Math.hypot(
        linkedPosition.x - previousNode.position.x,
        linkedPosition.y - previousNode.position.y,
    ) < MAGE_COMBAT_TUNING.formation.minimumNodeSpacingPx * rangeMultiplier) {
        return {
            accepted: false,
            position: linkedPosition,
            rejection: 'TOO_CLOSE',
        };
    }

    return { accepted: true, position: linkedPosition };
};

export const getMageFormationCentroid = (
    nodes: readonly MageFormationNode[],
): Vector2 => {
    if (nodes.length === 0) return { x: 0, y: 0 };
    const total = nodes.reduce(
        (sum, node) => ({
            x: sum.x + node.position.x,
            y: sum.y + node.position.y,
        }),
        { x: 0, y: 0 },
    );
    return { x: total.x / nodes.length, y: total.y / nodes.length };
};

/**
 * Points are placed in player order, but the enclosing perimeter is sorted
 * around the first point's centroid angle. This preserves sequence identity
 * without producing a self-crossing, unreadable damage polygon.
 */
export const getMageFormationPerimeter = (
    nodes: readonly MageFormationNode[],
): MageFormationNode[] => {
    if (nodes.length < 3) return [...nodes];
    const center = getMageFormationCentroid(nodes);
    const firstAngle = Math.atan2(
        nodes[0].position.y - center.y,
        nodes[0].position.x - center.x,
    );
    return [...nodes].sort((left, right) => {
        const normalize = (angle: number): number => {
            const wrapped = (angle - firstAngle) % (Math.PI * 2);
            return wrapped < 0 ? wrapped + Math.PI * 2 : wrapped;
        };
        return normalize(Math.atan2(
            left.position.y - center.y,
            left.position.x - center.x,
        )) - normalize(Math.atan2(
            right.position.y - center.y,
            right.position.x - center.x,
        ));
    });
};

const distanceToSegment = (
    point: Vector2,
    start: Vector2,
    end: Vector2,
): number => {
    const deltaX = end.x - start.x;
    const deltaY = end.y - start.y;
    const lengthSquared = deltaX * deltaX + deltaY * deltaY;
    if (lengthSquared <= 0.0001) {
        return Math.hypot(point.x - start.x, point.y - start.y);
    }
    const projection = Math.max(0, Math.min(1, (
        (point.x - start.x) * deltaX + (point.y - start.y) * deltaY
    ) / lengthSquared));
    return Math.hypot(
        point.x - (start.x + deltaX * projection),
        point.y - (start.y + deltaY * projection),
    );
};

const isPointInsidePolygon = (
    point: Vector2,
    perimeter: readonly MageFormationNode[],
): boolean => {
    let inside = false;
    for (let current = 0, previous = perimeter.length - 1;
        current < perimeter.length;
        previous = current, current += 1) {
        const a = perimeter[current].position;
        const b = perimeter[previous].position;
        const crosses = (a.y > point.y) !== (b.y > point.y)
            && point.x < (b.x - a.x) * (point.y - a.y)
                / (b.y - a.y) + a.x;
        if (crosses) inside = !inside;
    }
    return inside;
};

export const isPointInsideMageFormation = (
    point: Vector2,
    params: MageElementFormationParams,
): boolean => {
    const { nodes, nodeRadius } = params;
    if (nodes.length === 0) return false;
    if (nodes.length === 1) {
        return Math.hypot(
            point.x - nodes[0].position.x,
            point.y - nodes[0].position.y,
        ) <= nodeRadius;
    }
    if (nodes.length === 2) {
        return distanceToSegment(
            point,
            nodes[0].position,
            nodes[1].position,
        ) <= nodeRadius * 0.52;
    }
    return isPointInsidePolygon(point, getMageFormationPerimeter(nodes));
};

export const getMageElementFormationParams = (
    field: Entity,
): MageElementFormationParams | null => {
    if (field.projectileType !== MAGE_ELEMENT_FORMATION_TYPE) return null;
    const params = field.params as MageElementFormationParams | undefined;
    if (!params || !Array.isArray(params.nodes)) return null;
    return params;
};

const createNode = (
    position: Vector2,
    sequence: number,
    nowMs: number,
): MageFormationNode => ({
    id: `formation-node-${sequence}-${Math.round(position.x)}-${Math.round(position.y)}`,
    position: { ...position },
    element: MAGE_FORMATION_ELEMENT_ORDER[
        sequence % MAGE_FORMATION_ELEMENT_ORDER.length
    ],
    sequence,
    placedAtMs: nowMs,
});

const refreshFormationBounds = (
    field: Entity,
    params: MageElementFormationParams,
): void => {
    const center = getMageFormationCentroid(params.nodes);
    const outerDistance = params.nodes.reduce((maximum, node) => Math.max(
        maximum,
        Math.hypot(node.position.x - center.x, node.position.y - center.y),
    ), 0);
    field.pos = center;
    field.radius = outerDistance + params.nodeRadius;
    field.params = params;
};

export const createMageElementFormation = (options: {
    ownerId: string;
    position: Vector2;
    baseDamage: number;
    rangeMultiplier: number;
    nowMs: number;
    hasVoidGate?: boolean;
    hasDimensionRift?: boolean;
    essenceGrasp?: boolean;
}): Entity => {
    const params: MageElementFormationParams = {
        nodes: [createNode(options.position, 0, options.nowMs)],
        nextSequence: 1,
        formedAtMs: options.nowMs,
        lastPlacementAtMs: options.nowMs,
        damageClockTicks: 0,
        pulseIndex: 0,
        placementSettleTicks: MAGE_FORMATION_PLACEMENT_SETTLE_TICKS,
        nodeRadius: 84 * clampRangeMultiplier(options.rangeMultiplier),
        hasVoidGate: options.hasVoidGate,
        hasDimensionRift: options.hasDimensionRift,
        essenceGrasp: options.essenceGrasp,
    };
    const field: Entity = {
        id: `MAGE_FORMATION_${options.nowMs}`,
        type: 'projectile',
        projectileType: MAGE_ELEMENT_FORMATION_TYPE,
        owner: 'player',
        ownerId: options.ownerId,
        pos: { ...options.position },
        velocity: { x: 0, y: 0 },
        radius: params.nodeRadius,
        color: MAGE_FORMATION_ELEMENT_STYLES.THUNDER.ground,
        hp: 1,
        maxHp: 1,
        damage: options.baseDamage,
        duration: MAGE_FORMATION_DURATION_TICKS,
        maxDuration: MAGE_FORMATION_DURATION_TICKS,
        creationTime: options.nowMs,
        params,
    };
    refreshFormationBounds(field, params);
    return field;
};

export const appendMageElementFormationNode = (
    field: Entity,
    position: Vector2,
    nowMs: number,
): MageElementFormationParams | null => {
    const params = getMageElementFormationParams(field);
    if (!params) return null;
    if (params.nodes.length >= MAGE_FORMATION_MAX_NODES) return null;
    const nextNode = createNode(position, params.nextSequence, nowMs);
    params.nodes.push(nextNode);
    params.nextSequence += 1;
    params.lastPlacementAtMs = nowMs;
    params.damageClockTicks = 0;
    params.placementSettleTicks = MAGE_FORMATION_PLACEMENT_SETTLE_TICKS;
    params.pulseIndex = Math.max(
        0,
        (params.nodes.length - 1) * MAGE_FORMATION_PULSES_PER_ELEMENT,
    );
    field.duration = Math.min(
        MAGE_FORMATION_DURATION_TICKS,
        (field.duration || 0) + MAGE_COMBAT_TUNING.formation.placementDurationExtensionTicks,
    );
    refreshFormationBounds(field, params);
    return params;
};

export const getMageFormationActiveElement = (
    params: MageElementFormationParams,
): MageFormationElement => {
    if (params.nodes.length === 0) return 'THUNDER';
    const stage = Math.floor(params.pulseIndex / MAGE_FORMATION_PULSES_PER_ELEMENT);
    return params.nodes[stage % params.nodes.length].element;
};

const applyElementControl = (
    enemy: Entity,
    element: MageFormationElement,
    center: Vector2,
): void => {
    if (element === 'THUNDER') {
        enemy.stunTimer = Math.max(enemy.stunTimer || 0, 4);
        enemy.stunType = 'ELECTRIC';
    } else if (element === 'FIRE') {
        enemy.burnTimer = Math.max(enemy.burnTimer || 0, 45);
        enemy.burnTickTimer = Math.min(enemy.burnTickTimer ?? 8, 8);
    } else if (element === 'ICE') {
        enemy.velocity.x *= 0.72;
        enemy.velocity.y *= 0.72;
        enemy.stunType = 'ICE';
    } else if (element === 'WATER') {
        const deltaX = center.x - enemy.pos.x;
        const deltaY = center.y - enemy.pos.y;
        const distance = Math.max(1, Math.hypot(deltaX, deltaY));
        enemy.velocity.x += deltaX / distance * 1.4;
        enemy.velocity.y += deltaY / distance * 1.4;
    } else {
        enemy.velocity.x *= 0.48;
        enemy.velocity.y *= 0.48;
        enemy.stunTimer = Math.max(enemy.stunTimer || 0, 2);
        enemy.stunType = 'VINE';
    }
};

export interface MageFormationCombatUpdate {
    expired: boolean;
    pulsed: boolean;
    hitCount: number;
}

export const updateMageElementFormationCombat = (
    field: Entity,
    nearbyEnemies: readonly Entity[],
    timeScale: number,
    dealDamage: (enemy: Entity, damage: number) => number,
): MageFormationCombatUpdate => {
    const params = getMageElementFormationParams(field);
    field.duration = Math.max(0, (field.duration || 0) - timeScale);
    if (!params || (field.duration || 0) <= 0) {
        return { expired: true, pulsed: false, hitCount: 0 };
    }

    // Hot-reloaded formations created before V8 do not have this field yet.
    // Normalise it here so their combat timeline cannot become NaN.
    const settleTicks = params.placementSettleTicks ?? 0;
    const wasSettling = settleTicks > 0;
    params.placementSettleTicks = Math.max(
        0,
        settleTicks - timeScale,
    );
    if (params.placementSettleTicks > 0) {
        return { expired: false, pulsed: false, hitCount: 0 };
    }

    if (wasSettling) {
        const newestNode = params.nodes[params.nodes.length - 1];
        const landingRadius = params.nodeRadius * (params.hasVoidGate ? 0.9 : 0.68);
        const landingRatio = params.hasVoidGate ? 0.52 : 0.28;
        let landingHits = 0;
        for (const enemy of nearbyEnemies) {
            if (enemy.deathTimer) continue;
            const distance = Math.hypot(
                enemy.pos.x - newestNode.position.x,
                enemy.pos.y - newestNode.position.y,
            );
            if (distance > landingRadius) continue;
            dealDamage(enemy, (field.damage || 1) * landingRatio);
            enemy.stunTimer = Math.max(enemy.stunTimer || 0, params.hasVoidGate ? 5 : 2);
            enemy.hitFlash = Math.max(enemy.hitFlash || 0, 3);
            landingHits += 1;
        }
        params.damageClockTicks = 0;
        return { expired: false, pulsed: true, hitCount: landingHits };
    }

    params.damageClockTicks += timeScale;
    if (params.damageClockTicks < MAGE_FORMATION_DAMAGE_INTERVAL_TICKS) {
        return { expired: false, pulsed: false, hitCount: 0 };
    }
    params.damageClockTicks %= MAGE_FORMATION_DAMAGE_INTERVAL_TICKS;
    params.pulseIndex += 1;

    const center = getMageFormationCentroid(params.nodes);
    const formationElement = getMageFormationActiveElement(params);
    let hitCount = 0;

    for (const enemy of nearbyEnemies) {
        if (enemy.deathTimer) continue;
        let localNodeCount = 0;
        for (const node of params.nodes) {
            const distance = Math.hypot(
                enemy.pos.x - node.position.x,
                enemy.pos.y - node.position.y,
            );
            if (distance <= params.nodeRadius) localNodeCount += 1;
        }

        const insideFormation = isPointInsideMageFormation(enemy.pos, params);
        if (!insideFormation && localNodeCount === 0) continue;
        const activeElement = formationElement;
        const style = MAGE_FORMATION_ELEMENT_STYLES[activeElement];
        const localRatio = localNodeCount > 0
            ? 0.13 + Math.min(2, localNodeCount - 1) * 0.025
            : 0;
        const enclosureRatio = insideFormation
            ? 0.11 + Math.max(0, params.nodes.length - 2) * 0.025
            : 0;
        const branchMultiplier = params.hasVoidGate && insideFormation ? 1.15 : 1;
        const damage = (field.damage || 1)
            * (localRatio + enclosureRatio)
            * style.damageMultiplier
            * branchMultiplier;
        dealDamage(enemy, damage);
        applyElementControl(enemy, activeElement, center);
        if (params.hasDimensionRift && insideFormation) {
            const deltaX = center.x - enemy.pos.x;
            const deltaY = center.y - enemy.pos.y;
            const distance = Math.max(1, Math.hypot(deltaX, deltaY));
            enemy.velocity.x += deltaX / distance * 0.9;
            enemy.velocity.y += deltaY / distance * 0.9;
        }
        if (params.essenceGrasp && insideFormation) {
            const deltaX = center.x - enemy.pos.x;
            const deltaY = center.y - enemy.pos.y;
            const distance = Math.max(1, Math.hypot(deltaX, deltaY));
            enemy.velocity.x += deltaX / distance * 0.75;
            enemy.velocity.y += deltaY / distance * 0.75;
        }
        enemy.hitFlash = Math.max(enemy.hitFlash || 0, 3);
        hitCount += 1;
    }

    return { expired: false, pulsed: true, hitCount };
};
