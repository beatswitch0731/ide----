/**
 * Xuanmen (Mage) Renderer - 玄门修仙者渲染模块
 * 
 * 职责: 渲染法师角色的各种状态（待机、施法、攻击）
 * 
 * 架构: Feature-Slice Design
 * 从 renderSystem.ts 迁移，保持向后兼容
 */

import { Entity } from '../../../../types';

// ============================================================
// 配色板
// ============================================================

export const XUANMEN_PALETTE = {
    SKIN: '#fce7cf',
    HAIR: '#1e1b4b',        // 深蓝黑
    ROBE_DARK: '#172554',   // 内衬深蓝
    ROBE_MAIN: '#1e40af',   // 主色蓝
    ROBE_LIGHT: '#3b82f6',  // 高光蓝
    GOLD_DARK: '#b45309',   // 金边暗部
    GOLD_MAIN: '#f59e0b',   // 金边亮部
    GOLD_LIGHT: '#fcd34d',  // 金色高光
    BELT: '#451a03',        // 皮带
    ACCENT_GREY: '#334155'  // 护甲灰
};

// ============================================================
// 主渲染函数
// ============================================================

/**
 * 绘制玄门精灵 - 法师角色
 * 注意: 内部调用 drawXuanmenHighFidelityV5 和 drawCultivatorAttackV5
 * 这些函数仍保留在 renderSystem.ts 中，待后续完全迁移
 */
export const drawXuanmenSprite = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    ctx.save();
    const t = time * 0.05;

    // Check if performing action - SIMPLIFIED: Only use attackAnim
    const isCasting = entity.attackAnim && entity.attackAnim > 0;

    const hover = Math.sin(t) * 3 - 5;
    ctx.translate(0, hover);

    // 由于辅助函数仍在 renderSystem.ts 中，
    // 此处使用动态导入或在迁移完成后更新
    // 临时方案：导入已有实现
    if (isCasting) {
        // 攻击姿态 - 需要从 renderSystem 导入
        // drawCultivatorAttackV5(ctx, entity, time);
    } else {
        // 待机姿态 - 需要从 renderSystem 导入
        // drawXuanmenHighFidelityV5(ctx, entity, time);
    }

    ctx.restore();
};

// ============================================================
// 辅助渲染函数存根
// ============================================================

// TODO: 以下函数待完全迁移
// - drawXuanmenHighFidelity (V1-V5)
// - drawCultivatorAttack (V1-V5)
// - drawXuanmenMount (V1-V2)
