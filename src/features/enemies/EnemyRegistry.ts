import { Entity, GameState, EnemyType } from '@/types';

interface EnemyConfig {
    hpBase: number;
    radius: number;
    color: string;
    attackTimer?: number;
    speedMult?: number;
}

export class EnemyRegistry {
    private static getConfig(type: string): EnemyConfig {
        switch (type) {
            case 'TANK': return { hpBase: 400, radius: 35, color: '#334155' };
            case 'SHOOTER': return { hpBase: 60, radius: 24, color: '#166534', attackTimer: Math.random() * 100 };
            case 'ICE_SLIME': return { hpBase: 110, radius: 24, color: '#3b82f6' };
            case 'YETI': return { hpBase: 300, radius: 35, color: '#cbd5e1' };
            case 'CHASER':
            default: return { hpBase: 90, radius: 24, color: '#5d4037' };
        }
    }

    static createEnemy(
        type: string,
        pos: { x: number, y: number },
        stats: GameState
    ): Entity {
        const config = this.getConfig(type);

        // Scaling Logic
        const difficultyTier = Math.floor(stats.level / 3);
        const scaleMult = 1 + (difficultyTier * 0.4);

        // Elite Logic
        const isElite = Math.random() < 0.05 && stats.level > 2;
        let hp = config.hpBase * scaleMult;
        let radius = config.radius;
        let color = config.color;
        let eliteAffix: 'SPEED' | 'TANK' | 'EXPLOSIVE' | undefined;

        if (isElite) {
            const affixRoll = Math.random();
            if (affixRoll < 0.33) {
                eliteAffix = 'SPEED';
                color = '#3b82f6';
            } else if (affixRoll < 0.66) {
                eliteAffix = 'TANK';
                hp *= 1.5;
                radius *= 1.3;
                color = '#facc15';
            } else {
                eliteAffix = 'EXPLOSIVE';
                color = '#ef4444';
            }
            hp *= 2.5; // Base Elite HP buff
        }

        return {
            id: Math.random().toString(),
            type: 'enemy',
            enemyType: type as any, // Cast for broader compatibility if needed
            pos: { x: pos.x, y: pos.y },
            velocity: { x: 0, y: 0 },
            radius: radius,
            color: color,
            hp: hp,
            maxHp: hp,
            animFrame: Math.random() * 100,
            hitFlash: 0,
            facing: 1,
            deathTimer: 0,
            isElite: isElite,
            eliteAffix: eliteAffix,
            specialAttackTimer: config.attackTimer || 0
        };
    }
}
