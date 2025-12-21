import React, { useState, useEffect } from 'react';
import { CharacterClass } from '../../types';
import { getTipsForClass, ProTip } from '../../data/proTips';

interface ProTipDanmakuProps {
    characterClass: CharacterClass;
    isActive: boolean; // Whether to show tips
}

const ProTipDanmaku: React.FC<ProTipDanmakuProps> = ({ characterClass, isActive }) => {
    const [tips, setTips] = useState<ProTip[]>([]);
    const [visibleTips, setVisibleTips] = useState<{ tip: ProTip; id: number; top: number; delay: number }[]>([]);

    useEffect(() => {
        if (isActive) {
            const selectedTips = getTipsForClass(characterClass);
            setTips(selectedTips);

            // Stagger the appearance of tips
            const mappedTips = selectedTips.map((tip, idx) => ({
                tip,
                id: idx,
                top: 80 + idx * 50, // Vertical offset
                delay: idx * 1.5, // Stagger start time (seconds)
            }));
            setVisibleTips(mappedTips);
        } else {
            setTips([]);
            setVisibleTips([]);
        }
    }, [isActive, characterClass]);

    if (!isActive || visibleTips.length === 0) return null;

    return (
        <div
            style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                pointerEvents: 'none',
                overflow: 'hidden',
                zIndex: 100,
            }}
        >
            {visibleTips.map(({ tip, id, top, delay }) => (
                <div
                    key={id}
                    style={{
                        position: 'absolute',
                        top: `${top}px`,
                        right: '-100%', // Start off-screen
                        whiteSpace: 'nowrap',
                        fontSize: tip.isSlowTip ? '20px' : '18px', // Slightly larger for important tips
                        fontWeight: 'bold',
                        color: tip.color,
                        textShadow: tip.isSlowTip
                            ? '0 0 12px rgba(0,0,0,0.9), 0 0 5px rgba(0,0,0,0.95), 0 0 20px rgba(34,211,238,0.4)'
                            : '0 0 8px rgba(0,0,0,0.8), 0 0 3px rgba(0,0,0,0.9)',
                        animation: `danmaku-scroll ${tip.isSlowTip ? '18s' : '12s'} linear ${delay}s forwards`, // 50% slower for isSlowTip
                        opacity: 0,
                    }}
                >
                    {tip.text}
                </div>
            ))}

            {/* Keyframes for animation */}
            <style>{`
                @keyframes danmaku-scroll {
                    0% {
                        right: -100%;
                        opacity: 0;
                    }
                    5% {
                        opacity: 1;
                    }
                    90% {
                        opacity: 1;
                    }
                    100% {
                        right: 110%;
                        opacity: 0;
                    }
                }
            `}</style>
        </div>
    );
};

export default ProTipDanmaku;
