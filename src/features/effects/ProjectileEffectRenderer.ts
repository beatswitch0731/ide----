/**
 * Projectile Effect Renderer - 投射物特效渲染模块
 * 
 * 职责: 渲染链闪、流星等投射物特效
 * 
 * 架构: Feature-Slice Design
 * 从 renderSystem.ts 迁移
 */

import { Entity } from '@/types';
import { AssetManager } from '@/services/AssetManager';
import {
    renderMageTaijiDomainPhysical,
    renderMageTiangangTalismanPhysical,
} from '@/src/features/characters/mage/MageS4BranchVfxRenderer';

// ============================================================
// 链闪
// ============================================================

/**
 * 绘制链闪效果 (符咒风暴进化)
 * 锯齿闪电 + 火花
 */
export const renderChainLightning = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    if (!p.targetPos) return;
    ctx.save();

    const startX = p.pos.x;
    const startY = p.pos.y;
    const endX = p.targetPos.x;
    const endY = p.targetPos.y;

    // 基于持续时间的淡出
    const alpha = Math.min(1, (p.duration || 8) / 8);

    // 绘制锯齿闪电
    ctx.beginPath();
    ctx.moveTo(startX, startY);

    const dist = Math.hypot(endX - startX, endY - startY);
    const segments = Math.ceil(dist / 20);
    const dx = (endX - startX) / segments;
    const dy = (endY - startY) / segments;

    for (let i = 1; i < segments; i++) {
        const jitterX = (Math.random() - 0.5) * 25;
        const jitterY = (Math.random() - 0.5) * 25;
        ctx.lineTo(startX + dx * i + jitterX, startY + dy * i + jitterY);
    }
    ctx.lineTo(endX, endY);

    // 外层光晕 (紫色)
    ctx.strokeStyle = `rgba(167, 139, 250, ${alpha * 0.6})`;
    ctx.lineWidth = 8;
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#a78bfa';
    ctx.stroke();

    // 中层 (洋红)
    ctx.strokeStyle = `rgba(232, 121, 249, ${alpha * 0.8})`;
    ctx.lineWidth = 4;
    ctx.stroke();

    // 核心 (白色)
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.lineWidth = 2;
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#fff';
    ctx.stroke();

    // 两端火花
    ctx.fillStyle = '#fff';
    ctx.shadowBlur = 15;
    for (let i = 0; i < 3; i++) {
        const sparkX = startX + (Math.random() - 0.5) * 20;
        const sparkY = startY + (Math.random() - 0.5) * 20;
        ctx.beginPath();
        ctx.arc(sparkX, sparkY, 2 + Math.random() * 2, 0, Math.PI * 2);
        ctx.fill();
    }
    for (let i = 0; i < 3; i++) {
        const sparkX = endX + (Math.random() - 0.5) * 20;
        const sparkY = endY + (Math.random() - 0.5) * 20;
        ctx.beginPath();
        ctx.arc(sparkX, sparkY, 2 + Math.random() * 2, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
};

// 向后兼容导出
export const drawChainLightning = renderChainLightning;

/**
 * 绘制天罡飞剑坠落效果 (S4 天罡阵进化)
 * 青色雷纹拖尾 + 金色剑身核心
 */
const renderLegacyTiangangSword = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    const r = p.radius || 25;
    const speed = Math.sqrt(p.velocity.x ** 2 + p.velocity.y ** 2);
    const isStuck = (p as any).isStuck;

    // 如果 isStuck 为真，且有记录的 rotation，则使用该角度（停滞时速度为0），否则使用当前速度角
    const angle = isStuck && p.rotation !== undefined ? p.rotation : Math.atan2(p.velocity.y, p.velocity.x);

    // 旋转到速度方向 (此时 X 轴正向代表前进方向)
    ctx.rotate(angle);

    const img = AssetManager.get('VFX_MAGE_S4_SWORD_V2');
    if (img) {
        ctx.save();
        const frameW = img.width;
        const frameH = img.height;

        // 放大剑身，体现极具压制力的重兵器质感
        const scale = (r * 4.5) / Math.max(frameW, frameH);
        const drawW = frameW * scale;
        const drawH = frameH * scale;

        // 当剑扎入地底时，随存活时间逐渐变灰淡出
        let alphaMult = 1.0;
        if (isStuck && p.duration) {
            alphaMult = Math.max(0, p.duration / 45); // 从 45 帧开始匀速消失
        }

        ctx.globalCompositeOperation = 'lighter';
        // 剑尖朝下，顺逆时针调整
        ctx.rotate(-Math.PI / 2);

        // 重新确立锚点！原先是 -drawH/2，代表物体的物理中心是剑心。
        // 现在改成 -drawH * 0.85，代表这把剑的物理坐标点其实在剑身极度靠下（剑尖处）
        // 这样 p.pos 落地时，刚好是剑尖插进地底 15% 的深度！
        const drawYOffset = -drawH * 0.85;

        // 1. 绘制底层发光残像
        ctx.globalAlpha = 0.5 * alphaMult;
        ctx.drawImage(img, 0, 0, frameW, frameH, -drawW * 0.6, drawYOffset - drawH * 0.1, drawW * 1.2, drawH * 1.2);

        // 2. 只有在坠落阶段才绘制多重物理拖尾 (往剑尾 +Y (即原图上方，这里其实是负Y方向所以用 -offsetY) 偏移)
        if (!isStuck) {
            const trailCount = 4;
            for (let i = 1; i <= trailCount; i++) {
                ctx.globalAlpha = 0.6 * (1 - i / trailCount);
                // 这里要朝向天上拉长残影，所以是减去 offsetY
                const offsetY = i * (speed * 0.7);
                ctx.drawImage(img, 0, 0, frameW, frameH, -drawW / 2, drawYOffset - offsetY, drawW, drawH);
            }
        }

        // 3. 绘制核心实体剑身 (扎入地底后也慢慢消失)
        ctx.globalAlpha = 1.0 * alphaMult;
        ctx.globalCompositeOperation = 'source-over';
        ctx.drawImage(img, 0, 0, frameW, frameH, -drawW / 2, drawYOffset, drawW, drawH);

        ctx.restore();
    } else {
        // Fallback: 找不到资源时用纯代码画极简剑气
        ctx.globalCompositeOperation = 'lighter';
        const innerTrail = ctx.createLinearGradient(0, 0, -speed * 4, 0);
        innerTrail.addColorStop(0, 'rgba(251, 191, 36, 1)');
        innerTrail.addColorStop(0.5, 'rgba(56, 189, 248, 0.5)');
        innerTrail.addColorStop(1, 'rgba(30, 58, 138, 0)');

        ctx.fillStyle = innerTrail;
        ctx.beginPath();
        ctx.moveTo(r * 0.4, 0);
        ctx.lineTo(-speed * 4, r * 0.5);
        ctx.lineTo(-speed * 4, -r * 0.5);
        ctx.closePath();
        ctx.fill();

        ctx.shadowBlur = 15;
        ctx.shadowColor = '#38bdf8';
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.8, r * 0.2, 0, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
};

/**
 * S4 天罡分支以第 12 格纸符为真实实体。高度、平面速度与落点
 * 全部来自投射物状态；素材缺失时才使用旧剑形回退。
 */
export const renderTiangangSword = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number,
): void => {
    if (renderMageTiangangTalismanPhysical(ctx, p)) return;
    renderLegacyTiangangSword(ctx, p, time);
};

// 向后兼容导出
export const drawFallingMeteor = renderTiangangSword;
export const renderFallingMeteor = renderTiangangSword;

// ============================================================
// 末日冲击波
// ============================================================

/**
 * 绘制末日冲击波效果 (Cataclysm Nova)
 * 色差波纹 + 尘土柱
 */
export const renderCataclysmNova = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    const maxDur = 120;
    const progress = 1 - ((p.duration || 0) / maxDur);
    const r = p.radius + (progress * 300); // 扩展到 300px + 基础半径

    // 1. 扭曲波（通过色差环模拟冲击波）
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.lineWidth = 15;

    // 红色通道
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 0, 0, ${1 - progress})`;
    ctx.stroke();

    // 蓝色通道 (偏移)
    ctx.beginPath();
    ctx.arc(5, 0, r - 5, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(0, 0, 255, ${1 - progress})`;
    ctx.stroke();

    // 绿色通道 (偏移)
    ctx.beginPath();
    ctx.arc(-5, 0, r + 5, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(0, 255, 0, ${1 - progress})`;
    ctx.stroke();
    ctx.restore();

    // 2. 尘土墙（上升柱）
    ctx.save();
    ctx.scale(1, 0.6); // 透视
    const segments = 24;
    const wallHeight = 80 * Math.sin(progress * 3); // 升降动画

    for (let i = 0; i < segments; i++) {
        // 高度随机化以产生锯齿效果
        const h = wallHeight * (0.8 + Math.random() * 0.4);
        const angle = (i / segments) * Math.PI * 2 + (time * 0.01);
        const px = Math.cos(angle) * r;
        const py = Math.sin(angle) * r;

        const alpha = 1 - progress;

        // 底座（尘土）
        ctx.fillStyle = `rgba(87, 83, 78, ${alpha})`;
        ctx.beginPath();
        ctx.ellipse(px, py, 20, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        // 柱子（能量 + 尘土）
        ctx.fillStyle = `rgba(34, 197, 94, ${alpha * 0.5})`; // 绿色调
        ctx.fillRect(px - 10, py - h, 20, h);

        // 顶部（烟雾）
        ctx.fillStyle = `rgba(100, 116, 139, ${alpha})`;
        ctx.beginPath();
        ctx.arc(px, py - h, 15, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();

    ctx.restore();
};

// 向后兼容导出
export const drawCataclysmNova = renderCataclysmNova;

// ============================================================
// 太极两仪微尘阵
// ============================================================

/**
 * 绘制太极两仪微尘阵效果 (法师 S4 进化分支1)
 * 金墨色阴阳八卦旋转 + 微尘升腾
 */
const renderLegacyTaijiDomain = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    const r = p.radius || 250;

    // 淡入淡出
    const maxDur = p.maxDuration || 360;
    const curDur = p.duration || 0;
    const alpha = Math.min(1, curDur / 60, (maxDur - curDur) / 60);
    ctx.globalAlpha = Math.max(0, alpha);

    // 1. 基础暗金色地面光晕
    ctx.save();
    ctx.scale(1, 0.5); // 透视压平
    const baseGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    baseGrad.addColorStop(0, 'rgba(120, 80, 20, 0.6)'); // 暗金中心
    baseGrad.addColorStop(0.5, 'rgba(60, 40, 10, 0.3)');
    baseGrad.addColorStop(0.8, 'rgba(30, 20, 5, 0.15)');
    baseGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = baseGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // 2. UIUX 管线生成的 S4 太极图 / 或者降级的代码绘制 
    ctx.globalCompositeOperation = 'lighter';
    ctx.rotate(time * 0.01); // 缓慢顺时针旋转

    const img = AssetManager.get('VFX_MAGE_S4_TAIJI');
    if (img) {
        // 绘制帧动画
        const cols = 4;
        const frameW = img.width / cols;
        const frameH = img.height;
        // 中速流动光晕
        const frameIdx = Math.floor(time * 0.15) % cols;

        const scale = (r * 1.8) / Math.max(frameW, frameH); // 半径稍微拉大适配全圆
        ctx.drawImage(
            img,
            frameIdx * frameW, 0, frameW, frameH,
            -frameW * scale / 2, -frameH * scale / 2,
            frameW * scale, frameH * scale
        );
    } else {
        // Fallback: 纯代码绘制
        // 太极双鱼 (简化的阴阳符号)
        const taijiR = r * 0.4;
        // 阳鱼 (金白色)
        ctx.fillStyle = `rgba(251, 191, 36, ${alpha * 0.4})`;
        ctx.beginPath();
        ctx.arc(0, 0, taijiR, -Math.PI / 2, Math.PI / 2, false);
        ctx.arc(0, taijiR * 0.5, taijiR * 0.5, Math.PI / 2, -Math.PI / 2, true);
        ctx.arc(0, -taijiR * 0.5, taijiR * 0.5, Math.PI / 2, -Math.PI / 2, false);
        ctx.fill();

        // 阴鱼 (暗紫色)
        ctx.fillStyle = `rgba(88, 28, 135, ${alpha * 0.35})`;
        ctx.beginPath();
        ctx.arc(0, 0, taijiR, Math.PI / 2, -Math.PI / 2, false);
        ctx.arc(0, -taijiR * 0.5, taijiR * 0.5, -Math.PI / 2, Math.PI / 2, true);
        ctx.arc(0, taijiR * 0.5, taijiR * 0.5, -Math.PI / 2, Math.PI / 2, false);
        ctx.fill();

        // 八卦外环
        ctx.strokeStyle = `rgba(251, 191, 36, ${alpha * 0.5})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.65, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2);
        ctx.stroke();

        // 八卦爻 (8 trigrams around the circle)
        const trigramR = r * 0.75;
        for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            const tx = Math.cos(a) * trigramR;
            const ty = Math.sin(a) * trigramR;
            ctx.fillStyle = `rgba(251, 191, 36, ${alpha * 0.6})`;
            // Three horizontal bars (simplified trigram)
            for (let b = -1; b <= 1; b++) {
                const isBroken = (i + b + Math.floor(time * 0.05)) % 3 === 0;
                if (!isBroken) {
                    ctx.fillRect(tx - 8, ty + b * 6 - 2, 16, 3);
                } else {
                    ctx.fillRect(tx - 8, ty + b * 6 - 2, 6, 3);
                    ctx.fillRect(tx + 2, ty + b * 6 - 2, 6, 3);
                }
            }
        }
    }

    // 3. 微尘粒子向上升腾 (绘制一些静态点位模拟)
    const dustCount = 20;
    for (let i = 0; i < dustCount; i++) {
        const seed = p.pos.x + i * 17;
        const dAngle = (seed + i * 29) % (Math.PI * 2);
        const dDist = ((seed + i * 13) % 100) / 100 * r * 0.9;
        const dx = Math.cos(dAngle) * dDist;
        const dy = Math.sin(dAngle) * dDist;
        const floatY = Math.sin(time * 0.08 + i) * 10 - 15;

        ctx.fillStyle = `rgba(251, 191, 36, ${0.3 + Math.abs(Math.sin(time * 0.1 + i)) * 0.5})`;
        ctx.beginPath();
        ctx.arc(dx, dy + floatY, 1.5 + Math.sin(time * 0.15 + i) * 1, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
    ctx.restore();
};

/** “两仪·微尘界”只走与 S4 同源的实体素材渲染器。 */
export const renderTaijiDomain = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    _time: number,
): void => {
    renderMageTaijiDomainPhysical(ctx, p);
};

// 向后兼容导出
export const drawNebulaField = renderTaijiDomain;
export const renderNebulaField = renderTaijiDomain;

// ============================================================
// 天罡剑落地冲击波
// ============================================================

/**
 * 绘制天罡剑落地冲击效果
 * 青金色扩散光环
 */
export const renderSwordImpact = (
    ctx: CanvasRenderingContext2D,
    p: Entity
): void => {
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);

    const maxDur = p.maxDuration || 15;
    const progress = 1 - ((p.duration || 0) / maxDur);
    const r = p.radius * (1 + progress * 8);
    const fadeAlpha = 1 - progress;

    ctx.globalAlpha = fadeAlpha;
    ctx.globalCompositeOperation = 'lighter';

    // 青色冲击波环
    ctx.strokeStyle = `rgba(56, 189, 248, ${fadeAlpha})`;
    ctx.lineWidth = 6 * (1 - progress);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // 金色内环
    ctx.strokeStyle = `rgba(251, 191, 36, ${fadeAlpha * 0.8})`;
    ctx.lineWidth = 3 * (1 - progress);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.5, 0, Math.PI * 2);
    ctx.stroke();

    // 落点闪光
    if (progress < 0.3) {
        const flashGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.4);
        flashGrad.addColorStop(0, `rgba(255, 255, 255, ${(0.3 - progress) * 2})`);
        flashGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = flashGrad;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.4, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.restore();
};

// 向后兼容导出
export const drawMeteorImpact = renderSwordImpact;
export const renderMeteorImpact = renderSwordImpact;
