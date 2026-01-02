import React, { useRef, useCallback } from 'react';
import { Vector2, FloatingText, Entity } from '@/types';
import { audioManager } from '@/services/audioSystem';

export const useVfx = (nextId: () => string) => {
    const textsRef = useRef<FloatingText[]>([]);
    const shakeRef = useRef<number>(0);
    const flashRef = useRef<number>(0);

    const addFloatingText = useCallback((text: string, x: number, y: number, color: string, scale: number = 1) => {
        textsRef.current.push({
            id: Math.random().toString(),
            text, x, y, color,
            life: 90, maxLife: 90,
            velocity: { x: (Math.random() - 0.5) * 1, y: -1.5 - Math.random() * scale }
        });
    }, []);

    const triggerShake = useCallback((intensity: number) => {
        shakeRef.current = Math.max(shakeRef.current, intensity);
    }, []);

    const triggerFlash = useCallback((intensity: number) => {
        flashRef.current = Math.max(flashRef.current, intensity);
    }, []);

    const spawnParticle = useCallback((particles: Entity[], pos: Vector2, color: string, count: number, speed: number, size: number = 3) => {
        const MAX_PARTICLES = 200;
        if (particles.length >= MAX_PARTICLES) {
            particles.splice(0, particles.length - MAX_PARTICLES + 10);
        }
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const vel = Math.random() * speed;
            particles.push({
                id: nextId(), type: 'particle',
                pos: { ...pos },
                velocity: { x: Math.cos(angle) * vel, y: Math.sin(angle) * vel },
                radius: Math.random() * size + 1, color: color, hp: 0, maxHp: 0,
                duration: 20 + Math.random() * 20, maxDuration: 40
            });
        }
    }, [nextId]);

    const spawnDeathParticles = useCallback((
        particles: Entity[],
        pos: Vector2,
        color: string,
        radius: number,
        isBoss: boolean = false,
        onBossDefeated?: () => void
    ) => {
        const MAX_PARTICLES = 200;
        if (particles.length >= MAX_PARTICLES) {
            particles.splice(0, particles.length - MAX_PARTICLES + 10);
        }

        particles.push({
            id: nextId(), type: 'particle', particleType: 'SHOCKWAVE',
            pos: { ...pos }, velocity: { x: 0, y: 0 }, radius: 1, color: color, hp: 0, maxHp: 0, duration: isBoss ? 40 : 20, maxDuration: isBoss ? 40 : 20
        });

        const count = isBoss ? 30 : 10;
        const speed = isBoss ? 12 : 6;
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const dist = Math.random() * speed;
            particles.push({
                id: nextId(), type: 'particle', particleType: 'DEBRIS',
                pos: { x: pos.x + (Math.random() - 0.5) * radius, y: pos.y + (Math.random() - 0.5) * radius },
                velocity: { x: Math.cos(angle) * dist, y: Math.sin(angle) * dist },
                radius: Math.random() * (radius * 0.4) + 2, color: color, hp: 0, maxHp: 0,
                duration: 30 + Math.random() * 20, rotation: Math.random() * Math.PI * 2,
                rotationSpeed: (Math.random() - 0.5) * 0.5
            });
        }

        if (isBoss && onBossDefeated) {
            onBossDefeated();
        }
    }, [nextId]);

    const updateTexts = useCallback((timeScale: number) => {
        textsRef.current.forEach(t => {
            t.life -= timeScale;
            t.x += t.velocity.x * timeScale;
            t.y += t.velocity.y * timeScale;
        });
        textsRef.current = textsRef.current.filter(t => t.life > 0);
    }, []);

    const updateShake = useCallback((timeScale: number) => {
        if (shakeRef.current > 0) {
            shakeRef.current = Math.max(0, shakeRef.current - 1 * timeScale);
        }
    }, []);

    return {
        textsRef, shakeRef, flashRef,
        addFloatingText, triggerShake, triggerFlash, spawnParticle, spawnDeathParticles,
        updateTexts, updateShake
    };
};
