# 剑士技能2 (Spirit Blade - 御剑·回锋) 代码备份

用途: 在 Git 回退后，可根据此文档恢复 S2 相关实现代码。 关联文件:
src/features/characters/swordsman/SwordsmanSkillRenderer.ts

## 1. 飞剑精灵图 (drawSpiritBladeSprite)

位置: 约 Line 725-898
功能: 绘制单把"龙狩重剑"的2D精灵图，包含剑身、符文、龙首护手、剑柄、流苏等。

```typescript
// ============================================================
// SHARED: Spirit Blade Sprite (Heavy Relic - "Dragon Slayer")
// ============================================================
const drawSpiritBladeSprite = (ctx: CanvasRenderingContext2D, color: string, glowColor: string, scale: number = 1.0) => {
    ctx.save();
    ctx.scale(scale, scale);
    // Reference Palettes
    const C_BRONZE_DARK = '#78350f';
    const C_BRONZE_MID = '#b45309';
    const C_BRONZE_LIGHT = '#d97706';
    const C_STONE_DARK = '#334155';
    const C_STONE_MID = '#64748b';
    const C_STONE_LIGHT = '#94a3b8';
    const C_RUNE_GLOW = '#4ade80'; // Bright Green
    const C_WRAP = '#3f2c2c'; // Dark Leather
    // --- 1. BLADE (The Ancient Stone) ---
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.lineTo(85, -6);
    ctx.lineTo(100, 0);
    ctx.lineTo(85, 6);
    ctx.lineTo(0, 12);
    ctx.closePath();
    
    const bladeGrad = ctx.createLinearGradient(0, -12, 0, 12);
    bladeGrad.addColorStop(0, C_STONE_DARK);
    bladeGrad.addColorStop(0.3, C_STONE_MID);
    bladeGrad.addColorStop(0.5, C_STONE_LIGHT);
    bladeGrad.addColorStop(0.7, C_STONE_MID);
    bladeGrad.addColorStop(1, C_STONE_DARK);
    ctx.fillStyle = bladeGrad;
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.stroke();
    // Fuller (Blood Groove)
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(5, -5);
    ctx.lineTo(75, -2);
    ctx.lineTo(75, 2);
    ctx.lineTo(5, 5);
    ctx.fill();
    // --- 2. RUNES ---
    ctx.shadowColor = C_RUNE_GLOW;
    ctx.shadowBlur = 8;
    ctx.strokeStyle = C_RUNE_GLOW;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    
    ctx.beginPath();
    ctx.moveTo(15, -3); ctx.lineTo(15, 3);
    ctx.moveTo(15, -3); ctx.lineTo(20, -1); ctx.lineTo(15, 0); ctx.lineTo(20, 3);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(35, 3); ctx.lineTo(38, -3); ctx.lineTo(41, 3);
    ctx.moveTo(36, 1); ctx.lineTo(40, 1);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(55, -2); ctx.lineTo(60, -2); ctx.lineTo(55, 2); ctx.lineTo(60, 2);
    ctx.stroke();
    
    ctx.shadowBlur = 0;
    // --- 3. DRAGON GUARD ---
    ctx.fillStyle = C_BRONZE_DARK;
    ctx.fillRect(-15, -15, 18, 30);
    ctx.fillStyle = C_BRONZE_MID;
    ctx.beginPath();
    ctx.moveTo(-5, -10);
    ctx.quadraticCurveTo(0, -20, -12, -22);
    ctx.quadraticCurveTo(-15, -15, -10, -10);
    ctx.moveTo(-5, 10);
    ctx.quadraticCurveTo(0, 20, -12, 22);
    ctx.quadraticCurveTo(-15, 15, -10, 10);
    ctx.rect(-12, -10, 14, 20);
    ctx.fill();
    ctx.fillStyle = C_BRONZE_LIGHT;
    ctx.beginPath();
    ctx.arc(-5, -6, 3, 0, Math.PI*2);
    ctx.arc(-5, 6, 3, 0, Math.PI*2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.shadowColor = '#ef4444';
    ctx.shadowBlur = 5;
    ctx.beginPath();
    ctx.arc(-5, -6, 1.5, 0, Math.PI*2);
    ctx.arc(-5, 6, 1.5, 0, Math.PI*2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#3f2c2c';
    ctx.beginPath();
    ctx.arc(0, -2, 1, 0, Math.PI*2);
    ctx.arc(0, 2, 1, 0, Math.PI*2);
    ctx.fill();
    // --- 4. HILT ---
    ctx.fillStyle = C_WRAP;
    ctx.fillRect(-45, -4, 30, 8);
    
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for(let i=0; i<4; i++) {
        const x = -45 + i*7;
        ctx.moveTo(x, -4); ctx.lineTo(x+5, 4);
        ctx.moveTo(x, 4); ctx.lineTo(x+5, -4);
    }
    ctx.stroke();
    // --- 5. POMMEL ---
    ctx.fillStyle = C_BRONZE_MID;
    ctx.beginPath();
    ctx.arc(-48, 0, 6, 0, Math.PI*2);
    ctx.fill();
    
    ctx.fillStyle = C_BRONZE_LIGHT;
    ctx.beginPath();
    ctx.moveTo(-48, -2);
    ctx.lineTo(-54, -4);
    ctx.lineTo(-50, 0);
    ctx.lineTo(-54, 4);
    ctx.lineTo(-48, 2);
    ctx.fill();
    // --- 6. TASSEL ---
    ctx.strokeStyle = '#ecfccb';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-50, 4);
    ctx.bezierCurveTo(-55, 10, -45, 15, -50, 25);
    ctx.stroke();
    ctx.fillStyle = C_RUNE_GLOW;
    ctx.beginPath();
    ctx.arc(-50, 15, 2, 0, Math.PI*2);
    ctx.fill();
    ctx.restore();
};
```

## 2. 环绕飞剑渲染 (renderSpiritBlades)

位置: 约 Line 590-680
功能: 渲染围绕玩家旋转的弹药指示飞剑 (Ammo Blades)。

```typescript
export const renderSpiritBlades = (
    ctx: CanvasRenderingContext2D,
    player: Entity,
    projectiles: Entity[],
    camera?: { x: number; y: number },
    zoom: number = 1.0
): void => {
    const s2 = (player as any).swordsmanState?.skill2;
    if (!s2 || typeof s2.bladeAmmo === 'undefined') return;
    const ammo = s2.bladeAmmo;
    if (ammo <= 0) return;
    // --- ORBIT CONFIG (3D Elliptical) ---
    const time = Date.now();
    const t = time * 0.001;
    const radiusX = 80;
    const radiusY = 25; // Squashed for perspective
    const rotationSpeed = 1.0;
    const baseRotation = t * rotationSpeed;
    const isAiming = (player as any).isSkill2Charging;
    let targetAngle = 0;
    if (isAiming && camera) {
        const mouse = inputManager.mouse;
        const worldMouseX = (mouse.x / zoom) + camera.x;
        const worldMouseY = (mouse.y / zoom) + camera.y;
        targetAngle = Math.atan2(worldMouseY - player.pos.y, worldMouseX - player.pos.x);
    }
    ctx.save();
    ctx.translate(player.pos.x, player.pos.y);
    for (let i = 0; i < ammo; i++) {
        const spread = (Math.PI * 2) / ammo;
        const angle = baseRotation + i * spread;
        const bx = Math.cos(angle) * radiusX;
        const by = Math.sin(angle) * radiusY;
        
        const depth = Math.sin(angle); // -1 = Behind, +1 = Front
        ctx.save();
        ctx.translate(bx, by - 30); // Lift to waist height
        // Depth-Based Alpha & Scale
        const alpha = 0.5 + depth * 0.5;
        const depthScale = 0.7 + depth * 0.3;
        ctx.globalAlpha = alpha;
        ctx.scale(depthScale, depthScale);
        if (isAiming) {
            ctx.rotate(targetAngle);
        } else {
            ctx.rotate(angle + Math.PI / 2);
        }
        const bladeColor = isAiming ? '#bef264' : '#a5f3fc';
        const glowColor = isAiming ? '#bef264' : '#22d3ee';
        drawSpiritBladeSprite(ctx, bladeColor, glowColor, 0.7);
        ctx.restore();
    }
    ctx.restore();
};
```

## 3. 投射物渲染 (renderSpiritBladeProjectile)

位置: 约 Line 908-1078
功能: 渲染飞行中 (FLYING)、插地 (STUCK)、召回 (RETURNING) 状态的投射物。

```typescript
export const renderSpiritBladeProjectile = (
    ctx: CanvasRenderingContext2D,
    p: Entity,
    time: number
): void => {
    ctx.save();
    const z = p.params?.z || 0;
    ctx.translate(p.pos.x, p.pos.y);
    const isStuck = p.bladeState === 'STUCK';
    const isReturning = p.bladeState === 'RETURNING';
    const isFlying = p.bladeState === 'FLYING';
    // --- 1. SHADOW ---
    if (z > 5 || isStuck) {
        ctx.save();
        ctx.scale(1, 0.4);
        const shadowSize = isStuck ? 30 : 15 * (1 - Math.min(1.0, z / 400));
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, shadowSize);
        grad.addColorStop(0, 'rgba(0,0,0,0.8)');
        grad.addColorStop(0.5, 'rgba(0,0,0,0.4)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, shadowSize, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
    // --- 2. IMPACT FISSURES ---
    if (isStuck) {
        ctx.save();
        ctx.scale(1, 0.5);
        const seed = p.id.charCodeAt(p.id.length - 1);
        ctx.shadowColor = '#4ade80';
        ctx.shadowBlur = 10;
        ctx.strokeStyle = '#bef264';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
            const baseAngle = (Math.PI * 2 / 5) * i + (seed * 0.1);
            let cx = 0, cy = 0;
            ctx.moveTo(cx, cy);
            const segments = 3;
            const lenPerSeg = 15 + (seed % 10);
            for (let j = 0; j < segments; j++) {
                const angleVar = (Math.sin(i * 10 + j * 20 + seed) - 0.5) * 1.0;
                const r = lenPerSeg;
                cx += Math.cos(baseAngle + angleVar) * r;
                cy += Math.sin(baseAngle + angleVar) * r;
                ctx.lineTo(cx, cy);
            }
        }
        ctx.stroke();
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
    }
    // --- 3. SWORD TRANSFORM ---
    ctx.translate(0, -z);
    if (isStuck) {
        ctx.rotate(-(p.rotation || 0));
        ctx.rotate(Math.PI / 2 - 0.3); // ~75 degrees
        const seed = p.id.charCodeAt(p.id.length - 1);
        const roll = ((seed % 10) - 5) * 0.05;
        ctx.transform(1, roll, 0, 1, 0, 0);
        ctx.beginPath();
        ctx.rect(-200, -100, 210, 200);
        ctx.clip();
        ctx.translate(-20, 0);
    } else {
        ctx.rotate(p.rotation || 0);
    }
    // --- 4. FLIGHT / RETURN FX ---
    if (isFlying) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
        ctx.beginPath();
        ctx.moveTo(80, 0);
        ctx.lineTo(-40, 35);
        ctx.quadraticCurveTo(-20, 0, -40, -35);
        ctx.fill();
    }
    if (isReturning) {
        if (!isStuck) ctx.rotate(Math.PI);
        ctx.fillStyle = 'rgba(250, 204, 21, 0.3)';
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 10;
        ctx.fillRect(20, -12, 120, 24);
        ctx.shadowBlur = 0;
    }
    // --- 5. DRAW SPRITE ---
    let color = '#cbd5e1';
    let glow = '#22d3ee';
    if (isReturning) {
        glow = '#eab308';
    } else if (isStuck) {
        glow = 'rgba(0,0,0,0)';
    }
    drawSpiritBladeSprite(ctx, color, glow, 1.2);
    ctx.restore();
};
```

## 4. 导入依赖

确保文件顶部有以下导入：

```typescript
import { Entity } from '@/types';
import { inputManager } from '@/src/features/input/InputManager';
```

## 5. renderSystem.ts 集成

确保 `systems/renderSystem.ts` 有正确的导入和调用：

```typescript
// 导入
import {
    renderSpiritBlades as _renderSpiritBladeSystem,
    renderSpiritBladeProjectile as _renderSpiritBladeProjectile
} from '@/src/features/characters/swordsman/SwordsmanSkillRenderer';

// 在适当的渲染循环中调用
// 环绕飞剑
_renderSpiritBladeSystem(ctx, player, projectiles, camera, zoom);

// 投射物循环中
if (p.projType === 'spiritBlade') {
    _renderSpiritBladeProjectile(ctx, p, time);
}
```

## 6. S2 逻辑代码 (SwordsmanLogic.ts)

位置: `src/features/characters/swordsman/SwordsmanLogic.ts`, 约 Line 300-700

### 6.1 配置常量

```typescript
const SPIRIT_BLADE_CONFIG = {
    UNLOCK_LEVEL: 2,
    MAX_AMMO: 5,
    BLADE_SPEED: 40,
    BLADE_RADIUS: 18,
    DAMAGE_THROW: 0.6,
    DAMAGE_RECALL: 2.5,
    RECALL_SPEED: 25,
    RECALL_HITBOX: 30,
    THROW_COOLDOWN: 150,
    PIN_DURATION: 3000,
    AMMO_REGEN_TIME: 2000
};
```

### 6.2 发射飞剑 (fireSpiritBlade)

位置: Line 346-408

### 6.3 召回飞剑 (recallSpiritBlades)

位置: Line 413-440

### 6.4 更新飞剑状态 (updateSpiritBlades)

位置: Line 445-609

### 6.5 主入口 (handleSkill2)

位置: Line 611-698

注意: 逻辑代码较长，完整代码请直接从 `SwordsmanLogic.ts` 文件的 Line 300-700 复制。以上配置常量是最关键的部分。

## 7. 恢复步骤

1. **渲染代码**: 将 Section 1-5 的代码复制到 `SwordsmanSkillRenderer.ts`。
2. **逻辑代码**: 从 `SwordsmanLogic.ts` Line 300-700 复制对应函数。
3. **确认导出**: 确保 `renderSpiritBlades` 和 `renderSpiritBladeProjectile` 被 export。
4. **确认导入**: 确保 `renderSystem.ts` 正确导入这两个函数。
