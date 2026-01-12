import React, { useState, useEffect } from 'react';
import { Upgrade } from '../types';
import { Sword, Wind, Zap, Crosshair, Shield, Copy, Skull, Target, ChevronRight, Hexagon, Sparkles } from 'lucide-react';

interface UpgradeModalProps {
  options: Upgrade[];
  onSelect: (upgrade: Upgrade) => void;
  title?: string;
}

const UpgradeModal: React.FC<UpgradeModalProps> = ({ options, onSelect, title }) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [phase, setPhase] = useState<'DRAWING' | 'REVEAL'>('DRAWING');

  // --- Phase 1: Draw Animation Timer ---
  useEffect(() => {
    // Show the rotating ring for 2 seconds, then switch to cards
    const timer = setTimeout(() => {
      setPhase('REVEAL');
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  const middleIndex = (options.length - 1) / 2;

  const getIcon = (icon: string, size: number) => {
    const props = { size, strokeWidth: 1.5 };
    switch (icon) {
      case 'sword': return <Sword {...props} />;
      case 'wind': return <Wind {...props} />;
      case 'zap': return <Zap {...props} />;
      case 'crosshair': return <Crosshair {...props} />;
      case 'shield': return <Shield {...props} />;
      case 'copy': return <Copy {...props} />;
      case 'skull': return <Skull {...props} />;
      case 'target': return <Target {...props} />;
      default: return <Zap {...props} />;
    }
  };

  const getRarityConfig = (rarity: string) => {
    switch (rarity) {
      case 'LEGENDARY': return {
        color: '249, 115, 22', // Orange RGB
        hex: '#f97316',
        label: '传说',
        glow: 'shadow-[0_0_50px_rgba(249,115,22,0.4)]'
      };
      case 'EPIC': return {
        color: '168, 85, 247', // Purple RGB
        hex: '#a855f7',
        label: '史诗',
        glow: 'shadow-[0_0_50px_rgba(168,85,247,0.4)]'
      };
      case 'RARE': return {
        color: '59, 130, 246', // Blue RGB
        hex: '#3b82f6',
        label: '稀有',
        glow: 'shadow-[0_0_50px_rgba(59,130,246,0.4)]'
      };
      default: return {
        color: '148, 163, 184', // Slate RGB
        hex: '#94a3b8',
        label: '普通',
        glow: 'shadow-[0_0_50px_rgba(148,163,184,0.2)]'
      };
    }
  };

  // --- Render: Rotating Ring (Phase 1) ---
  if (phase === 'DRAWING') {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 perspective-[1200px] overflow-hidden select-none">

        {/* User's exact CSS Logic for the Ring */}
        <div className="relative w-[150px] h-[225px] [transform-style:preserve-3d] animate-[spin_20s_linear_infinite]"
          style={{
            animation: 'spin 4s linear infinite', // Faster spin for the intro
            transform: 'perspective(1000px) rotateX(-15deg)'
          }}
        >
          <style>{`
                    @keyframes spin {
                        from { transform: perspective(1000px) rotateX(-15deg) rotateY(0deg); }
                        to { transform: perspective(1000px) rotateX(-15deg) rotateY(360deg); }
                    }
                `}</style>

          {/* The Circle of Cards */}
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="absolute inset-0 border-2 border-blue-500/50 rounded-xl bg-blue-900/20 backdrop-blur-sm"
              style={{
                transform: `rotateY(${i * 45}deg) translateZ(200px)`, // translateZ matches the ring radius
                boxShadow: '0 0 15px rgba(59,130,246,0.5)'
              }}
            >
              <div className="w-full h-full bg-[radial-gradient(circle,rgba(59,130,246,0.4)0%,transparent_80%)] opacity-50" />
            </div>
          ))}
        </div>

        {/* Loading Text */}
        <div className="absolute bottom-1/4 text-blue-400 font-mono text-sm tracking-[0.5em] animate-pulse flex flex-col items-center gap-2">
          <Sparkles className="animate-spin" size={20} />
          <span>正在获取天道赐福...</span>
        </div>
      </div>
    );
  }

  // --- Render: Card Selection (Phase 2) ---
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 perspective-[1200px] overflow-hidden font-sans select-none animate-in fade-in zoom-in-95 duration-500">

      {/* Background Ambience */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_#111_0%,_#000_100%)] z-0 pointer-events-none" />

      {/* Main Content Container */}
      <div className="relative z-10 w-full max-w-7xl flex flex-col items-center h-full justify-center">

        {/* Header */}
        <div className="mb-12 text-center transform translate-z-[50px]">
          <h2 className="text-6xl font-black italic tracking-tighter text-transparent bg-clip-text bg-gradient-to-b from-white to-gray-500 drop-shadow-[0_10px_10px_rgba(0,0,0,1)]">
            {title || "系统升级"}
          </h2>
          <div className="flex items-center justify-center gap-4 mt-4 opacity-60">
            <div className="h-px w-24 bg-gradient-to-r from-transparent to-white" />
            <Hexagon size={16} className="text-blue-400 animate-pulse" />
            <div className="h-px w-24 bg-gradient-to-l from-transparent to-white" />
          </div>
        </div>

        {/* --- Card Row --- */}
        <div className="flex justify-center items-center w-full gap-16 px-12">

          {options.map((option, idx) => {
            const config = getRarityConfig(option.rarity);
            const isHovered = hoveredId === option.id;
            const isAnyHovered = hoveredId !== null;

            // Layout Math
            const offsetFromCenter = idx - middleIndex; // -0.5, 0.5 for 2 items
            const baseRotateY = offsetFromCenter * 8; // Reduce rotation to minimize skew overlap
            const baseTranslateZ = Math.abs(offsetFromCenter) * -20; // Reduce depth difference

            // Styles
            let transformStyle = '';
            let wrapperClass = '';

            if (isHovered) {
              // HOVER: Pop forward, flatten
              transformStyle = `perspective(1000px) rotateY(0deg) translateZ(50px) scale(1.1)`;
              wrapperClass = 'w-[320px] opacity-100 brightness-110 z-[100]';
            } else if (isAnyHovered) {
              // DIM: Slight retreat
              transformStyle = `perspective(1000px) rotateY(${baseRotateY * 0.5}deg) translateZ(-50px) scale(0.95)`;
              wrapperClass = 'w-[300px] opacity-50 grayscale z-0';
            } else {
              // IDLE: Fan
              transformStyle = `perspective(1000px) rotateY(${baseRotateY}deg) translateZ(${baseTranslateZ}px)`;
              wrapperClass = 'w-[280px] opacity-90 z-10';
            }

            return (
              <div
                key={option.id}
                onMouseEnter={() => setHoveredId(option.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => onSelect(option)}
                className={`
                    flex-shrink-0 relative h-[450px] transition-all duration-300 ease-out
                    cursor-pointer [transform-style:preserve-3d] rounded-xl
                    ${wrapperClass}
                `}
                style={{
                  transform: transformStyle,
                  marginInline: isHovered ? '20px' : '0' // Extra spacing when expanding
                }}
              >
                {/* --- Visual Card --- */}
                <div className="absolute inset-0 rounded-xl overflow-hidden border bg-gray-950/90 backdrop-blur-md transition-all duration-300 flex flex-col"
                  style={{
                    borderColor: isHovered ? config.hex : 'rgba(255,255,255,0.1)',
                    boxShadow: isHovered ? `0 0 50px ${config.hex}55` : '0 10px 30px rgba(0,0,0,0.8)'
                  }}
                >
                  {/* Inner Gradient */}
                  <div
                    className="absolute inset-0 transition-opacity duration-500"
                    style={{
                      background: `radial-gradient(circle at center, rgba(${config.color}, ${isHovered ? 0.3 : 0.05}) 0%, transparent 80%)`
                    }}
                  />

                  {/* Scanline */}
                  <div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_50%,rgba(0,0,0,0.4)_50%)] bg-[length:100%_4px] opacity-20 pointer-events-none" />

                  {/* Content */}
                  <div className="relative h-full flex flex-col p-6 z-10 items-center text-center">

                    {/* Label */}
                    <div className="w-full flex justify-between items-center mb-6">
                      <span className="text-[10px] font-bold tracking-[0.3em] uppercase px-2 py-1 rounded border border-white/10 bg-white/5"
                        style={{ color: config.hex }}>
                        {config.label}
                      </span>
                      {option.description.includes('【专属】') && <Hexagon size={14} className="text-amber-400 animate-spin-slow" />}
                    </div>

                    {/* Icon */}
                    <div className={`
                            mb-6 p-5 rounded-full border border-white/10 bg-white/5 
                            transition-transform duration-500 
                            ${isHovered ? 'scale-110 rotate-12' : 'scale-100'}
                        `}
                      style={{ color: config.hex, boxShadow: `0 0 30px rgba(${config.color}, 0.2)` }}
                    >
                      {getIcon(option.icon, 52)}
                    </div>

                    {/* Title */}
                    <h3 className="text-2xl font-bold text-white mb-2 font-serif tracking-wide">
                      {option.name}
                    </h3>

                    {/* Divider */}
                    <div className="w-8 h-0.5 my-4 bg-white/10 rounded-full" />

                    {/* Description */}
                    <p className={`text-sm text-gray-300 leading-relaxed font-light transition-opacity duration-300 ${isHovered ? 'opacity-100' : 'opacity-60'}`}>
                      {option.description.replace('【专属】', '')}
                    </p>

                    {/* Button Visual */}
                    <div className={`mt-auto w-full py-4 rounded-sm border text-xs font-bold tracking-widest uppercase transition-all duration-300 flex items-center justify-center gap-2
                             ${isHovered ? 'bg-white text-black border-white' : 'border-white/10 text-white/30 bg-white/5'}`}
                    >
                      {isHovered ? "确认选择" : "查看详情"} <ChevronRight size={12} />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <p className="absolute bottom-8 text-white/20 text-xs tracking-[0.5em] font-mono animate-pulse">
          请选择你的进化方向
        </p>
      </div>
    </div>
  );
};

export default UpgradeModal;