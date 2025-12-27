/**
 * Gunner Renderer - 枪手渲染模块
 * 
 * 职责: 渲染枪手角色的各种状态（待机、射击）
 * 
 * 架构: Feature-Slice Design
 * 从 renderSystem.ts 迁移，保持向后兼容
 */

import { Entity } from '../../../types';
import { SPRITE_PALETTES } from '../../../constants';

// ============================================================
// 辅助函数
// ============================================================

const r = (ctx: CanvasRenderingContext2D, c: string, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
};

// ============================================================
// 主渲染函数
// ============================================================

/**
 * 绘制枪手精灵
 * 包含基础身体、双枪、帽子和浮游炮
 */
export const drawGunnerSprite = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    // [V3.4 Scale Adjustment] Gunner scale reduced by 0.2x (1.4 -> 1.2)
    const GUNNER_SCALE = 1.2;
    ctx.save();

    // [NEW] Parry Animation: Tactical Squash
    if (entity.parryTimer && entity.parryTimer > 0) {
        // Squash down (Prep for backflip)
        ctx.scale(GUNNER_SCALE, GUNNER_SCALE * 0.6);
        ctx.translate(0, 10);
        // Flash Red (Warning)
        if (Math.floor(time) % 4 < 2) {
            ctx.shadowColor = '#ef4444';
            ctx.shadowBlur = 20;
        }
    } else {
        ctx.scale(GUNNER_SCALE, GUNNER_SCALE);
    }

    ctx.translate(0, -10);

    const p = SPRITE_PALETTES.GUNNER;
    const breathe = Math.sin(time * 0.1) * 1;
    const coatSway = Math.sin(time * 0.2) * 3;

    // Coat base
    ctx.fillStyle = p.COAT_DARK;
    ctx.beginPath();
    ctx.moveTo(-14, -25);
    ctx.lineTo(14, -25);
    ctx.lineTo(18 + coatSway, -5);
    ctx.lineTo(-18 + coatSway, -5);
    ctx.fill();

    // Arms and guns
    const armY = -38 + breathe;
    let recoil = (entity.attackAnim && entity.attackAnim > 0) ? -6 : 0;

    ctx.save();
    r(ctx, p.COAT_DARK, 4, armY + 2, 12, 5);
    r(ctx, p.SKIN, 16, armY + 2, 4, 4);
    r(ctx, p.GUN_HANDLE, 16 + recoil, armY + 3, 4, 5);
    r(ctx, p.GUN_METAL, 18 + recoil, armY + 1, 14, 4);
    r(ctx, '#000', 32 + recoil, armY + 1, 1, 4);
    ctx.restore();

    // Legs and boots
    r(ctx, p.BOOTS, -11, -6, 8, 6);
    r(ctx, p.BOOTS, 3, -6, 8, 6);
    r(ctx, p.PANTS, -10, -24, 7, 18);
    r(ctx, p.PANTS, 3, -24, 7, 18);

    // Torso
    r(ctx, p.SHIRT, -9, -44 + breathe, 18, 22);
    r(ctx, p.BELT, -10, -26 + breathe, 20, 4);
    r(ctx, '#9ca3af', -3, -26 + breathe, 6, 4);

    // Coat sides
    r(ctx, p.COAT_BASE, -12, -44 + breathe, 4, 20);
    r(ctx, p.COAT_BASE, 8, -44 + breathe, 4, 20);

    // Badge
    ctx.fillStyle = p.BADGE;
    ctx.beginPath();
    ctx.arc(-4, -36 + breathe, 3, 0, Math.PI * 2);
    ctx.fill();

    // Scarf
    ctx.fillStyle = p.SCARF;
    ctx.beginPath();
    ctx.moveTo(-8, -42 + breathe);
    ctx.lineTo(8, -42 + breathe);
    ctx.lineTo(0, -34 + breathe);
    ctx.fill();

    // Right arm and gun
    r(ctx, p.COAT_BASE, 6, -32 + breathe, 12, 6);
    r(ctx, p.SKIN, 18, -32 + breathe, 4, 4);
    r(ctx, p.GUN_HANDLE, 18 + recoil, -32 + breathe + 2, 4, 5);
    r(ctx, p.GUN_METAL, 20 + recoil, -32 + breathe, 14, 4);

    // Head
    const headY = -54 + breathe;
    r(ctx, p.SKIN, -4, -44 + breathe, 8, 4);
    r(ctx, p.SKIN, -8, headY, 16, 12);
    r(ctx, p.HAIR, -9, headY, 2, 8);
    r(ctx, p.HAIR, 7, headY, 2, 8);

    // Face
    ctx.fillStyle = '#000';
    ctx.fillRect(-4, headY + 4, 2, 2);
    ctx.fillRect(2, headY + 4, 2, 2);
    ctx.fillRect(-2, headY + 8, 4, 1);

    // Hat
    const hatY = headY - 4;
    ctx.fillStyle = p.HAT_BASE;
    ctx.beginPath();
    ctx.ellipse(0, hatY + 2, 22, 5, 0, Math.PI, 0);
    ctx.fill();
    r(ctx, p.HAT_DARK, -10, hatY - 10, 20, 10);
    r(ctx, p.HAT_BASE, -10, hatY - 10, 20, 4);

    // Funnels (floating drones)
    const funnelCount = entity.modifiers?.funnelCount || 0;
    if (funnelCount > 0) {
        const orbitR = 45;
        const t = time * 0.05;
        for (let i = 0; i < funnelCount; i++) {
            const fAngle = t + (i / funnelCount) * Math.PI * 2;
            const fx = Math.cos(fAngle) * orbitR;
            const fy = Math.sin(fAngle) * orbitR;

            ctx.save();
            ctx.translate(fx, fy);

            // Shadow
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            ctx.beginPath();
            ctx.ellipse(0, 15, 6, 3, 0, 0, Math.PI * 2);
            ctx.fill();

            // Hover animation
            const hover = Math.sin(t * 4 + i) * 2;
            ctx.translate(0, hover);

            // Body
            ctx.fillStyle = '#1e3a8a';
            ctx.beginPath();
            ctx.moveTo(-6, -6);
            ctx.lineTo(6, -6);
            ctx.lineTo(4, 6);
            ctx.lineTo(-4, 6);
            ctx.fill();

            // Core
            ctx.fillStyle = i % 2 === 0 ? '#3b82f6' : '#a855f7';
            ctx.fillRect(-4, -4, 8, 8);

            // Glow
            ctx.fillStyle = '#60a5fa';
            ctx.shadowBlur = 4;
            ctx.shadowColor = '#60a5fa';
            ctx.fillRect(-2, -2, 4, 4);
            ctx.shadowBlur = 0;

            // Wings
            ctx.fillStyle = '#93c5fd';
            ctx.fillRect(-8, -2, 2, 4);
            ctx.fillRect(6, -2, 2, 4);

            ctx.restore();
        }
    }

    ctx.restore();
};
