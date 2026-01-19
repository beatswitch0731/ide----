import React from 'react';

// --- Ink Path Definitions ---

// 1. The original blobs (for reference or fallback)
const BLOB_PATH = "M45.5,14.5c-4.2-0.8-9.5,2.5-12.8,6.2c-5.5,6.2-2.5,14.5-9.2,20.5c-4.5,4-11.5,2.5-15.5,7.2c-2.8,3.2-2.2,8.5,0.8,11.8c4.2,4.8,10.8,3.2,16.2,6.5c4.8,2.8,7.2,8.8,12.2,11.2c6.2,3,13.8-0.5,20.2,1.2c5.5,1.5,10.2,5.8,16,5.2c6.5-0.8,10.8-6.2,14.5-11.2c3.2-4.5,8.2-7.5,8.8-13.2c0.5-5.2-3.2-9.5-6.2-13.8c-2.8-4.2-3.8-9.8-7.8-13.2c-5.2-4.5-12.5-2.8-18.8-5.5C59.8,19,53.2,16,45.5,14.5z";

// 2. The Enso (Zen Circle) - rough dry brush loop.
const ENSO_PATH = "M60,15 C50,12 35,15 25,25 C10,40 10,65 20,80 C30,95 55,100 70,90 C85,80 90,60 85,45 C80,30 65,25 55,28";

// 3. The Xiang Yun (Auspicious Cloud) - Image Asset provided by User
const CLOUD_IMAGE_PATH = "/assets/ink/xiang_yun_v2.png";

// 4. The Mo Long (Ink Dragon)
const DRAGON_PATH = "M50,15 C40,10 30,20 30,35 C20,30 15,40 20,50 C15,60 25,70 30,65 C30,75 40,85 50,85 C65,85 75,70 75,50 C75,35 65,25 50,25 C45,25 40,30 40,35";

// 5. The Taiji Fish (Yin Yang)
const TAIJI_PATH = "M50,15 C30,15 10,35 10,50 C10,75 50,75 50,50 C50,25 90,25 90,50 C90,65 70,85 50,85";

// Restoring older paths for compatibility/fallback
const VORTEX_PATH = "M50,10 C40,10 20,20 20,50 C20,80 40,90 50,90 C70,90 85,75 80,50 C75,35 60,30 50,30 C40,30 35,40 35,50 C35,65 45,70 50,70 C60,70 65,60 65,50";
const GOURD_PATH = "M50,15 C40,15 30,25 30,35 C30,42 35,48 40,50 C30,52 20,60 20,75 C20,90 35,95 50,95 C65,95 80,90 80,75 C80,60 70,52 60,50 C65,48 70,42 70,35 C70,25 60,15 50,15 Z";


interface InkSplatProps {
    className?: string;
    xpProgress?: number; // 0 to 100
    variant?: 'blob' | 'lotus' | 'vortex' | 'gourd' | 'enso' | 'cloud' | 'dragon';
}

export const InkSplat: React.FC<InkSplatProps> = ({ className, xpProgress = 0, variant = 'enso' }) => {

    // For 'cloud' variant, we use the REAL Image Asset + Masking Logic
    if (variant === 'cloud') {
        const fillPercentage = Math.min(100, Math.max(0, xpProgress));

        return (
            <div className={`${className} relative flex items-center justify-center pointer-events-none`} style={{ width: '160px', height: '160px' }}>
                {/* 1. Background: Dark/Inactive State (Ink Stroke Style) */}
                <img
                    src={CLOUD_IMAGE_PATH}
                    className="absolute inset-0 w-full h-full object-contain opacity-50 contrast-125 grayscale"
                    style={{
                        filter: 'brightness(0.6) drop-shadow(0 0 2px rgba(0,0,0,0.8))'
                    }}
                />

                {/* 2. Foreground: Gold/Active State (The Reveal) */}
                {/* We reveal the colored image from bottom to top */}
                <div
                    className="absolute inset-0 w-full h-full transition-all duration-300 ease-out"
                    style={{
                        clipPath: `inset(${100 - fillPercentage}% 0 0 0)`,
                        filter: 'drop-shadow(0 0 5px rgba(251, 191, 36, 0.6)) contrast(1.2) brightness(1.2)'
                    }}
                >
                    <img
                        src={CLOUD_IMAGE_PATH}
                        className="w-full h-full object-contain"
                    />
                </div>

                {/* 3. Full Level Vivid Effects (Halo & Pulse) */}
                {fillPercentage >= 100 && (
                    <>
                        {/* A. Rotating Divine Rays (Background Aura) */}
                        <div
                            className="absolute -inset-10 z-0 opacity-60"
                            style={{
                                background: 'conic-gradient(from 0deg, transparent 0%, transparent 20%, rgba(251, 191, 36, 0.4) 40%, transparent 60%, transparent 80%, rgba(251, 191, 36, 0.4) 100%)',
                                borderRadius: '50%',
                                animation: 'spin 8s linear infinite',
                                mixBlendMode: 'screen',
                                filter: 'blur(8px)'
                            }}
                        />
                        <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>

                        {/* B. High Intensity Core Pulse (Breathing Gold) */}
                        <div
                            className="absolute inset-0 z-10 w-full h-full"
                            style={{
                                animation: 'ping-slow 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                                filter: 'drop-shadow(0 0 15px #f59e0b) brightness(1.3)',
                                mixBlendMode: 'plus-lighter',
                                opacity: 0.6
                            }}
                        >
                            <img src={CLOUD_IMAGE_PATH} className="w-full h-full object-contain" />
                        </div>
                        <style>{`@keyframes ping-slow { 0%, 100% { opacity: 0.4; transform: scale(1); } 50% { opacity: 0.8; transform: scale(1.02); } }`}</style>
                    </>
                )}
            </div>
        );
    }

    let pathD = BLOB_PATH;
    let totalLength = 300;

    // Select Path based on variant (Vector fallbacks)
    switch (variant) {
        case 'enso':
            pathD = ENSO_PATH;
            totalLength = 280;
            break;
        case 'lotus':
            pathD = ENSO_PATH;
            totalLength = 280;
            break;
        case 'dragon':
            pathD = DRAGON_PATH;
            totalLength = 340;
            break;
        case 'vortex':
            pathD = VORTEX_PATH;
            totalLength = 350;
            break;
        case 'gourd':
            pathD = GOURD_PATH;
            totalLength = 280;
            break;
        case 'blob':
        default:
            pathD = BLOB_PATH;
            totalLength = 300;
            break;
    }

    const strokeDashoffset = totalLength - (totalLength * Math.min(100, Math.max(0, xpProgress))) / 100;

    return (
        <svg viewBox="0 0 100 100" className={className} style={{ overflow: 'visible' }}>
            {/* Main Ink Layer */}
            <path d={pathD} fill="currentColor" />

            {/* XP Progress Stroke (Golden Outline/Trace) */}
            {xpProgress > 0 && (
                <>
                    <path d={pathD}
                        fill="none"
                        stroke="rgba(0,0,0,0.5)"
                        strokeWidth="4"
                        filter="blur(2px)"
                        style={{
                            strokeDasharray: totalLength,
                            strokeDashoffset: strokeDashoffset,
                            transition: 'stroke-dashoffset 0.5s ease-out'
                        }}
                    />

                    <path
                        d={pathD}
                        fill="none"
                        stroke="#fbbf24"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        style={{
                            strokeDasharray: totalLength,
                            strokeDashoffset: strokeDashoffset,
                            transition: 'stroke-dashoffset 0.5s ease-out',
                            filter: 'drop-shadow(0 0 4px #d97706)'
                        }}
                    />
                </>
            )}

            {/* Ink Droplets - Static decoration */}
            {variant !== 'dragon' && variant !== 'vortex' && (
                <>
                    <circle cx="15" cy="25" r="2" fill="currentColor" opacity="0.8" />
                    <circle cx="85" cy="35" r="1.5" fill="currentColor" opacity="0.6" />
                </>
            )}
        </svg>
    );
};

/**
 * InkStroke: A long, tapered brush stroke for the HP bar.
 */
interface InkStrokeProps {
    progress: number;
    className?: string;
    fillColor?: string;
    emptyColor?: string;
}

export const InkStroke: React.FC<InkStrokeProps> = ({
    progress,
    className,
    fillColor = "#b91c1c",
    emptyColor = "rgba(255,255,255,0.1)"
}) => {
    const d = "M5,20 C15,12 80,8 150,10 C220,12 280,14 295,20 C298,22 290,28 220,32 C150,36 80,34 10,28 C5,26 2,22 5,20 Z";

    return (
        <svg viewBox="0 0 300 40" className={className} preserveAspectRatio="none" style={{ overflow: 'visible' }}>
            <defs>
                <clipPath id="brush-clip">
                    <path d={d} />
                </clipPath>
            </defs>
            <path d={d} fill={emptyColor} />
            <g clipPath="url(#brush-clip)">
                <rect
                    x="0" y="0"
                    width={`${progress}%`}
                    height="100%"
                    fill={fillColor}
                    style={{ transition: 'width 0.3s cubic-bezier(0.2, 0.6, 0.3, 1)' }}
                />
                <image
                    href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='40'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.05 0.005' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' opacity='0.3' filter='url(%23n)'/%3E%3C/svg%3E"
                    x="0" y="0" width="100%" height="100%"
                    opacity="0.5"
                    style={{ mixBlendMode: 'multiply' }}
                />
            </g>
        </svg>
    );
};
