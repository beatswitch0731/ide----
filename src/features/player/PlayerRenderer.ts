/**
 * Player Renderer - 玩家渲染模块
 * 
 * 职责: 渲染玩家角色（武士、枪手、法师）
 * 
 * 架构: Feature-Slice Design
 * 从 renderSystem.ts 迁移，保持向后兼容
 */

import { IRenderContext } from '../../core';
import { CharacterClass, Entity } from '@/types';

// ============================================================
// 类型定义
// ============================================================

export interface IPlayerEntity {
    id: string;
    type: 'player';
    pos: { x: number; y: number };
    velocity: { x: number; y: number };
    facing: number;
    hp: number;
    maxHp: number;
    attackAnim?: number;
    maxAttackAnim?: number;
    dashTimer?: number;
    isIaidoCharged?: boolean;
    chargeTimer?: number;
    modifiers?: any;
}

// ============================================================
// 武士（寒离）渲染器
// ============================================================

/**
 * 绘制寒离精灵 - 武士角色（骑云）
 * @deprecated 使用 renderHanLi 代替
 */
export const drawHanLiSprite = (ctx: CanvasRenderingContext2D, entity: Entity, palette: any, time: number) => {
    // [V3.3 Scale Adjustment] Match Xuanmen Height (~85px)
    ctx.save();
    ctx.scale(1.4, 1.4);
    ctx.translate(0, -12);

    const t = time * 0.05;
    const isAttacking = entity.attackAnim && entity.attackAnim > 0;
    const isParrying = entity.parryTimer && entity.parryTimer > 0;
    const hover = Math.sin(t) * 2 - 6;
    ctx.translate(0, hover);

    // [NEW] PARRY STANCE: Iaido Prep (Batou)
    if (isParrying) {
        // 1. Lean Forward (Aggressive Stance)
        ctx.rotate(0.5 * entity.facing);
        ctx.translate(0, 10); // Lower center of gravity

        // 2. Ink Trail Effect (Procedural Bezier)
        ctx.save();
        ctx.strokeStyle = 'rgba(30, 41, 59, 0.8)'; // Ink Black
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        // Dynamic curve that follows the "unsheathed" path
        ctx.moveTo(-20 * entity.facing, 0);
        ctx.quadraticCurveTo(0, -20, 30 * entity.facing, 10);
        ctx.stroke();

        // Ink splatter
        ctx.fillStyle = '#1e293b';
        if (Math.floor(time) % 2 === 0) {
            ctx.beginPath();
            ctx.arc(35 * entity.facing, 12, 3, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();

        // 3. Glow
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = 15;
    }
    const robeSway = Math.sin(t * 1.5) * 1.5;
    const hairSway = Math.sin(t * 2.0 + 1) * 2;
    const headRadius = 9;
    const neckHeight = 3;
    const torsoHeight = 24;
    const legHeight = 10;
    const footY = 16;
    const torsoTop = footY - legHeight - torsoHeight;
    const headCenterY = torsoTop - neckHeight - headRadius + 1;

    // --- CLOUD RENDER START ---
    // [V5] Ink Rider Replacement: Hide cloud if surfing
    const isInkRiderActive = (entity as any).swordsmanState?.skill1?.active;

    if (!isInkRiderActive) {
        ctx.save();
        ctx.translate(0, footY + 8);

        const vx = entity.velocity.x;
        const vy = entity.velocity.y;
        const speed = Math.hypot(vx, vy);

        if (speed > 0.5) {
            const trailLen = Math.min(speed, 8.0);
            const dirX = vx / speed;
            const dirY = vy / speed;

            for (let i = 1; i <= 3; i++) {
                const wobble = Math.sin(t * 10 + i * 2) * 2;
                const tx = -dirX * (i * 6 + trailLen) + (-dirY * wobble);
                const ty = -dirY * (i * 6 + trailLen) + (dirX * wobble);

                const trailSize = (1.0 - i * 0.25) * 0.8;
                const trailAlpha = (0.6 - i * 0.15) * Math.min(1.0, speed / 2);

                ctx.save();
                ctx.translate(tx, ty);
                ctx.scale(trailSize, trailSize);
                ctx.fillStyle = `rgba(255, 255, 255, ${trailAlpha})`;
                ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
                if (i === 1) {
                    ctx.strokeStyle = `rgba(255, 255, 255, ${trailAlpha * 0.5})`;
                    ctx.lineWidth = 2;
                    ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(-15, 0); ctx.stroke();
                }
                ctx.restore();
            }
        }

        const cloudAlpha = 0.8 + Math.sin(t * 3) * 0.15;
        const cloudPulse = 0.9 + Math.sin(t * 2) * 0.05;

        ctx.scale(cloudPulse, cloudPulse);

        ctx.fillStyle = `rgba(255, 255, 255, ${cloudAlpha})`;
        ctx.beginPath(); ctx.ellipse(0, 4, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(-12, 2, 7, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(12, 2, 7, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(0, -3, 8, 0, Math.PI * 2); ctx.fill();

        ctx.restore();
    }
    // --- CLOUD RENDER END ---

    // Scabbard and body rendering
    ctx.save();
    ctx.translate(0, torsoTop + 10);
    // [NEW] Parry Animation: Horizontal Sheath (Batou)
    const sheathAngle = isParrying ? -Math.PI / 1.8 : -Math.PI / 6;
    ctx.rotate(sheathAngle);

    const scabbardLen = 38;
    ctx.fillStyle = '#334155';
    ctx.fillRect(-3, -scabbardLen / 2, 6, scabbardLen);
    ctx.fillStyle = palette.ACCENT;
    ctx.fillRect(-3, scabbardLen / 2 - 4, 6, 4);

    if (!isAttacking) {
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(-2, -scabbardLen / 2 - 12, 4, 12);
        ctx.fillStyle = palette.ACCENT;
        ctx.fillRect(-5, -scabbardLen / 2, 10, 3);
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, -scabbardLen / 2 - 12);
        // Wiggle tassel
        ctx.quadraticCurveTo(5 + hairSway, -scabbardLen / 2 - 5, 2 + hairSway, -scabbardLen / 2);
        ctx.stroke();
    }
    ctx.restore();

    // Hair
    ctx.fillStyle = palette.HAIR; ctx.beginPath(); ctx.moveTo(-9, headCenterY); ctx.quadraticCurveTo(-14 + hairSway, torsoTop + 10, -10 + hairSway, torsoTop + 30); ctx.lineTo(10 + hairSway, torsoTop + 30); ctx.quadraticCurveTo(14 + hairSway, torsoTop + 10, 9, headCenterY); ctx.fill();

    // Neck
    ctx.fillStyle = palette.SKIN; ctx.fillRect(-3, torsoTop - neckHeight, 6, neckHeight + 2);

    // Boots
    const bootHeight = 12; const bootWidth = 7; const bootTop = footY - bootHeight; ctx.fillStyle = '#0a0a0a'; ctx.fillRect(-9, bootTop, bootWidth, bootHeight); ctx.fillRect(-11, footY - 4, bootWidth + 2, 6); ctx.fillStyle = '#262626'; ctx.fillRect(-11, footY - 4, 2, 6); ctx.fillStyle = '#0a0a0a'; ctx.fillRect(2, bootTop, bootWidth, bootHeight); ctx.fillRect(2, footY - 4, bootWidth + 2, 6); ctx.fillStyle = '#262626'; ctx.fillRect(9, footY - 4, 2, 6);

    // Inner robe
    ctx.fillStyle = palette.ROBE_INNER; ctx.beginPath(); ctx.moveTo(-5, torsoTop); ctx.lineTo(5, torsoTop); ctx.lineTo(0, torsoTop + 10); ctx.fill();

    // Outer robe
    ctx.fillStyle = palette.ROBE_BASE; ctx.beginPath(); ctx.moveTo(-9, torsoTop); ctx.lineTo(-4, torsoTop); ctx.lineTo(-4, torsoTop + torsoHeight + 4); ctx.lineTo(-10 + robeSway, torsoTop + torsoHeight + 4); ctx.fill(); ctx.beginPath(); ctx.moveTo(9, torsoTop); ctx.lineTo(4, torsoTop); ctx.lineTo(4, torsoTop + torsoHeight + 4); ctx.lineTo(10 + robeSway, torsoTop + torsoHeight + 4); ctx.fill();

    // Accent trim
    ctx.fillStyle = palette.ACCENT; ctx.fillRect(-4, torsoTop, 1, torsoHeight + 4); ctx.fillRect(3, torsoTop, 1, torsoHeight + 4);

    // Belt
    const beltY = torsoTop + torsoHeight * 0.6; ctx.fillStyle = palette.ROBE_DARK; ctx.fillRect(-9, beltY, 18, 5); ctx.fillStyle = '#a7f3d0'; ctx.fillRect(-2, beltY, 4, 5);

    // Arms
    ctx.fillStyle = palette.ROBE_BASE; ctx.beginPath(); ctx.moveTo(-9, torsoTop + 4); ctx.lineTo(-15, torsoTop + 16); ctx.lineTo(-11, torsoTop + 22); ctx.lineTo(-9, torsoTop + 18); ctx.fill(); ctx.fillStyle = palette.ACCENT; ctx.fillRect(-15, torsoTop + 16, 4, 2); ctx.fillStyle = palette.ROBE_BASE; ctx.beginPath(); ctx.moveTo(9, torsoTop + 4); ctx.lineTo(15, torsoTop + 16); ctx.lineTo(11, torsoTop + 22); ctx.lineTo(9, torsoTop + 18); ctx.fill(); ctx.fillStyle = palette.ACCENT; ctx.fillRect(11, torsoTop + 16, 4, 2);

    // Gourd accessory
    ctx.save(); ctx.translate(10, beltY + 2); const breath = Math.sin(t * 3); const scale = 1.0 + breath * 0.1; ctx.scale(scale, scale); ctx.rotate(Math.PI / 8 + Math.sin(t * 2) * 0.1); ctx.fillStyle = palette.GOURD || '#a3e635'; ctx.beginPath(); ctx.arc(0, 3, 4, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(0, -3, 2.5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(-2, 1, 2, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#ef4444'; ctx.fillRect(-1, -6, 2, 2); ctx.restore();

    // Head
    ctx.fillStyle = palette.SKIN; ctx.beginPath(); ctx.ellipse(0, headCenterY, headRadius, headRadius + 1, 0, 0, Math.PI * 2); ctx.fill();

    // Hair details
    ctx.fillStyle = palette.HAIR; ctx.beginPath(); ctx.arc(0, headCenterY - 10, 5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = palette.ACCENT; ctx.fillRect(-6, headCenterY - 10, 12, 1); ctx.fillStyle = palette.HAIR; ctx.beginPath(); ctx.moveTo(-9, headCenterY - 6); ctx.lineTo(-10, headCenterY + 4); ctx.lineTo(-8, headCenterY + 8); ctx.lineTo(-6, headCenterY - 2); ctx.fill(); ctx.beginPath(); ctx.moveTo(9, headCenterY - 6); ctx.lineTo(10, headCenterY + 4); ctx.lineTo(8, headCenterY + 8); ctx.lineTo(6, headCenterY - 2); ctx.fill(); ctx.beginPath(); ctx.arc(0, headCenterY - 7, 10, 0, Math.PI, false); ctx.fill();

    // Eyes and nose
    ctx.fillStyle = '#0f172a'; ctx.fillRect(-5, headCenterY - 1, 2, 2); ctx.fillRect(3, headCenterY - 1, 2, 2); ctx.fillStyle = '#854d0e'; ctx.fillRect(-1, headCenterY + 3, 2, 1);

    ctx.restore(); // [V3.3] End Scale
};

// ============================================================
// 类型守卫
// ============================================================

/**
 * 检查实体是否为玩家
 */
export const isPlayer = (entity: any): entity is IPlayerEntity => {
    return entity.type === 'player';
};

// ============================================================
// 渲染入口（新架构）
// ============================================================

/**
 * 渲染玩家角色
 * 注意: 此函数是对旧版 drawPixelSprite 的代理
 * 未来将完全独立实现
 */
export const renderPlayer = (
    ctx: CanvasRenderingContext2D,
    player: IPlayerEntity,
    palette: any,
    time: number,
    characterClass: CharacterClass
): void => {
    // 暂时代理到旧版 RenderSystem
    // 后续将完全迁移到此模块

    // TODO: 实现独立的玩家渲染逻辑
    // 1. 武士渲染 - drawHanLiSprite (已迁移)
    // 2. 枪手渲染  
    // 3. 法师渲染
};
