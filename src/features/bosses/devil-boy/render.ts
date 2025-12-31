/**
 * Devil Boy Boss - Rendering
 * 恶魔小子 Boss 渲染逻辑
 * 
 * 从 systems/bosses/DevilBoy.ts 提取的渲染代码
 */

import { Entity } from '../../../../types';

const C = {
    skinDark: '#7f0000',
    skinBase: '#b91c1c',
    skinHigh: '#ef4444',
    bone: '#f5f5f4',
    horn: '#1a1a1a',
    eye: '#facc15',
    wingMembrane: 'rgba(60, 0, 0, 0.9)',
    wingBone: '#7f1d1d'
};

export const drawDevilBoy = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    ctx.save();
    const scale = 3.8;
    ctx.scale(scale, scale);

    const mods = entity.modifiers as any;
    const isPhase2 = entity.isPhase2;
    const hover = Math.sin(time * 0.005) * (isPhase2 ? 10 : 4);
    ctx.translate(0, hover - 25);

    const facing = entity.facing || 1;
    ctx.scale(facing, 1);

    // Shadow
    drawShadow(ctx, hover);

    // Wing (Back)
    drawWing(ctx, time, -1, C);

    // Body
    drawLeg(ctx, 5, 8, C, 0.1);
    drawLeg(ctx, -5, 8, C, -0.1);

    // Torso
    ctx.save();
    const torsoGrad = ctx.createRadialGradient(-5, -10, 2, 0, 0, 25);
    torsoGrad.addColorStop(0, C.skinHigh);
    torsoGrad.addColorStop(0.5, C.skinBase);
    torsoGrad.addColorStop(1, C.skinDark);
    ctx.fillStyle = torsoGrad;
    ctx.beginPath();
    ctx.moveTo(-13, -18); ctx.lineTo(13, -18);
    ctx.bezierCurveTo(15, -10, 9, 5, 5, 8); ctx.lineTo(-5, 8);
    ctx.bezierCurveTo(-9, 5, -15, -10, -13, -18);
    ctx.closePath();
    ctx.fill();

    // Muscle
    ctx.strokeStyle = 'rgba(0,0,0,0.2)'; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -16); ctx.lineTo(0, 5);
    ctx.moveTo(-13, -12); ctx.quadraticCurveTo(-6, -6, 0, -10);
    ctx.moveTo(13, -12); ctx.quadraticCurveTo(6, -6, 0, -10);
    ctx.stroke();
    ctx.restore();

    // Head
    ctx.save();
    ctx.translate(0, -26);
    const headGrad = ctx.createRadialGradient(-4, -4, 2, 0, 0, 15);
    headGrad.addColorStop(0, C.skinHigh);
    headGrad.addColorStop(1, C.skinDark);
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.moveTo(-8, -10); ctx.lineTo(8, -10);
    ctx.lineTo(6, 4); ctx.lineTo(0, 7); ctx.lineTo(-6, 4);
    ctx.closePath();
    ctx.fill();

    // Horns
    ctx.fillStyle = C.horn;
    ctx.beginPath(); ctx.moveTo(-6, -8); ctx.bezierCurveTo(-15, -14, -18, 0, -12, 2); ctx.lineTo(-10, -2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(6, -8); ctx.bezierCurveTo(15, -14, 18, 0, 12, 2); ctx.lineTo(10, -2); ctx.fill();

    // Eyes
    ctx.fillStyle = C.eye; ctx.shadowBlur = 8; ctx.shadowColor = '#fbbf24';
    ctx.fillRect(-5, -4, 3, 2); ctx.fillRect(2, -4, 3, 2); ctx.shadowBlur = 0;
    ctx.restore();

    // Arms
    let armRot = -0.5 + Math.sin(time * 0.005) * 0.1;
    let weaponVisible = true;
    let weaponOffsetY = 0;

    if (mods.activeSkill === 'HELLFIRE_RAIN') {
        const t = mods.skillTimer || 0;
        if (t < 300) {
            armRot = -1.5;
            weaponVisible = true;
        } else if (t < 500) {
            weaponVisible = true;
            weaponOffsetY = -(t - 300) * 2;
            armRot = -0.5;
        } else {
            weaponVisible = false;
        }
    } else if (mods.activeSkill === 'INFERNO_SURGE') {
        armRot = 0.5;
    } else if (mods.activeSkill === 'VOID_SHRIEK') {
        armRot = -2.0;
    }

    drawArm(ctx, -14, -16, C, 0.4, false, 0);
    ctx.save();
    drawArm(ctx, 14, -16, C, armRot, weaponVisible, weaponOffsetY);
    ctx.restore();

    // Wing (Front)
    drawWing(ctx, time, 1, C);

    ctx.restore();
};

// Helper functions
const drawArm = (ctx: CanvasRenderingContext2D, x: number, y: number, C: any, rot: number, hasWeapon: boolean, weaponYOffset: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);

    ctx.fillStyle = C.skinBase;
    ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();

    const grad = ctx.createRadialGradient(0, 6, 2, 0, 6, 8);
    grad.addColorStop(0, C.skinHigh);
    grad.addColorStop(1, C.skinDark);
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.moveTo(-3, 0);
    ctx.quadraticCurveTo(-5, 8, -2, 14);
    ctx.lineTo(2, 14);
    ctx.quadraticCurveTo(5, 8, 3, 0);
    ctx.fill();

    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath(); ctx.arc(0, 15, 3.5, 0, Math.PI * 2); ctx.fill();

    if (hasWeapon) {
        ctx.save();
        ctx.translate(0, 15 + weaponYOffset);
        if (weaponYOffset < -5) ctx.rotate(Math.PI);
        else ctx.rotate(-Math.PI / 2 - 0.2);
        drawBoneTrident(ctx);
        ctx.restore();
    }

    ctx.restore();
};

const drawBoneTrident = (ctx: CanvasRenderingContext2D) => {
    ctx.scale(0.8, 0.8);
    ctx.translate(0, -10);

    ctx.fillStyle = '#262626';
    ctx.fillRect(-1.5, -8, 3, 35);

    ctx.fillStyle = '#f5f5f4';
    ctx.save();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath(); ctx.arc(0, -10, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.strokeStyle = '#f5f5f4';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';

    ctx.beginPath();
    ctx.moveTo(0, -13); ctx.lineTo(0, -40);
    ctx.moveTo(-3, -10); ctx.bezierCurveTo(-15, -15, -15, -25, -10, -35);
    ctx.moveTo(3, -10); ctx.bezierCurveTo(15, -15, 15, -25, 10, -35);
    ctx.stroke();

    ctx.fillStyle = '#fff';
    const drawTip = (tx: number, ty: number) => {
        ctx.beginPath(); ctx.moveTo(tx, ty);
        ctx.lineTo(tx - 2, ty + 4); ctx.lineTo(tx, ty + 8); ctx.lineTo(tx + 2, ty + 4);
        ctx.fill();
    };
    drawTip(0, -44);
    drawTip(-10, -38);
    drawTip(10, -38);
};

const drawLeg = (ctx: CanvasRenderingContext2D, x: number, y: number, C: any, rot: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    const grad = ctx.createRadialGradient(0, 0, 2, 0, 5, 12);
    grad.addColorStop(0, C.skinHigh);
    grad.addColorStop(1, C.skinDark);
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.moveTo(-4, -2); ctx.quadraticCurveTo(-8, 5, -2, 10); ctx.lineTo(2, 10); ctx.quadraticCurveTo(6, 5, 4, -2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-2, 8); ctx.quadraticCurveTo(-4, 15, -6, 20); ctx.lineTo(4, 20); ctx.lineTo(2, 8); ctx.fill();
    ctx.fillStyle = '#1a1a1a'; ctx.beginPath(); ctx.moveTo(-6, 20); ctx.lineTo(4, 20); ctx.lineTo(2, 16); ctx.lineTo(-4, 16); ctx.fill();
    ctx.restore();
};

const drawWing = (ctx: CanvasRenderingContext2D, time: number, dir: number, C: any) => {
    ctx.save();
    const flap = Math.sin(time * 0.008);
    ctx.translate(dir * 10, -22);
    ctx.rotate(flap * 0.5 * dir);
    ctx.scale(dir, 1);
    ctx.strokeStyle = C.wingBone; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(20, -40, 60, -20);
    ctx.fillStyle = C.wingMembrane;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(20, -40, 60, -20); ctx.lineTo(50, 40); ctx.quadraticCurveTo(35, 20, 20, 30); ctx.quadraticCurveTo(10, 10, 0, 15); ctx.closePath(); ctx.fill();
    ctx.stroke(); ctx.beginPath(); ctx.moveTo(60, -20); ctx.lineTo(50, 40); ctx.stroke(); ctx.moveTo(60, -20); ctx.lineTo(20, 30); ctx.stroke();
    ctx.restore();
};

const drawShadow = (ctx: CanvasRenderingContext2D, hover: number) => {
    ctx.save(); ctx.scale(1, 0.5); ctx.translate(0, 80);
    const shadowR = 14 + (hover * 0.2);
    const shadowGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, shadowR);
    shadowGrad.addColorStop(0, 'rgba(0,0,0,0.5)'); shadowGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = shadowGrad; ctx.beginPath(); ctx.arc(0, 0, shadowR, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
};

// Projectile renderers
export const drawTridentProjectile = (ctx: CanvasRenderingContext2D, p: Entity) => {
    const maxDur = p.maxDuration || 120;
    const curDur = p.duration || 120;
    const progress = 1 - (curDur / maxDur);
    const startH = 800;
    const currentH = startH * (1 - (progress * progress));

    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    ctx.scale(1, 0.5);
    ctx.fillStyle = `rgba(220, 38, 38, ${0.2 + progress * 0.8})`;
    ctx.beginPath(); ctx.arc(0, 0, 30 * progress, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    if (currentH < 15) {
        ctx.save(); ctx.translate(p.pos.x, p.pos.y); ctx.scale(1, 0.5);
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `rgba(255, 255, 150, ${curDur / 20})`;
        ctx.beginPath(); ctx.arc(0, 0, 60, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        return;
    }

    ctx.save();
    ctx.translate(p.pos.x, p.pos.y - currentH);
    ctx.rotate(Math.PI);
    ctx.scale(0.8, 0.8);

    ctx.fillStyle = '#262626'; ctx.fillRect(-1.5, 0, 3, 80);
    ctx.translate(0, 0);
    ctx.fillStyle = '#f5f5f4';
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = '#f5f5f4'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(0, -30);
    ctx.moveTo(-3, 0); ctx.bezierCurveTo(-15, -5, -15, -15, -10, -25);
    ctx.moveTo(3, 0); ctx.bezierCurveTo(15, -5, 15, -15, 10, -25);
    ctx.stroke();

    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(255, 100, 50, 0.3)';
    ctx.fillRect(-4, -100, 8, 100);

    ctx.restore();
};

export const drawShriekWave = (ctx: CanvasRenderingContext2D, p: Entity) => {
    const maxDur = p.maxDuration || 40;
    const curDur = p.duration || 40;
    const progress = 1 - (curDur / maxDur);
    const radius = p.radius + (progress * 300);

    ctx.save(); ctx.translate(p.pos.x, p.pos.y); ctx.scale(1, 0.5);
    ctx.beginPath(); ctx.arc(5, 0, radius, 0, Math.PI * 2); ctx.lineWidth = 15; ctx.strokeStyle = `rgba(255, 0, 0, ${0.8 - progress})`; ctx.stroke();
    ctx.beginPath(); ctx.arc(-5, 0, radius, 0, Math.PI * 2); ctx.lineWidth = 15; ctx.strokeStyle = `rgba(0, 0, 255, ${0.8 - progress})`; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, radius * 0.95, 0, Math.PI * 2); ctx.lineWidth = 8; ctx.strokeStyle = `rgba(255, 255, 255, ${1 - progress})`; ctx.stroke();
    ctx.restore();
};
