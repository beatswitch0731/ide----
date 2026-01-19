import React from 'react';

/**
 * InkFilters: Global SVG filters for the "Ink Realm" UI style.
 * These filters are referenced by ID in CSS (e.g., filter: url(#ink-paper)).
 * 
 * - #ink-wet-edges: Creates jagged, bleeding edges for ink blots and strokes.
 * - #ink-stroke-texture: Adds a dry brush "Fei Bai" texture.
 * - #paper-roughness: Simulates the uneven surface of Xuan paper.
 */
const InkFilters: React.FC = () => {
    return (
        <svg style={{ position: 'absolute', width: 0, height: 0, pointerEvents: 'none' }}>
            <defs>
                {/* 1. Heavy Wet Ink Edges (For Level Blot & Stamps) - Adjusted for softer bleed */}
                <filter id="ink-wet-edges" x="-20%" y="-20%" width="140%" height="140%">
                    <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" result="noise" />
                    <feDisplacementMap in="SourceGraphic" in2="noise" scale="3" xChannelSelector="R" yChannelSelector="G" />
                    <feGaussianBlur stdDeviation="0.4" />
                </filter>

                {/* 2. Dry Brush Stroke (For HP Bar) - FIXED: Removed high frequency noise */}
                <filter id="ink-dry-brush" x="-20%" y="-40%" width="140%" height="180%">
                    {/* Lower frequency X (0.05) stretches it horizontally. Y (0.8) keeps vertical details sharp. */}
                    <feTurbulence type="turbulence" baseFrequency="0.05 0.8" numOctaves="2" seed="5" result="noise" />
                    <feDisplacementMap in="SourceGraphic" in2="noise" scale="3" xChannelSelector="R" yChannelSelector="G" />
                </filter>

                {/* 3. Paper Grain (Subtle Noise Overlay) */}
                <filter id="paper-grain">
                    <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" stitchTiles="stitch" />
                </filter>
            </defs>
        </svg>
    );
};

export default InkFilters;
