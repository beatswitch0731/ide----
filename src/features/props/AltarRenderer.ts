/**
 * Altar Renderer - 祭坛渲染模块
 * 
 * 职责: 渲染升级祭坛和 Boss 祭坛
 */

import { IRenderContext, IRenderableProp } from '../../core';

export interface ILevelAltarEntity extends IRenderableProp {
    subtype: 'LEVEL_ALTAR';
}

export interface IBossAltarEntity extends IRenderableProp {
    subtype: 'BOSS_ALTAR' | 'TOXIC_REACTOR' | 'SHOGUN_SHRINE' | 'HELLFIRE_TOTEM' | 'GLACIAL_CORE';
    isVulnerable?: boolean;
    isBroken?: boolean;
}

/**
 * 渲染升级祭坛 (玉色风格)
 */
export const renderLevelAltar = (context: IRenderContext, entity: ILevelAltarEntity): void => {
    const { ctx, time } = context;
    const { pos } = entity;

    ctx.save();
    ctx.translate(pos.x, pos.y);

    // Color Palette: Jade/Cyan/White
    const C_JADE_DARK = '#0d4f4f';
    const C_JADE_MID = '#0d9488';
    const C_JADE_LIGHT = '#5eead4';
    const C_GOLD = '#fcd34d';
    const C_STONE = '#64748b';
    const C_STONE_DARK = '#334155';

    // 1. Ground Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 35, 55, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Stone Base (3 Stepped Layers)
    for (let i = 0; i < 3; i++) {
        const w = 60 - i * 12;
        const h = 35 - i * 8;
        const yOff = 25 - i * 15;

        ctx.fillStyle = i === 2 ? C_JADE_MID : (i % 2 === 0 ? C_STONE : C_STONE_DARK);
        ctx.beginPath();
        ctx.ellipse(0, yOff, w, h / 2.5, 0, 0, Math.PI * 2);
        ctx.fill();

        if (i < 2) {
            ctx.fillStyle = C_STONE_DARK;
            ctx.beginPath();
            ctx.moveTo(-w, yOff);
            ctx.lineTo(-w, yOff + 10);
            ctx.lineTo(0, yOff + 18);
            ctx.lineTo(w, yOff + 10);
            ctx.lineTo(w, yOff);
            ctx.closePath();
            ctx.fill();
        }
    }

    // 3. Jade Crystal (Central Pillar with Glow)
    const t = time * 0.002;
    const pulse = 0.8 + Math.sin(t) * 0.2;

    ctx.shadowColor = C_JADE_LIGHT;
    ctx.shadowBlur = 30 * pulse;

    // Crystal Body
    ctx.fillStyle = C_JADE_MID;
    ctx.beginPath();
    ctx.moveTo(0, -60);
    ctx.lineTo(15, -20);
    ctx.lineTo(15, 0);
    ctx.lineTo(-15, 0);
    ctx.lineTo(-15, -20);
    ctx.closePath();
    ctx.fill();

    // Crystal Highlight
    ctx.fillStyle = C_JADE_LIGHT;
    ctx.beginPath();
    ctx.moveTo(0, -55);
    ctx.lineTo(8, -25);
    ctx.lineTo(0, -30);
    ctx.closePath();
    ctx.fill();

    ctx.shadowBlur = 0;

    // 4. Floating Runes
    ctx.fillStyle = C_GOLD;
    ctx.font = 'bold 16px serif';
    ctx.textAlign = 'center';

    const runeY = -75 + Math.sin(t * 2) * 5;
    ctx.globalAlpha = 0.7 + Math.sin(t * 3) * 0.3;
    ctx.fillText('升', 0, runeY);
    ctx.globalAlpha = 1;

    ctx.restore();
};

/**
 * 渲染 Boss 祭坛
 */
export const renderBossAltar = (
    context: IRenderContext,
    entity: IBossAltarEntity,
    isVulnerable: boolean = false,
    isBroken: boolean = false
): void => {
    const { ctx, time } = context;
    const { pos } = entity;

    ctx.save();
    ctx.translate(pos.x, pos.y);

    const t = time * 0.002;

    // Broken state: grey and collapsed
    if (isBroken) {
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.ellipse(0, 10, 40, 15, 0, 0, Math.PI * 2);
        ctx.fill();

        // Rubble
        ctx.fillStyle = '#334155';
        for (let i = 0; i < 5; i++) {
            ctx.fillRect(-25 + i * 12, 5, 8, 6);
        }
        ctx.restore();
        return;
    }

    // Base color based on state
    const baseColor = isVulnerable ? '#ef4444' : '#78350f';
    const glowColor = isVulnerable ? '#ef4444' : '#f97316';

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.ellipse(0, 25, 45, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Altar Base
    ctx.fillStyle = baseColor;
    ctx.beginPath();
    ctx.ellipse(0, 10, 35, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Skull Icon
    ctx.fillStyle = '#fafafa';
    ctx.beginPath();
    ctx.arc(0, -15, 20, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(-8, -18, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(8, -18, 5, 0, Math.PI * 2);
    ctx.fill();

    // Pulsing glow when vulnerable
    if (isVulnerable) {
        const pulse = 0.5 + Math.sin(t * 5) * 0.5;
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 30 * pulse;
        ctx.strokeStyle = glowColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, -5, 40, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
    }

    ctx.restore();
};

/**
 * 检查实体类型
 */
export const isLevelAltar = (entity: any): entity is ILevelAltarEntity => {
    return entity.type === 'prop' && entity.subtype === 'LEVEL_ALTAR';
};

export const isBossAltar = (entity: any): entity is IBossAltarEntity => {
    return entity.type === 'prop' &&
        ['BOSS_ALTAR', 'TOXIC_REACTOR', 'SHOGUN_SHRINE', 'HELLFIRE_TOTEM', 'GLACIAL_CORE'].includes(entity.subtype);
};

/**
 * 向后兼容的 drawLevelAltar 函数 (旧签名)
 * @deprecated 请使用 renderLevelAltar 配合 IRenderContext
 */
export const drawLevelAltar = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    time: number
): void => {
    ctx.save();
    ctx.translate(x, y);

    const C_JADE_DARK = '#0d4f4f';
    const C_JADE_MID = '#0d9488';
    const C_JADE_LIGHT = '#5eead4';
    const C_GOLD = '#fcd34d';
    const C_STONE = '#64748b';
    const C_STONE_DARK = '#334155';

    // Ground Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 35, 55, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stone Base
    for (let i = 0; i < 3; i++) {
        const w = 60 - i * 12;
        const h = 35 - i * 8;
        const yOff = 25 - i * 15;
        ctx.fillStyle = i === 2 ? C_JADE_MID : (i % 2 === 0 ? C_STONE : C_STONE_DARK);
        ctx.beginPath();
        ctx.ellipse(0, yOff, w, h / 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
        if (i < 2) {
            ctx.fillStyle = C_STONE_DARK;
            ctx.beginPath();
            ctx.moveTo(-w, yOff);
            ctx.lineTo(-w, yOff + 10);
            ctx.lineTo(0, yOff + 18);
            ctx.lineTo(w, yOff + 10);
            ctx.lineTo(w, yOff);
            ctx.closePath();
            ctx.fill();
        }
    }

    // Inner Ring
    ctx.strokeStyle = C_JADE_LIGHT;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -5, 28, 10, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Runes
    const runeGlow = Math.sin(time * 0.005) * 0.3 + 0.7;
    ctx.shadowColor = C_JADE_LIGHT;
    ctx.shadowBlur = 10 * runeGlow;
    ctx.fillStyle = C_JADE_LIGHT;
    ctx.font = 'bold 12px serif';
    ctx.textAlign = 'center';
    const runes = ['☰', '☵', '☲', '☳'];
    runes.forEach((r, i) => {
        const angle = (i * Math.PI / 2) + time * 0.0005;
        const rx = Math.cos(angle) * 22;
        const ry = Math.sin(angle) * 8 - 5;
        ctx.fillText(r, rx, ry + 4);
    });
    ctx.shadowBlur = 0;

    // Central Pillar
    const pillarH = 50;
    ctx.fillStyle = C_JADE_DARK;
    ctx.fillRect(-8, -pillarH - 5, 16, pillarH);
    ctx.fillStyle = C_JADE_MID;
    ctx.fillRect(-8, -pillarH - 5, 4, pillarH);
    ctx.fillStyle = C_JADE_LIGHT;
    ctx.beginPath();
    ctx.ellipse(0, -pillarH - 5, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Floating Crystal
    const crystalY = -pillarH - 15 + Math.sin(time * 0.003) * 3;
    const glowPulse = 15 + Math.sin(time * 0.004) * 8;
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = glowPulse;
    ctx.fillStyle = C_JADE_LIGHT;
    ctx.beginPath();
    ctx.moveTo(0, crystalY - 15);
    ctx.lineTo(10, crystalY);
    ctx.lineTo(0, crystalY + 12);
    ctx.lineTo(-10, crystalY);
    ctx.closePath();
    ctx.fill();

    // Orbiting Particles
    for (let i = 0; i < 4; i++) {
        const angle = time * 0.002 + (i * Math.PI * 2 / 4);
        const ox = Math.cos(angle) * 25;
        const oy = Math.sin(angle) * 10 + crystalY;
        ctx.fillStyle = `rgba(94, 234, 212, ${0.6 + Math.sin(time * 0.01 + i) * 0.3})`;
        ctx.beginPath();
        ctx.arc(ox, oy, 3, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.shadowBlur = 0;
    ctx.restore();
};

/**
 * 向后兼容的 drawBossAltar 函数 (旧签名)
 * @deprecated 请使用 renderBossAltar 配合 IRenderContext
 */
export const drawBossAltar = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    time: number,
    active: boolean = false,
    broken: boolean = false
): void => {
    ctx.save();
    ctx.translate(x, y);

    const t = time * 0.002;

    if (broken) {
        ctx.fillStyle = '#475569';
        ctx.beginPath();
        ctx.ellipse(0, 10, 40, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#334155';
        for (let i = 0; i < 5; i++) {
            ctx.fillRect(-25 + i * 12, 5, 8, 6);
        }
        ctx.restore();
        return;
    }

    const baseColor = active ? '#ef4444' : '#78350f';
    const glowColor = active ? '#ef4444' : '#f97316';

    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.ellipse(0, 25, 45, 15, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = baseColor;
    ctx.beginPath();
    ctx.ellipse(0, 10, 35, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fafafa';
    ctx.beginPath();
    ctx.arc(0, -15, 20, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(-8, -18, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(8, -18, 5, 0, Math.PI * 2);
    ctx.fill();

    if (active) {
        const pulse = 0.5 + Math.sin(t * 5) * 0.5;
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 30 * pulse;
        ctx.strokeStyle = glowColor;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, -5, 40, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
    }

    ctx.restore();
};
