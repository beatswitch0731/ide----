/**
 * Render System - Modular Index
 * 渲染系统模块化导出
 * 
 * 采用渐进式迁移：新模块导出 + renderSystem 全量重导出
 */

// ==================== 新模块化渲染系统 ====================

// Helpers - 通用辅助函数
export {
    r,
    isoArc,
    isoStroke,
    isoFill,
    drawIsoEllipse,
    lerpColor,
    clamp,
    seededRandom
} from './helpers';

// Environment - 环境渲染
export {
    drawEastSea,
    drawAtmosphericLight,
    drawBackgroundImage
} from './environment';

// Effects - 屏幕特效
export {
    drawInkDomain,
    drawScreenShatter,
    drawDeathLine,
    drawVoidPresence,
    drawVoidDash
} from './effects';

// ==================== 向后兼容 - 全量重导出 ====================
// 只导出 renderSystem 中已 export 的函数

export {
    // Story Background
    loadStoryBackground,
    getStoryBackground,

    // Tiles & Environment (exported)
    drawTileDetail,
    drawMountain,
    drawCliff,
    drawDetailedTree,

    // Props (exported)
    drawBossAltar,
    drawLevelAltar,
    drawShrine,

    // Characters (exported)
    drawPixelSprite,
    drawHanLiSprite,

    // Skills - Gunner (exported)
    drawDetailedBullet,
    drawElectroLasso,
    drawMagneticField,
    drawTNTBarrel,
    drawHighNoonTarget,
    drawHighNoonImpact,
    drawMuzzleFlash,
    drawElectroBlast,
    drawTeslaDetonation,

    // Skills - Samurai (exported)
    drawSlash,
    drawInkSlash,
    drawVoidSlash,
    drawElementalSword,
    drawWindDragon,
    drawInkCyclone,

    // Skills - Mage (exported)
    drawGravityVortex,

    // Skills - Shared (exported)
    drawTornado,
    drawLeaf,
    drawDebris,
    drawImpactBurst,
    drawBioMissile,
    drawVenomBomb,

    // Weather (exported)
    drawBlizzard,
    drawAurora,
    drawDragon,
    drawBloodRitual,
} from '../renderSystem';
