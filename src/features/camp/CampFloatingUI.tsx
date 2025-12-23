import React, { useState, useEffect, useRef } from 'react';
import { Entity } from '../../../types';
import { BuffType } from '../../../types/enums';

interface CampFloatingUIProps {
    campfire: Entity;
    onSelectOption: (option: string) => void;
    worldToScreen: (pos: { x: number, y: number }) => { x: number, y: number };
}

const BUFF_POOLS = [
    { type: BuffType.POISON, label: '剧毒', color: '#ef4444', desc: '持续掉血 (30s)', icon: '☠️' },
    { type: BuffType.MIRE, label: '泥沼', color: '#78350f', desc: '移速降低 (30s)', icon: '🐌' },
    { type: BuffType.VITALITY, label: '活力', color: '#10b981', desc: '生命上限 +30% (60s)', icon: '❤️' },
    { type: BuffType.VIOLENCE, label: '暴力', color: '#f59e0b', desc: '伤害 +30% (60s)', icon: '⚔️' },
    { type: BuffType.POLYMORPH, label: '变形', color: '#d946ef', desc: '敌人变小鸡', icon: '🐔' },
    { type: BuffType.GOLD_RUSH, label: '淘金', color: '#facc15', desc: '杀怪爆金币', icon: '💰' },
];

const CampFloatingUI: React.FC<CampFloatingUIProps> = ({ campfire, onSelectOption, worldToScreen }) => {
    const [screenPos, setScreenPos] = useState({ x: 0, y: 0 });
    const [uiState, setUiState] = useState<'MAIN' | 'ROULETTE'>('MAIN');
    const [spinState, setSpinState] = useState<'IDLE' | 'SPINNING' | 'STOPPING' | 'DONE'>('IDLE');
    const [rotation, setRotation] = useState(0);
    const [resultIndex, setResultIndex] = useState<number | null>(null);

    // Refs for animation loop
    const velocityRef = useRef(0);
    const rotationRef = useRef(0);
    const animationFrameRef = useRef<number>();

    // Update position every frame
    useEffect(() => {
        const updatePos = () => {
            const pos = worldToScreen(campfire.pos);
            setScreenPos(pos);
        };
        updatePos();
        const interval = setInterval(updatePos, 16);
        return () => clearInterval(interval);
    }, [campfire, worldToScreen]);

    // Handle Spin
    const startSpin = () => {
        setUiState('ROULETTE');
        setSpinState('SPINNING');
        velocityRef.current = 20 + Math.random() * 10; // Initial high speed
        rotationRef.current = 0;

        const spinLoop = () => {
            rotationRef.current += velocityRef.current;
            setRotation(rotationRef.current);

            // Deceleration logic managed by state transitions or time
            // For simplicity, just simulate physics here
            if (velocityRef.current > 0.1) {
                // If stopping, decelerate faster
                // We'll manually trigger "STOPPING" after a few seconds
            }

            animationFrameRef.current = requestAnimationFrame(spinLoop);
        };
        spinLoop();

        // Start Stopping after 2s
        setTimeout(() => {
            setSpinState('STOPPING');
        }, 1500);
    };

    // Physics Loop for Deceleration
    useEffect(() => {
        if (spinState === 'STOPPING') {
            const stopLoop = () => {
                velocityRef.current *= 0.96; // Decelerate
                rotationRef.current += velocityRef.current;
                setRotation(rotationRef.current);

                if (velocityRef.current < 0.1) {
                    cancelAnimationFrame(animationFrameRef.current!);
                    setSpinState('DONE');

                    // Determine result
                    // 6 segments. Each is 60 degrees.
                    const normalizedRot = rotationRef.current % 360;
                    const segment = Math.floor((normalizedRot + 30) / 60) % 6;
                    // Note: Wheel rotates clockwise, so index is reversed or calculated from top
                    // Let's assume Top pointer. 
                    // Index 0 is at 0 deg. 
                    // To simplify, let's just pick based on final angle.
                    const finalIndex = (6 - Math.floor((normalizedRot + 30) / 60) % 6) % 6;
                    setResultIndex(finalIndex);

                    // Auto-select after delay
                    setTimeout(() => {
                        onSelectOption(BUFF_POOLS[finalIndex].type);
                    }, 1500);
                } else {
                    animationFrameRef.current = requestAnimationFrame(stopLoop);
                }
            };
            stopLoop();
        }
        return () => {
            if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
        };
    }, [spinState]);


    // Styles
    const containerStyle: React.CSSProperties = {
        position: 'absolute',
        left: screenPos.x,
        top: screenPos.y,
        pointerEvents: 'none', // Allow clicking through empty space
        zIndex: 40,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        transform: 'translate(-50%, -50%)'
    };

    // Wheel Rendering
    const renderWheel = () => {
        const radius = 100;
        return (
            <div className="relative w-64 h-64 flex items-center justify-center pointer-events-auto">
                {/* Pointer - Premium Golden Triangle */}
                <div className="absolute top-0 left-1/2 z-20" style={{ transform: 'translateX(-50%) translateY(-12px)' }}>
                    <svg width="28" height="36" viewBox="0 0 28 36">
                        <defs>
                            <linearGradient id="ptrGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                                <stop offset="0%" stopColor="#fef3c7" />
                                <stop offset="50%" stopColor="#fbbf24" />
                                <stop offset="100%" stopColor="#b45309" />
                            </linearGradient>
                        </defs>
                        <polygon points="14,36 2,6 14,12 26,6"
                            fill="url(#ptrGrad)"
                            stroke="#fef3c7"
                            strokeWidth="1"
                            style={{ filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.5))' }} />
                    </svg>
                </div>

                {/* Outer Glow Ring */}
                <div className="absolute inset-0 rounded-full pointer-events-none"
                    style={{
                        background: 'radial-gradient(circle, rgba(251,191,36,0.2) 0%, transparent 70%)',
                        filter: 'blur(15px)'
                    }}
                />

                {/* Golden Border Ring */}
                <div className="absolute inset-0 rounded-full pointer-events-none"
                    style={{
                        background: 'conic-gradient(from 0deg, #fef3c7, #fbbf24, #d97706, #92400e, #d97706, #fbbf24, #fef3c7)',
                        padding: '4px'
                    }}>
                    <div className="w-full h-full rounded-full bg-slate-900" />
                </div>

                {/* Rotating Disk */}
                <div
                    className="absolute inset-2 rounded-full bg-gradient-to-br from-slate-800 to-slate-950 shadow-2xl overflow-hidden will-change-transform"
                    style={{ transform: `rotate(${rotation}deg)` }}
                >
                    {BUFF_POOLS.map((buff, i) => {
                        const angle = i * 60;
                        return (
                            <div
                                key={i}
                                className="absolute top-1/2 left-1/2 w-full h-[2px] origin-left"
                                style={{
                                    transform: `rotate(${angle - 90}deg) translate(0, -50%)`, // Start from top
                                }}
                            >
                                {/* Segment Content */}
                                <div
                                    className="absolute left-16 top-1/2 -translate-y-1/2 transform rotate-90 flex flex-col items-center"
                                    style={{ transform: `rotate(90deg) translate(50px, 0px)` }}
                                >
                                    <span className="text-2xl">{buff.icon}</span>
                                    <span
                                        className="text-xs font-bold px-1 rounded"
                                        style={{ color: buff.color, textShadow: '0 1px 2px black' }}
                                    >
                                        {buff.label}
                                    </span>
                                </div>
                                {/* Divider Line - Golden Gradient */}
                                <div className="absolute left-0 top-0 w-28 h-[2px]"
                                    style={{
                                        background: 'linear-gradient(to right, rgba(251,191,36,0.8), rgba(251,191,36,0.1))',
                                        boxShadow: '0 0 4px rgba(251,191,36,0.5)'
                                    }}
                                />
                            </div>
                        );
                    })}
                </div>

                {/* Center Hub - Premium Golden */}
                <div className="absolute w-20 h-20 rounded-full flex items-center justify-center z-10"
                    style={{
                        background: 'linear-gradient(135deg, #fef3c7 0%, #fbbf24 30%, #d97706 70%, #78350f 100%)',
                        boxShadow: 'inset 0 2px 6px rgba(255,255,255,0.4), inset 0 -2px 6px rgba(0,0,0,0.3), 0 4px 12px rgba(0,0,0,0.6)',
                        border: '3px solid #fef3c7'
                    }}>
                    <span className="font-black text-slate-900 text-sm tracking-widest" style={{ textShadow: '0 1px 0 rgba(255,255,255,0.3)' }}>SPIN</span>
                </div>
            </div>
        );
    };

    return (
        <div style={containerStyle}>
            {uiState === 'MAIN' && (
                <div className="flex flex-col gap-4 pointer-events-auto">
                    <button
                        onClick={() => onSelectOption('REST')}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 px-8 rounded-full shadow-lg border-2 border-emerald-400 transition-all active:scale-95"
                    >
                        🏕️ 休整 (HP恢复)
                    </button>
                    <button
                        onClick={startSpin}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-4 px-10 rounded-full shadow-lg border-2 border-indigo-400 transition-all active:scale-95 animate-pulse"
                    >
                        🎲 勇敢者转盘
                    </button>
                    <button
                        onClick={() => onSelectOption('LEAVE')}
                        className="bg-gray-600 hover:bg-gray-500 text-white text-sm py-2 px-6 rounded-full shadow border border-gray-400"
                    >
                        离开
                    </button>
                </div>
            )}

            {uiState === 'ROULETTE' && (
                <div className="flex flex-col items-center gap-4">
                    {renderWheel()}
                    {spinState === 'DONE' && resultIndex !== null && (
                        <div className="bg-black/80 backdrop-blur text-white p-4 rounded-xl border border-white/20 animate-bounce">
                            <h3 className="text-xl font-bold" style={{ color: BUFF_POOLS[resultIndex].color }}>
                                {BUFF_POOLS[resultIndex].label}
                            </h3>
                            <p className="text-sm text-gray-300">{BUFF_POOLS[resultIndex].desc}</p>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default CampFloatingUI;
