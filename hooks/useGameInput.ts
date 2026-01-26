
import React, { useEffect, useRef } from 'react';
import { Vector2 } from '../types';
import { INTERNAL_WIDTH, INTERNAL_HEIGHT } from '../constants';

export const useGameInput = (
  canvasRef: React.RefObject<HTMLCanvasElement>,
  isPaused: boolean,
  levelUpOptions: any,
  evolutionOptions: any,
  onTogglePause: () => void,
  characterClass: string,
  playerRef: React.MutableRefObject<any>,
  addFloatingText: (text: string, x: number, y: number, color: string, scale?: number) => void,
  audioManager: any,
  triggerSkill: (slot: number) => void,
  triggerDash: () => void,
  interact: () => void,
  cameraRef: React.MutableRefObject<Vector2>,
  releaseSkill?: (slot: number) => void // NEW: For Xuanmen Charge/Release skills
) => {
  const keysRef = useRef<Set<string>>(new Set());
  const mouseRef = useRef<Vector2>({ x: 0, y: 0 });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysRef.current.add(e.code);

      if (e.key === 'Escape') onTogglePause();
      if (isPaused || levelUpOptions || evolutionOptions) return;

      if (e.code === 'KeyR' && characterClass === 'GUNNER') {
        const player = playerRef.current;
        if (player.ammo! < player.maxAmmo! && !player.reloading) {
          player.reloading = true;
          const isFastReload = player.quickReloadBuffTimer && player.quickReloadBuffTimer > 0;
          player.reloadTimer = isFastReload ? 1000 : 2000;
          if (isFastReload) addFloatingText("快速装填!", player.pos.x, player.pos.y - 70, '#38bdf8', 1.2);
          else addFloatingText("装弹中...", player.pos.x, player.pos.y - 50, '#9ca3af', 1.2);
        }
      }

      if (e.key === '1') triggerSkill(0);
      if (e.key === '2') {
        // Skill 2 logic is special for Samurai (Hold), handled in update loop via keysRef check
        // But we trigger the initial press here for others or Samurai start
        triggerSkill(1);
      }
      if (e.key === '3') triggerSkill(2);
      if (e.key === '4') triggerSkill(3);
      if (e.key === 'q' || e.key === 'Q') triggerSkill(3); // Bind Q to Ultimate

      // Dash on Shift key
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') triggerDash();

      // Support both E and F for interaction
      if (e.code === 'KeyE' || e.code === 'KeyF') interact();

      // [NEW] Parry on Space key
      if (e.code === 'Space') {
        e.preventDefault(); // Prevent page scroll
        keysRef.current.add('PARRY_KEY');

        // [AUDIO] Trigger Taiji Sound for Mage
        const player = playerRef.current;
        if (characterClass === 'MAGE' && (!player.parryCooldown || player.parryCooldown <= 0)) {
          // Direct call to avoid loop delay
          audioManager.playTaijiParry();
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
      // NEW: Xuanmen (MAGE) Skill Release
      if (characterClass === 'MAGE' && releaseSkill) {
        if (e.key === '1') releaseSkill(0);
        if (e.key === '2') releaseSkill(1);
        if (e.key === '3') releaseSkill(2); // [FIX] Add S3 release
        if (e.key === '4' || e.key === 'q' || e.key === 'Q') releaseSkill(3); // [FIX] Add S4 release (key 4 and Q)
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (rect) {
        mouseRef.current = {
          x: (e.clientX - rect.left) * (INTERNAL_WIDTH / rect.width),
          y: (e.clientY - rect.top) * (INTERNAL_HEIGHT / rect.height)
        };
      }
    };

    const handleMouseDown = (e: MouseEvent) => {
      if (e.button === 0) keysRef.current.add('MOUSE_LEFT');
      if (e.button === 2) keysRef.current.add('MOUSE_RIGHT'); // [NEW] Parry Trigger
    };
    const handleMouseUp = (e: MouseEvent) => {
      if (e.button === 0) keysRef.current.delete('MOUSE_LEFT');
      if (e.button === 2) keysRef.current.delete('MOUSE_RIGHT');
    };

    // [NEW] Block default right-click context menu
    const handleContextMenu = (e: MouseEvent) => e.preventDefault();

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('contextmenu', handleContextMenu);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('contextmenu', handleContextMenu);
    };
  }, [isPaused, levelUpOptions, evolutionOptions, characterClass, onTogglePause]);

  return { keysRef, mouseRef };
};
