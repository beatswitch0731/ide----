# 居合机制与效果实现文档

## 一、居合机制概述

居合是剑客（SAMURAI）职业的核心机制，通过静止充能来增强下一次攻击。玩家静止不动时会逐渐充能，充能完成后获得居合状态，下一次攻击将触发居合斩击。

### 核心参数
- **充能时间**：180帧（3秒，60fps）
- **充能状态**：通过 `isIaidoCharged` 标志追踪
- **静止计时**：通过 `stationaryTimer` 追踪静止时间

---

## 二、居合充能机制实现

### 2.1 充能常量定义

**文件位置**：[constants.ts](file:///e:\6e\原版\constants.ts#L14)

```typescript
export const IAIDO_CHARGE_FRAMES = 180; // 3.0 seconds at 60fps
```

### 2.2 居合状态数据结构

**文件位置**：[types.ts](file:///e:\6e\原版\types.ts#L361-L368)

```typescript
interface Entity {
  isIaidoCharged?: boolean;      // 居合蓄力完成标志
  stationaryTimer?: number;      // 静止计时器
}
```

### 2.3 居合充能逻辑

**文件位置**：[GameCanvas.tsx](file:///e:\6e\原版\components\GameCanvas.tsx#L715-L759)

```typescript
if (characterClass === CharacterClass.SAMURAI && player.modifiers?.iaidoMultiplier) { 
    if (!player.isIaidoCharged) { 
        player.stationaryTimer = (player.stationaryTimer || 0) + timeScale; 
        
        // 每3帧生成一个充能粒子
        if (Math.floor(player.stationaryTimer) % 3 === 0) { 
            const angle = Math.random() * Math.PI * 2; 
            const startR = 130; 
            particlesRef.current.push({ 
                id: Math.random().toString(), 
                type: 'particle', 
                particleType: 'LEAF', 
                leafType: 'CHARGE_ORBIT', 
                pos: {x: player.pos.x + Math.cos(angle)*startR, y: player.pos.y + Math.sin(angle)*startR}, 
                velocity: {x: 0, y: 0}, 
                radius: 3 + Math.random() * 2, 
                color: '#4ade80', 
                hp:0, maxHp:0, 
                duration: 50,
                rotation: Math.random() * Math.PI * 2,
                orbitAngle: angle,
                orbitRadius: startR
            }); 
        } 
        
        // 充能完成
        if (player.stationaryTimer >= IAIDO_CHARGE_FRAMES) { 
            player.isIaidoCharged = true; 
            triggerShake(10, 5); 
            spawnParticle(player.pos, '#22c55e', 30, 8); 
            addFloatingText("⚡ 居合准备 ⚡", player.pos.x, player.pos.y - 70, '#22c55e', 1.5); 
            audioManager.playChargeReady(); 
        } 
    } else { 
        // 居合完成后的环绕粒子
        const currentLeaves = particlesRef.current.filter(p => p.particleType === 'LEAF' && p.leafType === 'ORBIT').length; 
        if (currentLeaves < 12 && Math.floor(timeRef.current) % 5 === 0) { 
            particlesRef.current.push({ 
                id: Math.random().toString(), 
                type: 'particle', 
                particleType: 'LEAF', 
                leafType: 'ORBIT', 
                pos: {x: 0, y: 0}, 
                velocity: {x:0, y:0}, 
                radius: 4, 
                color: '#22c55e', 
                hp:0, maxHp:0, 
                duration: 9999, 
                orbitAngle: Math.random() * Math.PI * 2, 
                orbitRadius: 65 + Math.random() * 15, 
                orbitSpeed: 0.05 + Math.random() * 0.05 
            }); 
        } 
    }
}
```

### 2.4 居合状态重置

**文件位置**：[combatSystem.ts](file:///e:\6e\原版\systems\combatSystem.ts#L619-L620)

```typescript
if (player.isIaidoCharged) { 
    for(let i = particles.length-1; i>=0; i--) { 
        if(particles[i].particleType === 'LEAF') particles.splice(i, 1); 
    } 
}
player.stationaryTimer = 0; 
player.isIaidoCharged = false;
```

---

## 三、居合动画效果实现

### 3.1 叶子粒子系统

#### 3.1.1 粒子更新逻辑

**文件位置**：[GameCanvas.tsx](file:///e:\6e\原版\components\GameCanvas.tsx#L1246-L1275)

```typescript
else if (p.particleType === 'LEAF') { 
    // 充能时的环绕粒子
    if (p.leafType === 'ORBIT') { 
        p.orbitAngle = (p.orbitAngle || 0) + (p.orbitSpeed || 0.05) * timeScale; 
        p.pos.x = player.pos.x + Math.cos(p.orbitAngle) * (p.orbitRadius || 40); 
        p.pos.y = player.pos.y + Math.sin(p.orbitAngle) * (p.orbitRadius || 40); 
    } 
    // 充能过程中的吸入粒子
    else if (p.leafType === 'CHARGE_ORBIT') {
        const minR = 65; // 较大半径以清除角色模型
        if (p.orbitRadius! > minR) {
            p.orbitRadius! -= 3.0 * timeScale;
        }
        
        // 速度渐变：从30%加速到80%
        const chargeProgress = Math.min(1.0, (player.stationaryTimer || 0) / IAIDO_CHARGE_FRAMES);
        const baseSpd = 0.15;
        const currentSpd = (baseSpd * 0.3) + (baseSpd * 0.5) * chargeProgress; 

        p.orbitAngle = (p.orbitAngle || 0) + currentSpd * timeScale;
        p.pos.x = player.pos.x + Math.cos(p.orbitAngle!) * p.orbitRadius!;
        p.pos.y = player.pos.y + Math.sin(p.orbitAngle!) * p.orbitRadius!;
    }
}
```

#### 3.1.2 叶子粒子渲染

**文件位置**：[renderSystem.ts](file:///e:\6e\原版\systems\renderSystem.ts#L984)

```typescript
export const drawLeaf = (ctx: CanvasRenderingContext2D, p: Entity, time: number) => { 
    ctx.save(); 
    ctx.translate(p.pos.x, p.pos.y); 
    const rotation = (p.rotation || 0) + time * 0.05 + (p.id ? parseFloat(p.id.substring(2)) || 0 : 0); 
    ctx.rotate(rotation); 
    ctx.fillStyle = p.color || '#22c55e'; 
    ctx.beginPath(); 
    ctx.ellipse(0, 0, p.radius, p.radius * 0.5, 0, 0, Math.PI*2); 
    ctx.fill(); 
    ctx.restore(); 
};
```

### 3.2 居合光效渲染

**文件位置**：[renderSystem.ts](file:///e:\6e\原版\systems\renderSystem.ts#L1358-L1395)

```typescript
if (characterClass === CharacterClass.SAMURAI && entity.modifiers?.iaidoMultiplier) {
    const isCharging = entity.stationaryTimer && entity.stationaryTimer > 0;
    const isCharged = entity.isIaidoCharged;

    if (isCharging || isCharged) {
        const chargePct = Math.min(1.0, (entity.stationaryTimer || 0) / IAIDO_CHARGE_FRAMES);
        ctx.save();
        ctx.scale(facing || 1, 1); 
        let coreColor = '255, 255, 255'; 
        let glowColor = isCharged ? '#facc15' : '#22d3ee'; 
        
        ctx.globalCompositeOperation = 'lighter';
        
        // 充能过程中的随机闪光
        if (!isCharged && Math.random() > 0.5) {
            const angle = Math.random() * Math.PI * 2;
            const dist = 60 * (1.0 - chargePct) + 20; 
            const px = Math.cos(angle) * dist;
            const py = Math.sin(angle) * dist - 20; 
            ctx.fillStyle = glowColor;
            ctx.globalAlpha = 0.5;
            ctx.beginPath(); ctx.arc(px, py, 2, 0, Math.PI*2); ctx.fill();
        }

        // 主光晕效果
        const pulse = Math.sin(time * 0.2) * 5;
        const radius = isCharged ? (35 + pulse) : (10 + chargePct * 20);
        const grad = ctx.createRadialGradient(0, -20, 5, 0, -20, radius);
        grad.addColorStop(0, `rgba(${coreColor}, ${0.1 + chargePct * 0.4})`);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(0, -20, radius, 0, Math.PI*2); ctx.fill();

        // 充能完成后的闪烁效果
        if (isCharged && Math.random() > 0.8) {
            ctx.fillStyle = '#fff';
            const sx = (Math.random()-0.5) * 30;
            const sy = -20 + (Math.random()-0.5) * 40;
            ctx.beginPath(); ctx.arc(sx, sy, 2, 0, Math.PI*2); ctx.fill();
        }
        ctx.restore();
   }
}
```

### 3.3 居合音效

**文件位置**：[audioSystem.ts](file:///e:\6e\原版\services\audioSystem.ts#L159)

```typescript
playChargeReady() {
    // 充能完成音效
}
```

---

## 四、居合效果总结

### 4.1 视觉效果

1. **充能阶段**：
   - 绿色叶子粒子从远处（半径130）向玩家位置吸入
   - 粒子旋转速度随充能进度逐渐加快（30% → 80%）
   - 角色周围出现青色光晕，随充能进度扩大
   - 随机闪光点围绕角色闪烁

2. **充能完成**：
   - 屏幕震动（强度10，持续5帧）
   - 爆发绿色粒子效果
   - 显示"⚡ 居合准备 ⚡"文字提示
   - 光晕变为金色并持续脉冲
   - 12个绿色叶子粒子环绕角色旋转

3. **居合释放**：
   - 清除所有叶子粒子
   - 重置居合状态

### 4.2 动画参数

| 参数 | 值 | 说明 |
|------|-----|------|
| IAIDO_CHARGE_FRAMES | 180 | 充能所需帧数（3秒） |
| CHARGE_ORBIT 初始半径 | 130 | 充能粒子起始距离 |
| CHARGE_ORBIT 最小半径 | 65 | 充能粒子最终距离 |
| ORBIT 粒子数量 | 12 | 充能完成后的环绕粒子数 |
| ORBIT 粒子半径范围 | 65-80 | 环绕粒子的轨道半径 |
| 粒子生成间隔 | 3帧 | 充能时粒子生成频率 |

### 4.3 颜色配置

| 阶段 | 粒子颜色 | 光晕颜色 | 文字颜色 |
|------|---------|---------|---------|
| 充能中 | #4ade80 | #22d3ee | - |
| 充能完成 | #22c55e | #facc15 | #22c55e |

---

## 五、实现文件清单

| 文件 | 功能 |
|------|------|
| [constants.ts](file:///e:\6e\原版\constants.ts#L14) | 居合常量定义 |
| [types.ts](file:///e:\6e\原版\types.ts#L361-L368) | 居合状态类型定义 |
| [GameCanvas.tsx](file:///e:\6e\原版\components\GameCanvas.tsx#L715-L759) | 居合充能逻辑和粒子生成 |
| [GameCanvas.tsx](file:///e:\6e\原版\components\GameCanvas.tsx#L1246-L1275) | 粒子更新逻辑 |
| [renderSystem.ts](file:///e:\6e\原版\systems\renderSystem.ts#L984) | 叶子粒子渲染 |
| [renderSystem.ts](file:///e:\6e\原版\systems\renderSystem.ts#L1358-L1395) | 居合光效渲染 |
| [combatSystem.ts](file:///e:\6e\原版\systems\combatSystem.ts#L619-L620) | 居合状态重置 |
| [audioSystem.ts](file:///e:\6e\原版\services\audioSystem.ts#L159) | 居合音效 |
