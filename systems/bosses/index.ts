/**
 * Boss Compatibility Layer - 兼容层
 * 
 * 为平滑过渡提供从旧路径导入的支持
 * 此文件允许现有代码继续使用旧路径导入
 */

// Re-export from new location
export {
    drawDevilBoy,
    drawTridentProjectile,
    drawShriekWave
} from '../../entities/bosses/devil-boy/render';

export {
    updateDevilBoy
} from '../../entities/bosses/devil-boy/logic';

export {
    drawRottingShogun,
    drawShogunSlash,
    drawGhostSpirit
} from '../../entities/bosses/rotting-shogun/render';

export {
    updateRottingShogun
} from '../../entities/bosses/rotting-shogun/logic';
