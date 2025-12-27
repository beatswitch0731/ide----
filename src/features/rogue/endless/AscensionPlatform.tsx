// src/features/rogue/endless/AscensionPlatform.tsx
import React, { useEffect, useState } from 'react';
import { scoreManager } from '../systems/ScoreManager';

interface AscensionPlatformProps {
    onAscend: () => void;
    position: { x: number, y: number };
}

export const AscensionPlatform: React.FC<AscensionPlatformProps> = ({ onAscend, position }) => {
    const [isVisible, setIsVisible] = useState(false);
    const [canInteract, setCanInteract] = useState(false);

    useEffect(() => {
        // Subscribe to score manager
        const checkStatus = (_score: number, ready: boolean) => {
            setIsVisible(ready);
        };
        scoreManager.subscribe(checkStatus);

        // Initial check
        const progress = scoreManager.getProgress();
        if (progress.isReady) setIsVisible(true);

        return () => scoreManager.unsubscribe(checkStatus);
    }, []);

    // Proximity check simulation (In a real game loop this would be in the ECS/Physics update)
    // Here we assume if it's visible, we render a button or pure visual component
    // that the PlayerController interacts with.

    if (!isVisible) return null;

    return (
        <div
            className="absolute z-10 flex flex-col items-center justify-center pointer-events-auto"
            style={{
                left: position.x,
                top: position.y,
                transform: 'translate(-50%, -50%)'
            }}
        >
            {/* Visual: Glowing Pillar */}
            <div className="relative w-32 h-64">
                <div className="absolute inset-0 bg-yellow-200 opacity-20 animate-pulse rounded-full blur-xl" />
                <div className="absolute bottom-0 w-32 h-8 bg-black/50 rounded-[50%]" />
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-24 h-48 border-2 border-yellow-400/50 rounded-t-full bg-gradient-to-b from-yellow-100/10 to-yellow-500/20 backdrop-blur-sm" />

                {/* Floating Text */}
                <div className="absolute -top-12 left-1/2 -translate-x-1/2 whitespace-nowrap text-yellow-100 font-bold text-lg drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]">
                    【飞升台】
                </div>

                {/* Interaction Prompt */}
                <button
                    onClick={onAscend}
                    className="absolute -bottom-12 left-1/2 -translate-x-1/2 
                               px-6 py-2 bg-yellow-600/80 hover:bg-yellow-500 text-white 
                               rounded-full border border-yellow-300 shadow-[0_0_15px_rgba(234,179,8,0.5)]
                               transition-all active:scale-95 animate-bounce"
                >
                    点击飞升 (F)
                </button>
            </div>
        </div>
    );
};
