
import React, { useEffect, useState } from 'react';
import { NarrativeEvent } from '../../types';

interface NarrativeOverlayProps {
    event: NarrativeEvent | null;
}

const NarrativeOverlay: React.FC<NarrativeOverlayProps> = ({ event }) => {
    const [displayedText, setDisplayedText] = useState('');
    const [opacity, setOpacity] = useState(0);

    useEffect(() => {
        if (event && event.text) {
            setDisplayedText('');
            setOpacity(0);

            // Fade In
            setTimeout(() => setOpacity(1), 50);

            // Typewriter Effect
            let currentIndex = 0;
            const textToDisplay = event.text || '';
            const interval = setInterval(() => {
                if (currentIndex < textToDisplay.length) {
                    const char = textToDisplay[currentIndex];
                    if (char) setDisplayedText(prev => prev + char);
                    currentIndex++;
                } else {
                    clearInterval(interval);
                }
            }, 50); // Speed: 50ms per char

            return () => clearInterval(interval);
        } else {
            setOpacity(0);
            setDisplayedText('');
        }
    }, [event]);

    if (!event && opacity === 0) return null;

    const isSystem = event?.speakerType === 'SYSTEM';
    const isPlayer = event?.speakerType === 'PLAYER';
    const borderColor = event?.color || '#fff';

    return (
        <div style={{
            position: 'absolute',
            bottom: '15%',
            left: '50%',
            transform: 'translateX(-50%)',
            width: '800px',
            minHeight: '120px',
            backgroundColor: 'rgba(0, 0, 0, 0.85)',
            border: `2px solid ${borderColor}`,
            borderRadius: '8px',
            boxShadow: `0 0 20px ${borderColor}40`, // 40 is hex opacity
            padding: '24px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'opacity 0.3s ease-in-out',
            opacity: opacity,
            pointerEvents: 'none',
            zIndex: 1000,
            backdropFilter: 'blur(4px)'
        }}>
            {/* Speaker Name Label */}
            <div style={{
                position: 'absolute',
                top: '-16px',
                left: isPlayer ? '24px' : 'auto',
                right: isPlayer ? 'auto' : '24px',
                backgroundColor: borderColor,
                color: '#000',
                padding: '4px 12px',
                borderRadius: '4px',
                fontWeight: 'bold',
                fontSize: '14px',
                textTransform: 'uppercase',
                letterSpacing: '1px'
            }}>
                {event?.speakerName}
            </div>

            {/* Text Content */}
            <div style={{
                color: '#fff',
                fontSize: '24px',
                fontFamily: '"SimSun", "Songti SC", serif', // Use serif for epic feel
                textShadow: '0 0 5px rgba(0,0,0,0.5)',
                textAlign: 'center',
                lineHeight: '1.5',
                width: '100%'
            }}>
                {displayedText}
                <span className="cursor-blink" style={{ marginLeft: '4px', opacity: 0.7 }}>|</span>
            </div>

            <style>{`
                @keyframes blink { 0% { opacity: 0; } 50% { opacity: 1; } 100% { opacity: 0; } }
                .cursor-blink { animation: blink 1s infinite; }
            `}</style>
        </div>
    );
};

export default NarrativeOverlay;
