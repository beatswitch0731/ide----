import { DecorationType, Entity, TileType } from '@/types';
import { STARFALL_BOSS_GATE_TILES, STARFALL_REQUIRED_LEYLINES } from './config';

const NODE_PREFIX = 'starfall_node_';
const BOSS_PREFIX = 'starfall_boss_';

export interface LeylineActivationResult {
    activated: boolean;
    activeCount: number;
    requiredCount: number;
    bossGateOpened: boolean;
}

export const isStarfallLeylineNode = (entity: Entity): boolean =>
    entity.subtype === DecorationType.SPIRIT_CONSOLE && entity.id.startsWith(NODE_PREFIX);

export const getActiveStarfallLeylineCount = (props: Entity[]): number =>
    props.filter(prop => isStarfallLeylineNode(prop) && prop.swordArrayActive).length;

export const isStarfallBossGateOpen = (props: Entity[]): boolean =>
    getActiveStarfallLeylineCount(props) >= STARFALL_REQUIRED_LEYLINES;

export const activateStarfallLeyline = (
    props: Entity[],
    node: Entity,
    map: TileType[][],
): LeylineActivationResult => {
    if (!isStarfallLeylineNode(node)) {
        return {
            activated: false,
            activeCount: getActiveStarfallLeylineCount(props),
            requiredCount: STARFALL_REQUIRED_LEYLINES,
            bossGateOpened: isStarfallBossGateOpen(props),
        };
    }

    const activated = !node.swordArrayActive;
    node.swordArrayActive = true;
    node.customState = 'AWAKENED';
    node.shrineUsed = true;

    const activeCount = getActiveStarfallLeylineCount(props);
    const bossGateOpened = activeCount >= STARFALL_REQUIRED_LEYLINES;

    if (bossGateOpened) {
        STARFALL_BOSS_GATE_TILES.forEach(({ x, y }) => {
            if (map[y]?.[x] !== undefined) map[y][x] = TileType.DIRT_PATH;
        });

        props
            .filter(prop => prop.id.startsWith(BOSS_PREFIX))
            .forEach(prop => {
                prop.locked = false;
                prop.customState = 'UNSEALED';
            });
    }

    return {
        activated,
        activeCount,
        requiredCount: STARFALL_REQUIRED_LEYLINES,
        bossGateOpened,
    };
};
