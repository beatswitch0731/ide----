/**
 * Campfire Renderer - 营地篝火渲染模块
 * 
 * 职责: 渲染怪物营地的篝火效果
 * 特性: 动态火焰动画、火星粒子、木柴底座
 * 状态: 
 * - LOCKED (紫色/暗淡): 未击败精英怪
 * - UNLOCKED (橙色/明亮): 可交互
 * - USED (灰色/余烬): 已使用
 */

import { IRenderContext, IRenderableProp } from '../../core';
import { DecorationType } from '../../../types'; // Corrected path

export interface ICampfireEntity extends IRenderableProp {
    subtype: DecorationType; // Use the enum
    locked?: boolean;
    campState?: 'LOCKED' | 'ACTIVE' | 'UNLOCKED' | 'USED' | 'COOLDOWN';
    // Event Mechanics
    campId?: string;
    waveKilled?: number;
    waveTotal?: number;
    resetTimer?: number;
    noSpawnTimer?: number;
    spawnQueue?: string[];
    spawnTimer?: number;
    eventTimer?: number;
}

/**
 * 渲染营地篝火
 */
export const renderCampfire = (context: IRenderContext, entity: ICampfireEntity): void => {
    const { ctx, time } = context;
    const { pos, locked, campState } = entity;

    ctx.save();
    ctx.translate(pos.x, pos.y);

    // Determine Logic State
    const isLocked = locked === true || campState === 'LOCKED';
    const isUsed = campState === 'USED';

    // Config based on state
    let flameColorOut = '#f97316'; // Orange
    let flameColorMid = '#fcd34d'; // Yellow
    let flameColorIn = '#fffbeb';  // White
    let glowColor = '#f97316';
    let intensity = 1.0;

    if (isLocked) {
        // Purple / Dark
        flameColorOut = '#581c87'; // Dark Purple
        flameColorMid = '#9333ea'; // Purple
        flameColorIn = '#d8b4fe';  // Light Purple
        glowColor = '#6b21a8';
        intensity = 0.6;
    } else if (isUsed) {
        // Ash / Grey
        flameColorOut = '#00000000'; // Invisible
        flameColorMid = '#00000000';
        flameColorIn = '#4b5563'; // Gray embers
        glowColor = '#00000000';
        intensity = 0.0;
    }

    const t = time * 0.003;
    const flicker = Math.sin(t * 10) * 0.15 + 0.85;

    // 1. Ground Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.ellipse(0, 15, 25, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Log Base (Brown Logs -> Gray if Used)
    ctx.fillStyle = isUsed ? '#374151' : '#78350f';
    ctx.fillRect(-18, 5, 10, 6);
    ctx.fillRect(8, 5, 10, 6);
    ctx.fillStyle = isUsed ? '#1f2937' : '#451a03';
    ctx.fillRect(-12, 8, 24, 4);

    // 3. Flame Core (Skipped if used)
    if (!isUsed) {
        const flameHeight = 35 * flicker * intensity;

        // Outer Glow
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 20 * intensity;
        ctx.fillStyle = flameColorOut;
        ctx.beginPath();
        ctx.moveTo(0, -flameHeight);
        ctx.bezierCurveTo(-15, -flameHeight * 0.5, -12, 0, 0, 5);
        ctx.bezierCurveTo(12, 0, 15, -flameHeight * 0.5, 0, -flameHeight);
        ctx.fill();

        // Middle Core
        ctx.fillStyle = flameColorMid;
        ctx.beginPath();
        ctx.moveTo(0, -flameHeight * 0.7);
        ctx.bezierCurveTo(-8, -flameHeight * 0.35, -6, 0, 0, 3);
        ctx.bezierCurveTo(6, 0, 8, -flameHeight * 0.35, 0, -flameHeight * 0.7);
        ctx.fill();

        // Center Hot
        ctx.fillStyle = flameColorIn;
        ctx.beginPath();
        ctx.ellipse(0, -5, 4 * intensity, 6 * intensity, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;

        // 4. Sparks (Floating particles)
        // Locked: fewer sparks. Unlocked: many.
        const sparkCount = isLocked ? 2 : 5;
        ctx.fillStyle = flameColorMid;
        for (let i = 0; i < sparkCount; i++) {
            const sparkX = Math.sin(t * 3 + i * 1.5) * 10;
            const sparkY = -15 - (t * 50 + i * 20) % 40;
            const sparkSize = (1.5 + Math.sin(t * 5 + i) * 0.5) * intensity;
            ctx.beginPath();
            ctx.arc(sparkX, sparkY, sparkSize, 0, Math.PI * 2);
            ctx.fill();
        }
    } else {
        // Smoke for Used State
        ctx.fillStyle = 'rgba(107, 114, 128, 0.4)';
        for (let i = 0; i < 3; i++) {
            const smokeX = Math.sin(t * 2 + i) * 5;
            const smokeY = -10 - (t * 20 + i * 30) % 30;
            const smokeSize = 3 + i;
            ctx.beginPath();
            ctx.arc(smokeX, smokeY, smokeSize, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    // Prompt Highlight (If unlocked and player near - handled by GameCanvas usually, 
    // but we can add a subtle ring here if needed? Leaving it clean for now.)

    ctx.restore();
};

/**
 * 检查实体是否为营地篝火
 */
export const isCampfire = (entity: any): entity is ICampfireEntity => {
    return entity.type === 'prop' &&
        (entity.subtype === 'LANTERN_POLE' || entity.subtype === 'CAMPFIRE_SAFE') &&
        entity.id?.startsWith('camp_');
};

/**
 * 向后兼容的 drawCampfire 函数 (旧签名)
 * @deprecated 请使用 renderCampfire 配合 IRenderContext
 */
export const drawCampfire = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    time: number
): void => {
    // Legacy fallback: Render default orange fire
    renderCampfire({ ctx, time } as IRenderContext, {
        pos: { x, y },
        subtype: 'LANTERN_POLE',
        locked: false,
        campState: 'UNLOCKED'
    } as any);
};
