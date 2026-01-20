import { Entity } from '@/types';

export const executeAttack = async (entity: Entity, attackId: string) => {
    const mods = entity.modifiers as any;

    // Reset any existing animation state
    mods.animState = 'IDLE';

    switch (attackId) {
        case 'TITAN_SMASH':
            mods.animState = 'SMASH';
            mods.skillTimer = 60; // 1 second animation
            // Logic to deal damage would go here
            break;
        case 'TOXIC_SPEW':
            mods.animState = 'SPEW';
            mods.skillTimer = 90; // 1.5 second animation
            // Logic to spawn projectiles would go here
            break;
    }

    // Reset state after animation
    setTimeout(() => {
        mods.animState = 'IDLE';
    }, mods.skillTimer * 16); // Approx ms
};
