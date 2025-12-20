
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
            bottom: '12%',
            left: '50%',
            transform: 'translateX(-50%)',
            width: 'min(90vw, 900px)',
            minHeight: '140px',
            backgroundColor: 'rgba(5, 5, 10, 0.9)',
            border: `2px solid ${borderColor}`,
            borderRadius: '12px',
            boxShadow: `0 10px 40px -10px rgba(0,0,0,0.8), 0 0 20px ${borderColor}30`,
            padding: '32px 48px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
            opacity: opacity,
            pointerEvents: 'none',
            zIndex: 1000,
            backdropFilter: 'blur(12px)',
        }}>
            {/* Speaker Name Label */}
            <div style={{
                position: 'absolute',
                top: '-18px',
                left: isPlayer ? '40px' : 'auto',
                right: isPlayer ? 'auto' : '40px',
                backgroundColor: borderColor,
                color: isPlayer ? '#000' : '#fff',
                padding: '6px 20px',
                borderRadius: '6px',
                fontWeight: '900',
                fontSize: '15px',
                textTransform: 'uppercase',
                letterSpacing: '2px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
                zIndex: 10
            }}>
                {event?.speakerName}
            </div>

            {/* Decoration Accents */}
            <div style={{ position: 'absolute', top: '12px', left: '12px', width: '20px', height: '20px', borderLeft: `1px solid ${borderColor}`, borderTop: `1px solid ${borderColor}`, opacity: 0.5 }}></div>
            <div style={{ position: 'absolute', bottom: '12px', right: '12px', width: '20px', height: '20px', borderRight: `1px solid ${borderColor}`, borderBottom: `1px solid ${borderColor}`, opacity: 0.5 }}></div>

            {/* Text Content */}
            <div style={{
                color: '#f8fafc',
                fontSize: '22px', // Slightly smaller but more standard for high-res
                fontFamily: '"Noto Serif SC", serif',
                textShadow: '0 2px 4px rgba(0,0,0,0.5)',
                textAlign: 'center',
                lineHeight: '1.8',
                width: '100%',
                fontWeight: '500',
                letterSpacing: '0.05em'
            }}>
                {displayedText}
                <span className="cursor-blink" style={{
                    marginLeft: '6px',
                    display: 'inline-block',
                    width: '3px',
                    height: '24px',
                    backgroundColor: borderColor,
                    verticalAlign: 'middle',
                    boxShadow: `0 0 8px ${borderColor}`
                }}></span>
            </div>

            <style>{`
                @keyframes blink { 0% { opacity: 0; } 50% { opacity: 1; } 100% { opacity: 0; } }
                .cursor-blink { animation: blink 1s infinite; }
            `}</style>
        </div>
    );
};

export default NarrativeOverlay;
