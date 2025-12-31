/**
 * Devil Boy Boss - Attack Skills
 * 恶魔小子 Boss 技能定义
 */

export const devilBoyAttacks = {
    /**
     * 技能 1: 烈焰冲锋 (Inferno Surge)
     * 向玩家快速冲刺，留下火焰轨迹
     */
    infernoSurge: {
        id: 'INFERNO_SURGE',
        name: '烈焰冲锋',
        windupTime: 800,      // 蓄力时间 (ms)
        dashDuration: 400,    // 冲刺持续时间 (ms)

        speedMultiplier: {
            phase1: 1.3,
            phase2: 1.6
        },

        cooldown: {
            phase1: 1500,
            phase2: 800
        },

        damage: 35,

        visual: {
            chargeShake: true,
            trailParticles: true,
            particleColor: '#f97316'
        }
    },

    /**
     * 技能 2: 地狱戟雨 (Hellfire Rain)
     * 将三叉戟扔向空中，降下火雨
     */
    hellfireRain: {
        id: 'HELLFIRE_RAIN',
        name: '地狱戟雨',
        windupTime: 500,      // 武器飞向空中时间
        spawnInterval: 120,   // 戟雨间隔
        duration: 3000,       // 持续时间

        tridentCount: 25,     // 三叉戟数量
        tridentDamage: 25,
        tridentRadius: 40,
        spreadRadius: 250,    // 散布半径

        cooldown: {
            phase1: 2500,
            phase2: 1500
        },

        visual: {
            weaponFliesUp: true,
            weaponHiddenDuringRain: true
        }
    },

    /**
     * 技能 3: 空之怒吼 (Void Shriek)
     * 发出强力音波，击退玩家
     */
    voidShriek: {
        id: 'VOID_SHRIEK',
        name: '空之怒吼',
        rippleInterval: 600,  // 波纹间隔

        rippleCount: {
            phase1: 2,
            phase2: 4
        },

        pushRadius: 500,
        pushForce: 40,
        damage: 15,
        stunRadius: 200,

        cooldown: {
            phase1: 3500,
            phase2: 2000
        },

        visual: {
            shakeIntensity: 40,
            shakeDuration: 30,
            waveColor: '#ef4444'
        }
    }
};
