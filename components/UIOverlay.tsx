import React from 'react';
import InkFilters from './InkFilters';
import { InkSplat } from './InkAssets';
import { InkHealthBar } from './InkHealthBar';
import { InkSkillIcon } from './InkSkillIcon';
import { GameState, CharacterClass, GameMode } from '../types';
import { CLASS_STATS } from '../constants';
import { Shield, Skull, Heart, Lock, Zap, Crosshair, Bomb, Snowflake, Flame, Wind, Sword, Moon } from 'lucide-react';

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
    // const hpPct = Math.min(100, (stats.playerHp / stats.playerMaxHp) * 100); // Unused now

    // Determines class prefix for skill IDs based on character class
    const getClassPrefix = (c: CharacterClass) => {
        switch (c) {
            case CharacterClass.SAMURAI: return 's';
            case CharacterClass.GUNNER: return 'g';
            case CharacterClass.MAGE: return 'x';
            default: return 's';
        }
    };
    const classPrefix = getClassPrefix(characterClass);

    const getSkillCooldownRatio = (slotIdx: number) => {
        // slotIdx: 0=Weapon (Manual), 1=S2, 2=S3, 3=S4
        // stats.activeCooldowns keys are 0,1,2,3
        const remaining = stats.activeCooldowns[slotIdx] || 0;
        const skill = classStats.skills[slotIdx]; // Note: skills array is S1, S2, S3, S4
        if (!skill || remaining <= 0) return 0;
        return remaining / skill.cooldown;
    };

    // Helper for Buff Info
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

    // const getIcon = ... (Removed, using InkSkillIcon now)

    return (
        <div className="absolute inset-0 pointer-events-none p-4 flex flex-col justify-between overflow-hidden">
            {/* Global SVG Filters Definition */}
            <InkFilters />

            {/* --- TOP LEFT: Ink Stats Panel --- */}
            <div className="absolute top-6 left-6 pointer-events-auto">
                <div className="relative group p-4">
                    {/* Ink Background (Badge) - Scaled Up */}
                    <div className="absolute -inset-2 bg-black/60 blur-xl rounded-full scale-110 opacity-80" />

                    {/* Content Container */}
                    <div className="relative flex items-center gap-8">
                        {/* Score */}
                        <div className="flex flex-col items-center">
                            <span className="text-xs text-zinc-400 font-serif tracking-widest uppercase opacity-70">天道分</span>
                            <span className="text-3xl font-serif text-white gold-text leading-none mt-1">{stats.score.toString()}</span>
                        </div>
                        {/* Divider */}
                        <div className="w-1 h-12 rounded-full bg-gradient-to-b from-transparent via-[#10b981] to-transparent opacity-50" />
                        {/* Kills */}
                        <div className="flex flex-col items-center">
                            <span className="text-xs text-zinc-400 font-serif tracking-widest uppercase opacity-70">斩杀</span>
                            <span className="text-3xl font-serif text-[#fecaca] leading-none mt-1 drop-shadow-md">{stats.enemiesKilled}</span>
                        </div>
                        {/* Divider */}
                        <div className="w-1 h-12 rounded-full bg-gradient-to-b from-transparent via-[#f97316] to-transparent opacity-50" />
                        {/* ATK */}
                        <div className="flex flex-col items-center">
                            <span className="text-xs text-zinc-400 font-serif tracking-widest uppercase opacity-70">攻击</span>
                            <span className="text-3xl font-serif text-amber-400 leading-none mt-1 drop-shadow-md">{Math.round(stats.currentDamage)}</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* --- TOP CENTER: Event Banner --- */}
            {stats.activeEvent && (
                <div className="absolute top-8 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center animate-in slide-in-from-top-4 fade-in duration-500">
                    <div className="jade-panel px-8 py-2 flex items-center gap-4">
                        <div className="flex flex-col items-center">
                            <h3 className="text-lg font-serif font-bold text-[#1a1a1a] tracking-widest">{stats.activeEvent.name}</h3>
                            <p className="text-xs font-serif text-[#404040]">{stats.activeEvent.description}</p>
                        </div>
                    </div>
                </div>
            )}

            {/* --- BOTTOM LEFT: Player HUD (Left-Aligned, Compact) --- */}
            <div className="absolute bottom-2 left-2 pointer-events-auto flex flex-col gap-4">

                {/* 1. Buffs Row */}
                {activeBuffs && Object.keys(activeBuffs).length > 0 && (
                    <div className="flex gap-2 pl-4">
                        {Object.entries(activeBuffs).map(([buffType, duration]) => {
                            const dur = duration as number;
                            if (dur <= 0) return null;
                            const info = getBuffInfo(buffType);
                            return (
                                <div key={buffType} className="cinnabar-stamp w-8 h-8 text-sm relative group cursor-help transition-transform hover:scale-110">
                                    {info.icon}
                                    <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-black/90 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none border border-red-900/50">
                                        {info.label} {Math.ceil(dur / 1000)}s
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* 2. Main Status Area - "Ink Realm" Layout */}
                <div className="flex items-end -space-x-4 relative translate-y-0">

                    {/* Left: Ink Splat (Level) */}
                    <div className="relative z-50 cursor-help group w-40 h-40 flex items-center justify-center flex-shrink-0 -translate-x-0 translate-y-4">
                        <InkSplat
                            className="absolute inset-0 text-black drop-shadow-2xl opacity-100 scale-100 origin-bottom"
                            xpProgress={(stats.xp / stats.xpToNextLevel) * 100}
                            variant="cloud"
                        />
                        {/* Level Text */}
                        <div className="absolute bottom-4 w-full text-center flex flex-col items-center justify-center z-10 pointer-events-none">
                            <span className="text-xl font-serif font-black italic text-[#fafafa] select-none shadow-black drop-shadow-md"
                                style={{
                                    fontFamily: '"Ma Shan Zheng", "STXingkai", "Xingkai SC", "KaiTi", "楷体", serif',
                                    textShadow: '0 2px 4px rgba(0,0,0,0.8)'
                                }}>
                                {stats.level}
                            </span>
                        </div>
                    </div>

                    {/* Right: Brush Stroke Bars & Skills */}
                    <div className="flex flex-col gap-2 pb-4 pl-0 relative z-40">
                        {/* Name & HP - Removed Name as it's now handled by InkHealthBar */}
                        <div className="pl-1">
                            <InkHealthBar
                                currentHp={stats.playerHp}
                                maxHp={stats.playerMaxHp}
                                className="-skew-x-6 scale-y-90 origin-left"
                                charClass={characterClass}
                            />
                        </div>

                        {/* Ink Skill Icons */}
                        <div className="flex items-center gap-3 pt-1 pl-2">
                            {/* Primary Key (LMB/1) */}
                            <div
                                className="w-12 h-12 rounded bg-[#1a1a1a] shadow-lg border border-stone-800 relative group overflow-hidden cursor-pointer active:scale-95 transition-transform"
                                onClick={() => onSkillClick && onSkillClick(0)}
                            >
                                <InkSkillIcon
                                    skillId={`${classPrefix}1`}
                                    charClass={characterClass}
                                    isActive={true}
                                    cooldownRatio={getSkillCooldownRatio(0)}
                                />
                                <span className="absolute bottom-0 right-1 text-[10px] text-stone-500 font-mono">1</span>
                            </div>

                            {/* S2 */}
                            <div
                                className="w-12 h-12 rounded bg-[#1a1a1a] shadow-lg border border-stone-800 relative group overflow-hidden cursor-pointer active:scale-95 transition-transform"
                                onClick={() => onSkillClick && onSkillClick(1)}
                            >
                                <InkSkillIcon
                                    skillId={`${classPrefix}2`}
                                    charClass={characterClass}
                                    isLocked={stats.level < 3}
                                    cooldownRatio={getSkillCooldownRatio(1)}
                                />
                                <span className="absolute bottom-0 right-1 text-[10px] text-stone-500 font-mono">2</span>
                            </div>

                            {/* S3 */}
                            <div
                                className="w-12 h-12 rounded bg-[#1a1a1a] shadow-lg border border-stone-800 relative group overflow-hidden cursor-pointer active:scale-95 transition-transform"
                                onClick={() => onSkillClick && onSkillClick(2)}
                            >
                                <InkSkillIcon
                                    skillId={`${classPrefix}3`}
                                    charClass={characterClass}
                                    isLocked={stats.level < 5}
                                    cooldownRatio={getSkillCooldownRatio(2)}
                                />
                                <span className="absolute bottom-0 right-1 text-[10px] text-stone-500 font-mono">3</span>
                            </div>

                            {/* S4 (Ult) */}
                            <div
                                className="w-14 h-14 rounded-md bg-[#1a1a1a] shadow-xl border border-amber-900/50 relative group overflow-hidden -mt-1 ring-1 ring-black/50 cursor-pointer active:scale-95 transition-transform"
                                onClick={() => onSkillClick && onSkillClick(3)}
                            >
                                <InkSkillIcon
                                    skillId={`${classPrefix}4`}
                                    charClass={characterClass}
                                    isLocked={stats.level < 7}
                                    cooldownRatio={getSkillCooldownRatio(3)}
                                    isActive={stats.level >= 7}
                                />
                                <span className="absolute bottom-0 right-1 text-[10px] text-amber-700 font-mono">R</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* --- BOSS HP Bar --- */}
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
