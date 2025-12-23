/**
 * Rotting Shogun Boss - Attack Skills
 * 腐朽将军技能定义
 */

export const rottingShogunAttacks = {
    /**
     * 技能 1: 虚空斩 (Void Slash)
     * 蓄力后瞬移斩击
     */
    voidSlash: {
        id: 'VOID_SLASH',
        name: '居合·虚空破',

        windupTime: 1000,
        dashDuration: 150,
        recoveryTime: 500,

        dashDistance: {
            phase1: 350 * 1.2,
            phase2: 350 * 1.5
        },

        damage: 40,
        slashRadius: 120,

        cooldown: {
            phase1: 5000,
            phase2: 4000
        },

        visual: {
            slashColor: '#a855f7',
            chargeParticles: true
        }
    },

    /**
     * 技能 2: 百鬼夜行 (Soul Vortex)
     * 召唤一圈幽灵追踪玩家
     */
    soulVortex: {
        id: 'SOUL_VORTEX',
        name: '百鬼夜行',

        chargeTime: 1000,

        spiritCount: 8,
        spiritSpeed: 3,
        spiritDamage: 15,
        spiritDuration: 180,

        cooldown: 5000,

        visual: {
            spiritColor: '#d946ef',
            spiritColorPhase2: '#ef4444'
        }
    },

    /**
     * 技能 3: 怨灵见切 (Wraith Counter)
     * 进入格挡状态，受击后瞬移至玩家身后反击
     */
    wraithCounter: {
        id: 'BLOCK',
        name: '怨灵·见切',

        blockDuration: 2000,
        stiffnessDuration: 1000,
        teleportDistance: 100,

        counterDamage: 50,
        counterRadius: 120,

        cooldown: 10000,

        visual: {
            shieldColor: '#0ea5e9',
            runeColor: '#22d3ee',
            eyeGlow: true
        }
    }
};
