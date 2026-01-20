import { Entity } from '@/types';

// Sprite System
const spriteParams = {
    loaded: false,
    processed: false,
    image: null as HTMLImageElement | HTMLCanvasElement | null,
    src: '/assets/bosses/toxic-titan/sprites.png',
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

export const drawToxicTitan = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    loadSprite();

    // Fallback
    if (!spriteParams.loaded || !spriteParams.image) {
        ctx.save(); ctx.translate(0, 30); ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.arc(0, 0, 40, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        return;
    }

    ctx.save();
    const scale = 3.5;
    ctx.scale(scale, scale);

    const mods = (entity.modifiers || {}) as any;
    // Heavy breathing hover
    const hover = Math.sin(time * 0.002) * 2;
    ctx.translate(0, hover - 5);

    // Shadow
    ctx.save(); ctx.scale(1, 0.4); ctx.translate(0, 35);
    const shadowR = 16 + (hover * 0.1);
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.arc(0, 0, shadowR, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // 1. Determine Row (Action)
    // Row 0: Idle, Row 1: Move, Row 2: Smash (Attack), Row 3: Spew (Cast)
    let row = 0;
    const speed = Math.hypot(entity.velocity?.x || 0, entity.velocity?.y || 0);

    if (mods.animState === 'SPEW' || mods.activeSkill === 'TOXIC_SPEW') {
        row = 3;
    } else if (mods.animState === 'SMASH' || mods.activeSkill === 'TITAN_SMASH') {
        row = 2;
    } else if (speed > 0.1) {
        row = 1;
    } else {
        row = 0;
    }

    // 2. Col (Direction)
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

    // Visual Polish: Lumbering Shake
    if (row === 1) {
        const shake = Math.sin(time * 0.05) * 1;
        ctx.rotate(shake * 0.02);
    }

    // Draw Sprite
    const img = spriteParams.image!;
    const totalW = 'naturalWidth' in img ? img.naturalWidth : img.width;
    const totalH = 'naturalHeight' in img ? img.naturalHeight : img.height;

    const fW = totalW / spriteParams.cols;
    const fH = totalH / spriteParams.rows;

    const dW = 64;
    const dH = 64;

    ctx.drawImage(img, col * fW, row * fH, fW, fH, -dW / 2, -dH / 2 - 15, dW, dH);

    // [Effect] Radioactive Leak
    if (row === 3 || Math.random() < 0.05) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = '#39ff14';
        ctx.beginPath();
        ctx.arc((Math.random() - 0.5) * 30, (Math.random() - 0.5) * 30 - 20, Math.random() * 3, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();

    // [VISUAL UPGRADE] Earth Fissure for Titan Smash
    // Rendered AFTER restore to be in world coordinates (if we weren't already translated)
    // Actually we are inside a function that doesn't own the transform matrix fully usually, 
    // but the previous code did ctx.scale(3.5) and translated.
    // We want the fissure to be on the ground, growing out.

    // We need to re-apply basic transform for position but NOT the bobbing/scaling for the fissure
    // Ideally fissures are static on ground, but here we attach them to boss for simplicity of "channeling"
    if (mods.animState === 'SMASH' || mods.activeSkill === 'TITAN_SMASH') {
        ctx.save();
        ctx.translate(0, 40); // Feet level relative to boss center (unscaled)

        // Import dynamically to avoid top-level cyclic deps if any (though unlikely here)
        // Note: In real execution, imports are hoisted. We'll use the imported function.
        // We need to import drawFissure at top of file.

        const smashProgress = (Math.sin(time * 0.01) + 1) / 2; // Pulsing 0-1

        // 3-Way Fissure
        for (let i = 0; i < 3; i++) {
            const angle = (i * (Math.PI * 2 / 3)) + time * 0.001;
            drawFissure(ctx, { x: 0, y: 0 }, 120, angle, 0.8 + smashProgress * 0.2, '#bef264', '#ecfccb');
        }
        ctx.restore();
    }
};

import { drawFissure } from '../core/BossVfxRenderer';
