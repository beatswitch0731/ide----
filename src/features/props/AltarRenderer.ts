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

export interface IReceptionAltarEntity extends IRenderableProp {
    subtype: 'RECEPTION_ALTAR';
}

export interface IAscensionAltarEntity extends IRenderableProp {
    subtype: 'ASCENSION_ALTAR';
    chargeProgress?: number; // 0 to 1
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

export const isReceptionAltar = (entity: any): entity is IReceptionAltarEntity => {
    return entity.type === 'prop' && entity.subtype === 'RECEPTION_ALTAR';
};

export const isAscensionAltar = (entity: any): entity is IAscensionAltarEntity => {
    return entity.type === 'prop' && entity.subtype === 'ASCENSION_ALTAR';
};

/**
 * 渲染接引台 (出生点)
 * 风格: 庄重典雅 (Solemn & Elegant)
 * 配色: 深檀木 (Sandalwood), 白玉 (White Jade), 青铜金 (Bronze)
 */
export const renderReceptionAltar = (context: IRenderContext, entity: IReceptionAltarEntity): void => {
    const { ctx, time } = context;
    const { pos } = entity;

    ctx.save();
    ctx.translate(pos.x, pos.y);

    const t = time * 0.001;

    // --- PALETTE ---
    const C_WOOD_DARK = '#271101'; // Deep Sandalwood shadow
    const C_WOOD_MID = '#451a03';  // Polished Sandalwood
    const C_BRONZE = '#b45309';    // Bronze rims
    const C_JADE_WHITE = '#f3f4f6'; // White Jade
    const C_JADE_SHADOW = '#d1d5db';
    const C_INK = '#1e293b';       // Ink markings

    // 1. Base Shadow (Soft & Grounded)
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 35, 75, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // 2. Foundation (Dark Sandalwood Octagon)
    // Draw 2.5D Prism: Bottom Face -> Sides -> Top Face
    const drawOctagonPrism = (y: number, w: number, h: number, height: number, colorSide: string, colorTop: string) => {
        const sides = 8;
        const step = (Math.PI * 2) / sides;
        const startAng = Math.PI / 8; // Rotate to align flat side

        // Sides (Thickness)
        ctx.fillStyle = colorSide;
        ctx.beginPath();
        for (let i = 0; i < sides; i++) {
            const ang = startAng + i * step;
            const x = Math.cos(ang) * w;
            const yBot = Math.sin(ang) * h + y;
            if (i === 0) ctx.moveTo(x, yBot);
            else ctx.lineTo(x, yBot);
        }
        ctx.closePath();
        ctx.fill(); // Fill bottom base area

        // Draw vertical panels for front-facing sides
        // Simple approximation: Draw the full silhouette down
        ctx.beginPath();
        for (let i = 0; i <= sides; i++) {
            const ang = startAng + i * step;
            const x = Math.cos(ang) * w;
            // Top rim Y
            const yTop = Math.sin(ang) * h + (y - height);
            // Bottom rim Y
            const yBot = Math.sin(ang) * h + y;

            if (i === 0) ctx.moveTo(x, yTop);
            else ctx.lineTo(x, yTop);
        }
        // Connect down (this is tricky for general path, simplified to stacking layers below)
    };

    // Simplified Stacking for Reliability/Performance
    // Layer 1: Broad Wood Base
    ctx.fillStyle = C_WOOD_DARK; // Side
    ctx.beginPath(); ctx.ellipse(0, 30, 80, 26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C_WOOD_MID; // Top
    ctx.beginPath(); ctx.ellipse(0, 20, 80, 26, 0, 0, Math.PI * 2); ctx.fill();

    // Layer 2: Bronze Rim
    ctx.fillStyle = '#78350f'; // Side
    ctx.beginPath(); ctx.ellipse(0, 18, 72, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C_BRONZE; // Top
    ctx.beginPath(); ctx.ellipse(0, 14, 72, 24, 0, 0, Math.PI * 2); ctx.fill();

    // Layer 3: White Jade Platform
    const jadeW = 65;
    const jadeH = 22;
    // Side (Shadow)
    ctx.fillStyle = C_JADE_SHADOW;
    ctx.beginPath(); ctx.ellipse(0, 10, jadeW, jadeH, 0, 0, Math.PI * 2); ctx.fill();
    // Top (Light)
    ctx.fillStyle = C_JADE_WHITE;
    ctx.beginPath(); ctx.ellipse(0, 5, jadeW, jadeH, 0, 0, Math.PI * 2); ctx.fill();

    // 3. Markings (Static, Elegant)
    ctx.save();
    ctx.translate(0, 5); // On Jade surface
    ctx.scale(1, 0.33);  // Perspective flatten

    // Outer Ring Line
    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(0, 0, 55, 0, Math.PI * 2); ctx.stroke();

    // Inner Pattern: Clean Taiji
    ctx.lineWidth = 2;
    ctx.strokeStyle = C_INK;

    // Yin Yang Curve
    ctx.fillStyle = C_INK; // Yin (Black)
    ctx.beginPath();
    ctx.arc(0, 0, 25, Math.PI * 0.5, Math.PI * 1.5); // Left half outline
    ctx.arc(0, -12.5, 12.5, Math.PI * 1.5, Math.PI * 0.5); // Top small curve
    ctx.arc(0, 12.5, 12.5, Math.PI * 1.5, Math.PI * 0.5, true); // Bottom small curve
    ctx.fill();

    // Dots
    ctx.fillStyle = C_JADE_WHITE; // Yang Dot
    ctx.beginPath(); ctx.arc(0, -12.5, 4, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = C_INK; // Yin Dot
    ctx.beginPath(); ctx.arc(0, 12.5, 4, 0, Math.PI * 2); ctx.fill();

    // Border
    ctx.beginPath(); ctx.arc(0, 0, 25, 0, Math.PI * 2); ctx.stroke();

    ctx.restore();

    // 4. Subtle Atmosphere (No wild particles)
    // A very soft, slow breathing glow on the jade
    const breath = Math.sin(t * 0.5) * 0.5 + 0.5; // 0 to 1
    if (breath > 0.1) {
        ctx.globalAlpha = breath * 0.3;
        ctx.fillStyle = '#fff';
        ctx.globalCompositeOperation = 'overlay';
        ctx.beginPath();
        ctx.ellipse(0, 5, jadeW * 0.9, jadeH * 0.9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1.0;
    }

    // 5. Text "Reception" (Calligraphy Style)
    ctx.shadowColor = 'rgba(255, 255, 255, 0.5)';
    ctx.shadowBlur = 15;
    ctx.fillStyle = '#451a03'; // Ink/Dark Bronze color for text
    ctx.font = 'bold 22px serif'; // Use serif for elegance
    ctx.textAlign = 'center';

    // Slow, heavy float
    const floatY = -50 + Math.sin(t * 0.8) * 3;
    ctx.fillText('接引', 0, floatY);

    ctx.shadowBlur = 0; // RESET SHADOW
    ctx.restore();
};

/**
 * 渲染飞升祭坛 (地图中心 Win Condition)
 * 风格: 史诗, 天空, 能量
 */
export const renderAscensionAltar = (context: IRenderContext, entity: IAscensionAltarEntity): void => {
    const { ctx, time } = context;
    const { pos, chargeProgress = 0 } = entity;

    ctx.save();
    ctx.translate(pos.x, pos.y);
    const t = time * 0.001;

    // Pulse based on charge
    const chargePulse = 1 + chargeProgress * 0.5;

    // Colors
    const C_VOID = '#0f172a';
    const C_SKY = '#0ea5e9';
    const C_STAR = '#e0f2fe';
    const C_ENERGY = '#f472b6'; // Pinkish void energy

    // 1. Massive Base (Ancient Stone)
    // Layer 1
    ctx.fillStyle = '#1e293b';
    ctx.beginPath(); ctx.ellipse(0, 20, 100, 40, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.beginPath(); ctx.ellipse(0, 10, 100, 40, 0, 0, Math.PI * 2); ctx.fill();

    // Layer 2
    ctx.fillStyle = '#0f172a';
    ctx.beginPath(); ctx.ellipse(0, 5, 80, 32, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.beginPath(); ctx.ellipse(0, -5, 80, 32, 0, 0, Math.PI * 2); ctx.fill();

    // 2. Central Energy Well
    const wellY = -15;
    ctx.save();
    ctx.translate(0, wellY);
    // Well Hole
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.ellipse(0, 0, 60, 24, 0, 0, Math.PI * 2); ctx.fill();

    // Spinning Energy Texture
    ctx.clip(); // Clip to the hole

    // Draw Galaxy swirl
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 3; i++) {
        const ang = t * (0.5 + i * 0.2);
        const grad = ctx.createLinearGradient(-50, -50, 50, 50);
        grad.addColorStop(0, C_VOID);
        grad.addColorStop(0.5, C_SKY);
        grad.addColorStop(1, C_ENERGY);

        ctx.save();
        ctx.rotate(ang + i);
        ctx.fillStyle = grad;
        ctx.fillRect(-100, -100, 200, 200);
        ctx.restore();
    }
    ctx.restore(); // Restore clip

    // 3. Pillars (Floating?)
    for (let i = 0; i < 4; i++) {
        const ang = (Math.PI * 2 / 4) * i + t * 0.2;
        const dist = 90;
        const px = Math.cos(ang) * dist;
        const py = Math.sin(ang) * (dist * 0.4); // 2.5D foreshortening

        ctx.fillStyle = '#475569';
        // Draw pillar bottom
        const pH = 40;
        ctx.fillRect(px - 10, py - pH, 20, pH);

        // Pillar floaty bits
        const hover = Math.sin(t * 2 + i) * 5;
        ctx.fillStyle = C_SKY;
        ctx.beginPath();
        ctx.arc(px, py - pH - 15 + hover, 5 + chargeProgress * 5, 0, Math.PI * 2);
        ctx.fill();

        // Beam to center if charging
        if (chargeProgress > 0.1) {
            ctx.strokeStyle = C_SKY;
            ctx.lineWidth = 1 + chargeProgress * 4;
            ctx.globalAlpha = chargeProgress;
            ctx.beginPath();
            ctx.moveTo(px, py - pH - 15 + hover);
            ctx.lineTo(0, wellY); // To center well
            ctx.stroke();
            ctx.globalAlpha = 1;
        }
    }

    // 4. Floating Text "Ascension"
    const textY = -80;
    ctx.fillStyle = '#fff';
    ctx.shadowColor = C_SKY;
    ctx.shadowBlur = 20;
    ctx.font = 'bold 20px serif';
    ctx.textAlign = 'center';
    ctx.fillText('飞升台', 0, textY);

    if (chargeProgress > 0) {
        ctx.fillStyle = C_ENERGY;
        ctx.fillText(`${Math.floor(chargeProgress * 100)}%`, 0, textY + 25);
    }

    ctx.shadowBlur = 0;
    ctx.restore();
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
