/**
 * Mage Renderer - 玄门角色渲染模块
 */

import { Entity } from '@/types';

// =====================================================================
// PALETTE
// =====================================================================
const XUANMEN_PALETTE = {
    SKIN: '#fce7cf',
    HAIR: '#1e1b4b',
    ROBE_DARK: '#172554',
    ROBE_MAIN: '#1e40af',
    ROBE_LIGHT: '#3b82f6',
    GOLD_DARK: '#b45309',
    GOLD_MAIN: '#f59e0b',
    GOLD_LIGHT: '#fcd34d',
    BELT: '#451a03',
    ACCENT_GREY: '#334155'
};

// ... Legacy ...
const drawXuanmenMountV2 = (ctx: CanvasRenderingContext2D, time: number) => {
    ctx.save(); ctx.translate(0, 32); ctx.scale(1, 0.45);
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(0, 0, 24, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
};
const drawXuanmenHighFidelityV5 = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => { };
const drawCultivatorAttackV5 = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => { };

// =====================================================================
// MAGIC CIRCLE RENDERER
// =====================================================================
const drawMagicCircle = (ctx: CanvasRenderingContext2D, circleImg: HTMLImageElement, time: number) => {
    if (!circleImg.complete || circleImg.naturalWidth === 0) return;

    ctx.save();
    ctx.translate(0, 15);

    const totalFrames = 30;
    const duration = 300; // Super Fast (30 frames in 0.3s) - Turbo Spin
    const frameIndex = Math.floor((time % duration) / duration * totalFrames);

    const cols = 5;
    const fw = circleImg.naturalWidth / cols;
    const fh = circleImg.naturalHeight / 6;

    const col = frameIndex % cols;
    const row = Math.floor(frameIndex / cols);

    ctx.scale(1, 0.6);
    // [USER REQUEST] Self-rotation
    // Multiply time by a small factor for speed. 
    // Positive = Clockwise, Negative = Counter
    const rotation = time * 0.002;
    ctx.rotate(rotation);

    ctx.globalCompositeOperation = 'lighter';

    const size = 140;
    ctx.drawImage(circleImg, col * fw, row * fh, fw, fh, -size / 2, -size / 2, size, size);

    ctx.restore();
};


// =====================================================================
// MAIN DRAW ENTRY
// =====================================================================

const CHAR_ASSETS = {
    FRONT: new Image(),
    BACK: new Image(),
    RIGHT: new Image(),
    CAST_1: new Image(),
    CAST_2: new Image(),
    CAST_3: new Image(),
    CAST_4: new Image(),
    STRIP_FRONT: new Image(),
    STRIP_BACK: new Image(),
    STRIP_SIDE: new Image(),
    SKILLS: [new Image(), new Image(), new Image(), new Image()],
    MAGIC_CIRCLE: new Image()
};

let assetsLoaded = false;
const initAssets = () => {
    if (assetsLoaded) return;

    CHAR_ASSETS.FRONT.src = '/assets/玄士建模/processed/mage_front.png';
    CHAR_ASSETS.BACK.src = '/assets/玄士建模/processed/mage_back.png';
    CHAR_ASSETS.RIGHT.src = '/assets/玄士建模/processed/mage_right.png';

    CHAR_ASSETS.CAST_1.src = '/assets/玄士建模/processed/mage_cast_1.png';
    CHAR_ASSETS.CAST_2.src = '/assets/玄士建模/processed/mage_cast_2.png';
    CHAR_ASSETS.CAST_3.src = '/assets/玄士建模/processed/mage_cast_3.png';
    CHAR_ASSETS.CAST_4.src = '/assets/玄士建模/processed/mage_cast_4.png';

    CHAR_ASSETS.STRIP_FRONT.src = '/assets/玄士建模/processed/walk_front_strip.png';
    CHAR_ASSETS.STRIP_BACK.src = '/assets/玄士建模/processed/walk_back_strip.png';
    CHAR_ASSETS.STRIP_SIDE.src = '/assets/玄士建模/processed/walk_side_strip.png';

    for (let i = 0; i < 4; i++) {
        CHAR_ASSETS.SKILLS[i].src = `/assets/玄士建模/processed/mage_skill${i + 1}.png`;
    }

    // Magic Circle (Aligned)
    CHAR_ASSETS.MAGIC_CIRCLE.src = '/assets/vfx/magic_circle_aligned.png';

    assetsLoaded = true;
};

export const drawXuanmenSprite = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    initAssets();
    ctx.save();

    // 1. Draw Magic Circle
    if (CHAR_ASSETS.MAGIC_CIRCLE.complete) {
        drawMagicCircle(ctx, CHAR_ASSETS.MAGIC_CIRCLE, time);
    }

    // 2. Global Hover
    const t = time * 0.003;
    const hover = Math.sin(t) * 4 - 8;
    ctx.translate(0, hover);

    // 3. Direction Logic
    // entity.facing is set by CombatSystem on every attack (line 1182) to face the mouse.
    // During attack, we must trust it. During idle/move, we use velocity.
    let dir = entity.facing || 1;

    const isAttacking = entity.attackAnim && entity.attackAnim > 0;

    let sprite = CHAR_ASSETS.FRONT;
    let customScale = 0.28;
    let shouldFlip = false;
    let useStrip = false;
    let currentFrameIndex = 0;

    // [FIX] Mage uses skillState, NOT swordsmanState (that's for Samurai)
    const skillState = entity.skillState;
    const isSkillActive = skillState && (skillState.state === 'CHARGING' || skillState.state === 'AIMING');

    if (isSkillActive || isAttacking) {
        // --- ATTACK STATE ---
        // Map skillId to specific CAST sprite
        if (skillState?.skillId === 'x4') {
            sprite = CHAR_ASSETS.CAST_4;
            // customScale = 0.32; // Overridden below
        } else if (skillState?.skillId === 'x3') {
            sprite = CHAR_ASSETS.CAST_3;
        } else if (skillState?.skillId === 'x2') {
            sprite = CHAR_ASSETS.CAST_2;
        } else if (skillState?.skillId === 'x1') {
            sprite = CHAR_ASSETS.CAST_1;
        } else {
            // Basic Attack (no skillState)
            sprite = CHAR_ASSETS.CAST_1;
        }

        if (dir < 0) shouldFlip = true;

        if (skillState?.skillId === 'x4') {
            // Shake for Ult
            ctx.translate((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3);
            // S4 Ult Scale (Larger than normal)
            // Normal is 0.28 * 0.9 = 0.252
            // Ult was 0.35, let's keep it relatively larger -> 0.30
            customScale = 0.30;
        } else {
            // [USER REQUEST] Attack 0.9x (Base 0.28 * 0.9 = 0.252)
            customScale = 0.252;
            // Subtle shake for others
            ctx.translate((Math.random() - 0.5) * 1, (Math.random() - 0.5) * 1);
        }

    } else {
        // --- MOVEMENT/IDLE STATE ---
        // [USER REQUEST] Idle 0.9x (Base 0.28 * 0.9 = 0.252)
        customScale = 0.252;

        // Always Floating Front View
        useStrip = true;
        currentFrameIndex = 0;

        sprite = CHAR_ASSETS.STRIP_FRONT;

        // Horizontal Flip
        const vx = entity.velocity?.x || 0;
        if (vx < 0) shouldFlip = true;
    }

    // 4. Render
    if (sprite.complete && sprite.naturalWidth > 0) {
        ctx.save();

        let sw, sh, sx, sy;

        if (useStrip) {
            const totalFrames = 4;
            const fullHeight = sprite.naturalHeight;
            const frameWidth = sprite.naturalWidth / totalFrames;

            sw = frameWidth;
            sh = fullHeight;
            sx = currentFrameIndex * frameWidth;
            sy = 0;

        } else {
            sw = sprite.naturalWidth;
            sh = sprite.naturalHeight;
            sx = 0;
            sy = 0;
        }

        const W = sw * customScale;
        const H = sh * customScale;


        // NOTE: renderSystem.ts Line 392 already applies ctx.scale(facing, 1)
        // So we do NOT need to flip here - just draw normally
        ctx.drawImage(sprite, sx, sy, sw, sh, -W / 2, -H + 10, W, H);

        ctx.restore();
    }

    ctx.restore();
};
