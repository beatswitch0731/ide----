import { CombatContext } from '../CombatTypes';
import { spawnParticle } from './CombatUtils';
<<<<<<< HEAD
import NewAudioManager from '@/services/AudioManager';
=======
import NewAudioManager from '../../../../services/AudioManager';
>>>>>>> 0b8d8612f05ad35289c7ad8a96588f438ce08b2b

export const updateSpecialProjectiles = (ctx: CombatContext, rawDelta: number) => {
    const { projectiles, particles, enemies, player, stats, audioManager, triggerShake } = ctx;
    const timeScale = Math.min(rawDelta / 16.667, 4.0);
    const now = Date.now();

    for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];

        // --- SAMURAI TORNADO (Iaido S1 Evo) ---
        if (p.projectileType === 'TORNADO') {
            p.duration! -= timeScale;
            if (p.duration <= 0) { projectiles.splice(i, 1); continue; }

            // Move forward slowly
            p.pos.x += p.velocity.x * timeScale;
            p.pos.y += p.velocity.y * timeScale;

            // Visuals
            if (Math.random() > 0.5) spawnParticle(particles, { x: p.pos.x + (Math.random() - 0.5) * 40, y: p.pos.y + (Math.random() - 0.5) * 40 }, '#bae6fd', 3, 3);

            // Vacuum Effect
            enemies.forEach(e => {
                if (e.deathTimer) return;
                const dx = p.pos.x - e.pos.x;
                const dy = p.pos.y - e.pos.y;
                const dist = Math.hypot(dx, dy);
                if (dist < 200) {
                    // Pull in
                    const pullStr = 0.5 * timeScale;
                    e.velocity.x += (dx / dist) * pullStr;
                    e.velocity.y += (dy / dist) * pullStr;

                    // Damage tick
                    if (dist < 60 && Math.floor(now) % 10 === 0) {
                        e.hp -= (p.damage || 5);
                        e.hitFlash = 5;
                        spawnParticle(particles, e.pos, '#fff', 2, 5);
                    }
                }
            });
            continue;
        }

        // --- SAMURAI DIMENSION RIFT (S4 Evo) ---
        else if (p.projectileType === 'DIMENSION_RIFT') {
            p.duration! -= timeScale;
            if (p.duration <= 0) { projectiles.splice(i, 1); continue; }

            if (Math.random() > 0.7) spawnParticle(particles, { x: p.pos.x + (Math.random() - 0.5) * 300, y: p.pos.y + (Math.random() - 0.5) * 200 }, '#a855f7', 3, 0);

            // Massive True Damage Tick
            if (Math.floor(now) % 30 === 0) {
                enemies.forEach(e => {
                    const dx = e.pos.x - p.pos.x;
                    const dy = e.pos.y - p.pos.y; // Screen space check roughly
                    if (Math.abs(dx) < 600 && Math.abs(dy) < 400 && !e.deathTimer) {
                        e.hp -= (p.damage || 100);
                        e.hitFlash = 10;
                        spawnParticle(particles, e.pos, '#000', 5, 5);
                    }
                });
                triggerShake(5, 5);
            }
            continue;
        }

        // --- MAGE VOID RIFT (Dash Evo) ---
        else if (p.projectileType === 'GRAVITY_VORTEX') {
            p.duration! -= timeScale;
            if (p.duration <= 0) { projectiles.splice(i, 1); continue; }

            // Pull enemies
            enemies.forEach(e => {
                const dist = Math.hypot(p.pos.x - e.pos.x, p.pos.y - e.pos.y);
                if (dist < p.radius + 100 && !e.deathTimer) {
                    e.velocity.x += (p.pos.x - e.pos.x) * 0.05 * timeScale;
                    e.velocity.y += (p.pos.y - e.pos.y) * 0.05 * timeScale;
                }
            });
            continue;
        }
    }
};

export const updateStarfallVoidSeal = (ctx: CombatContext, now: number) => {
    const { player, enemies, projectiles, particles, stats } = ctx;
    // Check if any STARFALL_VOID_SEAL is active
    const seals = projectiles.filter(p => p.projectileType === 'STARFALL_VOID_SEAL');
    if (seals.length === 0) return;

    seals.forEach(seal => {
        // Vacuum Effect
        enemies.forEach(e => {
            if (e.deathTimer) return;
            const dist = Math.hypot(seal.pos.x - e.pos.x, seal.pos.y - e.pos.y);
            if (dist < seal.radius + 150) {
                // Strong Pull
                const pullStrength = 0.8;
                e.velocity.x += (seal.pos.x - e.pos.x) * 0.02 * pullStrength;
                e.velocity.y += (seal.pos.y - e.pos.y) * 0.02 * pullStrength;
            }
        });

        // Visual Black Hole particles
        if (Math.random() > 0.5) {
            const angle = Math.random() * Math.PI * 2;
            const dist = seal.radius * (0.5 + Math.random() * 0.5);
            particles.push({
                id: Math.random().toString(), type: 'particle',
                pos: { x: seal.pos.x + Math.cos(angle) * dist, y: seal.pos.y + Math.sin(angle) * dist },
                velocity: { x: -Math.cos(angle) * 2, y: -Math.sin(angle) * 2 }, // Suck in
                radius: 2, color: '#1e293b', hp: 0, maxHp: 0, duration: 20
            });
        }
    });
};
