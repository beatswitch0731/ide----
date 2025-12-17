
import { StorySaveData, StoryNPC } from '../types';

const SAVE_KEY = 'NEON_ROGUE_STORY_SAVE_V1';

export class SaveManager {
    
    public saveGame(
        stepId: string | null, 
        npcs: any[], // Runtime entities
        playerReputation: Record<string, number>
    ) {
        const npcStates: Record<string, any> = {};
        
        npcs.forEach(npc => {
            // Only save persistent story NPCs, identified by having an 'id' that ends in '_NPC' or similar, 
            // but our type check 'npc' is good enough provided we filter the main array.
            if (npc.type === 'npc' || (npc.id && npc.id.includes('_NPC'))) { 
                npcStates[npc.id] = {
                    attitude: npc.attitude || 'NEUTRAL',
                    hp: npc.hp,
                    dead: !!(npc.hp <= 0 || npc.deathTimer > 0)
                };
            }
        });

        const data: StorySaveData = {
            currentStepId: stepId,
            npcStates: npcStates,
            playerReputation: playerReputation,
            timestamp: Date.now()
        };

        try {
            localStorage.setItem(SAVE_KEY, JSON.stringify(data));
            console.log("[SaveManager] Game Saved.", data);
        } catch (e) {
            console.error("[SaveManager] Save Failed:", e);
        }
    }

    public loadGame(): StorySaveData | null {
        try {
            const raw = localStorage.getItem(SAVE_KEY);
            if (!raw) return null;
            const data = JSON.parse(raw) as StorySaveData;
            console.log("[SaveManager] Game Loaded.", data);
            return data;
        } catch (e) {
            console.error("[SaveManager] Load Failed:", e);
            return null;
        }
    }

    public clearSave() {
        localStorage.removeItem(SAVE_KEY);
        console.log("[SaveManager] Save Cleared.");
    }

    public hasSave(): boolean {
        return !!localStorage.getItem(SAVE_KEY);
    }
}

export const saveManager = new SaveManager();
