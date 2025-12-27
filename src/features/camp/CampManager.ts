import { Entity, GameState, InteractionType } from '../../../types';
import { isCampfire, ICampfireEntity } from '../props/CampfireRenderer';
import { spawnEnemy } from '../../../systems/enemySystem'; // We'll use this or a custom spawner

export class CampManager {
    static isEventActive = false; // Global flag to block other spawns


    // Specific Camp Logic
    static update(dt: number, player: Entity, props: Entity[], enemies: Entity[], stats: GameState, audioManager: any, addFloatingText: any) {
        // [NEW] Update Player Buffs (Stats, Timer, Auras)
        this.updateBuffs(player, dt, enemies, addFloatingText, audioManager);

        // [NEW] Global Death Detection for Camp/Buff triggers
        enemies.forEach(e => {
            if (e.deathTimer && e.deathTimer > 0 && !(e as any).lootDropped) {
                (e as any).lootDropped = true;
                this.onEnemyKilled(e, props, player, audioManager, addFloatingText);
            }
        });

        let anyActive = false;

        props.forEach(prop => {
            if (!isCampfire(prop)) return;
            // ... (rest of update loop)

            const camp = prop as Entity & ICampfireEntity;

            // Initialize defaults if missing
            if (!camp.campState) camp.campState = 'LOCKED';
            if (camp.waveKilled === undefined) camp.waveKilled = 0;
            if (camp.waveTotal === undefined) camp.waveTotal = 10;

            const dist = Math.hypot(player.pos.x - camp.pos.x, player.pos.y - camp.pos.y);

            // [DEBUG] Heartbeat Log - DISABLED for performance
            // if (camp.id === 'camp_0' && Math.random() < 0.01) {
            //     console.log(`[CampManager] Heartbeat. Camps detected. Camp_0 Dist: ${dist}, State: ${camp.campState}`);
            // }

            // --- STATE MACHINE ---
            const state = camp.campState as 'LOCKED' | 'ACTIVE' | 'UNLOCKED' | 'USED' | 'COOLDOWN';
            switch (state) {
                case 'LOCKED':
                    // Trigger Event
                    if (dist < 800) { // Screen radius approx
                        this.startEvent(camp, stats, audioManager, addFloatingText);
                    }
                    break;

                case 'ACTIVE':
                    anyActive = true;
                    this.updateEvent(dt, camp, enemies, player, stats, audioManager, addFloatingText);
                    break;

                case 'UNLOCKED':
                    // Auto-reset if ignored
                    camp.resetTimer = (camp.resetTimer || 0) + dt;
                    if (camp.resetTimer > 60) {
                        this.resetCamp(camp);
                    }
                    break;

                case 'USED': // "Cooldown" / Safety Phase
                case 'COOLDOWN':
                    camp.noSpawnTimer = (camp.noSpawnTimer || 0) + dt;
                    if (camp.noSpawnTimer > 61) {
                        this.resetCamp(camp);
                    }
                    break;
            }
        });

        this.isEventActive = anyActive;
    }

    static startEvent(camp: Entity & ICampfireEntity, stats: GameState, audioManager: any, addFloatingText: any) {
        (camp as any).campState = 'ACTIVE';
        camp.waveKilled = 0;
        camp.waveTotal = 10;
        camp.spawnQueue = this.generateWaveComposition(stats);
        camp.spawnTimer = 0;
        camp.locked = true; // Visual lock

        addFloatingText("! 怪物伏击 !", camp.pos.x, camp.pos.y - 80, '#ef4444', 2.0);
        audioManager.playExplosion(); // Alert sound for ambush
    }

    static generateWaveComposition(stats: GameState): string[] {
        const queue: string[] = [];
        // Config: 10 enemies
        // Guaranteed Elite: Min 2
        // 30% 3 Elites, 10% 4 Elites
        const roll = Math.random();
        let eliteCount = 2; // Min 2
        if (roll < 0.1) eliteCount = 4;
        else if (roll < 0.4) eliteCount = 3;

        for (let i = 0; i < 10; i++) {
            if (i < eliteCount) queue.push('ELITE');
            else queue.push('NORMAL');
        }
        return queue;
    }

    static updateEvent(dt: number, camp: Entity & ICampfireEntity, enemies: Entity[], player: Entity, stats: GameState, audioManager: any, addFloatingText: any) {
        // 1. Spawning
        if (camp.spawnQueue && camp.spawnQueue.length > 0) {
            camp.spawnTimer = (camp.spawnTimer || 0) + dt;
            if (camp.spawnTimer > 1.0) { // Spawn every 1s
                const type = camp.spawnQueue.pop();
                camp.spawnTimer = 0;

                // Spawn Logic
                // We need a way to invoke spawnEnemy at camp location
                // This is tricky without passing full context. 
                // We'll create a helper or assume GameCanvas handles "spawn requests"
                // For now, let's create a minimal enemy object directly or modify EnemySystem to support "Force Spawn"
                // Actually, passing `enemies` array allows us to push directly.

                const isElite = type === 'ELITE';
                this.spawnCampEnemy(camp, enemies, isElite, stats);
                // console.log(`[CampManager] Spawned ${type} for Camp ${camp.campId}. Remaining: ${camp.spawnQueue.length}`);
                audioManager.playImpact(); // Spawn sound
            }
        }

        // 2. Check Victory
        // Tracks kills via onEnemyKilled
        if ((camp.waveKilled || 0) >= (camp.waveTotal || 10)) {
            // console.log(`[CampManager] Camp Defeated! Kills: ${camp.waveKilled}/${camp.waveTotal}`);
            camp.campState = 'UNLOCKED';
            camp.locked = false;
            camp.resetTimer = 0;
            addFloatingText("营地已解锁!", camp.pos.x, camp.pos.y - 80, '#f97316', 2.0);
            audioManager.playLevelUp();
        }
    }

    static spawnCampEnemy(camp: Entity & ICampfireEntity, enemies: Entity[], isElite: boolean, stats: GameState) {
        const angle = Math.random() * Math.PI * 2;
        const dist = 560; // 70% of screen radius (800)
        const x = camp.pos.x + Math.cos(angle) * dist;
        const y = camp.pos.y + Math.sin(angle) * dist;

        // Create Enemy (Simplified logic from EnemySystem)
        // Ideally we call EnemySystem.createEnemy(...)
        // But for now duplicating basic generic setup or we need to export createEnemy
        const scaleMult = 1 + (stats.level * 0.1);

        let baseHp = 100;
        let baseDamage = 15; // [BUFFED] 10 -> 15

        let hp = baseHp * scaleMult;
        let damage = baseDamage * scaleMult;

        if (isElite) {
            const eliteType = ['ELITE_KNIGHT', 'MIST_STALKER', 'THUNDER_DRUMMER'][Math.floor(Math.random() * 3)];

            if (eliteType === 'THUNDER_DRUMMER') {
                // Tank: 8x HP, 2.0x Damage (Buffed from 5x/1.5x)
                hp = baseHp * 8 * scaleMult;
                damage = baseDamage * 2.0 * scaleMult;
            } else {
                // Mist Stalker / Elite Knight: 5x HP, 3.0x Damage (Buffed from 3x/2x)
                hp = baseHp * 5 * scaleMult;
                damage = baseDamage * 3.0 * scaleMult;
            }

            enemies.push({
                id: `camp_minion_${Math.random()}`,
                type: 'enemy',
                enemyType: eliteType as any,
                pos: { x, y },
                velocity: { x: 0, y: 0 },
                radius: isElite ? 35 : 25,
                color: isElite ? '#ef4444' : '#5d4037',
                hp: hp,
                maxHp: hp,
                damage: damage, // [NEW] Explicit stats
                campId: camp.campId,
                isElite: isElite,
                eliteAffix: isElite ? 'EXPLOSIVE' : undefined,
                deathTimer: 0,
                specialAttackTimer: 100, // [FIX] Initialize timer for AI logic
                facing: 1
            });
        } else {
            // Normal Enemy
            enemies.push({
                id: `camp_minion_${Math.random()}`,
                type: 'enemy',
                enemyType: 'CHASER',
                pos: { x, y },
                velocity: { x: 0, y: 0 },
                radius: 25,
                color: '#5d4037',
                hp: hp,
                maxHp: hp,
                damage: damage,
                campId: camp.campId,
                isElite: isElite,
                eliteAffix: undefined,
                deathTimer: 0,
                facing: 1
            });
        }
    }

    static onEnemyKilled(deadEntity: Entity, props: Entity[], player?: Entity, audioManager?: any, addFloatingText?: any) {
        // 1. Camp Progress
        if (deadEntity.campId) {
            const campProp = props.find(p => isCampfire(p) && p.campId === deadEntity.campId);
            if (campProp) {
                const camp = campProp as Entity & ICampfireEntity;
                if ((camp.campState as string) === 'ACTIVE') {
                    camp.waveKilled = (camp.waveKilled || 0) + 1;
                    // console.log(`[CampManager] Progress: ${camp.waveKilled}/${camp.waveTotal}`);
                }
            }
        }

        // 2. GOLD_RUSH Buff Effect
        if (player && player.activeBuffs && player.activeBuffs['GOLD_RUSH']) {
            // Visual Feedback for "Extra Loot"
            if (addFloatingText) addFloatingText("+$ GOLD", deadEntity.pos.x, deadEntity.pos.y - 40, '#facc15', 1.5);
            if (audioManager && audioManager.playCoinPing) audioManager.playCoinPing();
        }
    }

    static resetCamp(campEntity: Entity) {
        const camp = campEntity as Entity & ICampfireEntity;
        (camp as any).campState = 'LOCKED';
        camp.locked = true;
        camp.waveKilled = 0;
        camp.resetTimer = 0;
        camp.noSpawnTimer = 0;
        camp.eventTimer = 0;
    }

    // Apply camp interaction effects
    static applyOption(option: 'REST' | string, player: Entity, gameState: GameState) {
        if (option === 'REST') {
            player.hp = Math.min(player.maxHp, player.hp + player.maxHp * 0.3);
            gameState.playerHp = player.hp;
        } else {
            // Assume option is a BuffType string from Roulette
            if (!player.activeBuffs) player.activeBuffs = {};
            const buffType = option as import('../../../types/enums').BuffType;

            // Duration logic
            let duration = 60000; // 60s default
            if (buffType === 'POISON' || buffType === 'MIRE') duration = 30000;
            if (buffType === 'POLYMORPH' || buffType === 'GOLD_RUSH') duration = 45000;

            player.activeBuffs[buffType] = (player.activeBuffs[buffType] || 0) + duration;
        }
    }

    // Tick buff timers & Apply Per-Frame Effects
    static updateBuffs(player: Entity, dt: number, enemies?: Entity[], addFloatingText?: any, audioManager?: any) {
        if (!player.activeBuffs) return;

        // [NEW] Regeneration Accumulator to prevent float rounding issues? 
        // JavaScript numbers are doubles, so adding small floats is fine.

        for (const key in player.activeBuffs) {
            const buff = key as import('../../../types/enums').BuffType;
            if (player.activeBuffs[buff]! > 0) {
                player.activeBuffs[buff]! -= dt * 1000; // dt in seconds, duration in ms

                // --- PER FRAME EFFECTS ---
                if (buff === 'VITALITY') {
                    // Regen 2% HP per second
                    const healAmount = (player.maxHp * 0.02) * dt;
                    if (player.hp < player.maxHp) {
                        player.hp = Math.min(player.maxHp, player.hp + healAmount);
                    }
                } else if (buff === 'POISON') {
                    // Decay 5% HP per second (Dangerous!)
                    // Clamp to 1 HP minimum
                    const damageAmount = (player.maxHp * 0.05) * dt;
                    if (player.hp > 1) {
                        player.hp = Math.max(1, player.hp - damageAmount);
                    }
                } else if (buff === 'POLYMORPH' && enemies) {
                    // Aura: Very short range, transform enemies
                    const auraRange = 250;
                    enemies.forEach(e => {
                        if (e.deathTimer || (e as any).isPolymorphed || e.bossType) return;
                        if (Math.hypot(e.pos.x - player.pos.x, e.pos.y - player.pos.y) < auraRange) {
                            // 5% Chance per frame (approx 3/sec) to polymorph
                            if (Math.random() < 0.05 * (dt * 60)) { // Scale with dt
                                (e as any).isPolymorphed = true;
                                e.color = '#fcd34d'; // Chicken Yellow
                                e.radius = Math.max(10, e.radius * 0.6); // Shrink
                                e.hp = e.maxHp * 0.1; // Weaken
                                // e.velocity = {x:0, y:0}; // Stun? 
                                // Actually let them run around in fear?
                                if (addFloatingText) addFloatingText("变羊!", e.pos.x, e.pos.y - 40, '#fcd34d', 1.0);
                                if (audioManager && audioManager.playPaperHit) audioManager.playPaperHit(); // Placeholder sound
                            }
                        }
                    });
                }

                if (player.activeBuffs[buff]! <= 0) {
                    delete player.activeBuffs[buff];

                    // Localized Expiry Text
                    let label = `${buff} 结束`;
                    let color = '#fff';

                    switch (buff) {
                        case 'POISON': label = '剧毒已清除'; color: '#ef4444'; break; // Red
                        case 'MIRE': label = '泥沼已消散'; color: '#78350f'; break; // Brown
                        case 'VITALITY': label = '活力失效'; color: '#34d399'; break;// Emerald
                        case 'VIOLENCE': label = '暴力结束'; color: '#f59e0b'; break; // Amber
                        case 'POLYMORPH': label = '变形结束'; color: '#d946ef'; break;// Fuchsia
                        case 'GOLD_RUSH': label = '淘金结束'; color: '#facc15'; break; // Yellow
                    }

                    if (addFloatingText) addFloatingText(label, player.pos.x, player.pos.y - 80, color, 1.2);
                }
            }
        }
    }
}
