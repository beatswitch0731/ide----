import { Entity } from '@/types';

// Sprite System
const spriteParams = {
    loaded: false,
    processed: false,
    image: null as HTMLImageElement | HTMLCanvasElement | null,
    src: '/assets/bosses/frost-heteromorph/sprites.png',
    rows: 4,
    cols: 4
};

const loadSprite = () => {
    if (spriteParams.loaded || spriteParams.image) return;
    const img = document.createElement('img');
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

    // === 像素级手术式抠图与边缘腐蚀 (Pixel-Level Surgical Slicing) ===
    const width = canvas.width;
    const height = canvas.height;

    // 1. 识别并标记背景像素 (根据品红色域: High R, Low G, High B)
    for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];

        // 针对压缩后的品红杂色进行宽阈值捕捉 (R>140, G<120, B>140)
        // 且 R+B 之和显著大于 G 的像素基本都是背景
        if ((r > 140 && b > 140 && g < 120) || (r > 200 && b > 200)) {
            data[i + 3] = 0; // 设为透明
        }
    }

    // 2. 边缘腐蚀算法 (Edge Erosion) - 彻底消灭 1px 紫色毛边
    // 原理：如果一个可见像素的“上下左右”邻居中有任何一个是背景（透明），
    // 那么该像素极大概率是带有背景杂色的边缘像素，直接将其剔除。
    const originalData = new Uint8ClampedArray(data);
    for (let y = 1; y < height - 1; y++) {
        for (let x = 1; x < width - 1; x++) {
            const idx = (y * width + x) * 4;

            if (originalData[idx + 3] > 0) { // 如果当前像素可见
                const up = ((y - 1) * width + x) * 4 + 3;
                const down = ((y + 1) * width + x) * 4 + 3;
                const left = (y * width + (x - 1)) * 4 + 3;
                const right = (y * width + (x + 1)) * 4 + 3;

                // 邻居发现透明 (背景)，则本像素设为透明
                if (originalData[up] === 0 || originalData[down] === 0 ||
                    originalData[left] === 0 || originalData[right] === 0) {
                    data[idx + 3] = 0;
                }
            }
        }
    }

    ctx.putImageData(imageData, 0, 0);
    spriteParams.image = canvas;
    spriteParams.loaded = true;
    spriteParams.processed = true;
};

export const drawFrostHeteromorph = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    loadSprite();

    // Fallback
    if (!spriteParams.loaded || !spriteParams.image) {
        ctx.save(); ctx.translate(0, -20); ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        return;
    }

    ctx.save();
    const scale = 2.4;
    ctx.scale(scale, scale);

    const mods = (entity.modifiers || {}) as any;
    // Glitchy hover
    const hover = Math.sin(time * 0.005) * 4 + (Math.random() > 0.95 ? (Math.random() - 0.5) * 5 : 0);
    ctx.translate(0, hover - 15);

    // Shadow (Small, detached)
    ctx.save(); ctx.scale(1, 0.4); ctx.translate(0, 40);
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.arc(0, 0, 10 + Math.sin(time * 0.01) * 2, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // 1. Determine Row
    // Row 0: Idle, Row 1: Move, Row 2: Attack, Row 3: Cast
    let row = 0;
    const speed = Math.hypot(entity.velocity?.x || 0, entity.velocity?.y || 0);

    if (mods.animState === 'CAST' || mods.activeSkill === 'ICE_NOVA') {
        row = 3;
    } else if (mods.animState === 'ATTACK' || mods.activeSkill === 'SPIKE_PROJECTION') {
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

    // Frost concept is abstract, but we still map turns
    if (deg > -45 && deg <= 45) col = 2; // Right
    else if (deg > 45 && deg <= 135) col = 0; // Front (Down)
    else if (deg > 135 || deg <= -135) col = 1; // Left
    else col = 3; // Back (Up)

    // Visual Polish: Glitch/Chromatic Aberration on Move
    if (row === 1 && Math.random() < 0.1) {
        ctx.translate((Math.random() - 0.5) * 4, 0); // Jitter
    }

    // Draw Sprite
    const img = spriteParams.image!;
    const totalW = 'naturalWidth' in img ? img.naturalWidth : img.width;
    const totalH = 'naturalHeight' in img ? img.naturalHeight : img.height;

    const fW = totalW / spriteParams.cols;
    const fH = totalH / spriteParams.rows;

    const dW = 64;
    const dH = 64;

    ctx.drawImage(img, col * fW, row * fH, fW, fH, -dW / 2, -dH / 2 - 5, dW, dH);

    // [Effect] Ice Particles
    if (time % 20 < 1) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.fillRect((Math.random() - 0.5) * 40, (Math.random() - 0.5) * 40, 2, 2);
    }

    ctx.restore();
};
