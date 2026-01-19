import React from 'react';
import { CharacterClass } from '../types';

interface InkSkillIconProps {
    skillId: string;
    charClass: CharacterClass;
    isActive?: boolean;
    isLocked?: boolean;
    cooldownRatio?: number; // 0 to 1 (1 = full cooldown)
    className?: string;
}

// --- CALLIGRAPHIC PATH LIBRARY ---
// Vivid, Concise, "Meaning-First" Strokes
const ICONS: Record<string, React.ReactElement> = {
    // === SAMURAI (The Way of the Line) ===
    's1': ( // "Severing Slash": A clean, horizontal cut breaking a circle
        <g>
            <path d="M20,50 L80,50" stroke="currentColor" strokeWidth="8" strokeLinecap="round" className="drop-shadow-md" />
            <path d="M40,30 Q50,50 40,70M 60,30 Q50,50 60,70" stroke="currentColor" strokeWidth="3" opacity="0.6" fill="none" />
        </g>
    ),
    's2': ( // "Spirit Blades": Three converging sharp strokes
        <g>
            <path d="M50,20 L50,45" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
            <path d="M75,70 L55,55" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
            <path d="M25,70 L45,55" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
            <circle cx="50" cy="50" r="10" stroke="currentColor" strokeWidth="2" fill="none" opacity="0.5" />
        </g>
    ),
    's3': ( // "Wind God": A sweeping curve like a calligraphy 'wind' stroke
        <g>
            <path d="M20,60 C20,20 80,20 80,50 C80,80 40,70 30,50" stroke="currentColor" strokeWidth="5" fill="none" strokeLinecap="round" />
            <path d="M35,65 L25,55" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </g>
    ),
    's4': ( // "Time Stop": Inverted Ensō (Broken Circle)
        <g>
            <path d="M50,15 A35,35 0 1,0 50,85 A35,35 0 0,0 50,15 Z" stroke="currentColor" strokeWidth="3" fill="none" strokeDasharray="60 30" opacity="0.5" />
            <path d="M20,50 L80,50" stroke="currentColor" strokeWidth="6" strokeLinecap="square" />
            <path d="M50,20 L50,80" stroke="currentColor" strokeWidth="2" strokeLinecap="square" />
        </g>
    ),

    // === GUNNER (The Way of Chaos) ===
    'g1': ( // "Lasso": A chaotic loop
        <g>
            <path d="M30,30 Q70,20 70,50 Q70,80 30,70 Q20,40 50,50" stroke="currentColor" strokeWidth="4" fill="none" strokeLinecap="round" />
            <circle cx="50" cy="50" r="3" fill="currentColor" />
        </g>
    ),
    'g2': ( // "Fan Fire": Radiating dashes
        <g>
            <path d="M50,80 L50,60" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
            <path d="M50,80 L30,50" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
            <path d="M50,80 L70,50" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
            <path d="M50,80 L15,65" stroke="currentColor" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
            <path d="M50,80 L85,65" stroke="currentColor" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
        </g>
    ),
    'g3': ( // "TNT": A blocky heavy blot
        <g>
            <rect x="35" y="35" width="30" height="40" rx="4" fill="currentColor" opacity="0.8" />
            <path d="M50,35 Q50,10 70,20" stroke="currentColor" strokeWidth="3" fill="none" />
            <circle cx="70" cy="20" r="2" fill="currentColor" className="animate-pulse" />
            <path d="M30,35 L70,35" stroke="currentColor" strokeWidth="4" />
        </g>
    ),
    'g4': ( // "High Noon": Sun / Crosshair
        <g>
            <circle cx="50" cy="50" r="20" stroke="currentColor" strokeWidth="3" fill="none" />
            <path d="M50,20 L50,35" stroke="currentColor" strokeWidth="4" />
            <path d="M50,80 L50,65" stroke="currentColor" strokeWidth="4" />
            <path d="M20,50 L35,50" stroke="currentColor" strokeWidth="4" />
            <path d="M80,50 L65,50" stroke="currentColor" strokeWidth="4" />
            <circle cx="50" cy="50" r="4" fill="currentColor" />
        </g>
    ),

    // === MAGE (The Way of Signs) ===
    'x1': ( // "Talisman": Rectangular paper stroke
        <g>
            <rect x="35" y="20" width="30" height="60" stroke="currentColor" strokeWidth="3" fill="none" transform="rotate(-10 50 50)" />
            <path d="M42,35 L58,35 M 42,45 L58,45 M 45,55 L55,65" stroke="currentColor" strokeWidth="2" transform="rotate(-10 50 50)" />
        </g>
    ),
    'x2': ( // "Repulsion": Jagged Circle
        <g>
            <circle cx="50" cy="50" r="10" fill="currentColor" />
            <path d="M50,30 L50,15 M 50,70 L50,85 M 30,50 L15,50 M 70,50 L85,50" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            <path d="M36,36 L25,25 M 64,36 L75,25 M 36,64 L25,75 M 64,64 L75,75" stroke="currentColor" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
        </g>
    ),
    'x3': ( // "Void Rift": Swirl
        <g>
            <path d="M50,50 m-25,0 a25,25 0 1,0 50,0 a25,25 0 1,0 -50,0" stroke="currentColor" strokeWidth="4" fill="none" strokeDasharray="10 10" />
            <path d="M50,50 m-10,0 a10,10 0 1,1 20,0 a10,10 0 1,1 -20,0" fill="currentColor" opacity="0.8" />
        </g>
    ),
    'x4': ( // "Black Hole": Dense Core
        <g>
            <circle cx="50" cy="50" r="20" fill="currentColor" stroke="currentColor" strokeWidth="2" />
            <path d="M10,50 L30,50 M 90,50 L70,50 M 50,10 L50,30 M 50,90 L50,70" stroke="currentColor" strokeWidth="2" opacity="0.5" />
        </g>
    ),
};


export const InkSkillIcon: React.FC<InkSkillIconProps> = ({
    skillId,
    charClass,
    isActive,
    isLocked,
    cooldownRatio = 0,
    className
}) => {
    // 1. Map skillSlot index or ID to our icon keys
    // Since skills are dymanic, we assume the IDs passed match roughly the config (s1, s2... g1.. x1..)
    // Or we map by index if ID is generic. 
    // For now we map strictly by ID prefix or exact match.

    // Simplistic ID matching logic based on conventions s1-s4, g1-g4, x1-x4
    let iconKey = skillId;
    if (!ICONS[iconKey]) {
        // Fallback or Try to deduce from ID naming convention (e.g. "samurai_s1" -> "s1")
        if (skillId.includes('s1')) iconKey = 's1';
        else if (skillId.includes('s2')) iconKey = 's2';
        else if (skillId.includes('s3')) iconKey = 's3';
        else if (skillId.includes('s4')) iconKey = 's4';

        // Gunner
        if (skillId.includes('g1')) iconKey = 'g1';
        else if (skillId.includes('g2')) iconKey = 'g2';
        else if (skillId.includes('g3')) iconKey = 'g3';
        else if (skillId.includes('g4')) iconKey = 'g4';

        // Mage (Xuanmen)
        if (skillId.includes('x1')) iconKey = 'x1';
        else if (skillId.includes('x2')) iconKey = 'x2';
        else if (skillId.includes('x3')) iconKey = 'x3';
        else if (skillId.includes('x4')) iconKey = 'x4';
    }

    const iconContent = ICONS[iconKey] || (
        <text x="50" y="55" fontSize="30" fill="currentColor" textAnchor="middle">?</text>
    );

    return (
        <div className={`relative flex items-center justify-center ${className}`} style={{ width: '100%', height: '100%' }}>

            {/* A. Background: Ink Wash Blot */}
            {!isLocked && (
                <div
                    className="absolute inset-0 opacity-80"
                    style={{
                        background: '#1a1a1a',
                        maskImage: 'url(/assets/ink/splat_1.png)', // Using existing splats if available, or just rounded
                        maskSize: 'contain',
                        maskPosition: 'center',
                        maskRepeat: 'no-repeat',
                        borderRadius: '4px', // Fallback
                        filter: isActive ? 'drop-shadow(0 0 4px #fbbf24)' : 'none',
                        transition: 'all 0.3s'
                    }}
                />
            )}

            {/* B. Icon Content (SVG) */}
            <svg
                viewBox="0 0 100 100"
                className={`relative z-10 w-3/4 h-3/4 transition-all duration-300 ${isActive ? 'text-[#fafafa]' : 'text-[#a3a3a3]'} ${isLocked ? 'opacity-20' : 'opacity-100'}`}
                style={{
                    filter: isActive ? 'drop-shadow(0 0 2px currentColor)' : 'none'
                }}
            >
                {iconContent}
            </svg>

            {/* C. Cooldown Overlay (Ink Refilling) */}
            {!isLocked && cooldownRatio > 0 && (
                <div
                    className="absolute inset-0 z-20 bg-black/60 flex items-end justify-center overflow-hidden rounded"
                    style={{ height: `${cooldownRatio * 100}%`, transition: 'height 0.1s linear' }}
                />
            )}

            {/* D. Locked State */}
            {isLocked && (
                <div className="absolute inset-0 flex items-center justify-center z-30 opacity-40">
                    {/* Simple Lock Icon */}
                    <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none" className="text-stone-500">
                        <rect x="3" y="11" width="18" height="11" rx="2" cy="12" />
                        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                </div>
            )}
        </div>
    );
};
