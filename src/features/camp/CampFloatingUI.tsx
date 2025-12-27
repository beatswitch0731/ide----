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


    // Lever CSS (User Provided + Adaptation)
    const leverCss = `
        .toggle-container {
          --knob-size: 1.75em;
          display: flex;
          justify-content: center;
          position: relative;
        }
        .toggle-input {
          position: absolute;
          z-index: 2;
          bottom: 132.5%;
          border-radius: 50%;
          transform: rotate(-25deg);
          transform-origin: 50% 4.75em;
          width: var(--knob-size);
          height: var(--knob-size);
          opacity: 0;
          font: inherit;
          transition: transform .24s cubic-bezier(.65, 1.35, .5, 1);
          cursor: pointer;
        }
        .toggle-input:checked {
          transform: rotate(25deg);
        }
        .toggle-handle-wrapper {
          position: absolute;
          z-index: 1;
          bottom: -135%;
          -webkit-mask-image: linear-gradient(to bottom, #000 62.125%, transparent 50%);
          mask-image: linear-gradient(to bottom, #000 62.125%, transparent 50%);
          width: 200%;
          overflow: hidden;
        }
        .toggle-handle {
          display: flex;
          flex-direction: column;
          align-items: center;
          transform: rotate(-25deg);
          transform-origin: bottom center;
          transition: transform .24s cubic-bezier(.65, 1.35, .5, 1);
        }
        .toggle-input:checked + .toggle-handle-wrapper > .toggle-handle {
          transform: rotate(25deg);
        }
        .toggle-handle-knob {
          position: relative;
          z-index: 1;
          border-radius: 50%;
          width: var(--knob-size);
          height: var(--knob-size);
          background-image: radial-gradient(farthest-corner at 70% 30%, #fedee2 4%, #d63534 12% 24%, #a81a1a 50% 65%, #d63534 75%);
          transition: transform .24s cubic-bezier(.65, 1.35, .5, 1);
        }
        .toggle-input:checked + .toggle-handle-wrapper .toggle-handle-knob {
          transform: rotate(-90deg);
        }
        .toggle-handle-knob::after {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          border-radius: inherit;
          width: 100%;
          height: 100%;
          box-shadow: inset 0 0 8px 2px rgb(255 255 255 / .4);
          opacity: 0;
          transition: opacity .2s;
        }
        @media (hover: hover) {
          .toggle-input:hover + .toggle-handle-wrapper .toggle-handle-knob::after,
          .toggle-input:focus-visible + .toggle-handle-wrapper .toggle-handle-knob::after {
            opacity: 1;
          }
        }
        .toggle-handle-bar-wrapper {
          position: relative;
          width: .5em;
          height: 3em;
        }
        .toggle-handle-bar {
          position: absolute;
          top: calc(var(--knob-size) / 2 * -1);
          left: 0;
          width: 100%;
          height: calc(100% + var(--knob-size) / 2);
          background-image: linear-gradient(to right, #777475, #a4a4a4, #fff 45% 55%, #a4a4a4, #777475);
          background-position-x: .06125em;
          transition: background-position-x .24s cubic-bezier(.65, 1.35, .5, 1);
          box-shadow: inset 0 1em .25em rgb(0 0 0 / .4);
        }
        .toggle-input:checked + .toggle-handle-wrapper .toggle-handle-bar {
          background-position-x: -.06125em;
        }
        .toggle-base {
          position: relative;
          border-radius: 3.125em;
          padding: .25em;
          width: 3.5em;
          height: 1.125em;
          background-color: #fff;
          background-image: linear-gradient(to bottom, #fff, #d7d7d7);
          box-shadow: 0 -.25em .5em #fff, 0 .25em .5em #d7d7d7;
        }
        .toggle-base-inside {
          position: relative;
          border-radius: inherit;
          width: 100%;
          height: 100%;
          background-image: linear-gradient(to bottom, #a6a6a6, #7d7d7d);
          box-shadow: inset 0 .0625em rgb(255 255 255 / .2), inset 0 -.03125em rgb(255 255 255 / 1), inset 0 -.0625em .25em rgb(0 0 0 / .1);
        }
        .toggle-base-inside::after {
          content: '';
          position: absolute;
          border-radius: inherit;
          width: 100%;
          height: 100%;
          background-image: linear-gradient(to bottom, #5ab054, #438c3c);
          box-shadow: inherit;
          opacity: 0;
          transition: opacity .24s cubic-bezier(.65, 1.35, .5, 1);
        }
        .toggle-input:checked ~ .toggle-base .toggle-base-inside::after {
          opacity: 1;
        }
    `; // End of leverCss

    // Restore Styles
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
        // Pop scaling effect
        const scale = spinState === 'SPINNING' || spinState === 'STOPPING' ? 1.1 : 1.0;
        const glow = spinState === 'SPINNING' ? 'ring-4 ring-yellow-400 shadow-[0_0_50px_#facc15]' : '';

        return (
            <div className={`relative w-64 h-64 flex items-center justify-center pointer-events-auto transition-all duration-300 ease-out`}
                style={{ transform: `scale(${scale})` }}
            >
                <style>{leverCss}</style>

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
                <div className={`absolute inset-0 rounded-full pointer-events-none transition-all duration-500 ${glow}`}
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

                {/* Center Hub - LEVER TOGGLE */}
                <div className="absolute top-1/2 left-1/2 z-30" style={{ transform: 'translate(-50%, -50%) rotate(180deg)' }}>
                    <div className="toggle-container" style={{ fontSize: '10px' }}> {/* Scale down slightly to fit */}
                        <input
                            className="toggle-input"
                            type="checkbox"
                            disabled={spinState !== 'IDLE'}
                            startTransition={(e: any) => {
                                // Why is this param here? It's onChange.
                            }}
                            onChange={(e) => {
                                if (e.target.checked && spinState === 'IDLE') {
                                    // Visual Pull Delay
                                    setTimeout(() => startSpin(), 300);
                                }
                            }}
                        />
                        <div className="toggle-handle-wrapper">
                            <div className="toggle-handle">
                                <div className="toggle-handle-knob"></div>
                                <div className="toggle-handle-bar-wrapper">
                                    <div className="toggle-handle-bar"></div>
                                </div>
                            </div>
                        </div>
                        <div className="toggle-base">
                            <div className="toggle-base-inside"></div>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div style={containerStyle}>
            {/* [FIX] Pre-load Roulette if MAIN to allow quick transition? No. 
                 But wait, original 'MAIN' had a button to go 'ROULETTE'.
                 User said: 'Clicking the center control starts spinning'.
                 If we are in 'MAIN', we don't see the wheel.
                 We should probably SHOW the wheel in MAIN too, or just go straight to Wheel UI?
                 Let's keep the user's flow: Click 'Brave Roulette' -> Shows Wheel -> Pull Lever -> Spins.
             */}
            {uiState === 'MAIN' && (
                <div className="flex flex-col gap-4 pointer-events-auto">
                    <button
                        onClick={() => onSelectOption('REST')}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 px-8 rounded-full shadow-lg border-2 border-emerald-400 transition-all active:scale-95"
                    >
                        🏕️ 休整 (HP恢复)
                    </button>
                    <button
                        onClick={() => setUiState('ROULETTE')}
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
                <div className="flex flex-col items-center gap-4 animate-in zoom-in duration-300">
                    {renderWheel()}
                    {spinState === 'IDLE' && (
                        <div className="text-white text-sm font-bold bg-black/50 px-3 py-1 rounded-full animate-bounce">
                            ⬇️ 拉下拉杆开始 ⬇️
                        </div>
                    )}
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
