/**
 * Gunner Skill Rendering
 * 枪手技能渲染效果
 */

// 从原 renderSystem 重导出枪手相关技能
export {
    drawDetailedBullet,
    drawElectroLasso,
    drawMagneticField,
    drawTNTBarrel,
    drawHighNoonTarget,
    drawHighNoonImpact,
    drawMuzzleFlash,
    drawElectroBlast,
    drawTeslaDetonation,
} from '../../renderSystem';

/**
 * 枪手技能渲染函数说明：
 * 
 * - drawDetailedBullet: 详细子弹渲染
 * - drawElectroLasso: 电磁套索
 * - drawMagneticField: 磁场效果
 * - drawTNTBarrel: TNT炸药桶
 * - drawHighNoonTarget/Impact: 午时已到
 * - drawMuzzleFlash: 枪口火焰
 * - drawElectroBlast/TeslaDetonation: 特斯拉效果
 */
