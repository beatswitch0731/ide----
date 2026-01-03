/**
 * Slash Effect Renderer - 斩击特效渲染模块
 * 
 * 职责: 渲染虚空斩、墨斩等斩击特效
 * 
 * 架构: Feature-Slice Design
 * 从 renderSystem.ts 迁移
 */

import { Entity } from '@/types';

// ============================================================
// 虚空斩
// ============================================================

/**
 * 绘制虚空斩效果
 * 紫色拖尾 + 白色主斩
 */
export const renderVoidSlash = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    const maxDur = 15; // 与 combatSystem 同步
    const progress = 1 - (p.duration! / maxDur);
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    ctx.rotate(p.rotation || 0);

    const w = p.radius * (1 + progress);

    // 简化拖尾
    ctx.fillStyle = 'rgba(124, 58, 237, 0.3)';
    for (let i = 0; i < 3; i++) {
        const offset = -i * 10 * progress;
        const spread = ((i * 17) % 20 - 10) * progress;
        ctx.fillRect(-20 + offset, spread - 2, 40, 4);
    }

    // 主斩 - 用明亮描边替代 shadowBlur
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-10, -w / 2);
    ctx.quadraticCurveTo(20, 0, -10, w / 2);
    ctx.quadraticCurveTo(40, 0, -10, -w / 2);
    ctx.fill();

    ctx.strokeStyle = '#d8b4fe';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
};

// 向后兼容导出
export const drawVoidSlash = renderVoidSlash;

// ============================================================
// 墨斩 (Ink Slash)
// ============================================================

/**
 * 绘制墨斩效果
 * 黑色墨水旋转 + 白色划痕
 */
export const renderInkSlash = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    const maxDur = 25;
    const progress = 1 - (p.duration! / maxDur);
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    ctx.rotate(p.rotation || 0);
    const r = p.radius * (0.8 + progress * 0.2);

    ctx.fillStyle = '#000000';
    ctx.beginPath();
    const points = 30;
    for (let i = 0; i <= points; i++) {
        const a = (i / points) * Math.PI * 2;
        const offset = Math.sin(a * 10 + time * 0.5) * 10;
        ctx.lineTo(Math.cos(a) * (r + offset), Math.sin(a) * (r + offset));
    }
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4 * (1 - progress);
    ctx.beginPath();
    ctx.moveTo(-r * 1.2, 0);
    ctx.lineTo(r * 1.2, 0);
    ctx.stroke();

    ctx.fillStyle = '#1e293b';
    for (let i = 0; i < 8; i++) {
        const a = Math.random() * Math.PI * 2;
        const d = r + Math.random() * 30;
        const s = 4 + Math.random() * 6;
        ctx.fillRect(Math.cos(a) * d, Math.sin(a) * d, s, s);
    }
    ctx.restore();
};

// 向后兼容导出
export const drawInkSlash = renderInkSlash;

// ============================================================
// 墨龙卷 (Ink Cyclone)
// ============================================================

/**
 * 绘制墨龙卷效果
 * 旋转墨池 + 刺状边缘
 */
export const renderInkCyclone = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    const maxDur = 25;
    const progress = 1 - (p.duration! / maxDur);
    const t = time;
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    ctx.rotate(t * 0.5);
    const r = p.radius * (0.5 + progress * 0.5);

    ctx.fillStyle = '#000';
    const spikes = 24;
    ctx.beginPath();
    for (let i = 0; i <= spikes; i++) {
        const angle = (i / spikes) * Math.PI * 2;
        const jitter = Math.sin(t + i * 5) * 10;
        const dist = r + jitter;
        ctx.lineTo(Math.cos(angle) * dist, Math.sin(angle) * dist);
    }
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#000';
    for (let i = 0; i < 8; i++) {
        const a = Math.random() * Math.PI * 2;
        const d = r + Math.random() * 40;
        const s = 4 + Math.random() * 6;
        ctx.fillRect(Math.cos(a) * d, Math.sin(a) * d, s, s);
    }
    ctx.restore();
};

// 向后兼容导出
export const drawInkCyclone = renderInkCyclone;

// ============================================================
// 风龙 (Wind Dragon)
// ============================================================

/**
 * 绘制风龙投射物
 * 绿色拖尾 + 龙形头部
 */
export const renderWindDragon = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    if (!p.trail) p.trail = [];
    p.trail.unshift({ x: p.pos.x, y: p.pos.y });
    if (p.trail.length > 30) p.trail.pop();

    ctx.save();
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = p.radius;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (p.trail.length > 2) {
        ctx.beginPath();
        ctx.moveTo(p.trail[0].x, p.trail[0].y);
        for (let i = 1; i < p.trail.length; i++) {
            const point = p.trail[i];
            const size = p.radius * (1 - i / p.trail.length);
            ctx.lineWidth = size;
            ctx.lineTo(point.x, point.y);
            if (i % 3 === 0) {
                ctx.save();
                ctx.translate(point.x, point.y);
                ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
                ctx.beginPath();
                ctx.arc(0, 0, size * 0.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
            }
        }
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#22c55e';
        ctx.stroke();
        ctx.shadowBlur = 0;
    }

    ctx.translate(p.pos.x, p.pos.y);
    const angle = Math.atan2(p.velocity.y, p.velocity.x);
    ctx.rotate(angle);

    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(-10, -15);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-10, 15);
    ctx.fill();

    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(-5, -5, 3, 0, Math.PI * 2);
    ctx.arc(5, 5, 2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ecfccb';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(10, 5);
    ctx.quadraticCurveTo(20, 10, 5, 20);
    ctx.moveTo(10, -5);
    ctx.quadraticCurveTo(20, -10, 5, -20);
    ctx.stroke();
    ctx.restore();
};

// 向后兼容导出
export const drawWindDragon = renderWindDragon;

// ============================================================
// 元素剑 (Elemental Sword)
// ============================================================

/**
 * 绘制元素飞剑
 * 支持 METAL, WOOD, WATER, FIRE, EARTH 五种形态
 */
export const renderElementalSword = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    ctx.rotate(p.rotation || 0);
    const length = 40;
    const width = 8;
    const element = p.element || 'METAL';

    const drawHandle = (color: string, guardColor: string, gripColor: string) => {
        ctx.fillStyle = guardColor;
        ctx.beginPath();
        ctx.moveTo(-width, 0);
        ctx.lineTo(width, 0);
        ctx.lineTo(0, 4);
        ctx.fill();
        ctx.fillStyle = color;
        ctx.fillRect(-2, 2, 4, 12);
        ctx.fillStyle = gripColor;
        ctx.fillRect(-2, 5, 4, 1);
        ctx.fillRect(-2, 9, 4, 1);
        ctx.fillStyle = guardColor;
        ctx.beginPath();
        ctx.arc(0, 14, 3, 0, Math.PI * 2);
        ctx.fill();
    };

    if (element === 'METAL') {
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#facc15';
        drawHandle('#e2e8f0', '#facc15', '#94a3b8');
        const grad = ctx.createLinearGradient(0, -length, 0, 0);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.5, '#e2e8f0');
        grad.addColorStop(1, '#94a3b8');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, -length);
        ctx.lineTo(width, 0);
        ctx.lineTo(0, 5);
        ctx.lineTo(-width, 0);
        ctx.fill();
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-1, -length * 0.8, 2, length * 0.8);
        if (Math.sin(time * 0.5) > 0.95) { // Smoother glint
            ctx.fillStyle = `rgba(255, 255, 255, ${Math.sin(time * 10) * 0.5 + 0.5})`;
            ctx.beginPath();
            ctx.arc(0, -length * 0.8, 3, 0, Math.PI * 2);
            ctx.fill();
        }
    } else if (element === 'WOOD') {
        ctx.shadowBlur = 5;
        ctx.shadowColor = '#22c55e';
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-2, 0, 4, 14);
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.ellipse(-5, 2, 4, 8, Math.PI / 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(5, 2, 4, 8, -Math.PI / 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(width, -10, 0, -length);
        ctx.quadraticCurveTo(-width, -10, 0, 0);
        ctx.stroke();
        ctx.fillStyle = '#4ade80';
        ctx.fill();
        ctx.fillStyle = '#facc15';
        for (let i = 0; i < 3; i++) {
            // Right Spikes
            ctx.beginPath();
            ctx.moveTo(width, -10 - i * 10);
            ctx.lineTo(width + 4, -10 - i * 10 - 2);
            ctx.lineTo(width, -10 - i * 10 - 4);
            ctx.fill();
            // [FIX] Left Spikes (Symmetry)
            ctx.beginPath();
            ctx.moveTo(-width, -10 - i * 10);
            ctx.lineTo(-width - 4, -10 - i * 10 - 2);
            ctx.lineTo(-width, -10 - i * 10 - 4);
            ctx.fill();
        }
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.ellipse(0, -length / 2, 4, 8, Math.PI / 4, 0, Math.PI * 2);
        ctx.fill();
    } else if (element === 'WATER') {
        ctx.shadowBlur = 8;
        ctx.shadowColor = '#38bdf8';
        drawHandle('#0c4a6e', '#38bdf8', '#0ea5e9');
        ctx.fillStyle = 'rgba(56, 189, 248, 0.8)';
        ctx.beginPath();
        ctx.moveTo(0, -length);
        for (let y = -length; y < 0; y += 5) {
            const wave = Math.sin(y * 0.3 + time * 0.2) * 3;
            ctx.lineTo(width + wave, y);
        }
        ctx.lineTo(0, 5);
        for (let y = 0; y > -length; y -= 5) {
            const wave = Math.sin(y * 0.3 + time * 0.2) * 3;
            ctx.lineTo(-width + wave, y);
        }
        ctx.fill();
        ctx.fillStyle = '#fff';
        // [FIX] Removed random blinking bubbles
    } else if (element === 'FIRE') {
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#ef4444';
        drawHandle('#1c1917', '#7f1d1d', '#b91c1c');
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(0, -length);
        ctx.lineTo(width * 1.5, 0);
        ctx.lineTo(0, 5);
        ctx.lineTo(-width * 1.5, 0);
        ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        const flick = Math.sin(time * 0.5) * 2;
        ctx.moveTo(0, -length - 5 + flick);
        ctx.lineTo(width, -length / 2);
        ctx.lineTo(width + flick, 0);
        ctx.lineTo(0, 5);
        ctx.lineTo(-width - flick, 0);
        ctx.lineTo(-width, -length / 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-2, -length / 2, 4, length / 2);
    } else if (element === 'EARTH') {
        ctx.shadowBlur = 5;
        ctx.shadowColor = '#000';
        drawHandle('#78350f', '#92400e', '#573010');
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-width, -length, width * 2, length);
        ctx.fillStyle = '#b45309';
        ctx.fillRect(-width + 2, -length + 2, width * 2 - 4, length - 4);
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-width + 4, -length + 10);
        ctx.lineTo(0, -length + 20);
        ctx.lineTo(-2, -length + 25);
        ctx.stroke();
    }
    ctx.restore();
};

// 向后兼容导出
export const drawElementalSword = renderElementalSword;

// ============================================================
// 秘剑·风暴 (Wind God Tornado)
// ============================================================

/**
 * 绘制秘剑·风暴龙卷风效果
 * 包含螺旋上升的叶子粒子、旋转风带及3D深度排序
 */
export const renderTornado = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    // 参数定义
    const isResonance = (p as any).isResonance;
    const height = 200; // 龙卷风高度
    const maxRadius = p.radius * 1.5;
    const minRadius = p.radius * 0.15;

    // 渲染列表 (用于Z排序)
    const renderList: {
        z: number,
        draw: (ctx: CanvasRenderingContext2D) => void
    }[] = [];

    // 粒子数量配置
    const numBlades = 60; // 风刃粒子 (原落叶)
    const numStrands = 25; // 能量风丝
    const numDivineSparks = isResonance ? 30 : 0; // 神性粒子

    // 1. 生成风刃粒子 (Replcing Leaves)
    for (let i = 0; i < numBlades; i++) {
        const speed = 0.0025;
        const progress = (time * speed + (i / numBlades)) % 1.0;

        // 核心半径计算 (抛物线形状)
        const currentRadius = minRadius + (maxRadius - minRadius) * Math.pow(progress, 1.8);

        // 螺旋运动
        const spiralFreq = 18.0;
        const angle = -time * 0.04 + progress * spiralFreq + (i * 132.5); // 增加随机性

        // 3D 投影
        const x = Math.cos(angle) * currentRadius;
        const y = -progress * height;
        const z = Math.sin(angle) * currentRadius;

        // 颜色：风神青色渐变
        let color = '#22d3ee'; // Default Cyan
        let glowColor = 'rgba(34, 211, 238, 0.6)';
        let size = 3;

        if (isResonance) {
            if (i % 5 === 0) { color = '#fef08a'; glowColor = 'rgba(254, 240, 138, 0.8)'; } // 金色神性
            else if (i % 3 === 0) { color = '#cffafe'; glowColor = 'rgba(207, 250, 254, 0.5)'; } // 亮白高光
        } else {
            // 普通与原来保持一致或微调
            color = '#fdba74';
        }

        renderList.push({
            z: z,
            draw: (c) => {
                c.save();
                c.translate(x, y);
                // 缩放模拟透视
                const scale = 0.5 + (z / maxRadius) * 0.5;
                c.scale(scale, scale);
                // 旋转跟随切线
                c.rotate(angle + Math.PI / 2);

                if (isResonance) {
                    c.globalCompositeOperation = 'lighter';
                    c.shadowColor = glowColor;
                    c.shadowBlur = 10 * scale;
                }

                c.fillStyle = color;
                c.beginPath();
                // 绘制锐利的风刃形状
                c.moveTo(0, -6);
                c.quadraticCurveTo(3, 0, 0, 6);
                c.quadraticCurveTo(-2, 0, 0, -6);
                c.fill();

                c.restore();
            }
        });
    }

    // 2. 生成能量风丝 (Replacing Dirt Strands)
    for (let i = 0; i < numStrands; i++) {
        const speed = 0.004;
        const progress = (time * speed + (i / numStrands)) % 1.0;
        const currentRadius = minRadius + (maxRadius - minRadius) * Math.pow(progress, 2);
        const currentHeight = -progress * height;
        const angle = -time * 0.05 + progress * 10.0 + (i * 7);
        const z = Math.sin(angle) * currentRadius;

        const strandAlpha = Math.sin(progress * Math.PI); // 两头淡中间浓
        const strandColor = isResonance
            ? `rgba(14, 165, 233, ${strandAlpha * 0.6})`
            : `rgba(234, 88, 12, ${strandAlpha * 0.4})`;

        renderList.push({
            z: z,
            draw: (c) => {
                c.strokeStyle = strandColor;
                c.lineWidth = (2 + progress * 3) * (0.8 + 0.4 * z / maxRadius);
                c.lineCap = 'round';
                c.beginPath();
                // 绘制弧形风丝
                c.ellipse(0, currentHeight, currentRadius, currentRadius * 0.25, 0, angle, angle + 1.2);
                c.stroke();
            }
        });
    }

    // 3. 深度排序
    renderList.sort((a, b) => a.z - b.z);

    // 4. 底部共鸣法阵 (Resonance Ring - Ground Layer)
    if (isResonance) {
        ctx.save();
        ctx.scale(1, 0.3); // 压扁成椭圆

        // 内部深渊
        const holeGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, minRadius * 3);
        holeGrad.addColorStop(0, 'rgba(8, 51, 68, 0.8)'); // Deep Teal Core
        holeGrad.addColorStop(1, 'rgba(8, 51, 68, 0)');
        ctx.fillStyle = holeGrad;
        ctx.beginPath();
        ctx.arc(0, 0, minRadius * 3, 0, Math.PI * 2);
        ctx.fill();

        // 外部冲击波纹
        const ringScale = 1.0 + Math.sin(time * 0.1) * 0.05;
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.3)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, maxRadius * 0.8 * ringScale, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();
    } else {
        // 普通阴影
        ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
        ctx.beginPath();
        ctx.ellipse(0, 0, minRadius * 4, minRadius * 1.5, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    // 5. 绘制所有粒子
    renderList.forEach(item => item.draw(ctx));

    // 6. 顶部风眼 (Soft Eye)
    if (isResonance) {
        ctx.save();
        ctx.translate(0, -height);
        const eyeGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, maxRadius * 0.8);
        eyeGrad.addColorStop(0, 'rgba(165, 243, 252, 0.4)');
        eyeGrad.addColorStop(1, 'rgba(165, 243, 252, 0)');
        ctx.fillStyle = eyeGrad;
        ctx.beginPath();
        ctx.scale(1, 0.4);
        ctx.arc(0, 0, maxRadius * 0.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    ctx.restore();
};

// 向后兼容导出
export const drawTornado = renderTornado;
