import { TileType } from '@/types';
import { MapValidationReport } from '../types';
import {
    STARFALL_ANCHORS,
    STARFALL_BOSS_GATE_TILES,
} from './config';

type Point = { x: number; y: number };

const isWalkable = (tile: TileType | undefined): boolean =>
    tile !== undefined && tile !== TileType.MOUNTAIN && tile !== TileType.WATER;

const floodFill = (
    map: TileType[][],
    start: Point,
    additionallyWalkable: Set<string> = new Set(),
): Set<string> => {
    const visited = new Set<string>();
    const queue: Point[] = [start];
    let head = 0;

    while (head < queue.length) {
        const current = queue[head++];
        const key = `${current.x},${current.y}`;
        if (visited.has(key)) continue;
        if (!additionallyWalkable.has(key) && !isWalkable(map[current.y]?.[current.x])) continue;

        visited.add(key);
        queue.push(
            { x: current.x + 1, y: current.y },
            { x: current.x - 1, y: current.y },
            { x: current.x, y: current.y + 1 },
            { x: current.x, y: current.y - 1 },
        );
    }

    return visited;
};

const hasPoint = (visited: Set<string>, point: Point): boolean =>
    visited.has(`${point.x},${point.y}`);

export const validateStarfallValley = (map: TileType[][]): MapValidationReport => {
    const sealedReachable = floodFill(map, STARFALL_ANCHORS.spawn);
    const openGateTiles = new Set(STARFALL_BOSS_GATE_TILES.map(tile => `${tile.x},${tile.y}`));
    const openedReachable = floodFill(map, STARFALL_ANCHORS.spawn, openGateTiles);

    const spawnCanReachHub = hasPoint(sealedReachable, STARFALL_ANCHORS.hub);
    const reachableLeylineCount = [
        STARFALL_ANCHORS.pineLeyline,
        STARFALL_ANCHORS.waterLeyline,
        STARFALL_ANCHORS.steleLeyline,
    ].filter(point => hasPoint(sealedReachable, point)).length;
    const bossSealedBeforeObjectives = !hasPoint(sealedReachable, STARFALL_ANCHORS.boss);
    const bossReachableAfterGateOpens = hasPoint(openedReachable, STARFALL_ANCHORS.boss);
    const messages: string[] = [];

    if (!spawnCanReachHub) messages.push('出生点无法抵达归云营地。');
    if (reachableLeylineCount < 3) messages.push(`仅有 ${reachableLeylineCount}/3 个阵眼可从出生区抵达。`);
    if (!bossSealedBeforeObjectives) messages.push('Boss 区在完成阵眼前可被绕入。');
    if (!bossReachableAfterGateOpens) messages.push('解除封门后仍无法抵达 Boss 区。');

    return {
        passed:
            spawnCanReachHub &&
            reachableLeylineCount === 3 &&
            bossSealedBeforeObjectives &&
            bossReachableAfterGateOpens,
        spawnCanReachHub,
        reachableLeylineCount,
        bossSealedBeforeObjectives,
        bossReachableAfterGateOpens,
        messages,
    };
};
