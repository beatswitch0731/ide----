import React, { useEffect, useCallback } from 'react';
import { inputManager } from '@/src/features/input/InputManager';
import { CharacterClass } from '@/types';

interface InputHandlersProps {
    canvasRef: React.RefObject<HTMLCanvasElement>;
    isPaused: boolean;
    levelUpOptions: any;
    evolutionOptions: any;
    characterClass: CharacterClass;
    showSettings: boolean;
    handleTriggerSkill: (slot: number) => void;
    handleReleaseSkill: (slot: number) => void;
    handleTriggerDash: () => void;
    handleInteract: () => void;
    playerRef: React.RefObject<any>;
    addFloatingText: (text: string, x: number, y: number, color: string, scale?: number) => void;
}

export const useInputHandlers = ({
    canvasRef, isPaused, levelUpOptions, evolutionOptions, characterClass, showSettings,
    handleTriggerSkill, handleReleaseSkill, handleTriggerDash, handleInteract,
    playerRef, addFloatingText
}: InputHandlersProps) => {

    useEffect(() => {
        if (canvasRef.current) inputManager.init(canvasRef.current);
        inputManager.setPaused(isPaused);

        const unbindDown = inputManager.onKeyDown((code) => {
            if (isPaused || levelUpOptions || evolutionOptions) return;

            // Reload for GUNNER
            if (code === 'KeyR' && characterClass === CharacterClass.GUNNER) {
                const player = playerRef.current;
                if (player && player.ammo < player.maxAmmo && !player.reloading) {
                    player.reloading = true;
                    const isFastReload = player.quickReloadBuffTimer && player.quickReloadBuffTimer > 0;
                    player.reloadTimer = isFastReload ? 1000 : 2000;
                    if (isFastReload) addFloatingText("快速装填!", player.pos.x, player.pos.y - 70, '#38bdf8', 1.2);
                    else addFloatingText("装弹中...", player.pos.x, player.pos.y - 50, '#9ca3af', 1.2);
                }
            }

            // Skills
            if (code === 'Digit1') handleTriggerSkill(0);
            if (code === 'Digit2') handleTriggerSkill(1);
            if (code === 'Digit3') handleTriggerSkill(2);
            if (code === 'Digit4') handleTriggerSkill(3);
            if (code === 'KeyQ') handleTriggerSkill(3);

            // Dash
            if (code === 'ShiftLeft' || code === 'ShiftRight') handleTriggerDash();

            // Interact
            if ((code === 'KeyE' || code === 'KeyF')) handleInteract();

            // Parry (Legacy Space check)
            if (code === 'Space') {
                // ... legacy parry logic if needed
            }
        });

        const unbindUp = inputManager.onKeyUp((code) => {
            if (characterClass === CharacterClass.MAGE) {
                if (code === 'Digit1') handleReleaseSkill(0);
                if (code === 'Digit2') handleReleaseSkill(1);
            }
        });

        return () => {
            unbindDown();
            unbindUp();
            inputManager.cleanup();
        };
    }, [isPaused, levelUpOptions, evolutionOptions, characterClass, showSettings, handleTriggerSkill, handleReleaseSkill, handleTriggerDash, handleInteract]);

    return {
        keys: inputManager.keys,
        mouse: inputManager.mouse
    };
};
