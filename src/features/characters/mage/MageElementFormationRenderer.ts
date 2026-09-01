import { AssetManager } from '@/services/AssetManager';
import type { Entity, Vector2 } from '@/types';
import {
    getMageElementFormationParams,
    getMageFormationActiveElement,
    getMageFormationPerimeter,
    MAGE_FORMATION_PULSES_PER_ELEMENT,
    type MageElementFormationParams,
    type MageFormationElement,
    type MageFormationNode,
} from './MageElementFormation';
import {
    getMageVfxDefinition,
    getMageVfxDefinitionForSource,
    type MageVfxAssetDefinition,
} from './MageVfxManifest';
import { drawMageVfxFrame } from './MageVfxPhasePlayer';
import { prefersReducedMageVfxMotion } from './MageVfxAccessibility';

const NODE_KIT = getMageVfxDefinition('VFX_XUANSHI_S3_ELEMENT_NODES');
const CONDUIT_KIT = getMageVfxDefinition('VFX_XUANSHI_S3_FORMATION_CONDUIT');
const NODE_DECREE_MS = 110;
const NODE_FALL_MS = 170;
const NODE_CONTACT_MS = NODE_DECREE_MS + NODE_FALL_MS;
const NODE_SETTLE_MS = 110;

const ELEMENT_COLUMN: Readonly<Record<MageFormationElement, number>> = {
    THUNDER: 0,
    FIRE: 1,
    ICE: 2,
    WATER: 3,
    VINE: 4,
};

interface LoadedFormationAsset {
    image: HTMLCanvasElement | HTMLImageElement;
    definition: MageVfxAssetDefinition;
}

const clampUnit = (value: number): number => Math.max(0, Math.min(1, value));
const easeOutCubic = (value: number): number => 1 - Math.pow(1 - clampUnit(value), 3);
const easeInCubic = (value: number): number => Math.pow(clampUnit(value), 3);

const getLoadedAsset = (
    definition: MageVfxAssetDefinition,
): LoadedFormationAsset | null => {
    const image = AssetManager.get(definition.assetId);
    if (!image) return null;
    return {
        image,
        definition: getMageVfxDefinitionForSource(
            definition.assetId,
            AssetManager.getResolvedSource(definition.assetId),
        ),
    };
};

const drawConduitPiece = (
    ctx: CanvasRenderingContext2D,
    conduitAsset: LoadedFormationAsset,
    position: Vector2,
    angle: number,
    frame: number,
    width: number,
    opacity: number,
): void => {
    if (opacity <= 0.01) return;
    ctx.save();
    ctx.translate(Math.round(position.x), Math.round(position.y));
    ctx.rotate(angle);
    ctx.globalCompositeOperation = conduitAsset.definition.blend;
    ctx.globalAlpha = opacity;
    drawMageVfxFrame(
        ctx,
        conduitAsset.image,
        conduitAsset.definition,
        frame,
        width,
        10,
    );
    ctx.restore();
};

const drawConduitChain = (
    ctx: CanvasRenderingContext2D,
    conduitAsset: LoadedFormationAsset,
    startNode: MageFormationNode,
    endNode: MageFormationNode,
    start: Vector2,
    end: Vector2,
    nowMs: number,
    time: number,
    opacity: number,
    reducedMotion: boolean,
): void => {
    const newerIsStart = startNode.placedAtMs >= endNode.placedAtMs;
    const origin = newerIsStart ? start : end;
    const destination = newerIsStart ? end : start;
    const deltaX = destination.x - origin.x;
    const deltaY = destination.y - origin.y;
    const distance = Math.max(1, Math.hypot(deltaX, deltaY));
    const angle = Math.atan2(deltaY, deltaX);
    const connectionAge = Math.max(
        0,
        nowMs - Math.max(startNode.placedAtMs, endNode.placedAtMs) - NODE_CONTACT_MS,
    );
    const pulseProgress = clampUnit(connectionAge / 430);
    const reveal = reducedMotion
        ? 1
        : easeOutCubic(clampUnit(connectionAge / 260));
    if (reveal <= 0.01) return;
    const active = connectionAge < 430;
    const frame = active
        ? 4 + Math.min(3, Math.floor(pulseProgress * 4))
        : Math.floor(time / 14) % 4;
    // One authored ink contract spans one gameplay edge. Growing the whole
    // stroke from the newly placed decree removes the zipper of repeated
    // 50px scraps that previously made the formation look like a wire fence.
    drawConduitPiece(
        ctx,
        conduitAsset,
        {
            x: origin.x + deltaX * reveal * 0.5,
            y: origin.y + deltaY * reveal * 0.5,
        },
        angle,
        frame,
        Math.max(36, distance * reveal),
        opacity * (active ? 0.82 : 0.56) * reveal,
    );
};

/** Gameplay geometry remains authoritative, but its visible edge is assembled
 * from generated ground-register grooves. No vector line is shown to the player. */
const drawFormationConduits = (
    ctx: CanvasRenderingContext2D,
    conduitAsset: LoadedFormationAsset,
    params: MageElementFormationParams,
    nowMs: number,
    time: number,
    opacity: number,
    reducedMotion: boolean,
): void => {
    const { nodes } = params;
    if (nodes.length === 0) return;

    // A lone decree is a placement point, not a completed area. Its authored
    // grounded socket supplies enough contact information without inventing a
    // decorative halo around it.
    if (nodes.length === 1) return;

    if (nodes.length === 2) {
        const start = nodes[0];
        const end = nodes[1];
        drawConduitChain(
            ctx,
            conduitAsset,
            start,
            end,
            start.position,
            end.position,
            nowMs,
            time,
            opacity,
            reducedMotion,
        );
        return;
    }

    const perimeter = getMageFormationPerimeter(nodes);
    for (let index = 0; index < perimeter.length; index += 1) {
        const start = perimeter[index];
        const end = perimeter[(index + 1) % perimeter.length];
        drawConduitChain(
            ctx,
            conduitAsset,
            start,
            end,
            start.position,
            end.position,
            nowMs,
            time,
            opacity,
            reducedMotion,
        );
    }
};

const drawFormationNode = (
    ctx: CanvasRenderingContext2D,
    nodeAsset: LoadedFormationAsset,
    node: MageFormationNode,
    activeElement: MageFormationElement,
    nowMs: number,
    opacity: number,
    reducedMotion: boolean,
): void => {
    const elementColumn = ELEMENT_COLUMN[node.element];
    const active = node.element === activeElement;
    const placementAge = Math.max(0, nowMs - node.placedAtMs);
    const supportsDecreeTimeline = nodeAsset.definition.grid.rows >= 4;
    if (!supportsDecreeTimeline) {
        const frame = elementColumn + (active ? 5 : 0);
        const fall = reducedMotion ? 1 : easeOutCubic(clampUnit(placementAge / 220));
        const contact = reducedMotion
            ? 0
            : Math.sin(clampUnit((placementAge - 150) / 170) * Math.PI);
        ctx.save();
        ctx.translate(
            Math.round(node.position.x),
            Math.round(node.position.y - (reducedMotion ? 0 : (1 - fall) * 38)),
        );
        ctx.scale(0.9 + fall * 0.1 + contact * 0.07, 0.9 + fall * 0.1 - contact * 0.055);
        ctx.globalCompositeOperation = nodeAsset.definition.blend;
        ctx.globalAlpha = opacity * (0.32 + fall * 0.68) * (active ? 1 : 0.84);
        drawMageVfxFrame(
            ctx,
            nodeAsset.image,
            nodeAsset.definition,
            frame,
            nodeAsset.definition.worldBounds.width,
            nodeAsset.definition.worldBounds.height,
        );
        ctx.restore();
        return;
    }

    let frame = elementColumn;
    let lift = 58;
    let scaleX = 0.96;
    let scaleY = 0.96;
    let phaseOpacity = 1;

    if (reducedMotion) {
        // The active decree uses the authored fourth-row elemental response.
        // The enclosed area itself stays clear: the player's placement polygon
        // and the lit command post are the formation, not a second pasted floor.
        frame = elementColumn + (active ? 15 : 10);
        lift = 0;
    } else if (placementAge < NODE_DECREE_MS) {
        const decree = easeOutCubic(placementAge / NODE_DECREE_MS);
        lift = 58 - decree * 8;
        scaleX = 0.92 + decree * 0.08;
        scaleY = scaleX;
        phaseOpacity = decree;
    } else if (placementAge < NODE_CONTACT_MS) {
        const fall = easeInCubic((placementAge - NODE_DECREE_MS) / NODE_FALL_MS);
        frame = elementColumn + 5;
        lift = (1 - fall) * 52;
        scaleX = 0.96;
        scaleY = 1.04;
    } else {
        const settle = clampUnit((placementAge - NODE_CONTACT_MS) / NODE_SETTLE_MS);
        const contact = Math.sin(settle * Math.PI) * (1 - settle);
        // The wood-and-bronze decree is rigid. Contact gets a two-pixel sink,
        // not the rubbery squash used by the former paper-strip node.
        frame = elementColumn + 10;
        lift = -Math.round(contact * 2);
        scaleX = 1 + contact * 0.022;
        scaleY = 1 - contact * 0.016;
    }

    ctx.save();
    ctx.translate(
        Math.round(node.position.x),
        Math.round(node.position.y - lift),
    );
    ctx.scale(scaleX, scaleY);
    ctx.globalCompositeOperation = nodeAsset.definition.blend;
    ctx.globalAlpha = opacity * phaseOpacity * (active ? 1 : 0.9);
    drawMageVfxFrame(
        ctx,
        nodeAsset.image,
        nodeAsset.definition,
        frame,
        nodeAsset.definition.worldBounds.width,
        nodeAsset.definition.worldBounds.height,
    );
    ctx.restore();
};

export const renderMageElementFormation = (
    ctx: CanvasRenderingContext2D,
    field: Entity,
    time: number,
): void => {
    const params = getMageElementFormationParams(field);
    const nodeAsset = getLoadedAsset(NODE_KIT);
    const conduitAsset = getLoadedAsset(CONDUIT_KIT);
    if (!params || params.nodes.length === 0 || !nodeAsset) return;

    const reducedMotion = prefersReducedMageVfxMotion();
    const nowMs = Date.now();
    const remaining = clampUnit((field.duration || 0) / Math.max(1, field.maxDuration || 1));
    const closing = clampUnit(remaining / 0.08);
    const opening = easeOutCubic(clampUnit((nowMs - params.formedAtMs) / 180));
    const opacity = closing * opening;
    const activeElement = getMageFormationActiveElement(params);
    const pulseStage = ((params.pulseIndex % MAGE_FORMATION_PULSES_PER_ELEMENT)
        + params.damageClockTicks / 12) / MAGE_FORMATION_PULSES_PER_ELEMENT;
    const activeEnvelope = 0.74 + Math.sin(pulseStage * Math.PI) * 0.26;
    if (conduitAsset) {
        drawFormationConduits(
            ctx,
            conduitAsset,
            params,
            nowMs,
            time,
            opacity * activeEnvelope,
            reducedMotion,
        );
    }

    const depthSortedNodes = [...params.nodes].sort(
        (left, right) => left.position.y - right.position.y,
    );
    for (const node of depthSortedNodes) {
        drawFormationNode(
            ctx,
            nodeAsset,
            node,
            activeElement,
            nowMs,
            opacity,
            reducedMotion,
        );
    }
};
