
import { Entity, WorldTime, NPCActivity } from '../types';

export const updateNPCBehavior = (npcs: Entity[], player: Entity, time: WorldTime, timeScale: number) => {
    // Current hour
    const h = time.hour;

    npcs.forEach(npc => {
        // Skip dead NPCs
        if (npc.deathTimer && npc.deathTimer > 0) return;
        if (npc.hp <= 0) return;

        // --- 1. COMBAT OVERRIDE ---
        // If Hostile, ignore schedule and hunt player if nearby
        if (npc.attitude === 'HOSTILE') {
            const dx = player.pos.x - npc.pos.x;
            const dy = player.pos.y - npc.pos.y;
            const dist = Math.sqrt(dx*dx + dy*dy);
            
            // Aggro Range: 500px
            if (dist < 500) {
                npc.currentActivity = NPCActivity.COMBAT;
                
                // Simple Chase Logic
                const speed = 2.5 * timeScale; // Faster than walk
                
                if (dist > 40) {
                    npc.velocity.x = (dx / dist) * speed;
                    npc.velocity.y = (dy / dist) * speed;
                } else {
                    // Attack Range
                    npc.velocity.x = 0;
                    npc.velocity.y = 0;
                    
                    // Simple Attack Logic (Cooldown based)
                    npc.specialAttackTimer = (npc.specialAttackTimer || 0) - timeScale;
                    if (npc.specialAttackTimer <= 0) {
                        npc.specialAttackTimer = 60; // 1 sec attack rate
                        
                        // Apply Damage
                        if (player.hp > 0) {
                            player.hp -= 5;
                            // Small knockback on player
                            player.velocity.x += (dx/dist) * 10;
                            player.velocity.y += (dy/dist) * 10;
                        }
                    }
                }
                
                npc.facing = dx > 0 ? 1 : -1;
                return; // Skip schedule logic
            }
        }

        // --- 2. SCHEDULE LOGIC ---
        if (npc.schedule) {
            // Find current schedule item
            // Sort by startHour desc to find the latest valid one that has started
            const sortedSchedule = [...npc.schedule].sort((a, b) => b.startHour - a.startHour);
            const currentSchedule = sortedSchedule.find(s => s.startHour <= h) 
                                 || sortedSchedule[0]; // Fallback

            if (currentSchedule) {
                npc.currentActivity = currentSchedule.activity;
                
                // Movement Logic
                if (currentSchedule.targetPos) {
                    const tx = currentSchedule.targetPos.x;
                    const ty = currentSchedule.targetPos.y;
                    const dx = tx - npc.pos.x;
                    const dy = ty - npc.pos.y;
                    const dist = Math.sqrt(dx*dx + dy*dy);
                    
                    if (dist > 10) {
                        // Move towards target
                        const speed = 1.0 * timeScale; // Walking speed
                        npc.velocity.x = (dx / dist) * speed;
                        npc.velocity.y = (dy / dist) * speed;
                        
                        // Set facing
                        npc.facing = npc.velocity.x > 0 ? 1 : -1;
                    } else {
                        // Arrived
                        npc.velocity.x = 0;
                        npc.velocity.y = 0;
                    }
                } else {
                    // No target, idle
                    npc.velocity.x = 0;
                    npc.velocity.y = 0;
                }
            }
        }
    });
};
