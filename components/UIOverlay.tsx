import React from 'react';
import { GameState, CharacterClass, GameMode } from '../types';
import { CLASS_STATS } from '../constants';
import { Shield, Skull, Heart, Lock, Zap, Crosshair, Bomb, Snowflake, Flame, Wind, Sword, Moon, Trophy, Layers, Clock } from 'lucide-react';
// import { XIANXIA_UI_CSS } from './XianxiaUI.css'; // Imported via index.css

interface UIOverlayProps {
    stats: GameState;
    characterClass: CharacterClass;
    playerHp: number;
    playerAmmo?: number;
    playerMaxAmmo?: number;
    isReloading?: boolean;
    onSkillClick?: (slot: number) => void;
    aimingSlot?: number | null;
    activeBuffs?: Record<string, number>;
    timedModeInfo?: {
        gameMode: GameMode;
        currentWave: number;
        totalWaves: number;
        timeRemainingMs: number;
        waveDescription?: string;
    };
    gameMode?: GameMode;
}

const UIOverlay: React.FC<UIOverlayProps> = ({ stats, characterClass, playerAmmo = 14, playerMaxAmmo = 14, isReloading, onSkillClick, aimingSlot, activeBuffs, timedModeInfo, gameMode }) => {
    const classStats = CLASS_STATS[characterClass];
    const hpPct = Math.min(100, (stats.playerHp / stats.playerMaxHp) * 100);

    const getIcon = (iconName: string) => {
        switch (iconName) {
            case 'cyclone': return <Wind size={24} />;
            case 'sword': return <Sword size={24} />;
            case 'heart': return <Heart size={24} />;
            case 'wind': return <Wind size={24} />;
            case 'bomb': return <Bomb size={24} />;
            case 'zap': return <Zap size={24} />;
            case 'crosshair': return <Crosshair size={24} />;
            case 'skull': return <Skull size={24} />;
            case 'snowflake': return <Snowflake size={24} />;
            case 'shield': return <Shield size={24} />;
            case 'flame': return <Flame size={24} />;
            case 'moon': return <Moon size={24} />;
            default: return <Zap size={24} />;
        }
    };

    const getClassIcon = () => {
        switch (characterClass) {
            case CharacterClass.SAMURAI: return <Sword size={32} className="text-[#0f766e]" />;
            case CharacterClass.GUNNER: return <Crosshair size={32} className="text-[#9a3412]" />;
            case CharacterClass.MAGE: return <Flame size={32} className="text-[#7e22ce]" />;
            default: return <Sword />;
        }
    };

    const getBuffInfo = (buff: string) => {
        switch (buff) {
            case 'POISON': return { icon: '☠️', color: '#ef4444', label: '剧毒' };
            case 'MIRE': return { icon: '🐌', color: '#78350f', label: '泥沼' };
            case 'VITALITY': return { icon: '❤️', color: '#10b981', label: '活力' };
            case 'VIOLENCE': return { icon: '⚔️', color: '#f59e0b', label: '暴力' };
            case 'POLYMORPH': return { icon: '🐔', color: '#d946ef', label: '变形' };
            case 'GOLD_RUSH': return { icon: '💰', color: '#facc15', label: '淘金' };
            default: return { icon: '?', color: '#888', label: buff };
        }
    };

    return (
        <div className="absolute inset-0 pointer-events-none p-4 flex flex-col justify-between overflow-hidden">

            {/* --- TOP LEFT: Ink Stats Panel --- */}
            <div className="absolute top-6 left-6 pointer-events-auto">
                <div className="relative group p-4">
                    {/* Ink Background (Badge) - Scaled Up */}
                    <div className="absolute -inset-2 bg-black/60 blur-xl rounded-full scale-110 opacity-80" />

                    {/* Content Container */}
                    <div className="relative flex items-center gap-8">

                        {/* Score */}
                        <div className="flex flex-col items-center">
                            <span className="text-xs text-zinc-400 font-serif tracking-widest uppercase opacity-70">
                                天道分
                            </span>
                            <span className="text-3xl font-serif text-white gold-text leading-none mt-1">
                                {stats.score.toString()}
                            </span>
                        </div>

                        {/* Divider */}
                        <div className="w-1 h-12 rounded-full bg-gradient-to-b from-transparent via-[#10b981] to-transparent opacity-50" />

                        {/* Kills */}
                        <div className="flex flex-col items-center">
                            <span className="text-xs text-zinc-400 font-serif tracking-widest uppercase opacity-70">
                                斩杀
                            </span>
                            <span className="text-3xl font-serif text-[#fecaca] leading-none mt-1 drop-shadow-md">
                                {stats.enemiesKilled}
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* --- TOP CENTER: Event Banner (Keep functional but style lightly) --- */}
            {stats.activeEvent && (
                <div className="absolute top-8 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center animate-in slide-in-from-top-4 fade-in duration-500">
                    <div className="jade-panel px-8 py-2 flex items-center gap-4">
                        {/* <AlertTriangle className="animate-pulse text-[#b91c1c]" size={24} /> */} {/* Removed due to import change */}
                        <div className="flex flex-col items-center">
                            <h3 className="text-lg font-serif font-bold text-[#1a1a1a] tracking-widest">
                                {stats.activeEvent.name}
                            </h3>
                            <p className="text-xs font-serif text-[#404040]">
                                {stats.activeEvent.description}
                            </p>
                        </div>
                        {/* <AlertTriangle className="animate-pulse text-[#b91c1c]" size={24} /> */} {/* Removed due to import change */}
                    </div>
                </div>
            )}

            {/* --- BOTTOM LEFT: Player HUD (Jade & Ink) --- */}
            <div className="absolute bottom-8 left-8 pointer-events-auto flex flex-col gap-6">

                {/* 1. Buffs Row */}
                {activeBuffs && Object.keys(activeBuffs).length > 0 && (
                    <div className="flex gap-2 pl-4">
                        {Object.entries(activeBuffs).map(([buffType, duration]) => {
                            const dur = duration as number;
                            if (dur <= 0) return null;
                            const info = getBuffInfo(buffType);
                            // Tiny Stamps
                            return (
                                <div key={buffType} className="cinnabar-stamp w-10 h-10 text-lg relative group cursor-help transition-transform hover:scale-110">
                                    {info.icon}
                                    {/* Tooltip */}
                                    <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-black/90 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                                        {info.label} {Math.ceil(dur / 1000)}s
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* 2. Main Status Area */}
                <div className="flex items-end gap-4">

                    {/* Avatar (Jade Bi) - Smaller (w-16=64px) */}
                    <div className="relative w-16 h-16 flex-shrink-0 group mt-2">
                        {/* Ink Smoke Behind */}
                        <div className="absolute -inset-4 -z-10 ink-smoke rounded-full blur-md opacity-60 scale-105" />

                        {/* Avatar Circle */}
                        <div className="w-full h-full rounded-full border-[2px] border-[#d6f5f5] bg-gradient-to-br from-[#f0fdf4] to-[#ccfbf1] shadow-[0_0_10px_rgba(16,185,129,0.3)] flex items-center justify-center relative overflow-hidden ring-1 ring-black/20">
                            {/* Inner Glow */}
                            <div className="absolute inset-0 bg-gradient-to-t from-[#0f766e]/20 to-transparent" />
                            {/* Icon Smaller (size=20) */}
                            {getClassIcon()}
                        </div>

                        {/* Level Stamp (Cinnabar) */}
                        <div className="absolute top-0 right-0 cinnabar-stamp w-6 h-6 text-xs font-serif shadow-md transform rotate-12 group-hover:rotate-0 transition-transform z-10">
                            {stats.level}
                        </div>
                    </div>

                    {/* Bars & Skills */}
                    <div className="flex flex-col gap-3 pb-0.5">

                        {/* HP & Info Panel (Jade Tablet) */}
                        <div className="jade-panel px-4 py-2 flex flex-col gap-1.5 min-w-[200px] shadow-lg">
                            {/* Name & HP Text */}
                            <div className="flex justify-between items-baseline">
                                <span className="text-xs font-serif font-bold text-[#0f766e] tracking-widest">
                                    {classStats.description.split('。')[0]}
                                </span>
                                <span className="text-[10px] font-mono font-bold text-[#1f2937] opacity-60">
                                    {Math.ceil(stats.playerHp)} / {stats.playerMaxHp}
                                </span>
                            </div>

                            {/* HP Bar (Scroll Style) */}
                            <div className="relative h-3 w-full bg-[#e5e7eb] rounded-full overflow-hidden shadow-inner border border-[#d1d5db]">
                                <div
                                    className={`h-full transition-all duration-300 ease-out relative ${hpPct < 30 ? 'bg-[#ef4444] animate-pulse' : 'bg-gradient-to-r from-[#10b981] to-[#34d399]'}`}
                                    style={{ width: `${hpPct}%` }}
                                >
                                    <div className="absolute inset-0 bg-white/20" style={{ backgroundImage: 'linear-gradient(45deg,rgba(255,255,255,.2) 25%,transparent 25%,transparent 50%,rgba(255,255,255,.2) 50%,rgba(255,255,255,.2) 75%,transparent 75%,transparent)', backgroundSize: '1rem 1rem' }} />
                                </div>
                            </div>

                            {/* XP Bar (Thin Gold Line) */}
                            <div className="relative h-1 w-full bg-[#d1d5db] mt-0 rounded-full overflow-hidden">
                                <div
                                    className="absolute top-0 left-0 h-full bg-[#d4af37] shadow-[0_0_5px_#fbbf24] transition-all duration-500"
                                    style={{ width: `${Math.min(100, (stats.xp / stats.xpToNextLevel) * 100)}%` }}
                                />
                            </div>
                        </div>

                        {/* Skill Slots (Jade Tablets) - Smaller (w-12=48px) & Explicit Relative */}
                        <div className="flex gap-2.5">
                            {classStats.skills.map((skill, idx) => {
                                const isLocked = stats.level < skill.unlockLevel;
                                const remaining = stats.activeCooldowns[idx] || 0;
                                const onCooldown = remaining > 0;
                                const isActive = !isLocked && !onCooldown;

                                return (
                                    <div
                                        key={skill.id}
                                        onClick={() => isActive && onSkillClick?.(idx)}
                                        className={`
                                            skill-jade-tablet group w-12 h-12 relative
                                            ${isActive ? 'active cursor-pointer' : ''}
                                            ${onCooldown ? 'cooldown cursor-wait' : ''}
                                            ${isLocked ? 'opacity-60 grayscale cursor-not-allowed' : ''}
                                            ${aimingSlot === idx ? 'ring-2 ring-[#fbbf24] shadow-[0_0_10px_#fbbf24] scale-105' : ''}
                                        `}
                                    >
                                        {/* Icon */}
                                        <div className={`transition-transform duration-200 ${isActive ? 'group-hover:scale-110 text-[#0f766e]' : 'text-zinc-500'}`}>
                                            {isLocked ? <Lock size={16} /> : getIcon(skill.icon)}
                                        </div>

                                        {/* Cooldown Overlay (Ink Wash) */}
                                        {onCooldown && (
                                            <div className="absolute inset-0 bg-black/70 flex items-center justify-center z-10 rounded-md">
                                                <span className="font-serif text-white font-bold text-sm drop-shadow-md">
                                                    {Math.ceil(remaining / 1000)}
                                                </span>
                                            </div>
                                        )}

                                        {/* Key Hint (Tiny Stamp) */}
                                        <div className="absolute bottom-0.5 right-0.5 text-[8px] font-bold text-[#0f766e]/80 bg-[#d6f5f5] px-1 rounded-sm border border-[#0f766e]/20 z-20 leading-none">
                                            {idx + 1}
                                        </div>

                                        {/* Tooltip */}
                                        <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 w-40 p-2 bg-[#1a1a1a] border border-[#404040] rounded-sm shadow-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
                                            <div className="text-[#fbbf24] font-serif font-bold text-xs mb-1 border-b border-[#404040] pb-1">{skill.name}</div>
                                            <div className="text-zinc-400 text-[10px] leading-tight">{skill.description}</div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* [REMOVED] Training Data Panel as requested ("delete the bottom numerical values") */}
            </div>

            {/* Boss HP Bar */}
            {stats.bossHp > 0 && (
                <div className="absolute top-24 left-1/2 -translate-x-1/2 w-1/2 z-40 animate-in fade-in duration-500">
                    <div className="flex justify-between items-baseline mb-1 px-2">
                        <span className="text-[#d6f5f5] font-serif font-bold text-2xl drop-shadow-md tracking-widest">{stats.bossName}</span>
                        <span className="text-[#ef4444] font-serif text-base">{stats.bossElement}</span>
                    </div>
                    <div className="h-4 w-full bg-black/50 border border-[#b91c1c]/50 rounded-full relative overflow-hidden backdrop-blur-sm shadow-xl">
                        <div
                            className="h-full bg-gradient-to-r from-[#7f1d1d] to-[#ef4444] shadow-[0_0_15px_#b91c1c]"
                            style={{ width: `${(stats.bossHp / stats.bossMaxHp) * 100}%` }}
                        />
                    </div>
                </div>
            )}
        </div>
    );
};

export default UIOverlay;
