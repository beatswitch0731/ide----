import { Entity } from '@/types';

export const executeAttack = async (entity: Entity, attackId: string) => {
    const mods = entity.modifiers as any;

    mods.animState = 'IDLE';

    switch (attackId) {
        case 'SPIKE_PROJECTION':
            mods.animState = 'ATTACK';
            mods.skillTimer = 45;
            break;
        case 'ICE_NOVA':
            mods.animState = 'CAST';
            mods.skillTimer = 80;
            break;
    }

    setTimeout(() => {
        mods.animState = 'IDLE';
    }, mods.skillTimer * 16);
};
