
import React from 'react';
import { GameState, CharacterClass, GameEventType, GameMode } from '../types';
import { CLASS_STATS } from '../constants';
import { Shield, Skull, Heart, Lock, Zap, Crosshair, Bomb, Snowflake, Flame, Wind, Sword, Moon, Trophy, Flag, AlertTriangle, Clock, Layers } from 'lucide-react';

interface UIOverlayProps {
    stats: GameState;
    characterClass: CharacterClass;
    playerHp: number;
    playerAmmo?: number;
    playerMaxAmmo?: number;
    isReloading?: boolean;
    onSkillClick?: (slot: number) => void;
    aimingSlot?: number | null;
    activeBuffs?: Record<string, number>; // [NEW] Active buff timers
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

    // Calculate percentages for SVG ring
    const xpPct = Math.min(100, (stats.xp / stats.xpToNextLevel) * 100);
    const hpPct = Math.min(100, (stats.playerHp / stats.playerMaxHp) * 100);

    // Circle constants
    const circleRadius = 24;
    const circumference = 2 * Math.PI * circleRadius;
    const xpOffset = circumference - (xpPct / 100) * circumference;

    const getIcon = (iconName: string) => {
        switch (iconName) {
            case 'cyclone': return <Wind />;
            case 'sword': return <Sword />;
            case 'heart': return <Heart />;
            case 'wind': return <Wind />;
            case 'bomb': return <Bomb />;
            case 'zap': return <Zap />;
            case 'crosshair': return <Crosshair />;
            case 'skull': return <Skull />;
            case 'snowflake': return <Snowflake />;
            case 'shield': return <Shield />;
            case 'flame': return <Flame />;
            case 'moon': return <Moon />;
            default: return <Zap />;
        }
    };

    const getClassIcon = () => {
        switch (characterClass) {
            case CharacterClass.SAMURAI: return <Sword size={22} className="text-sky-400" />;
            case CharacterClass.GUNNER: return <Crosshair size={22} className="text-orange-400" />;
            case CharacterClass.MAGE: return <Flame size={22} className="text-purple-400" />;
            default: return <Sword />;
        }
    };

    // [NEW] Buff display helper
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
        <div className="absolute inset-0 pointer-events-none p-4 flex flex-col justify-between">

            {/* --- EVENT BANNER --- */}
            {stats.activeEvent && (
                <div className="absolute top-8 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center animate-in slide-in-from-top-4 fade-in duration-500">
                    <div
                        className="px-6 py-2 rounded-b-xl border-t-0 border-x-2 border-b-2 shadow-[0_0_20px_rgba(0,0,0,0.5)] backdrop-blur-md flex items-center gap-3"
                        style={{
                            backgroundColor: 'rgba(15, 23, 42, 0.9)',
                            borderColor: stats.activeEvent.color,
                            boxShadow: `0 0 15px ${stats.activeEvent.color}40`
                        }}
                    >
                        <AlertTriangle className="animate-pulse" color={stats.activeEvent.color} size={32} />
                        <div className="flex flex-col items-center">
                            <h3 className="text-xl font-black uppercase tracking-widest text-white leading-none mb-1">
                                {stats.activeEvent.name}
                            </h3>
                            <p className="text-sm font-mono text-white/80 uppercase">
                                {stats.activeEvent.description}
                            </p>
                        </div>
                        <AlertTriangle className="animate-pulse" color={stats.activeEvent.color} size={32} />
                    </div>

                    {/* Duration Bar */}
                    <div className="w-full h-1 mt-1 bg-black/50 rounded-full overflow-hidden">
                        <div
                            className="h-full transition-all duration-100 ease-linear"
                            style={{
                                width: `${(stats.activeEvent.timeLeft / stats.activeEvent.totalDuration) * 100}%`,
                                backgroundColor: stats.activeEvent.color
                            }}
                        />
                    </div>
                </div>
            )}

            {/* BOSS HP BAR */}
            {stats.bossHp > 0 && (
                <div className="absolute top-24 left-1/2 -translate-x-1/2 w-1/2 z-40 animate-in fade-in duration-500">
                    <div className="flex justify-between text-white font-black text-lg mb-1 drop-shadow-md">
                        <span className="tracking-widest">{stats.bossName || 'BOSS'}</span>
                        <span className="text-red-400 font-mono">{stats.bossElement}</span>
                    </div>
                    <div className="h-4 w-full bg-slate-900/80 border border-slate-500 rounded-full relative overflow-hidden backdrop-blur-sm">
                        <div
                            className="h-full bg-gradient-to-r from-red-800 to-red-600 transition-all duration-300 shadow-[0_0_10px_rgba(239,68,68,0.5)]"
                            style={{ width: `${(stats.bossHp / stats.bossMaxHp) * 100}%` }}
                        />
                    </div>
                </div>
            )}

            {/* Unified Top-Left Stats Panel */}
            <div className="absolute top-4 left-4 flex flex-col gap-2 pointer-events-auto">
                <div className="bg-slate-900/80 backdrop-blur-md border border-slate-700 rounded-lg p-3 shadow-xl flex items-center gap-6 text-white min-w-[280px]">

                    {/* Score */}
                    <div className="flex flex-col">
                        <div className="flex items-center gap-1 text-[12px] text-slate-400 uppercase tracking-wider font-bold">
                            <Trophy size={14} className="text-yellow-500" /> 分数
                        </div>
                        <div className="text-2xl font-mono font-bold text-white leading-none">
                            {stats.score.toString().padStart(6, '0')}
                        </div>
                    </div>

                    {/* Divider */}
                    <div className="w-px h-10 bg-slate-700"></div>

                    {/* Kills */}
                    <div className="flex flex-col">
                        <div className="flex items-center gap-1 text-[12px] text-slate-400 uppercase tracking-wider font-bold">
                            <Skull size={14} className="text-red-500" /> 击杀
                        </div>
                        <div className="text-2xl font-mono font-bold text-red-100 leading-none">
                            {stats.enemiesKilled}
                        </div>
                    </div>

                    {/* [NEW] Timed Mode: Wave & Timer */}
                    {timedModeInfo && timedModeInfo.gameMode === GameMode.TIMED && (
                        <>
                            <div className="w-px h-10 bg-slate-700"></div>
                            <div className="flex flex-col">
                                <div className="flex items-center gap-1 text-[12px] text-slate-400 uppercase tracking-wider font-bold">
                                    <Layers size={14} className="text-purple-400" /> 波次
                                </div>
                                <div className="text-2xl font-mono font-bold text-purple-100 leading-none">
                                    {timedModeInfo.currentWave}/{timedModeInfo.totalWaves}
                                </div>
                            </div>
                            <div className="w-px h-10 bg-slate-700"></div>
                            <div className="flex flex-col">
                                <div className="flex items-center gap-1 text-[12px] text-slate-400 uppercase tracking-wider font-bold">
                                    <Clock size={14} className="text-cyan-400" /> 剩余
                                </div>
                                <div className={`text-2xl font-mono font-bold leading-none ${timedModeInfo.timeRemainingMs < 60000 ? 'text-red-400 animate-pulse' : 'text-cyan-100'}`}>
                                    {Math.floor(timedModeInfo.timeRemainingMs / 60000).toString().padStart(2, '0')}:{Math.floor((timedModeInfo.timeRemainingMs % 60000) / 1000).toString().padStart(2, '0')}
                                </div>
                            </div>
                        </>
                    )}

                </div>

                {/* [NEW] Training Mode Stat Visualizer */}
                {gameMode === GameMode.TRAINING && (
                    <div className="bg-slate-900/80 backdrop-blur-md border border-indigo-500/50 rounded-lg p-3 shadow-xl flex flex-col gap-2 text-white min-w-[200px] animate-in slide-in-from-left-4 duration-500">
                        <div className="flex items-center gap-2 border-b border-indigo-500/30 pb-1 mb-1">
                            <Zap size={16} className="text-indigo-400" />
                            <span className="text-xs font-black uppercase tracking-widest text-indigo-300">详细数值 (训练模式)</span>
                        </div>

                        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm font-mono">
                            <span className="text-slate-400">基础攻击:</span>
                            <span className="text-right text-white">{(CLASS_STATS[characterClass].damage).toFixed(0)}</span>

                            <span className="text-slate-400">等级加成:</span>
                            <span className="text-right text-green-400">+{Math.floor(stats.level * 10)}%</span>

                            <span className="text-slate-400">最终伤害:</span>
                            <span className="text-right text-indigo-400 font-bold">{Math.floor(stats.currentDamage)}</span>

                            <span className="text-slate-400">暴击概率:</span>
                            <span className="text-right text-white">15%</span> {/* Mocked or get from character stats if available */}

                            <span className="text-slate-400">移速加成:</span>
                            <span className="text-right text-white">1.0x</span>
                        </div>

                        <div className="mt-2 pt-2 border-t border-indigo-500/30">
                            <div className="flex justify-between items-center text-[10px] text-indigo-400/80 uppercase font-bold">
                                <span>当前坐标</span>
                                <span>X: {Math.floor(stats.enemiesKilled)} Y: {stats.level}</span> {/* Using killed/level as placeholder for pos if not passed */}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* --- PLAYER HUD (Bottom Left) --- */}
            <div className="absolute bottom-4 left-4 flex flex-col gap-2 pointer-events-auto">

                {/* [NEW] Active Buff Icons */}
                {activeBuffs && Object.keys(activeBuffs).length > 0 && (
                    <div className="flex gap-2">
                        {Object.entries(activeBuffs).map(([buffType, duration]) => {
                            const dur = duration as number;
                            if (dur <= 0) return null;
                            const info = getBuffInfo(buffType);
                            const maxDuration = buffType.includes('VITAL') || buffType.includes('VIOLENCE') ? 60000 : 30000;
                            const pct = Math.max(0, Math.min(100, (dur / maxDuration) * 100));
                            return (
                                <div key={buffType} className="flex flex-col items-center group relative">
                                    <div className="w-10 h-10 rounded-lg flex items-center justify-center text-xl relative overflow-hidden"
                                        style={{
                                            background: `linear-gradient(135deg, ${info.color}40, ${info.color}20)`,
                                            border: `2px solid ${info.color}`,
                                            boxShadow: `0 0 8px ${info.color}40`
                                        }}>
                                        {info.icon}
                                        {/* Duration Bar */}
                                        <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/50">
                                            <div className="h-full transition-all duration-200" style={{ width: `${pct}%`, backgroundColor: info.color }} />
                                        </div>
                                    </div>
                                    {/* Tooltip */}
                                    <div className="absolute bottom-12 left-1/2 -translate-x-1/2 bg-slate-900/95 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50 border border-slate-700">
                                        {info.label} ({Math.ceil(dur / 1000)}s)
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                <div className="flex items-end gap-3">
                    {/* Avatar & Circular XP Bar */}
                    <div className="relative w-20 h-20 flex-shrink-0">
                        {/* Level Badge */}
                        <div className="absolute -top-1 -right-1 bg-yellow-500 text-black font-black text-xs w-6 h-6 rounded-full flex items-center justify-center border-2 border-slate-900 z-20 shadow-md">
                            {stats.level}
                        </div>

                        {/* Circular Progress SVG */}
                        <svg className="w-full h-full -rotate-90 drop-shadow-lg" viewBox="0 0 80 80">
                            {/* Background Ring */}
                            <circle
                                cx="40" cy="40" r={circleRadius}
                                fill="rgba(15, 23, 42, 0.6)"
                                stroke="rgba(255, 255, 255, 0.1)"
                                strokeWidth="4"
                            />
                            {/* XP Progress Ring */}
                            <circle
                                cx="40" cy="40" r={circleRadius}
                                fill="transparent"
                                stroke="#facc15"
                                strokeWidth="4"
                                strokeDasharray={circumference}
                                strokeDashoffset={xpOffset}
                                strokeLinecap="round"
                                className="transition-all duration-500 ease-out"
                            />
                        </svg>

                        {/* Class Icon (Centered) */}
                        <div className="absolute inset-0 flex items-center justify-center">
                            <div className="w-11 h-11 rounded-full bg-slate-800/90 flex items-center justify-center backdrop-blur-sm shadow-inner ring-1 ring-white/10">
                                {getClassIcon()}
                            </div>
                        </div>
                    </div>

                    {/* Stats Panel (Glassmorphism) */}
                    <div className="flex flex-col gap-1 mb-2">

                        {/* --- GUNNER AMMO BAR --- */}
                        {characterClass === CharacterClass.GUNNER && (
                            <div className="mb-2 bg-slate-900/80 backdrop-blur-md border border-slate-600 rounded-md p-1.5 shadow-lg flex gap-1 items-center">
                                {isReloading ? (
                                    <div className="text-xs font-bold text-yellow-500 animate-pulse px-2 uppercase tracking-widest">Reloading...</div>
                                ) : (
                                    Array.from({ length: playerMaxAmmo }).map((_, i) => {
                                        const isActive = i < playerAmmo;

                                        // Color logic:
                                        // Last 3 bullets (index 0, 1, 2) => RED
                                        // Next 5 bullets (index 3-7) => ORANGE
                                        // Rest (index 8-13) => YELLOW

                                        let barColor = 'bg-yellow-400';
                                        let glow = '';

                                        if (i < 3) {
                                            barColor = 'bg-red-500';
                                            if (isActive) glow = 'shadow-[0_0_5px_rgba(239,68,68,0.8)]';
                                        } else if (i < 8) {
                                            barColor = 'bg-orange-500';
                                            if (isActive) glow = 'shadow-[0_0_4px_rgba(249,115,22,0.6)]';
                                        }

                                        return (
                                            <div
                                                key={i}
                                                className={`
                                        w-1.5 h-3 rounded-sm transition-all duration-200
                                        ${!isActive ? 'bg-slate-700' : `${barColor} ${glow}`}
                                    `}
                                            />
                                        )
                                    })
                                )}
                            </div>
                        )}

                        {/* --- SWORDSMAN YI QI INDICATOR --- */}
                        {characterClass === CharacterClass.SAMURAI && (stats as any).swordsmanHits !== undefined && (
                            <div className="mb-2 bg-slate-900/80 backdrop-blur-md border border-cyan-800 rounded-md p-1.5 shadow-lg flex flex-col items-center min-w-[100px] animate-in slide-in-from-bottom-2">
                                <div className="flex justify-between w-full items-center mb-1">
                                    <span className="text-[10px] uppercase font-bold text-cyan-400 tracking-wider">一炁</span>
                                    <span className={`text-xs font-mono font-bold ${(stats as any).swordsmanHits >= 5 ? 'text-red-400' : 'text-white'}`}>
                                        {(stats as any).swordsmanHits >= 5 ? '九炁' : `${(stats as any).swordsmanHits}`}
                                    </span>
                                </div>
                                <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                                    <div
                                        className={`h-full transition-all duration-300 ${(stats as any).swordsmanHits >= 5 ? 'bg-red-500 shadow-[0_0_8px_#ef4444]' : 'bg-cyan-400'}`}
                                        style={{ width: `${Math.min(100, ((stats as any).swordsmanHits / 5) * 100)}%` }}
                                    />
                                </div>
                            </div>
                        )}

                        <div className="bg-slate-900/60 backdrop-blur-md border border-white/10 rounded-lg p-2 pr-4 shadow-lg flex flex-col gap-1 min-w-[140px]">

                            {/* HP Row */}
                            <div className="flex items-center gap-2">
                                <Heart size={18} className="text-red-500 fill-red-500" />
                                <div className="flex-1 h-2 bg-slate-700/50 rounded-full overflow-hidden">
                                    <div className="h-full bg-red-500 rounded-full transition-all duration-300" style={{ width: `${hpPct}%` }}></div>
                                </div>
                                <span className="text-sm font-bold text-white font-mono min-w-[60px] text-right">
                                    {Math.ceil(stats.playerHp)}
                                </span>
                            </div>

                            {/* Attack Row */}
                            <div className="flex items-center gap-2">
                                <Sword size={18} className="text-sky-400" />
                                <span className="text-xs text-sky-200 uppercase tracking-wider flex-1">攻击力</span>
                                <span className="text-sm font-bold text-sky-400 font-mono">
                                    {Math.floor(stats.currentDamage)}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Skills (Compact) */}
                    <div className="flex gap-3 ml-4 mb-1">
                        {classStats.skills.map((skill, idx) => {
                            const isLocked = stats.level < skill.unlockLevel;
                            const remaining = stats.activeCooldowns[idx] || 0;
                            const onCooldown = remaining > 0;

                            return (
                                <div key={skill.id} className="relative group">
                                    <div
                                        className={`
                                        w-14 h-14 rounded-lg border-2 flex items-center justify-center shadow-lg transition-all duration-200 pointer-events-auto
                                        ${isLocked ? 'bg-slate-800/80 border-slate-700 grayscale cursor-not-allowed' : 'bg-slate-900/60 border-slate-500 backdrop-blur-md'}
                                        ${!isLocked && !onCooldown ? 'hover:border-yellow-400 hover:scale-105 hover:bg-slate-800 cursor-pointer active:scale-95' : ''}
                                        ${onCooldown ? 'cursor-wait' : ''}
                                        ${aimingSlot === idx ? 'border-yellow-400 ring-2 ring-yellow-400/50 scale-110 animate-pulse shadow-[0_0_15px_rgba(250,204,21,0.5)]' : ''}
                                    `}
                                        onClick={() => {
                                            if (!isLocked && !onCooldown && onSkillClick) {
                                                onSkillClick(idx);
                                            }
                                        }}
                                    >
                                        {isLocked ? <Lock size={20} className="text-slate-600" /> : <div className="text-slate-200 scale-125">{getIcon(skill.icon)}</div>}

                                        {/* Key Hint */}
                                        <div className="absolute -bottom-2 right-1/2 translate-x-1/2 text-[12px] font-bold text-slate-200 bg-black px-2 rounded-full border border-slate-600 shadow-lg">
                                            {idx + 1}
                                        </div>

                                        {/* Cooldown Overlay */}
                                        {onCooldown && (
                                            <div className="absolute inset-0 bg-black/60 rounded-lg flex items-center justify-center text-white text-xs font-bold font-mono">
                                                {(remaining / 1000).toFixed(0)}
                                            </div>
                                        )}
                                    </div>
                                    {/* Tooltip */}
                                    <div className="absolute bottom-16 left-1/2 -translate-x-1/2 w-40 bg-black/90 border border-slate-700 text-white text-xs p-2 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 shadow-xl">
                                        <div className="font-bold text-yellow-400 mb-1">{skill.name}</div>
                                        <div className="text-slate-400 leading-tight">{skill.description}</div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

            </div> {/* Close flex items-end gap-3 */}
        </div>
    );
};

export default UIOverlay;
