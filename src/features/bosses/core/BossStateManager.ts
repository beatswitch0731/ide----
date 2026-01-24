/**
 * Boss AI State Machine System
 * 统一的 Boss AI 状态机与决策系统
 */

import { Entity } from '@/types';

export type BossAIState = 'IDLE' | 'CHASE' | 'PRE_ATTACK' | 'ATTACK' | 'RECOVERY' | 'STUNNED';

export interface BossSkillConfig {
    id: string;
    weight: number;      // Selection probability weight (e.g. 60 for Normal, 20 for Skill)
    range: [number, number]; // [Min, Max] distance required
    cooldown: number;    // Internal CD (ms)
    chargeCost?: number; // Optional resource cost
}

export class BossStateManager {
    state: BossAIState = 'IDLE';
    stateTimer: number = 0;

    // Cooldown Map: skill_id -> timestamp when ready
    cooldowns: Map<string, number> = new Map();

    // Global Cooldown (GCD)
    gcdTimer: number = 0;

    constructor(
        public boss: Entity,
        public config: {
            chaseSpeed: number;
            turnSpeed: number; // 0.0 - 1.0 (Lerp factor)
        }
    ) { }

    update(dt: number) {
        this.stateTimer += dt;
        if (this.gcdTimer > 0) this.gcdTimer -= dt;
    }

    /**
     * Attempt to select a skill based on weights and cooldowns
     */
    selectSkill(dist: number, skills: BossSkillConfig[]): string | null {
        if (this.gcdTimer > 0) return null;

        const now = Date.now();
        const availableSkills = skills.filter(s => {
            const cdReady = (this.cooldowns.get(s.id) || 0) <= now;
            const inRange = dist >= s.range[0] && dist <= s.range[1];
            return cdReady && inRange;
        });

        if (availableSkills.length === 0) return null;

        // Weighted Random
        const totalWeight = availableSkills.reduce((sum, s) => sum + s.weight, 0);
        let roll = Math.random() * totalWeight;

        for (const skill of availableSkills) {
            if (roll < skill.weight) return skill.id;
            roll -= skill.weight;
        }

        return availableSkills[0].id;
    }

    triggerCooldown(skillId: string, duration: number) {
        this.cooldowns.set(skillId, Date.now() + duration);
        this.gcdTimer = 1500; // Standard 1.5s GCD
    }

    /**
     * Smooth turn towards target
     */
    faceTarget(target: Entity, threshold: number = 10) {
        if (this.state === 'ATTACK' || this.state === 'RECOVERY') return; // LOCK FACING during action

        const dx = target.pos.x - this.boss.pos.x;

        // Hysteresis: Only turn if target is outside threshold distance
        if (Math.abs(dx) > threshold) {
            this.boss.facing = dx > 0 ? 1 : -1;
        }
    }
}
