/**
 * 地图转场动画覆盖层组件
 * 从 GameCanvas.tsx 提取的独立UI组件
 */

import React from 'react';
import { Anchor } from 'lucide-react';

interface TransitionOverlayProps {
    isActive: boolean;
    opacity: number;
    text: string;
    variant?: 'DEFAULT' | 'ASCENSION';
}

const TransitionOverlay: React.FC<TransitionOverlayProps> = ({
    isActive,
    opacity,
    text,
    variant = 'DEFAULT'
}) => {
    if (!isActive) return null;

    if (variant === 'ASCENSION') {
        return (
            <div
                className="absolute inset-0 bg-white z-[60] flex flex-col items-center justify-center transition-opacity duration-1000 pointer-events-auto"
                style={{ opacity }}
            >
                {/* No loading spinner for ascension, just pure light or simple text */}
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
