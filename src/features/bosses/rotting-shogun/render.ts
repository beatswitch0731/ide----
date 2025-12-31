/**
 * Rotting Shogun Boss - Rendering
 * 腐朽将军渲染逻辑
 */

import { Entity } from '../../../../types';

export const drawRottingShogun = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    ctx.save();
    const scale = 2.6;
    ctx.scale(scale, scale);

    const mods = entity.modifiers as any;
    const isPhase2 = entity.isPhase2 || false;

    const hoverBase = (mods.animState === 'SUMMON') ? -10 : 0;
    const hover = hoverBase + Math.sin(time * 0.003) * 5;
    ctx.translate(0, hover - 20);

    const facing = entity.facing || 1;
    ctx.scale(facing, 1);

    const C = {
        goldLight: '#fcd34d',
        goldDark: '#92400e',
        armorHigh: '#334155',
        armorLow: '#020617',
        mail: '#171717',
        soulCore: isPhase2 ? '#dc2626' : '#7c3aed',
        soulGlow: isPhase2 ? 'rgba(239, 68, 68, 0.5)' : 'rgba(124, 58, 237, 0.5)',
        counterBlue: '#0ea5e9',
        counterDark: '#1e3a8a',
        runes: '#22d3ee'
    };

    const drawPlate = (w: number, h: number) => {
        const grad = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
        grad.addColorStop(0, C.armorLow); grad.addColorStop(0.2, C.armorHigh);
        grad.addColorStop(0.5, C.armorLow); grad.addColorStop(1, '#000');
        ctx.fillStyle = grad; ctx.strokeStyle = '#475569'; ctx.lineWidth = 1;
        ctx.fill(); ctx.stroke();
        ctx.save(); ctx.clip();
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(w / 2 - 2, -h, 2, h * 2);
        ctx.restore();
    };

    // Counter Aura
    if (mods.animState === 'BLOCK') {
        ctx.save();
        ctx.rotate(time * 0.01);
        ctx.globalAlpha = 0.6;
        ctx.strokeStyle = C.counterDark; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(0, -15, 65, 0, Math.PI * 2); ctx.stroke();

        ctx.save();
        ctx.rotate(time * -0.03);
        ctx.strokeStyle = C.runes; ctx.lineWidth = 3; ctx.setLineDash([10, 15]);
        ctx.beginPath(); ctx.arc(0, -15, 55, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();

        const pulse = 1 + Math.sin(time * 0.05) * 0.05;
        ctx.scale(pulse, pulse);
        ctx.fillStyle = 'rgba(6, 182, 212, 0.25)';
        ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 3;
        ctx.shadowColor = '#22d3ee'; ctx.shadowBlur = 15;

        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const a = i * Math.PI / 3;
            const r = 45;
            const x = Math.cos(a) * r;
            const y = Math.sin(a) * r - 15;
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill(); ctx.stroke();

        ctx.restore();
        ctx.save();
        ctx.translate(0, hover - 20);
        ctx.translate(0, -15);
        ctx.shadowBlur = 20; ctx.shadowColor = C.counterBlue;
        ctx.fillStyle = '#cffafe';
        ctx.beginPath();
        ctx.ellipse(0, 0, 18, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.ellipse(0, 0, 4, 10, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = C.counterBlue; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(0, 0, 8, 12, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
    }

    // Shadow
    ctx.save(); ctx.scale(1, 0.3); ctx.translate(0, 250 - hover * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill(); ctx.restore();

    // Undersuit
    ctx.fillStyle = C.mail;
    ctx.beginPath(); ctx.moveTo(-10, -30); ctx.lineTo(10, -30); ctx.lineTo(6, 10); ctx.lineTo(-6, 10); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.05)'; for (let i = 0; i < 5; i++) ctx.fillRect(-8, -25 + i * 6, 16, 1);

    // Hakama
    const wideStance = (mods.animState === 'BLOCK' || mods.animState === 'CAST');
    const drawLeg = (side: 1 | -1) => {
        ctx.save();
        ctx.translate(side * (wideStance ? 12 : 10), 5);
        const cGrad = ctx.createLinearGradient(0, -20, 0, 40);
        cGrad.addColorStop(0, '#1e293b'); cGrad.addColorStop(1, '#020617');
        ctx.fillStyle = cGrad;
        ctx.beginPath(); ctx.moveTo(-side * 5, -10); ctx.lineTo(side * 8, -5); ctx.lineTo(side * 12, 35); ctx.lineTo(-side * 8, 30); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(side * 2, 32); ctx.lineTo(-side * 2, 32); ctx.fill();
        ctx.translate(0, 25); ctx.rotate(side * -0.1);
        ctx.beginPath(); ctx.rect(-4, 0, 8, 12); drawPlate(8, 12);
        ctx.restore();
    };
    drawLeg(-1); drawLeg(1);

    // Torso
    ctx.save();
    if (mods.animState === 'CAST') ctx.rotate(facing * 0.2);
    if (mods.animState === 'BLOCK') ctx.rotate(facing * -0.1);

    ctx.translate(0, -15);
    ctx.beginPath(); ctx.moveTo(-16, -20); ctx.bezierCurveTo(-10, -15, 10, -15, 16, -20); ctx.lineTo(12, 20); ctx.bezierCurveTo(5, 25, -5, 25, -12, 20); ctx.closePath();
    drawPlate(32, 40);
    ctx.strokeStyle = C.goldDark; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-14, -10); ctx.quadraticCurveTo(0, -5, 14, -10); ctx.stroke();

    // Soul Core
    ctx.translate(0, -5);
    const coreColor = (mods.animState === 'BLOCK') ? C.runes : C.soulCore;
    ctx.shadowColor = coreColor;
    ctx.shadowBlur = (mods.animState === 'SUMMON' || mods.animState === 'BLOCK') ? 25 : 10;
    ctx.fillStyle = coreColor; ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-1.5, -1.5, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Kusazuri
    for (let i = -2; i <= 2; i++) {
        ctx.save();
        ctx.translate(i * 7, 5); ctx.rotate(Math.sin(time * 0.005 + i) * 0.05);
        ctx.beginPath(); ctx.rect(-3.5, 0, 7, 22); drawPlate(7, 22);
        ctx.fillStyle = C.goldLight; ctx.fillRect(-2, 16, 4, 1); ctx.fillRect(-2, 19, 4, 1);
        ctx.restore();
    }

    // Head
    ctx.save();
    let headRot = 0;
    if (mods.animState === 'CAST') headRot = facing * 0.3;
    if (mods.animState === 'BLOCK') headRot = facing * 0.2;
    ctx.rotate(headRot);
    ctx.translate(0, -42 + hover * 0.2);
    ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(12, 0); ctx.lineTo(15, 10); ctx.lineTo(-15, 10); ctx.fill();
    ctx.fillStyle = C.goldDark; ctx.fillRect(-12, 3, 24, 1); ctx.fillRect(-13, 7, 26, 1);
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.moveTo(-7, 5); ctx.lineTo(7, 5); ctx.lineTo(5, 14); ctx.lineTo(-5, 14); ctx.fill();
    ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.arc(0, -3, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#000'; ctx.beginPath(); ctx.moveTo(-3, -2); ctx.lineTo(-7, -4); ctx.lineTo(-5, 0); ctx.fill();
    ctx.beginPath(); ctx.moveTo(3, -2); ctx.lineTo(7, -4); ctx.lineTo(5, 0); ctx.fill();

    // Eyes
    const isSummoning = mods.activeSkill === 'SOUL_VORTEX' && mods.animState === 'SUMMON';
    let eyeColor = C.soulCore;
    if ((mods.skillTimer > 0 && mods.activeSkill === 'VOID_SLASH') || isSummoning) eyeColor = '#ef4444';
    if (mods.animState === 'BLOCK') eyeColor = '#22d3ee';

    ctx.fillStyle = eyeColor; ctx.shadowColor = eyeColor; ctx.shadowBlur = isSummoning ? 15 : 5;
    ctx.beginPath(); ctx.arc(-4, -2, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(4, -2, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(0, -8, 10, Math.PI, 0); ctx.fill();
    ctx.fillStyle = C.goldLight; ctx.beginPath(); ctx.arc(0, -12, 6, 0, Math.PI, true); ctx.lineTo(0, -20); ctx.fill();
    ctx.restore();

    // Arms
    const drawArmComplex = (x: number, scaleX: number, hasWeapon: boolean) => {
        ctx.save();
        ctx.translate(x, -28 + hover * 0.5);
        ctx.scale(scaleX, 1);

        ctx.save(); ctx.rotate(0.1);
        ctx.beginPath(); ctx.moveTo(-2, -5); ctx.lineTo(18, -2); ctx.lineTo(15, 25); ctx.lineTo(-5, 20); ctx.closePath();
        const grad = ctx.createLinearGradient(0, 0, 20, 20);
        grad.addColorStop(0, C.armorHigh); grad.addColorStop(1, C.armorLow);
        ctx.fillStyle = grad; ctx.fill(); ctx.strokeStyle = C.goldDark; ctx.lineWidth = 1; ctx.stroke();
        ctx.fillStyle = C.goldLight; ctx.beginPath(); ctx.arc(8, 10, 4, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        let armRot = 0.1;
        let weaponAngle = 0.3;

        if (hasWeapon) {
            if (mods.animState === 'CAST') { armRot = -0.6; weaponAngle = 2.0; }
            else if (mods.animState === 'SLASH') { armRot = 1.5; weaponAngle = -0.5; }
            else if (mods.animState === 'SUMMON') { armRot = 2.5; weaponAngle = -0.2; }
            else if (mods.animState === 'BLOCK') { armRot = 0.5; weaponAngle = 1.5; }
        } else {
            if (mods.animState === 'SUMMON') armRot = 2.5;
            if (mods.animState === 'BLOCK') armRot = 0.5;
        }

        ctx.rotate(armRot); ctx.translate(10, 15);
        ctx.fillStyle = '#1e293b'; ctx.fillRect(-3, 0, 6, 15);
        ctx.fillStyle = C.goldDark; ctx.fillRect(-3, 5, 6, 1); ctx.fillRect(-3, 10, 6, 1);
        ctx.translate(0, 15);
        ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();

        if (hasWeapon) {
            ctx.rotate(Math.PI / 2 + weaponAngle);
            ctx.fillStyle = '#7f1d1d'; ctx.fillRect(-2, 0, 4, 15);
            ctx.fillStyle = C.goldLight; ctx.fillRect(-6, -2, 12, 2);
            ctx.fillStyle = '#f1f5f9'; ctx.beginPath(); ctx.moveTo(-1.5, -2); ctx.lineTo(-2, -70); ctx.lineTo(0, -75); ctx.lineTo(2, -70); ctx.lineTo(1.5, -2); ctx.fill();
            ctx.fillStyle = '#cbd5e1'; ctx.beginPath(); ctx.moveTo(-1.5, -2); ctx.lineTo(-1.5, -70); ctx.lineTo(0, -70); ctx.lineTo(0, -2); ctx.fill();

            if (mods.animState === 'SUMMON') {
                ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.globalCompositeOperation = 'lighter'; ctx.stroke();
            } else if (mods.animState === 'BLOCK') {
                ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 4; ctx.globalCompositeOperation = 'lighter'; ctx.stroke();
            } else {
                ctx.strokeStyle = C.soulGlow; ctx.lineWidth = 2; ctx.globalCompositeOperation = 'lighter'; ctx.stroke();
            }
        }
        ctx.restore();
    };

    drawArmComplex(-18, -1, false);
    drawArmComplex(18, 1, true);

    ctx.restore();
};

// Projectile Renderers
export const drawShogunSlash = (ctx: CanvasRenderingContext2D, p: Entity) => {
    const progress = 1 - (p.duration || 20) / (p.maxDuration || 20);
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    ctx.globalCompositeOperation = 'lighter';
    const color = (p as any).color || '#a855f7';
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 15 * (1 - progress);
    ctx.beginPath();
    ctx.moveTo(-200, 0); ctx.lineTo(200, 0); ctx.stroke();

    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 150 * progress);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(0, 0, 150 * progress, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
};

export const drawGhostSpirit = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    const facing = p.velocity.x > 0 ? 1 : -1;
    ctx.scale(facing, 1);

    for (let i = 0; i < 3; i++) {
        const lag = (i + 1) * 5;
        const radius = 12 - i * 3;
        ctx.beginPath();
        ctx.arc(-lag * 2, Math.sin(Date.now() * 0.01 + i) * 5, radius, 0, Math.PI * 2);
        ctx.fillStyle = (p as any).isPhase2 ? `rgba(239, 68, 68, ${0.4 - i * 0.1})` : `rgba(139, 92, 246, ${0.4 - i * 0.1})`;
        ctx.fill();
    }

    ctx.fillStyle = '#f3f4f6';
    ctx.beginPath(); ctx.arc(0, -5, 10, 0, Math.PI * 2); ctx.rect(-6, 2, 12, 8); ctx.fill();

    ctx.fillStyle = '#1f2937';
    ctx.beginPath(); ctx.ellipse(-4, -4, 3, 4, Math.PI / 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(4, -4, 3, 4, -Math.PI / 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = (p as any).isPhase2 ? '#ef4444' : '#a855f7';
    ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.arc(-4, -4, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(4, -4, 1.5, 0, Math.PI * 2); ctx.fill();

    ctx.restore();
};
