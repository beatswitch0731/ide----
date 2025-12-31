/**
 * Mage Renderer - 玄门角色渲染模块
 * 
 * 包含：
 * - 调色板定义
 * - V5 高保真模型 (High Fidelity)
 * - V5 攻击姿态
 * - 飞行法宝 (Mount)
 */

import { Entity } from '@/types';

// =====================================================================
// PALETTE
// =====================================================================
// 🎨 提取自图1的高级配色板
const XUANMEN_PALETTE = {
    SKIN: '#fce7cf',
    HAIR: '#1e1b4b', // 深蓝黑
    ROBE_DARK: '#172554', // 内衬深蓝
    ROBE_MAIN: '#1e40af', // 主色蓝
    ROBE_LIGHT: '#3b82f6', // 高光蓝
    GOLD_DARK: '#b45309', // 金边暗部
    GOLD_MAIN: '#f59e0b', // 金边亮部
    GOLD_LIGHT: '#fcd34d', // 金色高光
    BELT: '#451a03',      // 皮带
    ACCENT_GREY: '#334155' // 护甲灰
};

// =====================================================================
// MOUNT: 飞行法宝 V2
// =====================================================================
// 🎨 玄门飞行法宝 V2 (2.5D Stereoscopic Golden Bagua Disk)
const drawXuanmenMountV2 = (ctx: CanvasRenderingContext2D, time: number) => {
    ctx.save();
    ctx.translate(0, 32); // Base position
    const hover = Math.sin(time * 0.005) * 3;
    ctx.translate(0, hover);

    // Perspective (Flat disk)
    ctx.scale(1, 0.45);

    // --- 1. 2.5D 厚度 (Thickness/Side) ---
    // Stack multiple layers to create volume
    const thickness = 6;
    const radius = 24;

    // Bottom Shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.beginPath(); ctx.ellipse(0, thickness + 10, radius * 1.2, radius * 1.2, 0, 0, Math.PI * 2); ctx.fill();

    // Side Layers (Dark Gold -> Light Gold)
    for (let i = 0; i < thickness; i++) {
        const yOff = thickness - i;
        ctx.fillStyle = i === 0 ? '#b45309' : (i < 3 ? '#d97706' : '#f59e0b'); // Amber-700 -> 600 -> 500
        ctx.beginPath();
        ctx.ellipse(0, yOff, radius, radius, 0, 0, Math.PI * 2);
        ctx.fill();
        // Rim Highlight on side
        if (i === thickness - 1) {
            ctx.strokeStyle = '#fef3c7'; ctx.lineWidth = 1; ctx.stroke();
        }
    }

    // --- 2. 顶面 (Top Face) ---
    // Main Surface
    ctx.fillStyle = 'rgba(251, 191, 36, 0.9)'; // Amber-400
    ctx.beginPath(); ctx.ellipse(0, 0, radius, radius, 0, 0, Math.PI * 2); ctx.fill();
    // Inner dark ring
    ctx.fillStyle = 'rgba(69, 26, 3, 0.8)'; // Dark Brown center
    ctx.beginPath(); ctx.ellipse(0, 0, radius * 0.8, radius * 0.8, 0, 0, Math.PI * 2); ctx.fill();

    // Rotating Runes (Bagua)
    ctx.save();
    ctx.rotate(time * 0.002);
    ctx.strokeStyle = '#fef3c7'; // Light Yellow lines
    ctx.lineWidth = 2;

    // Octogon
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const x = Math.cos(ang) * (radius * 0.7);
        const y = Math.sin(ang) * (radius * 0.7);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();

    // Inner details (Trigrams)
    ctx.lineWidth = 1;
    for (let i = 0; i < 8; i++) {
        ctx.save();
        ctx.rotate((i / 8) * Math.PI * 2);
        ctx.translate(radius * 0.5, 0);
        // Draw 3 lines (Trigram representation)
        ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(6, -3); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(6, 0); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, 3); ctx.lineTo(6, 3); ctx.stroke();
        ctx.restore();
    }
    ctx.restore();

    // --- 3. 核心 (Core Crystal) ---
    // Floating crystal in center
    ctx.save();
    const crystalHover = Math.sin(time * 0.01) * 5; // Fast bob
    ctx.translate(0, crystalHover - 5); // Pop out
    // 2.5D Crystal? Just a bright diamond
    ctx.fillStyle = '#fffbeb';
    ctx.shadowBlur = 10; ctx.shadowColor = '#fbbf24';
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(6, 0); ctx.lineTo(0, 8); ctx.lineTo(-6, 0); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.restore();

    // --- 4. 环绕粒子 (Orbiting Particles) ---
    // 3D Orbit effect
    ctx.save();
    // No scale here to keep particles round? No, keep scale for orbit path.
    // Orbit path visual
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.3)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(0, 0, radius * 1.6, radius * 1.6, 0, 0, Math.PI * 2); ctx.stroke();

    const pCount = 3;
    for (let i = 0; i < pCount; i++) {
        const offset = (i / pCount) * Math.PI * 2;
        const pAng = time * 0.003 + offset;
        const px = Math.cos(pAng) * (radius * 1.6);
        const py = Math.sin(pAng) * (radius * 1.6);

        // Z-sorting: if py < 0 (back), draw dim. if py > 0 (front), draw bright.
        const isFront = py > 0;
        const pSize = isFront ? 3 : 2;
        ctx.fillStyle = isFront ? '#fbbf24' : '#b45309';

        ctx.beginPath(); ctx.arc(px, py, pSize, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    ctx.restore();
};

// =====================================================================
// MODEL V5: High Fidelity
// =====================================================================
// 🎨 玄门待机/移动 V5 (Final Polish: Slimmer, Windy, Shorter Ribbons)
const drawXuanmenHighFidelityV5 = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    ctx.save();

    // Draw Mount (Underlay) - V2 (2.5D)
    drawXuanmenMountV2(ctx, time);

    const P = XUANMEN_PALETTE;

    // 呼吸动画 (Up/Down)
    const breathY = Math.sin(time * 0.003) * 1.5;
    ctx.translate(0, breathY);

    // 风场 (Wind Effect) - 统一的摆动参数
    const windBase = Math.sin(time * 0.004);
    const windStrong = Math.sin(time * 0.006) * 1.5;

    const dir = entity.facing && entity.facing < 0 ? -1 : 1;
    if (dir < 0) ctx.scale(-1, 1);

    // --- 1. 后层 (Back Layer) ---

    // 头带 (Shorter & Flowing)
    ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.strokeStyle = P.ROBE_DARK;
    // Length reduced, control points adjusted
    const ribSway = windStrong * 3;
    ctx.beginPath(); ctx.moveTo(-12, -37); ctx.bezierCurveTo(-25, -35, -35 + ribSway, -25, -40 + ribSway, -10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(12, -37); ctx.bezierCurveTo(25, -35, 35 + ribSway, -25, 40 + ribSway, -10); ctx.stroke();

    // 后摆 (Back Coat Tail) - Narrower, not a cape
    ctx.fillStyle = '#172554';
    ctx.beginPath();
    ctx.moveTo(-10, -10);
    ctx.lineTo(10, -10);
    ctx.lineTo(14 + windBase * 2, 25);
    ctx.lineTo(-14 + windBase * 2, 25);
    ctx.fill();

    // --- 2. 下半身 (Legs) - Splayed Stance (外八字) ---
    ctx.fillStyle = '#1e293b';
    // Legs slightly wider at bottom
    ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(-9, 28); ctx.lineTo(-4, 28); ctx.lineTo(-1, 0); ctx.fill();
    ctx.beginPath(); ctx.moveTo(5, 0); ctx.lineTo(9, 28); ctx.lineTo(4, 28); ctx.lineTo(1, 0); ctx.fill();

    // 战靴 (Upturned & Rotated) - BIGGER
    const drawRefBoot = (x: number, isLeft: boolean) => {
        ctx.save();
        ctx.translate(x, 28);
        const angle = isLeft ? -0.3 : 0.3; // ~17 degrees splay
        ctx.rotate(angle);

        ctx.fillStyle = '#0f172a';
        // Base: Wider (-6 to 6), Taller (0 to 4)
        ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.lineTo(6, 4); ctx.lineTo(-6, 4); ctx.fill();

        // Toe tip (Big Curve)
        if (isLeft) {
            // Point Left: Larger curve
            ctx.beginPath(); ctx.moveTo(-5, 4); ctx.quadraticCurveTo(-9, -2, -10, -4); ctx.lineTo(-6, 4); ctx.fill();
        } else {
            // Point Right
            ctx.beginPath(); ctx.moveTo(5, 4); ctx.quadraticCurveTo(9, -2, 10, -4); ctx.lineTo(6, 4); ctx.fill();
        }

        ctx.strokeStyle = P.GOLD_DARK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.stroke();
        ctx.restore();
    };
    drawRefBoot(-6, true);
    drawRefBoot(6, false);


    // --- 3. 躯干与外袍 (Torso & Robe) - Slimmer Profile ---
    const torsoW = 11; // Broader Chest

    // 主袍
    ctx.fillStyle = P.ROBE_MAIN;
    ctx.fillRect(-torsoW, -30, torsoW * 2, 30);

    // 侧摆 (Side Flaps) - 随风摆动
    // 左
    const flapSway = windBase * 2;
    ctx.beginPath();
    ctx.moveTo(-torsoW, -5);
    ctx.lineTo(-torsoW - 6 + flapSway, 22); // Flared out + wind
    ctx.lineTo(-5 + flapSway, 20);
    ctx.lineTo(-5, -5);
    ctx.fill();
    ctx.strokeStyle = P.GOLD_MAIN; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-torsoW, -5); ctx.lineTo(-torsoW - 6 + flapSway, 22); ctx.lineTo(-5 + flapSway, 20); ctx.lineTo(-5, 10); ctx.stroke();
    // 装饰
    ctx.fillStyle = P.GOLD_LIGHT; ctx.fillRect(-torsoW - 2 + flapSway, 18, 2, 2);

    // 右
    ctx.fillStyle = P.ROBE_MAIN;
    ctx.beginPath();
    ctx.moveTo(torsoW, -5);
    ctx.lineTo(torsoW + 6 + flapSway, 22);
    ctx.lineTo(5 + flapSway, 20);
    ctx.lineTo(5, -5);
    ctx.fill();
    ctx.strokeStyle = P.GOLD_MAIN; ctx.beginPath(); ctx.moveTo(torsoW, -5); ctx.lineTo(torsoW + 6 + flapSway, 22); ctx.lineTo(5 + flapSway, 20); ctx.lineTo(5, 10); ctx.stroke();
    ctx.fillStyle = P.GOLD_LIGHT; ctx.fillRect(torsoW + 2 + flapSway, 18, 2, 2);

    // 垂带 (Hanging Strips from Belt) - NEW Dynamic Detail
    ctx.fillStyle = '#94a3b8'; // Silver/Grey Strips from ref
    ctx.beginPath(); ctx.moveTo(-6, -5); ctx.quadraticCurveTo(-8 + windStrong, 10, -7 + windStrong * 1.5, 20); ctx.lineTo(-4 + windStrong * 1.5, 20); ctx.quadraticCurveTo(-5 + windStrong, 10, -3, -5); ctx.fill();
    ctx.beginPath(); ctx.moveTo(6, -5); ctx.quadraticCurveTo(8 + windStrong, 10, 7 + windStrong * 1.5, 20); ctx.lineTo(4 + windStrong * 1.5, 20); ctx.quadraticCurveTo(5 + windStrong, 10, 3, -5); ctx.fill();

    // 中央垂片 (Central Panel)
    ctx.fillStyle = P.ROBE_DARK;
    ctx.beginPath(); ctx.moveTo(-4, -5); ctx.lineTo(4, -5); ctx.lineTo(5 + windBase, 16); ctx.lineTo(0 + windBase, 19); ctx.lineTo(-5 + windBase, 16); ctx.fill();
    ctx.strokeStyle = P.GOLD_LIGHT; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-4, -5); ctx.lineTo(-5 + windBase, 16); ctx.lineTo(0 + windBase, 19); ctx.lineTo(5 + windBase, 16); ctx.lineTo(4, -5); ctx.stroke();


    // --- 4. 领口与肩甲 (Slimmer) ---

    // 立领
    ctx.fillStyle = '#e2e8f0';
    ctx.beginPath(); ctx.moveTo(-5, -30); ctx.lineTo(5, -30); ctx.lineTo(7, -34); ctx.lineTo(-7, -34); ctx.fill();
    ctx.fillStyle = P.ROBE_DARK;
    ctx.beginPath(); ctx.moveTo(-8, -30); ctx.lineTo(-6, -30); ctx.lineTo(-7, -35); ctx.lineTo(-9, -33); ctx.fill();
    ctx.beginPath(); ctx.moveTo(8, -30); ctx.lineTo(6, -30); ctx.lineTo(7, -35); ctx.lineTo(9, -33); ctx.fill();
    // 交领
    ctx.strokeStyle = P.GOLD_MAIN; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-5, -30); ctx.lineTo(0, -20); ctx.lineTo(5, -30); ctx.stroke();

    // 腰带 (Slimmer)
    ctx.fillStyle = '#451a03';
    ctx.fillRect(-torsoW - 1, -8, torsoW * 2 + 2, 5);
    ctx.fillStyle = P.GOLD_MAIN;
    ctx.fillRect(-torsoW - 1, -8, torsoW * 2 + 2, 1);
    ctx.fillRect(-torsoW - 1, -3, torsoW * 2 + 2, 1);
    ctx.beginPath(); ctx.arc(0, -5.5, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(0, -5.5, 2, 0, Math.PI * 2); ctx.fill();


    // 肩甲 (Layered)
    const drawLayeredPauldron = (x: number) => {
        const d = x > 0 ? 1 : -1;
        // Adjusted for slimmer shoulders
        ctx.fillStyle = P.ROBE_DARK;
        ctx.beginPath(); ctx.moveTo(x, -30); ctx.lineTo(x + d * 14, -30); ctx.lineTo(x + d * 12, -20); ctx.lineTo(x, -20); ctx.fill();
        ctx.fillStyle = P.ACCENT_GREY;
        ctx.beginPath(); ctx.moveTo(x, -30); ctx.lineTo(x + d * 12, -30); ctx.lineTo(x + d * 10, -22); ctx.lineTo(x, -22); ctx.fill();
        ctx.strokeStyle = P.GOLD_LIGHT; ctx.lineWidth = 1; ctx.stroke();
    };
    drawLayeredPauldron(-torsoW);
    drawLayeredPauldron(torsoW);


    // --- 5. 袖子 (Slimmer Bell) ---
    const drawSleeve = (isLeft: boolean) => {
        const d = isLeft ? -1 : 1;
        const armWave = Math.sin(time * 0.005 + (isLeft ? 0 : 3)) * 1.5; // Asym sway
        ctx.fillStyle = P.ROBE_MAIN;
        ctx.beginPath();
        const sx = d * 14;
        ctx.moveTo(sx, -26);
        ctx.quadraticCurveTo(d * (28 + armWave), -15, d * (24 + armWave), 2);
        ctx.lineTo(d * (16 + armWave), -2);
        ctx.lineTo(d * 10, -22);
        ctx.fill();

        ctx.strokeStyle = P.GOLD_MAIN; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(d * (28 + armWave), -15); ctx.lineTo(d * (24 + armWave), 2); ctx.stroke();

        ctx.fillStyle = P.SKIN;
        ctx.beginPath(); ctx.arc(d * (22 + armWave), -4, 2.5, 0, Math.PI * 2); ctx.fill();
    };
    drawSleeve(true);
    drawSleeve(false);


    // --- 6. 头部 (Head) - V2 Standard ---
    const headY = -39; // Slightly higher
    const headRadius = 8.5; // Slightly slimmer
    // Neck
    ctx.fillStyle = P.SKIN; ctx.beginPath(); ctx.moveTo(-3, -30); ctx.lineTo(3, -30); ctx.lineTo(3, headY + headRadius); ctx.lineTo(-3, headY + headRadius); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.1)'; ctx.fillRect(-3, -30, 6, 2);

    ctx.fillStyle = P.SKIN; ctx.beginPath(); ctx.ellipse(0, headY, headRadius, headRadius + 1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = P.HAIR; ctx.beginPath(); ctx.arc(0, headY - 2, 9, Math.PI, 0); ctx.fill(); // Hair
    ctx.beginPath(); ctx.moveTo(-8.5, headY - 2); ctx.lineTo(-9, headY + 4); ctx.lineTo(-8, headY + 8); ctx.lineTo(-7, headY + 4); ctx.lineTo(-6, headY - 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(8.5, headY - 2); ctx.lineTo(9, headY + 4); ctx.lineTo(8, headY + 8); ctx.lineTo(7, headY + 4); ctx.lineTo(6, headY - 2); ctx.fill();

    // Crown
    ctx.fillStyle = P.GOLD_MAIN; ctx.fillRect(-4, headY - 16, 8, 4);
    ctx.fillStyle = P.HAIR; ctx.beginPath(); ctx.arc(0, headY - 18, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = P.GOLD_LIGHT; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-10, headY - 16); ctx.lineTo(10, headY - 16); ctx.stroke();
    ctx.strokeStyle = P.ROBE_DARK; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(4, headY - 16); ctx.quadraticCurveTo(12, headY - 12, 14, headY + 5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-4, headY - 16); ctx.quadraticCurveTo(-12, headY - 12, -14, headY + 5); ctx.stroke();

    // Face
    ctx.fillStyle = '#0f172a'; ctx.lineWidth = 1; ctx.strokeStyle = '#0f172a';
    ctx.beginPath(); ctx.moveTo(-6, headY - 2); ctx.lineTo(-2, headY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, headY - 2); ctx.lineTo(2, headY); ctx.stroke();
    ctx.fillRect(-4, headY + 1, 2, 2); ctx.fillRect(2, headY + 1, 2, 2);
    ctx.fillStyle = '#854d0e'; ctx.fillRect(-1, headY + 5, 2, 1);

    ctx.restore();
};

// =====================================================================
// ATTACK POSE (V5)
// =====================================================================
// 🎨 玄门攻击姿态 V5 (Sync with Idle V5: High Fidelity, Micro-Stance)
const drawCultivatorAttackV5 = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    ctx.save();

    // Draw Mount (Underlay) - V2 (2.5D)
    drawXuanmenMountV2(ctx, time);

    const P = XUANMEN_PALETTE;

    // 震动
    const shake = Math.sin(time * 0.5) * 1;
    ctx.translate(shake, 0);

    const dir = entity.facing && entity.facing < 0 ? -1 : 1;
    if (dir < 0) ctx.scale(-1, 1);

    // 风场
    const windStrong = Math.sin(time * 0.008) * 2;


    // --- 1. 后层 (Back Layer) ---

    // 头带 (V5 Style - Short & Flowing)
    ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.strokeStyle = P.ROBE_DARK;
    const ribSway = windStrong * 4; // Faster movement in attack
    ctx.beginPath(); ctx.moveTo(-12, -37); ctx.bezierCurveTo(-30, -45, -45 + ribSway, -35, -50 + ribSway, -15); ctx.stroke(); // Creating a dynamic arc
    ctx.beginPath(); ctx.moveTo(12, -37); ctx.bezierCurveTo(30, -45, 45 + ribSway, -35, 50 + ribSway, -15); ctx.stroke();

    // 后臂 (Back Arm - Casting Mudra)
    ctx.save(); ctx.translate(-14, -30);
    ctx.rotate(-0.2); // Slightly back
    ctx.fillStyle = P.ROBE_MAIN;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-10, 10); ctx.lineTo(-5, 15); ctx.lineTo(0, 5); ctx.fill(); // Sleeve base
    // Wide Sleeve hanging down
    ctx.beginPath(); ctx.moveTo(-10, 10); ctx.quadraticCurveTo(-20, 20, -15, 30); ctx.lineTo(-5, 15); ctx.fill();
    ctx.fillStyle = P.SKIN; ctx.beginPath(); ctx.arc(-11, 11, 3, 0, Math.PI * 2); ctx.fill(); // Hand
    ctx.restore();

    // 后身/内衬
    ctx.fillStyle = '#172554';
    ctx.beginPath(); ctx.moveTo(-10, -10); ctx.lineTo(10, -10); ctx.lineTo(10, 25); ctx.lineTo(-10, 25); ctx.fill();


    // --- 2. 下半身 (Legs) - Separated Stance (分离站姿) ---
    // Stance: Wider and separated to avoid "glued" look
    ctx.fillStyle = '#1e293b';

    // Left Leg (Shifted Left)
    ctx.beginPath();
    ctx.moveTo(-7, 0);
    ctx.lineTo(-18, 25); // Outer
    ctx.lineTo(-11, 25); // Inner (Gap creates separation)
    ctx.lineTo(-3, 0);
    ctx.fill();

    // Right Leg (Shifted Right)
    ctx.beginPath();
    ctx.moveTo(7, 0);
    ctx.lineTo(18, 25);
    ctx.lineTo(11, 25);
    ctx.lineTo(3, 0);
    ctx.fill();

    // 战靴 (Big Boots from V5.2)
    const drawRefBoot = (x: number, isLeft: boolean) => {
        ctx.save();
        ctx.translate(x, 25); // Slightly higher due to knee bend? -> y=25
        const angle = isLeft ? -0.4 : 0.4; // Wider splay for attack (~23 deg)
        ctx.rotate(angle);

        ctx.fillStyle = '#0f172a';
        // Base
        ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.lineTo(6, 4); ctx.lineTo(-6, 4); ctx.fill();
        // Toe tip (Big Curve)
        if (isLeft) {
            ctx.beginPath(); ctx.moveTo(-5, 4); ctx.quadraticCurveTo(-9, -2, -10, -4); ctx.lineTo(-6, 4); ctx.fill();
        } else {
            ctx.beginPath(); ctx.moveTo(5, 4); ctx.quadraticCurveTo(9, -2, 10, -4); ctx.lineTo(6, 4); ctx.fill();
        }
        ctx.strokeStyle = P.GOLD_DARK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.stroke();
        ctx.restore();
    };
    drawRefBoot(-17, true);
    drawRefBoot(17, false);


    // --- 3. 躯干与外袍 (Torso) - V5 Broad ---
    const torsoW = 11;
    ctx.fillStyle = P.ROBE_MAIN;
    ctx.fillRect(-torsoW, -30, torsoW * 2, 30);

    // 侧摆 (Side Flaps) - Shortened to reveal legs
    // Left
    ctx.beginPath(); ctx.moveTo(-torsoW, -5); ctx.lineTo(-16, 14); ctx.lineTo(-8, 12); ctx.lineTo(-5, -5); ctx.fill();
    ctx.strokeStyle = P.GOLD_MAIN; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-torsoW, -5); ctx.lineTo(-16, 14); ctx.lineTo(-8, 12); ctx.lineTo(-8, 8); ctx.stroke();
    // Right
    ctx.beginPath(); ctx.moveTo(torsoW, -5); ctx.lineTo(16, 14); ctx.lineTo(8, 12); ctx.lineTo(5, -5); ctx.fill();
    ctx.strokeStyle = P.GOLD_MAIN; ctx.beginPath(); ctx.moveTo(torsoW, -5); ctx.lineTo(16, 14); ctx.lineTo(8, 12); ctx.lineTo(8, 8); ctx.stroke();

    // 中央垂片 - Shortened
    ctx.fillStyle = P.ROBE_DARK;
    ctx.beginPath(); ctx.moveTo(-4, -5); ctx.lineTo(4, -5); ctx.lineTo(5, 10); ctx.lineTo(0, 13); ctx.lineTo(-5, 10); ctx.fill();
    ctx.strokeStyle = P.GOLD_LIGHT; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-4, -5); ctx.lineTo(-5, 10); ctx.lineTo(0, 13); ctx.lineTo(5, 10); ctx.lineTo(4, -5); ctx.stroke();

    // --- 4. 细节 (Collar, Belt, Shoulder) ---
    // Collar
    ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.moveTo(-5, -30); ctx.lineTo(5, -30); ctx.lineTo(7, -34); ctx.lineTo(-7, -34); ctx.fill();
    ctx.fillStyle = P.ROBE_DARK;
    ctx.beginPath(); ctx.moveTo(-8, -30); ctx.lineTo(-6, -30); ctx.lineTo(-7, -35); ctx.lineTo(-9, -33); ctx.fill();
    ctx.beginPath(); ctx.moveTo(8, -30); ctx.lineTo(6, -30); ctx.lineTo(7, -35); ctx.lineTo(9, -33); ctx.fill();
    ctx.strokeStyle = P.GOLD_MAIN; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-5, -30); ctx.lineTo(0, -20); ctx.lineTo(5, -30); ctx.stroke();

    // Belt
    ctx.fillStyle = '#451a03'; ctx.fillRect(-torsoW - 1, -8, torsoW * 2 + 2, 5);
    ctx.fillStyle = P.GOLD_MAIN; ctx.fillRect(-torsoW - 1, -8, torsoW * 2 + 2, 1); ctx.fillRect(-torsoW - 1, -3, torsoW * 2 + 2, 1);
    ctx.beginPath(); ctx.arc(0, -5.5, 4, 0, Math.PI * 2); ctx.fill();

    // Shoulders
    const drawPauldron = (x: number) => {
        const d = x > 0 ? 1 : -1;
        ctx.fillStyle = P.ROBE_DARK; ctx.beginPath(); ctx.moveTo(x, -30); ctx.lineTo(x + d * 14, -30); ctx.lineTo(x + d * 12, -20); ctx.lineTo(x, -20); ctx.fill();
        ctx.fillStyle = P.ACCENT_GREY; ctx.beginPath(); ctx.moveTo(x, -30); ctx.lineTo(x + d * 12, -30); ctx.lineTo(x + d * 10, -22); ctx.lineTo(x, -22); ctx.fill();
        ctx.strokeStyle = P.GOLD_LIGHT; ctx.lineWidth = 1; ctx.stroke();
    };
    drawPauldron(-torsoW); drawPauldron(torsoW);


    // --- 5. 头部 (Head) - V5 Standard ---
    const headY = -39; const headRadius = 8.5;
    ctx.fillStyle = P.SKIN; ctx.beginPath(); ctx.moveTo(-3, -30); ctx.lineTo(3, -30); ctx.lineTo(3, headY + headRadius); ctx.lineTo(-3, headY + headRadius); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.1)'; ctx.fillRect(-3, -30, 6, 2);
    ctx.fillStyle = P.SKIN; ctx.beginPath(); ctx.ellipse(0, headY, headRadius, headRadius + 1, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = P.HAIR; ctx.beginPath(); ctx.arc(0, headY - 2, 9, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-8.5, headY - 2); ctx.lineTo(-9, headY + 4); ctx.lineTo(-8, headY + 8); ctx.lineTo(-7, headY + 4); ctx.lineTo(-6, headY - 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(8.5, headY - 2); ctx.lineTo(9, headY + 4); ctx.lineTo(8, headY + 8); ctx.lineTo(7, headY + 4); ctx.lineTo(6, headY - 2); ctx.fill();
    ctx.fillStyle = P.GOLD_MAIN; ctx.fillRect(-4, headY - 16, 8, 4);
    ctx.fillStyle = P.HAIR; ctx.beginPath(); ctx.arc(0, headY - 18, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = P.GOLD_LIGHT; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-10, headY - 16); ctx.lineTo(10, headY - 16); ctx.stroke();
    ctx.strokeStyle = P.ROBE_DARK; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(4, headY - 16); ctx.quadraticCurveTo(12, headY - 12, 14, headY + 5); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-4, headY - 16); ctx.quadraticCurveTo(-12, headY - 12, -14, headY + 5); ctx.stroke();
    ctx.fillStyle = '#0f172a'; ctx.lineWidth = 1; ctx.strokeStyle = '#0f172a';
    ctx.beginPath(); ctx.moveTo(-6, headY - 2); ctx.lineTo(-2, headY); ctx.stroke(); ctx.beginPath(); ctx.moveTo(6, headY - 2); ctx.lineTo(2, headY); ctx.stroke();
    ctx.fillRect(-4, headY + 1, 2, 2); ctx.fillRect(2, headY + 1, 2, 2);
    ctx.fillStyle = '#854d0e'; ctx.fillRect(-1, headY + 5, 2, 1);


    // --- 6. 前臂 & 法阵 (Magic) ---
    // Right Arm (Front) - Casting
    ctx.save(); ctx.translate(14, -30);
    ctx.rotate(Math.sin(time * 0.1) * 0.1);
    ctx.fillStyle = P.ROBE_MAIN;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(15, -15); ctx.lineTo(25, -10); ctx.lineTo(5, 5); ctx.fill(); // Sleeve
    ctx.strokeStyle = P.GOLD_MAIN; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(25, -10); ctx.lineTo(5, 5); ctx.stroke();
    ctx.fillStyle = P.SKIN; ctx.beginPath(); ctx.arc(22, -12, 3, 0, Math.PI * 2); ctx.fill(); // Hand
    ctx.restore();

    // Magic Circle
    ctx.save(); ctx.translate(40, -55); ctx.rotate(time * 0.05);
    ctx.shadowBlur = 10; ctx.shadowColor = P.GOLD_LIGHT;
    ctx.strokeStyle = P.GOLD_LIGHT; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1; ctx.beginPath(); ctx.rect(-12, -12, 24, 24); ctx.stroke();
    ctx.shadowBlur = 0; ctx.restore();

    ctx.restore();
};

// =====================================================================
// MAIN DRAW ENTRY
// =====================================================================
export const drawXuanmenSprite = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
    ctx.save();
    const t = time * 0.05;

    // Check if performing action - SIMPLIFIED: Only use attackAnim
    const isCasting = entity.attackAnim && entity.attackAnim > 0;
    // const castProgress = isCasting ? entity.attackAnim / (entity.maxAttackAnim || 24) : 0; // Unused in V5?

    const hover = Math.sin(t) * 3 - 5;
    ctx.translate(0, hover);

    // Palette (Taoist Blue/Gold) - Used internally by V5 via XUANMEN_PALETTE

    if (isCasting) {
        // High Quality Attack Pose with Magic Circle (v6) - V5 (Sync V5, Micro-Stance)
        drawCultivatorAttackV5(ctx, entity, time);
    } else {
        // High Quality Frontal Model - V5 (Slim, Windy, Full Detail)
        drawXuanmenHighFidelityV5(ctx, entity, time);
    }
    ctx.restore();
};
