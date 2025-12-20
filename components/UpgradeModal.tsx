import React, { useState } from 'react';
import { Upgrade } from '../types';
import { Sword, Wind, Zap, Crosshair, Shield, Copy, Skull, Target, ChevronRight } from 'lucide-react';

interface UpgradeModalProps {
  options: Upgrade[];
  onSelect: (upgrade: Upgrade) => void;
  title?: string;
}

const UpgradeModal: React.FC<UpgradeModalProps> = ({ options, onSelect, title }) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const getIcon = (icon: string, size: number) => {
    switch (icon) {
      case 'sword': return <Sword size={size} />;
      case 'wind': return <Wind size={size} />;
      case 'zap': return <Zap size={size} />;
      case 'crosshair': return <Crosshair size={size} />;
      case 'shield': return <Shield size={size} />;
      case 'copy': return <Copy size={size} />;
      case 'skull': return <Skull size={size} />;
      case 'target': return <Target size={size} />;
      default: return <Zap size={size} />;
    }
  };

  const getRarityStyles = (rarity: string) => {
    switch (rarity) {
      case 'LEGENDARY': return {
        border: 'border-orange-500',
        glow: 'shadow-[0_0_30px_rgba(249,115,22,0.6)]',
        bg: 'bg-gradient-to-br from-orange-950/90 to-black',
        text: 'text-orange-400',
        accent: 'bg-orange-500'
      };
      case 'EPIC': return {
        border: 'border-purple-500',
        glow: 'shadow-[0_0_30px_rgba(168,85,247,0.6)]',
        bg: 'bg-gradient-to-br from-purple-950/90 to-black',
        text: 'text-purple-400',
        accent: 'bg-purple-500'
      };
      case 'RARE': return {
        border: 'border-blue-500',
        glow: 'shadow-[0_0_30px_rgba(59,130,246,0.6)]',
        bg: 'bg-gradient-to-br from-blue-950/90 to-black',
        text: 'text-blue-400',
        accent: 'bg-blue-500'
      };
      default: return {
        border: 'border-slate-500',
        glow: 'shadow-[0_0_20px_rgba(100,116,139,0.4)]',
        bg: 'bg-gradient-to-br from-slate-900/90 to-black',
        text: 'text-slate-400',
        accent: 'bg-slate-500'
      };
    }
  };

  const getRarityLabel = (rarity: string) => {
    switch (rarity) {
      case 'LEGENDARY': return '传说';
      case 'EPIC': return '史诗';
      case 'RARE': return '稀有';
      default: return '普通';
    }
  };

  return (
    <div className="absolute inset-0 z-[100] flex flex-col items-center justify-center bg-black/90 backdrop-blur-sm animate-in fade-in duration-500">

      {/* Header */}
      <div className="mb-8 text-center relative z-10">
        <h2 className="text-5xl font-black italic tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-gray-100 via-white to-gray-400 drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]">
          {title || "SYSTEM UPGRADE"}
        </h2>
        <div className="h-1 w-32 bg-gradient-to-r from-transparent via-white/50 to-transparent mx-auto mt-2" />
        <p className="text-slate-500 font-mono text-xs tracking-[0.3em] mt-2 uppercase">
          {title === "技能进化" ? "Select Skill Evolution" : "Choose Your Upgrade Module"}
        </p>
      </div>

      {/* Accordion Container */}
      <div className="flex gap-3 w-full max-w-6xl h-[500px] px-8 items-center justify-center">
        {options.map((option, idx) => {
          const isHovered = hoveredId === (option.id + idx);
          const styles = getRarityStyles(option.rarity);
          const isExclusive = option.description.includes('【专属】');
          const description = isExclusive ? option.description.replace('【专属】', '') : option.description;

          return (
            <div
              key={option.id + idx}
              onMouseEnter={() => setHoveredId(option.id + idx)}
              onMouseLeave={() => setHoveredId(null)}
              onClick={() => onSelect(option)}
              className={`
                relative h-full flex items-center justify-center rounded-lg cursor-pointer overflow-hidden
                transition-all duration-500 ease-in-out
                border border-opacity-50
                ${styles.border} ${styles.bg}
                ${isHovered ? 'flex-[4] border-opacity-100 ' + styles.glow : 'flex-1 hover:border-opacity-80'}
              `}
            >

              {/* === Collapsed View (Vertical Text) === */}
              <div className={`
                absolute inset-0 flex flex-col items-center justify-center transition-all duration-700
                ${isHovered ? 'opacity-0 translate-y-10 scale-90 pointer-events-none' : 'opacity-100 delay-100'}
              `}>
                {/* Vertical Text Container - Fixed Orientation */}
                <div className="writing-vertical-rl flex items-center gap-6 h-full justify-center py-10">
                  <span className={`text-[10px] font-medium tracking-[0.4em] text-white/30 uppercase whitespace-nowrap border-l border-white/10 pl-2`}>
                    {option.rarity}
                  </span>
                  <span className={`text-3xl font-serif font-bold tracking-widest text-white whitespace-nowrap drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]`}>
                    {option.name}
                  </span>
                  <div className="mt-4 opacity-50 rotate-90">
                    {getIcon(option.icon, 20)}
                  </div>
                </div>
              </div>

              {/* === Expanded View (Full Details) === */}
              <div className={`
                absolute inset-0 p-10 flex flex-col transition-all duration-700
                ${isHovered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8 pointer-events-none'}
              `}>

                {/* Background Decoration (Ink Splatter/Cloud vibe) */}
                <div className={`absolute -top-20 -right-20 w-96 h-96 opacity-10 rounded-full blur-3xl ${styles.accent}`} />
                <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none transform rotate-12 scale-150">
                  {getIcon(option.icon, 300)}
                </div>

                {/* Top Badge */}
                <div className="flex items-start justify-between mb-4 relative z-10">
                  <div className={`
                     px-4 py-1.5 rounded-sm text-[10px] font-bold tracking-[0.3em] uppercase border border-white/10
                     bg-white/5 backdrop-blur-md ${styles.text} shadow-sm
                   `}>
                    {getRarityLabel(option.rarity)}
                  </div>
                  {isExclusive && (
                    <div className="flex items-center gap-2 text-amber-500/90 border-b border-amber-500/30 pb-1">
                      <span className="text-xs font-serif font-bold tracking-widest">专属绝技</span>
                    </div>
                  )}
                </div>

                {/* Title */}
                <h3 className="text-5xl font-serif font-bold text-transparent bg-clip-text bg-gradient-to-br from-white via-gray-200 to-gray-500 mb-8 drop-shadow-md">
                  {option.name}
                </h3>

                {/* Divider */}
                <div className="w-full h-px bg-gradient-to-r from-transparent via-white/20 to-transparent mb-8" />

                {/* Description */}
                <div className="flex-1 relative z-10">
                  <p className="text-gray-300 text-lg font-serif leading-loose tracking-wide text-justify opacity-90 mix-blend-screen">
                    {description}
                  </p>
                </div>

                {/* Action Button */}
                <div className="mt-auto pt-8 relative z-10">
                  <div className={`
                    group/btn w-full py-4 rounded-sm border border-white/20 bg-white/5 hover:bg-white/10
                    text-white font-medium tracking-[0.4em] uppercase
                    flex items-center justify-center gap-3
                    transition-all duration-300 hover:tracking-[0.5em] hover:border-white/40
                  `}>
                    <span>选择此项</span>
                    <ChevronRight size={14} className="group-hover/btn:translate-x-1 transition-transform" />
                  </div>
                </div>

              </div>

            </div>
          );
        })}
      </div>

      <style jsx global>{`
        .writing-vertical-rl {
          writing-mode: vertical-rl;
        }
      `}</style>
    </div>
  );
};

export default UpgradeModal;