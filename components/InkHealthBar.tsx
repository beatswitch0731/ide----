import React, { useMemo } from 'react';

interface InkHealthBarProps {
    currentHp: number;
    maxHp: number;
    className?: string;
    showText?: boolean;
}

export const InkHealthBar: React.FC<InkHealthBarProps> = ({
    currentHp,
    maxHp,
    className,
    showText = true
}) => {
    const percentage = Math.max(0, Math.min(100, (currentHp / maxHp) * 100));

    // Determine visuals based on HP state
    const isCritical = percentage < 30;

    // Dynamic Cinnabar Color (Deep Red -> Bright Blood when hit -> Dark Clotted when low)
    const barColor = isCritical ? '#991b1b' : '#dc2626'; // Red-800 vs Red-600

    // Stroke Path for the Container (A rough brush stroke)
    // Modeled after a "Ichimonji" (One stroke) calligraphy
    const strokePath = "M5,15 Q50,5 95,15 Q90,25 5,25 Z"; // Simplified for container shape

    return (
        <div className={`relative ${className} select-none group`} style={{ width: '240px', height: '32px' }}>

            {/* 1. Background Track (Faded Ink) */}
            <div className="absolute inset-0 w-full h-full opacity-30 bg-[#1a1a1a]"
                style={{
                    maskImage: 'url(/assets/ink/stroke_1.png)', // Fallback to CSS shape if image missing
                    maskSize: '100% 100%',
                    borderRadius: '2px', // Fallback
                    transform: 'skewX(-10deg)'
                }}
            />

            {/* 2. Main Cinnabar Fill (The Blood/Ink) */}
            {/* We mask this div with the stroke shape, and clip it by width */}
            <div
                className="absolute inset-0 w-full h-full transition-all duration-300 ease-out"
                style={{
                    width: `${percentage}%`,
                    background: `linear-gradient(90deg, ${barColor}, #ef4444)`, // Gradient for depth
                    boxShadow: '0 0 10px rgba(220, 38, 38, 0.5)', // Blood Glow
                    maskImage: 'url(/assets/ink/stroke_1.png)', // Same texture
                    maskSize: '100% 100%',
                    transform: 'skewX(-10deg)',
                    // Use a "Splinter" texture when critical?
                }}
            >
                {/* 2.1 Inner Texture (Flowing Liquid) */}
                <div
                    className="absolute inset-0 opacity-50 mix-blend-overlay"
                    style={{
                        background: 'url(/assets/noise.png)', // If available, or CSS gradient
                        backgroundSize: '30px 30px',
                        animation: 'flow 2s linear infinite'
                    }}
                />
            </div>
            <style>{`@keyframes flow { from { background-position: 0 0; } to { background-position: 30px 0; } }`}</style>

            {/* 3. Splatter Effects (Low HP) */}
            {isCritical && (
                <div className="absolute right-0 top-0 w-8 h-8 -mr-4 -mt-2 animate-pulse text-red-700 opacity-60">
                    <svg viewBox="0 0 100 100" fill="currentColor">
                        <path d="M50,50 Q60,20 70,40 T90,50 Q80,80 50,50" />
                    </svg>
                </div>
            )}

            {/* 4. Text Label (Floating Ink) */}
            {showText && (
                <div className="absolute -top-6 left-1 text-sm font-serif italic text-stone-400 opacity-80"
                    style={{ fontFamily: '"Ma Shan Zheng", serif' }}>
                    {Math.ceil(currentHp)} / {Math.ceil(maxHp)}
                </div>
            )}
        </div>
    );
};
