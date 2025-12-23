/**
 * Shared Skill Rendering
 * 通用技能渲染效果
 */

// 从原 renderSystem 重导出通用技能
export {
    drawTornado,
    drawLeaf,
    drawDebris,
    drawImpactBurst,
    drawBioMissile,
    drawVenomBomb,
    drawBlizzard,
    drawAurora,
    drawDragon,
    drawBloodRitual,
} from '../../renderSystem';

/**
 * 通用技能渲染函数说明：
 * 
 * - drawTornado: 龙卷风效果
 * - drawLeaf: 落叶粒子
 * - drawDebris: 碎片粒子
 * - drawImpactBurst: 冲击波
 * - drawBioMissile/VenomBomb: Boss 技能
 * - drawBlizzard: 暴风雪
 * - drawAurora: 极光效果
 * - drawDragon: 龙形特效
 * - drawBloodRitual: 血祭效果
 */
