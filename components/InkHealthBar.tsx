import React from 'react';
import { CharacterClass } from '../types';

interface InkHealthBarProps {
    currentHp: number;
    maxHp: number;
    className?: string;
    showText?: boolean;
    charClass?: CharacterClass; // Optional to prevent breaking other usages if any
}

export const InkHealthBar: React.FC<InkHealthBarProps> = ({
    currentHp,
    maxHp,
    className,
    showText = true,
    charClass = CharacterClass.MAGE // Default fallback
}) => {
    const percentage = Math.max(0, Math.min(100, (currentHp / maxHp) * 100));
    const isCritical = percentage < 30;

    // --- DYNAMIC FEEDBACK STATE ---
    const [isDamaged, setIsDamaged] = React.useState(false);
    const prevHpRef = React.useRef(currentHp);

    React.useEffect(() => {
        if (currentHp < prevHpRef.current) {
            setIsDamaged(true);
            const timer = setTimeout(() => setIsDamaged(false), 300); // 300ms shake duration
            return () => clearTimeout(timer);
        }
        prevHpRef.current = currentHp;
    }, [currentHp]);

    // --- VISUAL PHILOSOPHY: CHARACTER SPECIFIC ARTIFACTS ---
    // User Request: Compact, Horizontal, Class-Specific, Unified Ratio (~200px width).

    const renderArtifact = () => {
        // Common Dimensions
        const width = 210;
        const height = 36;
        const shakeClass = isDamaged ? 'animate-shake' : '';
        const pulseClass = isCritical ? 'animate-heartbeat' : '';

        // Damage Flash Overlay
        const damageOverlay = isDamaged ? (
            <div className="absolute inset-0 bg-white/50 mix-blend-overlay z-50 pointer-events-none animate-flash" />
        ) : null;

        // --- HIGH FIDELITY MATERIAL SHADERS (CSS) ---
        // Using multiple box-shadows and gradients to simulate depth.

        if (charClass === CharacterClass.SAMURAI) {
            // -- SAMURAI: [SWORD SECT] (Jian Zong) --
            // Material: "Wootz Steel" (Damascus) + "Black Lacquer".
            // Name: [ 剑 · 宗 ]

            return (
                <div className={`relative w-[210px] h-[40px] flex items-center group select-none ${shakeClass} ${pulseClass}`}>
                    {damageOverlay}

                    {/* Icon: Sword Guard (Tsuba) - High Detail */}
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-11 h-11 z-20 drop-shadow-2xl filter contrast-125">
                        <svg viewBox="0 0 44 44" className="w-full h-full text-stone-900">
                            {/* Shadow Layer */}
                            <circle cx="22" cy="22" r="16" fill="black" opacity="0.5" />
                            {/* Iron Body */}
                            <circle cx="22" cy="22" r="15" fill="currentColor" stroke="#78716c" strokeWidth="2" />
                            {/* Gold Inlay */}
                            <circle cx="22" cy="22" r="12" fill="none" stroke="#d4af37" strokeWidth="1" strokeDasharray="4 2" />

                            {/* Center Calligraphy: 'Sword' inside a seal */}
                            <rect x="14" y="14" width="16" height="16" fill="#1c1917" rx="2" />
                            <text x="22" y="26" fontSize="12" fill="#e7e5e4" textAnchor="middle" fontWeight="bold"
                                style={{ fontFamily: '"Ma Shan Zheng", serif', textShadow: '0 0 2px #d4af37' }}>剑</text>
                        </svg>
                    </div>

                    {/* Bar Container: Lacquered Scabbard */}
                    <div className="absolute left-6 top-[3px] w-[180px] h-[18px] bg-[#09090b] border-y border-r border-[#525252] rounded-r-md overflow-hidden z-10 shadow-[0_4px_6px_rgba(0,0,0,0.8)]">
                        {/* Glossy Lacquer Sheen */}
                        <div className="absolute top-0 w-full h-[50%] bg-gradient-to-b from-white/10 to-transparent pointer-events-none" />

                        {/* HP Fill: "Cold Light" */}
                        <div
                            className="h-full transition-all duration-300 ease-out relative"
                            style={{
                                width: `${percentage}%`,
                                background: isCritical
                                    ? 'linear-gradient(90deg, #450a0a 0%, #7f1d1d 90%, #ef4444 100%)' // Blood dripping
                                    : 'linear-gradient(90deg, #334155 0%, #94a3b8 50%, #e2e8f0 100%)', // Cold Steel Gradient
                                boxShadow: isCritical ? 'none' : '0 0 10px rgba(148, 163, 184, 0.5)'
                            }}
                        >
                            {/* Damascus Pattern Overlay */}
                            <div className="absolute inset-0 opacity-40 mix-blend-overlay"
                                style={{ backgroundImage: 'repeating-radial-gradient(circle at 0 0, transparent 0, #000 2px)' }} />
                            {/* Tip Flash */}
                            <div className="absolute right-0 top-0 h-full w-[2px] bg-white blur-[1px]" />
                        </div>
                    </div>

                    {/* Class Title: Vertical Seal Style */}
                    {showText && (
                        <div className="absolute left-[200px] top-1/2 -translate-y-1/2 flex flex-col items-center gap-0.5 opacity-90">
                            {/* Vertical Writing */}
                            <div className="w-6 h-12 bg-[#1c1917] border border-[#78716c] flex flex-col items-center justify-center shadow-lg rounded-sm transform rotate-3">
                                <span className="text-[10px] text-stone-400 leading-none font-serif transform scale-75">剑</span>
                                <span className="text-xs text-stone-200 leading-none font-serif font-bold mt-1">宗</span>
                            </div>
                        </div>
                    )}

                    {/* Numeric HP (Subtle, below - CENTERED on Bar) */}
                    {showText && (
                        <div className="absolute left-[24px] w-[180px] bottom-[2px] text-[10px] font-mono text-stone-400 tracking-tighter opacity-90 z-30 text-center pointer-events-none">
                            <span className="font-bold text-stone-300">{Math.ceil(currentHp)}</span>
                            <span className="text-[#d4af37] mx-1">/</span>
                            <span>{Math.ceil(maxHp)}</span>
                        </div>
                    )}
                </div>
            );
        } else if (charClass === CharacterClass.GUNNER) {
            // -- GUNNER: [DIVINE MACHINE] (Shen Ji) --
            // Feedback: "Average". Needs more "Wow" factor.
            // Concept: "Ming Dynasty Steampunk". Intricate Brass + Magma.

            return (
                <div className={`relative w-[210px] h-[40px] flex items-center group select-none ${shakeClass} ${pulseClass}`}>
                    {damageOverlay}

                    {/* Icon: Intricate Mechanism (Rotating) */}
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-11 h-11 z-20 drop-shadow-2xl">
                        {/* Spinning Gear Layer */}
                        <div className="w-full h-full animate-spin-slow" style={{ animationDuration: '8s' }}>
                            <svg viewBox="0 0 44 44" className="w-full h-full text-amber-900">
                                {/* Outer Cog */}
                                <path d="M22 2 L24 6 L28 6 L29 10 L33 11 L32 15 L35 18 L32 22 L35 26 L32 29 L33 33 L29 34 L28 38 L24 38 L22 42 L20 38 L16 38 L15 34 L11 33 L12 29 L9 26 L12 22 L9 18 L12 15 L11 11 L15 10 L16 6 L20 6 Z"
                                    fill="#451a03" stroke="#b45309" strokeWidth="1" />
                                {/* Inner Brass Ring */}
                                <circle cx="22" cy="22" r="12" fill="none" stroke="#f59e0b" strokeWidth="2" strokeDasharray="3 1" />
                            </svg>
                        </div>
                        {/* Static Center: "Machine" Seal */}
                        <div className="absolute inset-0 flex items-center justify-center">
                            <div className="w-6 h-6 bg-[#2a1810] rounded-full border border-[#f59e0b] flex items-center justify-center shadow-inner">
                                <span className="text-[#fbbf24] font-serif font-bold text-[10px]" style={{ textShadow: '0 0 4px #b45309' }}>机</span>
                            </div>
                        </div>
                    </div>

                    {/* Bar Container: "Firearm Barrel" (Bronze & Iron) */}
                    <div className="absolute left-6 top-[3px] w-[180px] h-[18px] bg-[#1c1917] border-y border-r border-[#78350f] rounded-r-sm overflow-hidden z-10 shadow-[0_4px_6px_rgba(0,0,0,0.6)]">
                        {/* Metallic Texture: Brushed Bronze */}
                        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'repeating-linear-gradient(90deg, #b45309 0px, #b45309 1px, transparent 1px, transparent 4px)' }} />

                        {/* HP Fill: "Molten Core" (Animated Lava) */}
                        <div
                            className="h-full transition-all duration-300 ease-out relative overflow-hidden"
                            style={{
                                width: `${percentage}%`,
                                background: isCritical
                                    ? 'linear-gradient(90deg, #7f1d1d, #ef4444)'
                                    : 'linear-gradient(90deg, #b45309 0%, #f59e0b 50%, #fef3c7 100%)',
                                boxShadow: '0 0 15px rgba(245, 158, 11, 0.4)'
                            }}
                        >
                            {/* Ember Particles / Noise */}
                            <div className="absolute inset-0 opacity-50 mix-blend-overlay bg-[url('/assets/noise.png')]" />
                            {/* Heat Haze Animation */}
                            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-12 animate-slide-shine" />
                        </div>

                        {/* Measurement Markings (Ruler) on top of bar */}
                        <div className="absolute inset-0 flex justify-between px-2 items-end pb-1 opacity-40">
                            {[...Array(10)].map((_, i) => (
                                <div key={i} className="w-[1px] h-1.5 bg-[#fde68a]" />
                            ))}
                        </div>
                    </div>

                    {/* Class Title: Floating Smoke Text */}
                    {showText && (
                        <div className="absolute left-[200px] top-1/2 -translate-y-1/2 opacity-80 flex flex-col items-center">
                            <div className="writing-vertical-rl text-[10px] text-amber-500/80 font-serif font-bold tracking-widest drop-shadow-sm"
                                style={{ textShadow: '0 0 2px #451a03' }}>
                                神机
                            </div>
                        </div>
                    )}

                    {showText && (
                        <div className="absolute left-[24px] w-[180px] bottom-[2px] text-[10px] font-mono text-amber-700/80 font-bold tracking-tight z-30 text-center pointer-events-none">
                            <span className="text-amber-600">{Math.ceil(currentHp)}</span>
                            <span className="text-amber-500 mx-1">/</span>
                            <span>{Math.ceil(maxHp)}</span>
                        </div>
                    )}
                </div>
            );
        } else {
            // -- MAGE: [MYSTIC GATE] (Xuan Men) --
            // Concept: "Celestial Compass" (Bagua) + "Spirit Vessel".
            // High-end Taoist Instrument (Benchmarking Swordsman quality).

            return (
                <div className={`relative w-[210px] h-[40px] flex items-center group select-none ${shakeClass} ${pulseClass}`}>
                    {damageOverlay}

                    {/* Icon: "Tai Chi" Essence - Minimalist & Ethereal */}
                    {/* Icon Layer: Complex Bagua Assembly */}
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-12 h-12 z-20 drop-shadow-2xl">
                        {/* 1. Rotating Bagua Energy Field (Behind) */}
                        <div className="absolute inset-0 animate-spin-slow" style={{ animationDuration: '24s' }}>
                            <svg viewBox="0 0 40 40" className="w-full h-full opacity-60">
                                {/* Trigrams (Simplified lines) */}
                                <g stroke="#10b981" strokeWidth="1" strokeLinecap="round">
                                    <line x1="20" y1="2" x2="20" y2="6" transform="rotate(0 20 20)" />
                                    <line x1="20" y1="2" x2="20" y2="6" transform="rotate(45 20 20)" />
                                    <line x1="20" y1="2" x2="20" y2="6" transform="rotate(90 20 20)" />
                                    <line x1="20" y1="2" x2="20" y2="6" transform="rotate(135 20 20)" />
                                    <line x1="20" y1="2" x2="20" y2="6" transform="rotate(180 20 20)" />
                                    <line x1="20" y1="2" x2="20" y2="6" transform="rotate(225 20 20)" />
                                    <line x1="20" y1="2" x2="20" y2="6" transform="rotate(270 20 20)" />
                                    <line x1="20" y1="2" x2="20" y2="6" transform="rotate(315 20 20)" />
                                </g>
                                <circle cx="20" cy="20" r="14" fill="none" stroke="#059669" strokeWidth="0.5" strokeDasharray="1 2" />
                            </svg>
                        </div>

                        {/* 2. Main Jade Bi (Floating) */}
                        <div className="absolute inset-1 rounded-full bg-gradient-to-br from-[#10b981] to-[#042f2e] shadow-[0_0_10px_rgba(16,185,129,0.5)] p-[1px] border border-[#a7f3d0]">
                            <div className="w-full h-full rounded-full bg-[#064e3b] relative overflow-hidden flex items-center justify-center">
                                {/* Inner Glow */}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                                {/* Cloud texture inside jade */}
                                <div className="absolute inset-0 opacity-40 bg-[url('/assets/noise.png')] mix-blend-overlay" />
                                {/* Character */}
                                <span className="text-[#ecfdf5] font-serif font-bold text-sm relative z-10"
                                    style={{ textShadow: '0 0 8px #10b981' }}>玄</span>
                            </div>
                        </div>
                    </div>

                    {/* Bar Container: "Runic Containment Vessel" */}
                    <div className="absolute left-6 top-[3px] w-[180px] h-[18px] z-10">
                        {/* 1. Base Frame (Glass/Crystal Vessel) */}
                        <div className="absolute inset-0 bg-[#022c22]/80 border border-[#059669]/50 rounded-r-md backdrop-blur-sm shadow-[0_4px_10px_rgba(0,0,0,0.5)] overflow-hidden">
                            {/* Inner Grid / Rune texture */}
                            <div className="absolute inset-0 opacity-20"
                                style={{ backgroundImage: 'linear-gradient(90deg, transparent 95%, #10b981 96%, transparent 100%)', backgroundSize: '20px 100%' }} />

                            {/* 2. HP Fill: "Vitality Essence" */}
                            <div
                                className="h-full transition-all duration-300 ease-out relative"
                                style={{
                                    width: `${percentage}%`,
                                    background: isCritical
                                        ? 'linear-gradient(90deg, #7f1d1d, #b91c1c)' // Corrupted
                                        : 'linear-gradient(90deg, #10b981 0%, #34d399 50%, #d1fae5 100%)', // Pure Spirit (Green/Jade)
                                    boxShadow: '0 0 15px rgba(16, 185, 129, 0.4)'
                                }}
                            >
                                {/* Flowing Essence Animation */}
                                <div className="absolute inset-0 opacity-60 mix-blend-overlay animate-slide-shine"
                                    style={{ backgroundImage: 'linear-gradient(45deg, transparent 40%, white 50%, transparent 60%)', backgroundSize: '30px 30px' }} />
                            </div>
                        </div>

                        {/* 3. Ornamentation: Golden Divider Line (The "Golden Pill" concept) */}
                        <div className="absolute top-0 bottom-0 left-0 w-[1px] bg-[#fcd34d]/40" />
                        <div className="absolute top-0 bottom-0 right-0 w-1 bg-[#10b981] opacity-50 blur-[2px]" />
                    </div>

                    {/* Class Title: "Floating Talisman" Tag */}
                    {showText && (
                        <div className="absolute left-[200px] top-1/2 -translate-y-1/2 opacity-90">
                            <div className="w-6 h-12 border border-[#10b981]/30 bg-[#064e3b]/80 flex flex-col items-center justify-center rounded-sm shadow-md backdrop-blur-md">
                                <div className="text-xs text-[#34d399] font-serif font-bold leading-none writing-vertical-rl" style={{ textShadow: '0 0 5px #059669' }}>玄门</div>
                            </div>
                        </div>
                    )}

                    {showText && (
                        <div className="absolute left-6 w-[180px] bottom-[2px] text-[10px] font-mono text-[#34d399]/90 tracking-tight flex gap-1 z-30 justify-center pointer-events-none">
                            {/* Numerics designed as "Spirit Count" - Centered */}
                            <span className="font-bold">{Math.ceil(currentHp)}</span>
                            <span className="opacity-50">/</span>
                            <span>{Math.ceil(maxHp)}</span>
                        </div>
                    )}
                </div>
            );
        }
    };

    return (
        <div className={`relative ${className} select-none`}>
            {renderArtifact()}
            <style>{`
                @keyframes slide-shine {
                    0% { transform: translateX(-100%) skewX(20deg); }
                    100% { transform: translateX(200%) skewX(20deg); }
                }
                .animate-slide-shine {
                    animation: slide-shine 2s infinite linear;
                }
                .animate-shake {
                    animation: shake 0.3s cubic-bezier(.36,.07,.19,.97) both;
                    transform: translate3d(0, 0, 0);
                    backface-visibility: hidden;
                    perspective: 1000px;
                }
                @keyframes shake {
                    10%, 90% { transform: translate3d(-1px, 0, 0); }
                    20%, 80% { transform: translate3d(2px, 0, 0); }
                    30%, 50%, 70% { transform: translate3d(-4px, 0, 0); }
                    40%, 60% { transform: translate3d(4px, 0, 0); }
                }
                @keyframes heartbeat {
                    0% { transform: scale(1); filter: brightness(1); }
                    14% { transform: scale(1.02); filter: brightness(1.2); }
                    28% { transform: scale(1); filter: brightness(1); }
                    42% { transform: scale(1.02); filter: brightness(1.2); }
                    70% { transform: scale(1); filter: brightness(1); }
                }
                .animate-heartbeat {
                    animation: heartbeat 2s infinite ease-in-out;
                    transform-origin: center center;
                }
                @keyframes flash {
                   0% { opacity: 0; }
                   20% { opacity: 1; }
                   100% { opacity: 0; }
                }
                .animate-flash {
                   animation: flash 0.3s ease-out forwards;
                }
            `}</style>
        </div>
    );
};
