import React from 'react';
import { Anchor, Leaf } from 'lucide-react'; // Import Leaf icon

interface TransitionOverlayProps {
    isActive: boolean;
    opacity: number;
    text: string;
    variant?: 'DEFAULT' | 'ASCENSION' | 'CELESTIAL';
}

const TransitionOverlay: React.FC<TransitionOverlayProps> = ({
    isActive,
    opacity,
    text,
    variant = 'DEFAULT'
}) => {
    if (!isActive) return null;

    // [New] Celestial Pillar (Descent) - V5: Immersive Localized Spotlight
    if (variant === 'CELESTIAL' || variant === 'ASCENSION') {
        const leafCount = 20;
        const leaves = Array.from({ length: leafCount });

        return (
            <div
                className="absolute inset-0 z-[60] flex flex-col items-center justify-center transition-opacity duration-1000 pointer-events-auto overflow-hidden"
                style={{
                    opacity,
                    // V5: Transparent Vignette (Soft dark edges)
                    background: 'radial-gradient(circle at center, rgba(0,0,0,0) 20%, rgba(0,0,0,0.1) 50%, rgba(0,0,0,0.6) 100%)'
                }}
            >
                {/* 1. Localized Ground Aura (No Vertical Pillar) */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center">

                    {/* A. Ground Spot (Elliptical Glow on floor) */}
                    <div className="w-[300px] h-[100px] bg-cyan-100/40 rounded-full blur-[40px] animate-pulse"></div>

                    {/* B. Fading Shaft (Vertical Light fading UPWARDS immediately) */}
                    {/* Only extends 300px up, not full screen */}
                    <div className="absolute bottom-0 w-[120px] h-[300px] bg-gradient-to-t from-white/60 via-cyan-100/20 to-transparent blur-xl origin-bottom"></div>

                    {/* C. Core Thread (Short) */}
                    <div className="absolute bottom-0 w-[2px] h-[200px] bg-gradient-to-t from-white via-transparent to-transparent opacity-80"></div>
                </div>

                {/* 2. Iaido Swirl V5 (Orbiting around Ground Spot) */}
                <div className="absolute inset-0 z-30 pointer-events-none flex items-center justify-center">
                    {leaves.map((_, i) => {
                        const radiusX = 120 + Math.random() * 150;
                        const radiusY = 30 + Math.random() * 40;
                        const duration = 2.5 + Math.random() * 1.5;
                        const delay = Math.random() * -3;
                        const tumbleSpeed = 1 + Math.random();
                        const isGold = Math.random() > 0.4;

                        return (
                            <div
                                key={i}
                                className="absolute top-1/2 left-1/2"
                                style={{
                                    marginLeft: '-16px', marginTop: '-16px',
                                    '--rx': `${radiusX}px`,
                                    '--ry': `${radiusY}px`,
                                    animation: `orbit3d ${duration}s linear infinite`,
                                    animationDelay: `${delay}s`,
                                } as React.CSSProperties}
                            >
                                {/* Inner Tumbler */}
                                <div style={{
                                    animation: `tumble ${tumbleSpeed}s linear infinite`,
                                    transformStyle: 'preserve-3d'
                                }}>
                                    <Leaf
                                        size={28}
                                        color={isGold ? '#b45309' : '#0f766e'}
                                        fill={isGold ? '#fcd34d' : '#2dd4bf'}
                                        style={{ opacity: 0.9 }} // Keep high opacity for visibility
                                    />
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* 3. Subtle Shockwave */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[280px] h-[280px] border-[1px] border-cyan-200/40 rounded-full animate-ping opacity-20 z-0"></div>

                {/* Custom Animations Style */}
                <style>{`
                    @keyframes orbit3d {
                        0% { transform: translate3d(var(--rx), 0, 0) scale(0.7); z-index: 10; }
                        25% { transform: translate3d(0, var(--ry), 0) scale(1.1); z-index: 40; } 
                        50% { transform: translate3d(calc(var(--rx) * -1), 0, 0) scale(0.7); z-index: 10; }
                        75% { transform: translate3d(0, calc(var(--ry) * -1), 0) scale(0.4); z-index: 0; } 
                        100% { transform: translate3d(var(--rx), 0, 0) scale(0.7); z-index: 10; }
                    }
                    @keyframes tumble {
                        0% { transform: rotate3d(1, 1, 1, 0deg); }
                        50% { transform: rotate3d(2, 1, 0, 180deg); }
                        100% { transform: rotate3d(1, 1, 1, 360deg); }
                    }
                `}</style>
            </div>
        );
    }

    return (
        <div
            className="absolute inset-0 bg-slate-950 z-[60] flex flex-col items-center justify-center transition-opacity duration-1000 pointer-events-auto"
            style={{ opacity }}
        >
            <div className="relative">
                <Anchor size={64} className="text-blue-400 mb-6 animate-bounce" />
                <div className="absolute -inset-4 bg-blue-500/20 blur-xl rounded-full animate-pulse"></div>
            </div>
            <h2 className="text-3xl font-bold text-white tracking-widest uppercase mb-2 drop-shadow-lg">
                {text}
            </h2>
            <div className="w-64 h-1.5 bg-slate-800 rounded-full overflow-hidden mt-4 border border-slate-700">
                <div
                    className="h-full bg-blue-500 animate-[loading_1.5s_ease-in-out_infinite]"
                    style={{ width: '50%' }}
                ></div>
            </div>
        </div>
    );
};

export default TransitionOverlay;
