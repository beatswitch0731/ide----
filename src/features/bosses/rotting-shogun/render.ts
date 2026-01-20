/**
 * Rotting Shogun Boss - Rendering
 * 腐朽将军渲染逻辑
 */

import { Entity } from '@/types';

// Sprite System
const spriteParams = {
    loaded: false,
    processed: false,
    image: null as HTMLImageElement | HTMLCanvasElement | null,
    src: '/assets/bosses/rotting-shogun/sprites.png',
    rows: 4,
    cols: 4
};

const loadSprite = () => {
    if (spriteParams.loaded || spriteParams.image) return;
    const img = new Image();
    img.src = spriteParams.src;
    img.onload = () => {
        processSpriteTransparency(img);
    };
};

const processSpriteTransparency = (img: HTMLImageElement) => {
    const canvas = document.createElement('canvas');
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(img, 0, 0);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;

    // Adaptive Chroma Key: Sample Top-Left Pixel
    const bgR = data[0];
    const bgG = data[1];
    const bgB = data[2];
    const threshold = 30;

    for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];

        if (Math.abs(r - bgR) < threshold &&
            Math.abs(g - bgG) < threshold &&
            Math.abs(b - bgB) < threshold) {
            data[i + 3] = 0; // Alpha = 0
        }
    }

    ctx.putImageData(imageData, 0, 0);
    spriteParams.image = canvas;
    spriteParams.loaded = true;
    spriteParams.processed = true;
};

export const drawRottingShogun = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    loadSprite();

    // Fallback if not loaded
    if (!spriteParams.loaded || !spriteParams.image) {
        // Simple Shadow Fallback
        ctx.save(); ctx.translate(0, 20); ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        return;
    }

    ctx.save();
    const scale = 2.8;
    ctx.scale(scale, scale);

    const mods = (entity.modifiers || {}) as any;
    const hover = Math.sin(time * 0.003) * 5;
    ctx.translate(0, hover - 10);

    // Shadow
    ctx.save(); ctx.scale(1, 0.5); ctx.translate(0, 25);
    const shadowR = 14 + (hover * 0.2);
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.arc(0, 0, shadowR, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // 1. Determine Row (Action)
    // Row 0: Idle, Row 1: Move, Row 2: Slash (Attack), Row 3: Summon (Cast)
    let row = 0;
    const speed = Math.hypot(entity.velocity?.x || 0, entity.velocity?.y || 0);

    if (mods.animState === 'SUMMON' || mods.activeSkill === 'SOUL_VORTEX') {
        row = 3;
    } else if (mods.animState === 'SLASH' || mods.animState === 'BLOCK' || mods.activeSkill === 'VOID_SLASH') {
        row = 2;
    } else if (speed > 0.1) {
        row = 1;
    } else {
        row = 0;
    }

    // 2. Determine Column (Direction)
    let col = 0;
    let angle = 0;
    if (entity.velocity && speed > 0.1) {
        angle = Math.atan2(entity.velocity.y, entity.velocity.x);
    } else if (entity.facing) {
        angle = entity.facing > 0 ? 0 : Math.PI;
    }
    const deg = angle * (180 / Math.PI);

    if (deg > -45 && deg <= 45) col = 2; // Right
    else if (deg > 45 && deg <= 135) col = 0; // Front (Down)
    else if (deg > 135 || deg <= -135) col = 1; // Left
    else col = 3; // Back (Up)

    // Visual Polish: Bobbing
    const wingFlap = Math.cos(time * 0.01);
    ctx.translate(0, wingFlap * 1);

    // Draw Sprite
    const img = spriteParams.image!;
    const totalW = 'naturalWidth' in img ? img.naturalWidth : img.width;
    const totalH = 'naturalHeight' in img ? img.naturalHeight : img.height;

    const fW = totalW / spriteParams.cols;
    const fH = totalH / spriteParams.rows;

    // Size tuning
    const dW = 64;
    const dH = 64;

    ctx.drawImage(img, col * fW, row * fH, fW, fH, -dW / 2, -dH / 2 - 15, dW, dH);

    // [Effect] Necrotic Eye Glow
    if (row === 0 || row === 2) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.8 + Math.sin(time * 0.05) * 0.2;
        ctx.fillStyle = (entity as any).isPhase2 ? '#ef4444' : '#22c55e'; // Red in P2, Green in P1

        // Approximate eye positions based on facing
        if (col === 0) { // Front
            ctx.beginPath(); ctx.arc(-5, -22, 1.5, 0, Math.PI * 2); ctx.arc(5, -22, 1.5, 0, Math.PI * 2); ctx.fill();
        } else if (col === 1) { // Left
            ctx.beginPath(); ctx.arc(-8, -22, 1.5, 0, Math.PI * 2); ctx.fill();
        } else if (col === 2) { // Right
            ctx.beginPath(); ctx.arc(8, -22, 1.5, 0, Math.PI * 2); ctx.fill();
        }
    }

    ctx.restore();
};

// Projectile Renderers
export const drawShogunSlash = (ctx: CanvasRenderingContext2D, p: Entity) => {
    const progress = 1 - (p.duration || 20) / (p.maxDuration || 20);
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    ctx.globalCompositeOperation = 'lighter';
    const color = (p as any).color || '#a855f7';

    // [VISUAL UPGRADE] Ink Stroke Trail
    // Use bezier-like ink render
    drawInkStroke(ctx, { x: -200, y: 0 }, { x: 200, y: 0 }, 20 * (1 - progress), color);

    // Impact Flash at start
    if (progress < 0.2) {
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.moveTo(-200, -2);
        ctx.lineTo(200, 0);
        ctx.lineTo(-200, 2);
        ctx.fill();
    }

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

import { drawInkStroke } from '../core/BossVfxRenderer';
