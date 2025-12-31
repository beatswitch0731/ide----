/**
 * Boss Compatibility Layer - 兼容层
 * 
 * 为平滑过渡提供从旧路径导入的支持
 * @deprecated 请使用 '../../src/features/bosses/' 导入
 */

// Re-export from new location
export {
    drawDevilBoy,
    drawTridentProjectile,
    drawShriekWave
} from '../../src/features/bosses/devil-boy/render';

export {
    updateDevilBoy
} from '../../src/features/bosses/devil-boy/logic';

export {
    drawRottingShogun,
    drawShogunSlash,
    drawGhostSpirit
} from '../../src/features/bosses/rotting-shogun/render';

export {
    updateRottingShogun
} from '../../src/features/bosses/rotting-shogun/logic';
