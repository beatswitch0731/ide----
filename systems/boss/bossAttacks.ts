
import { Entity, BossType, BossState } from '../../types';
import { AudioSystem } from '../../services/audioSystem';

export const performBossAttack = (
    boss: Entity,
    player: Entity,
    projectiles: Entity[],
    particles: Entity[],
    audioManager: AudioSystem,
    addFloatingText: any,
    triggerShake: any,
    timeScale: number = 1.0 // Added timeScale
) => {
    // If paused, do not update boss logic at all
    if (timeScale <= 0) return;

    // Initialize Boss Modifiers for State Tracking
    if (!boss.modifiers) boss.modifiers = {} as any;
    const mods = boss.modifiers as any;

    const now = Date.now();

    // Safety check
    if (!boss.specialAttackTimer) {
        boss.specialAttackTimer = 2000;
        // Initial Pre-Roll
        mods.nextAttack = Math.random();
    }

    // --- PRIORITY 1: ACTIVE SKILL FRAME UPDATE ---
    // If a skill is currently executing (multi-frame), keep running it
    // and bypass the IDLE/WINDUP timer logic
    if (mods.activeSkill) {
        if (boss.bossType === BossType.TOXIC_TITAN) {
            performTitanAttack(boss, player, projectiles, particles, audioManager, addFloatingText, triggerShake, boss.bossState === BossState.PHASE_2, 0, timeScale);
        }
        return; // BLOCK other logic
    }

    // --- PRIORITY 2: IDLE/WINDUP TIMER ---
    boss.specialAttackTimer -= 16 * timeScale; // Apply timeScale

    // Animation State Machine (Windup)
    // Look ahead 60 frames (approx 1s) to set animation state
    const windupTime = 60 * 16; // 960ms

    if (boss.specialAttackTimer > 0 && boss.specialAttackTimer < windupTime) {
        // We are in WINDUP phase
        const nextRoll = mods.nextAttack || 0.5;
        const isPhase2 = boss.bossState === BossState.PHASE_2;

        if (boss.bossType === BossType.TOXIC_TITAN) {
            if (nextRoll < 0.45) {
                mods.animState = 'CAST';
            } else if (nextRoll < 0.75) {
                mods.animState = 'SMASH';
            } else if (isPhase2) {
                mods.animState = 'ROAR';
            } else {
                mods.animState = 'CAST';
            }
        }
    } else if (boss.specialAttackTimer > windupTime) {
        // Reset to IDLE if not winding up
        mods.animState = 'IDLE';
    }

    if (boss.specialAttackTimer > 0) return;

    // --- PRIORITY 3: TRIGGER NEW ATTACK ---
    // Timer reached 0, Start the specific attack logic
    // NOTE: The attack function itself is responsible for setting 'activeSkill'
    // and eventually resetting 'specialAttackTimer' when done.

    // Pre-Roll NEXT attack (for next cycle)
    const currentRoll = mods.nextAttack ?? Math.random();
    mods.nextAttack = Math.random();

    mods.animState = 'IDLE'; // Reset state immediately after firing (or let skill control it)

    const isPhase2 = boss.bossState === BossState.PHASE_2;

    if (boss.bossType === BossType.SHOGUN) {
        // Shogun still uses old logic (immediate fire), so we must reset timer here manually
        performShogunAttack(boss, player, projectiles, particles, audioManager, addFloatingText, triggerShake, isPhase2);
        boss.specialAttackTimer = (isPhase2 ? 1500 : 2500) + Math.random() * 1000;
    } else if (boss.bossType === BossType.CONSTRUCT) {
        // Construct uses old logic
        performConstructAttack(boss, player, projectiles, particles, audioManager, addFloatingText, triggerShake, isPhase2);
        boss.specialAttackTimer = (isPhase2 ? 1500 : 2500) + Math.random() * 1000;
    } else if (boss.bossType === BossType.TOXIC_TITAN) {
        // Titan uses new Frame-Based logic. 
        // We call it once to INIT. It will set 'activeSkill'.
        // We DO NOT reset timer here. The skill will reset it when finished.
        performTitanAttack(boss, player, projectiles, particles, audioManager, addFloatingText, triggerShake, isPhase2, currentRoll, timeScale);
    }
};

const performTitanAttack = (
    boss: Entity, player: Entity, projectiles: Entity[], particles: Entity[],
    audioManager: AudioSystem, addFloatingText: any, triggerShake: any, isPhase2: boolean,
    roll: number, // Not used for frame updates, only for init
    timeScale: number = 1.0
) => {
    // CRITICAL: Early exit if paused to prevent skill execution during pause
    if (timeScale <= 0) return;

    const mods = boss.modifiers as any;
    const speedMult = isPhase2 ? 1.5 : 1.4;

    // --- STATE MACHINE ---
    // If an attack is ACTIVE, execute its frame update and return
    if (mods.activeSkill) {
        mods.skillTimer = (mods.skillTimer || 0) + (16 * timeScale); // Apply timeScale

        // ============================
        // SKILL 1: BIO-MISSILE (Skill Shot)
        // ============================
        if (mods.activeSkill === 'BIO_MISSILE') {
            const fireInterval = 100; // ms between shots
            const totalShots = isPhase2 ? 8 : 5;

            // Fire logic
            const currentShot = Math.floor(mods.skillTimer / fireInterval);
            if (currentShot > (mods.lastShotIndex ?? -1) && currentShot < totalShots) {
                mods.lastShotIndex = currentShot;

                // SKILL SHOT LOGIC: Snapshot Target
                // Calculate intercept point (simple prediction)
                const dist = Math.hypot(player.pos.x - boss.pos.x, player.pos.y - boss.pos.y);
                const flightTime = dist / (6 * speedMult); // distance / speed
                const predictX = player.pos.x + (player.velocity.x || 0) * flightTime * 0.5; // 0.5 factor for "dodgeable" feel
                const predictY = player.pos.y + (player.velocity.y || 0) * flightTime * 0.5;

                let angle = Math.atan2(predictY - boss.pos.y, predictX - boss.pos.x);
                // Add slight spread
                angle += (Math.random() - 0.5) * 0.2;

                const speed = 6 * speedMult;

                projectiles.push({
                    id: Math.random().toString(), type: 'projectile', owner: 'enemy',
                    projectileType: 'BIO_MISSILE',
                    pos: { ...boss.pos },
                    velocity: { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed },
                    radius: 16,
                    color: isPhase2 ? '#ef4444' : '#39ff14',
                    hp: 999, maxHp: 999, damage: 30, duration: 200 // Longer duration for skill shot
                });
                audioManager.playShoot();
            }

            // End Condition
            if (currentShot >= totalShots) {
                mods.activeSkill = null; // Attack Complete
                boss.specialAttackTimer = (isPhase2 ? 1500 : 2500) + Math.random() * 1000;
                mods.animState = 'IDLE';
            }
        }

        // ============================
        // SKILL 2: TECTONIC RUPTURE (Hybrid) -> DAMAGE REDUCED 50%
        // ============================
        else if (mods.activeSkill === 'ROOT_SPIKE') {
            const rings = [
                { dist: 80, count: 4, time: 0 },
                { dist: 160, count: 6, time: 400 },
                { dist: 240, count: 8, time: 800 },
                { dist: 320, count: 10, time: 1200 },
                { dist: 400, count: 12, time: 1600 }
            ];

            for (let i = 0; i < rings.length; i++) {
                const ring = rings[i];
                if (mods.skillTimer >= ring.time && !(mods.firedRings || []).includes(i)) {
                    if (!mods.firedRings) mods.firedRings = [];
                    mods.firedRings.push(i);

                    // PLAY NEW RUPTURE AUDIO
                    audioManager.playEarthRupture();
                    triggerShake(5, 5);

                    for (let j = 0; j < ring.count; j++) {
                        const angle = (j / ring.count) * Math.PI * 2 + (i * 0.15);
                        const targetX = boss.pos.x + Math.cos(angle) * ring.dist;
                        const targetY = boss.pos.y + Math.sin(angle) * ring.dist;

                        projectiles.push({
                            id: Math.random().toString(), type: 'projectile', owner: 'enemy',
                            projectileType: 'ROOT_SPIKE',
                            pos: { x: targetX, y: targetY },
                            velocity: { x: 0, y: 0 },
                            radius: 45 + i * 8,
                            color: '#22c55e', hp: 999, maxHp: 999,
                            damage: 17, // REDUCED from 35
                            duration: 120, rotation: -Math.PI / 2
                        });
                    }
                }
            }
            if (mods.skillTimer > 2000) {
                mods.activeSkill = null;
                boss.specialAttackTimer = (isPhase2 ? 1500 : 2500) + Math.random() * 1000;
                mods.animState = 'IDLE';
            }
        }

        // ============================
        // SKILL 3: NEURO-TOXIN BLOOM (Replaced Venom Storm for PERFORMANCE)
        // Spawns 6-8 high-quality Venom Bulbs that detonate into Poison Pools
        // ============================
        else if (mods.activeSkill === 'CATACLYSM_NOVA') {
            const bulbColor = isPhase2 ? '#ef4444' : '#4ade80';
            const bulbCount = isPhase2 ? 8 : 6;

            // Phase 1: Seeding (播种) - Spawn Venom Bulbs at random locations
            if (mods.skillTimer < 32) {
                addFloatingText("! 神经毒素绽放 !", boss.pos.x, boss.pos.y - 120, bulbColor, 3.0);
                audioManager.playChargeReady();
                triggerShake(20, 20);

                // Spawn bulbs in a circle around the player
                for (let i = 0; i < bulbCount; i++) {
                    const angle = (i / bulbCount) * Math.PI * 2 + Math.random() * 0.5;
                    const dist = 150 + Math.random() * 200; // 150-350 units from boss
                    const targetX = boss.pos.x + Math.cos(angle) * dist;
                    const targetY = boss.pos.y + Math.sin(angle) * dist;

                    projectiles.push({
                        id: Math.random().toString(),
                        type: 'projectile',
                        owner: 'enemy',
                        projectileType: 'VENOM_BULB', // NEW TYPE
                        pos: { x: targetX, y: targetY },
                        velocity: { x: 0, y: 0 },
                        radius: 45,
                        color: bulbColor,
                        hp: 999, maxHp: 999,
                        damage: 0, // Damage on explosion only
                        duration: 180, // 3 seconds to detonate
                        maxDuration: 180
                    });
                }
            }

            // Phase 2: Germination - Bulbs grow and pulse (handled by renderer)
            // Just add screen shake for tension
            if (mods.skillTimer > 500 && mods.skillTimer < 2800 && mods.skillTimer % 400 < 16) {
                triggerShake(5, 5);
            }

            // Phase 3: Bloom - When bulbs expire naturally they:
            // 1. Create VENOM_EXPLOSION (visual shockwave)
            // 2. Leave POISON_POOL (area denial)
            // This is handled in the projectile update logic, not here

            // Skill ends
            if (mods.skillTimer > 3500) {
                mods.activeSkill = null;
                boss.specialAttackTimer = (isPhase2 ? 2000 : 3000) + Math.random() * 1000;
                mods.animState = 'IDLE';
            }
        }

        return; // BLOCK normal logic
    }

    // --- INIT NEW ATTACK (If no active skill) ---
    // This logic takes the 'roll' from performBossAttack and initializes the state

    // Attack 1: Bio-Plasma Missile
    if (roll < 0.45) {
        addFloatingText(isPhase2 ? "等离子导弹!" : "生化导弹!", boss.pos.x, boss.pos.y - 80, isPhase2 ? '#ef4444' : '#39ff14', 2.0);
        mods.activeSkill = 'BIO_MISSILE';
        mods.skillTimer = 0;
        mods.lastShotIndex = -1;
    }
    // Attack 2: Tectonic Rupture
    else if (roll < 0.75) {
        addFloatingText("腐败根须!", boss.pos.x, boss.pos.y - 80, '#22c55e', 2.0);
        triggerShake(20, 30);
        mods.activeSkill = 'ROOT_SPIKE';
        mods.skillTimer = 0;
        mods.firedRings = [];
    }
    // Attack 3: Cataclysm Nova
    else {
        mods.activeSkill = 'CATACLYSM_NOVA';
        mods.skillTimer = 0;
        mods.detonated = false;
    }
};

const performShogunAttack = (
    boss: Entity, player: Entity, projectiles: Entity[], particles: Entity[],
    audioManager: AudioSystem, addFloatingText: any, triggerShake: any, isPhase2: boolean
) => {
    const roll = Math.random();

    // Attack 1: Void Slash (Linear massive damage)
    if (roll < 0.4) {
        addFloatingText("断!", boss.pos.x, boss.pos.y - 80, '#ef4444', 2.0);
        audioManager.playIaidoSlash();
        triggerShake(10, 10);

        const angle = Math.atan2(player.pos.y - boss.pos.y, player.pos.x - boss.pos.x);
        projectiles.push({
            id: Math.random().toString(), type: 'projectile', owner: 'enemy',
            projectileType: 'VOID_SLASH', // Reusing the visual
            pos: { ...boss.pos }, velocity: { x: Math.cos(angle) * 12, y: Math.sin(angle) * 12 },
            radius: 80, color: '#7f1d1d', hp: 999, maxHp: 999, damage: 40, duration: 60, rotation: angle
        });
    }
    // Attack 2: Summon Spirits (Circular)
    else if (roll < 0.7) {
        addFloatingText("醒来!", boss.pos.x, boss.pos.y - 80, '#581c87', 2.0);
        const count = isPhase2 ? 12 : 6;
        for (let i = 0; i < count; i++) {
            const angle = (i / count) * Math.PI * 2;
            projectiles.push({
                id: Math.random().toString(), type: 'projectile', owner: 'enemy',
                projectileType: 'BULLET',
                pos: { x: boss.pos.x, y: boss.pos.y },
                velocity: { x: Math.cos(angle) * 5, y: Math.sin(angle) * 5 },
                radius: 8, color: '#581c87', hp: 1, maxHp: 1, damage: 15, duration: 120
            });
        }
    }
    // Attack 3: Shadow Dash (Phase 2 only)
    else if (isPhase2) {
        addFloatingText("瞬步!", boss.pos.x, boss.pos.y - 80, '#000', 2.0);
        // Teleport behind player
        for (let i = 0; i < 10; i++) {
            particles.push({ id: Math.random().toString(), type: 'particle', pos: { ...boss.pos }, velocity: { x: (Math.random() - 0.5) * 5, y: (Math.random() - 0.5) * 5 }, radius: 5, color: '#000', hp: 0, maxHp: 0, duration: 20 });
        }
        const angle = Math.random() * Math.PI * 2;
        boss.pos.x = player.pos.x + Math.cos(angle) * 150;
        boss.pos.y = player.pos.y + Math.sin(angle) * 150;
        audioManager.playDash();
    }
};

const performConstructAttack = (
    boss: Entity, player: Entity, projectiles: Entity[], particles: Entity[],
    audioManager: AudioSystem, addFloatingText: any, triggerShake: any, isPhase2: boolean
) => {
    const roll = Math.random();

    // Attack 1: Laser Sweep
    if (roll < 0.5) {
        addFloatingText("歼灭模式", boss.pos.x, boss.pos.y - 80, '#38bdf8', 1.5);
        audioManager.playChargeReady();
        // 3 Beams rotating
        const beams = isPhase2 ? 4 : 2;
        const offset = Math.random() * Math.PI;
        for (let i = 0; i < beams; i++) {
            const a = offset + (i / beams) * Math.PI * 2;
            projectiles.push({
                id: Math.random().toString(), type: 'projectile', owner: 'enemy',
                projectileType: 'BEAM', // Visual beam
                pos: { ...boss.pos }, velocity: { x: Math.cos(a) * 2, y: Math.sin(a) * 2 }, // Slow move for rotation sim? actually Beam logic needs update in render
                radius: 10, color: '#38bdf8', hp: 999, maxHp: 999, damage: 1, duration: 60
            });
            // Shoot actual damaging projectiles in that line
            for (let k = 0; k < 5; k++) {
                projectiles.push({
                    id: Math.random().toString(), type: 'projectile', owner: 'enemy',
                    projectileType: 'BULLET',
                    pos: { ...boss.pos }, velocity: { x: Math.cos(a) * (5 + k * 2), y: Math.sin(a) * (5 + k * 2) },
                    radius: 6, color: '#bae6fd', hp: 1, maxHp: 1, damage: 20, duration: 60
                });
            }
        }
    }
    // Attack 2: Ice Wall / Barrage
    else {
        addFloatingText("核心过载", boss.pos.x, boss.pos.y - 80, '#fff', 1.5);
        const count = 16;
        for (let i = 0; i < count; i++) {
            const angle = (i / count) * Math.PI * 2 + (Math.random() * 0.2);
            const speed = 4 + Math.random() * 4;
            projectiles.push({
                id: Math.random().toString(), type: 'projectile', owner: 'enemy',
                projectileType: 'BLIZZARD', // Visual
                pos: { x: boss.pos.x, y: boss.pos.y },
                velocity: { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed },
                radius: 15, color: '#e0f2fe', hp: 999, maxHp: 999, damage: 15, duration: 100
            });
        }
    }
};
