import { CombatContext } from '@/systems/combatSystem';
import { Entity } from '@/types';
import NewAudioManager from '@/services/AudioManager';

/**
 * 万剑归宗 - 飞剑状态机
 * 状态流转: FLYING -> ORBIT -> HOMING -> ATTACKING -> HOMING (循环)
 */
export const updateSpiritSwordsActive = (ctx: CombatContext, dt: number) => {
    const { player, projectiles, enemies, particles, addFloatingText } = ctx;

    // 过滤需要自定义逻辑的剑
    const swords = projectiles.filter(p =>
        p.projectileType === 'SPIRIT_SWORD' &&
        p.ownerId === player.id &&
        (p.swordState === 'BARRIER' || p.swordState === 'HOMING' || p.swordState === 'FLYING' || p.swordState === 'ORBIT' || p.swordState === 'ATTACKING')
    );

    if (swords.length === 0) return;

    const now = Date.now();

    swords.forEach((p, index) => {
        // --- 通用: 轨道旋转 ---
        if (!p.orbitAngle) p.orbitAngle = 0;

        // ========================================
        // 状态: FLYING (从玩家飞向轨道位置)
        // ========================================
        if (p.swordState === 'FLYING') {
            const targetAngle = p.targetOrbitAngle || (index / swords.length) * Math.PI * 2;
            const r = p.orbitRadius || 100;
            const targetX = player.pos.x + Math.cos(targetAngle) * r;
            const targetY = player.pos.y + Math.sin(targetAngle) * r;

            // 飞向目标位置
            const dx = targetX - p.pos.x;
            const dy = targetY - p.pos.y;
            const dist = Math.hypot(dx, dy);

            if (dist > 5) { // 稍微减小到达判定距离
                // 飞行动画：使用插值平滑移动 (Lerp)
                // 速度随距离变化，或者固定比例接近
                // [FIX] Increased Lerp factor to 0.25 to reduce "stutter" (lag behind moving target)
                const lerpFactor = 0.25;
                const minSpeed = 5;      // 保持最小速度防止太慢

                // 计算本次移动量
                let moveX = dx * lerpFactor;
                let moveY = dy * lerpFactor;

                // 确保最小速度
                const moveDist = Math.hypot(moveX, moveY);
                if (moveDist < minSpeed) {
                    moveX = (dx / dist) * Math.min(dist, minSpeed);
                    moveY = (dy / dist) * Math.min(dist, minSpeed);
                }

                p.pos.x += moveX;
                p.pos.y += moveY;

                // [优化] 旋转锁定：直接使用目标轨道角度
                // 解决新剑生成时因距离过近导致的角度剧烈抖动
                // 剑在飞行过程中保持最终入轨的朝向，平滑入位
                if (p.targetOrbitAngle !== undefined) {
                    p.rotation = p.targetOrbitAngle + Math.PI; // [FIX] Sprite is Up-facing. +PI for CW Tangent.
                } else {
                    // Fallback
                    const angleToPlayer = Math.atan2(p.pos.y - player.pos.y, p.pos.x - player.pos.x);
                    // angleToPlayer points Inward. To get CW Tangent (Right), we need +PI/2 relative to Inward? 
                    // No. CW Tangent at 9 o'clock (Left) is Up (-PI/2).
                    // angleToPlayer is 0 (Right). 
                    // We want -PI/2. Relation: 0 - PI/2.
                    // Let's stick to orbitAngle logic as primary.
                    p.rotation = angleToPlayer + Math.PI;
                }
            } else {
                // 到达轨道位置，切换到 ORBIT 状态
                p.swordState = 'ORBIT';
                // 继承当前角度，避免跳变
                p.orbitAngle = Math.atan2(p.pos.y - player.pos.y, p.pos.x - player.pos.x);
                // 修正位置到精确轨道
                const r = p.orbitRadius || 100;
                p.pos.x = player.pos.x + Math.cos(p.orbitAngle) * r;
                p.pos.y = player.pos.y + Math.sin(p.orbitAngle) * r;
                p.rotation = p.orbitAngle + Math.PI; // [FIX] Tangent direction
            }
        }

        // ========================================
        // 状态: ORBIT (蓄力时围绕玩家旋转)
        // ========================================
        else if (p.swordState === 'ORBIT') {
            // [FIX] Removed logic-side angle increment to prevent conflict with GameCanvas (fixes "stacking/ghosting")
            // p.orbitAngle += (p.orbitSpeed || 0.08); 
            const r = p.orbitRadius || 100;
            p.pos.x = player.pos.x + Math.cos(p.orbitAngle) * r;
            p.pos.y = player.pos.y + Math.sin(p.orbitAngle) * r;
            p.rotation = p.orbitAngle + Math.PI; // [FIX] Tangent direction for Up-facing sprite
        }

        // ========================================
        // 状态: BARRIER (剑阵·不动 - 静态轨道+格挡子弹)
        // ========================================
        else if (p.swordState === 'BARRIER') {
            p.orbitAngle += (p.orbitSpeed || 0.1);
            const r = p.orbitRadius || 80;
            p.pos.x = player.pos.x + Math.cos(p.orbitAngle) * r;
            p.pos.y = player.pos.y + Math.sin(p.orbitAngle) * r;
            p.rotation = p.orbitAngle + Math.PI / 2;

            // 格挡敌方子弹
            projectiles.forEach(bullet => {
                if (bullet.ownerId !== player.id && bullet.hp > 0 && bullet.projectileType !== 'SPIRIT_SWORD') {
                    const dx = bullet.pos.x - p.pos.x;
                    const dy = bullet.pos.y - p.pos.y;
                    if (dx * dx + dy * dy < 400) {
                        bullet.hp = 0;
                        particles.push({
                            id: Math.random().toString(), type: 'particle',
                            pos: { x: bullet.pos.x, y: bullet.pos.y },
                            velocity: { x: 0, y: 0 },
                            radius: 5, color: '#ffffff', duration: 10
                        } as any);
                        if (Math.random() < 0.1) NewAudioManager.playHit();
                    }
                }
            });
        }

        // ========================================
        // 状态: HOMING (万剑归宗 - 轨道+自动索敌攻击)
        // ========================================
        else if (p.swordState === 'HOMING') {
            // 1. 保持轨道运动
            // [FIX] Restore logic-side increment because GameCanvas NO LONGER manages HOMING swords
            p.orbitAngle += (p.orbitSpeed || 0.08);
            const r = p.orbitRadius || 100;
            p.pos.x = player.pos.x + Math.cos(p.orbitAngle) * r;
            p.pos.y = player.pos.y + Math.sin(p.orbitAngle) * r;
            p.rotation = p.orbitAngle + Math.PI; // [FIX] Apply tangent rotation here too

            // 2. 独立索敌攻击 (每把剑1秒CD)
            if (!p.swordAttackTimer) p.swordAttackTimer = 0;
            const attackCooldown = 1000; // 固定1秒攻击CD

            if (now > p.swordAttackTimer) {
                // 寻找最近的敌人 (索敌范围300)
                let target: Entity | undefined;
                let minDist = 300;

                enemies.forEach(e => {
                    if (e.hp <= 0 || e.deathTimer) return;
                    const d = Math.hypot(e.pos.x - p.pos.x, e.pos.y - p.pos.y);
                    if (d < minDist) { minDist = d; target = e; }
                });

                if (target) {
                    // 切换到攻击状态
                    p.swordState = 'ATTACKING';
                    p.targetEntityId = target.id;
                    p.swordAttackDuration = 300; // 攻击动画时长 (0.3秒)
                    p.piercePhase = 0;
                    p.swordAttackTimer = now + attackCooldown + 300;

                    NewAudioManager.playFlyingSwordAttack();
                }
            }
        }

        // ========================================
        // 状态: ATTACKING (飞向目标攻击后返回轨道)
        // ========================================
        else if (p.swordState === 'ATTACKING') {
            const target = enemies.find(e => e.id === p.targetEntityId);

            if (!target || target.hp <= 0) {
                // 目标丢失，平滑飞回轨道
                p.swordState = 'FLYING'; // [FIX] Switch to FLYING to lerp back
                return;
            }

            // 飞向目标
            const dx = target.pos.x - p.pos.x;
            const dy = target.pos.y - p.pos.y;
            const dist = Math.hypot(dx, dy);

            const speed = 25; // 攻击飞行速度
            if (dist > 20) {
                p.pos.x += (dx / dist) * speed;
                p.pos.y += (dy / dist) * speed;
                p.rotation = Math.atan2(dy, dx) + Math.PI / 2; // Face target
            } else {
                // 命中目标
                target.hp -= p.damage;
                if (addFloatingText) {
                    addFloatingText(Math.floor(p.damage).toString(), target.pos.x, target.pos.y - 20, p.color || '#facc15', 1.0);
                }

                // 命中粒子效果
                particles.push({
                    id: Math.random().toString(), type: 'particle',
                    pos: { x: target.pos.x, y: target.pos.y },
                    velocity: { x: (Math.random() - 0.5) * 5, y: (Math.random() - 0.5) * 5 },
                    radius: 4, color: p.color || '#facc15', duration: 15
                } as any);

                // 平滑飞回轨道
                p.swordState = 'FLYING'; // [FIX] Switch to FLYING to lerp back
                NewAudioManager.playHit();
            }
        }
    });
};
