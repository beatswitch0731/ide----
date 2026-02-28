import { Entity, Vector2 } from '@/types';

/**
 * ParticlePool - 粒子对象池系统
 * 
 * 职责: 预分配粒子内存，复用失效粒子，避免高频创建对象导致的 GC 抖动。
 */
export class ParticlePool {
    private pool: Entity[];
    private activeCount: number = 0;
    private maxCapacity: number;

    constructor(maxCapacity: number = 2000) {
        this.maxCapacity = maxCapacity;
        this.pool = Array.from({ length: maxCapacity }, () => this.createEmptyParticle());
    }

    private createEmptyParticle(): Entity {
        return {
            id: '',
            type: 'particle',
            pos: { x: 0, y: 0 },
            velocity: { x: 0, y: 0 },
            radius: 0,
            color: '',
            hp: 0,
            maxHp: 0,
            duration: 0,
            maxDuration: 0,
            active: false
        };
    }

    /**
     * 从池中获取一个可用粒子
     */
    get(
        pos: Vector2,
        velocity: Vector2,
        radius: number,
        color: string,
        duration: number,
        type: string = 'DEBRIS'
    ): Entity | null {
        // 查找第一个非激活状态的粒子
        for (let i = 0; i < this.maxCapacity; i++) {
            const p = this.pool[i];
            if (!p.active) {
                p.id = `p_${Math.random().toString(36).substr(2, 9)}`;
                p.pos = { ...pos };
                p.velocity = { ...velocity };
                p.radius = radius;
                p.color = color;
                p.duration = duration;
                p.maxDuration = duration;
                p.particleType = type;
                p.active = true;
                p.alpha = 1.0;
                p.rotation = Math.random() * Math.PI * 2;
                p.rotationSpeed = (Math.random() - 0.5) * 0.2;
                return p;
            }
        }
        return null; // 池已满
    }

    /**
     * 获取所有存活粒子（用于渲染和更新）
     */
    getActiveParticles(): Entity[] {
        const active: Entity[] = [];
        for (let i = 0; i < this.maxCapacity; i++) {
            if (this.pool[i].active) {
                active.push(this.pool[i]);
            }
        }
        return active;
    }

    /**
     * 回收粒子（通常在逻辑更新中检测到 duration <= 0 时调用）
     * 这里我们只需将 active 设为 false 即可
     */
    recycle(particle: Entity) {
        particle.active = false;
    }
}

// The following code snippet is provided as an example of how the ParticlePool might be used
// within a game loop. It is placed here for demonstration purposes as the original document
// did not contain a gameLoop function.
// This code assumes the existence of `particlePoolRef`, `timeScale`, `minX`, `maxX`, `minY`, `maxY`,
// `RenderSystem`, `ctx`, and `timeRef` in the scope where it would be used.
/*
function gameLoop(
    particlePoolRef: React.MutableRefObject<ParticlePool>,
    timeScale: number,
    minX: number, maxX: number, minY: number, maxY: number,
    RenderSystem: any, // Assuming RenderSystem is defined elsewhere
    ctx: CanvasRenderingContext2D,
    timeRef: React.MutableRefObject<number>
) {
    // ... other game loop logic ...

    // [PERF] Optimized Particle Update & Render (using Object Pool)
    const activeParticles = particlePoolRef.current.getActiveParticles();
    for (let i = 0; i < activeParticles.length; i++) {
        const p = activeParticles[i];
        // Update Common Physics
        if (p.particleType === 'DEBRIS') {
            p.rotation = (p.rotation || 0) + (p.rotationSpeed || 0.1) * timeScale;
            p.velocity.x *= 0.92; p.velocity.y *= 0.92;
            p.pos.x += p.velocity.x * timeScale; p.pos.y += p.velocity.y * timeScale;
        } else {
            p.pos.x += p.velocity.x * timeScale; p.pos.y += p.velocity.y * timeScale;
        }

        if (p.duration) p.duration -= timeScale;
        if (p.duration <= 0) {
            particlePoolRef.current.recycle(p);
        }
    }

    // Render Only Visible Active Particles
    const visibleParticles = activeParticles.filter(p => p.pos.x > minX && p.pos.x < maxX && p.pos.y > minY && p.pos.y < maxY);
    RenderSystem.batchRenderParticles(ctx, visibleParticles, timeRef.current);

    // ... other game loop logic ...
}
*/
