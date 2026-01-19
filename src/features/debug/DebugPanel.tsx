
import React from 'react';
import { Settings, Shield, Zap, Sword, Crown, Bug, Skull, RotateCcw, Plus, Trash2, Origami } from 'lucide-react';
import { BossType, CharacterClass } from '../../../types';

interface DebugPanelProps {
    // Cheats
    infiniteHp: boolean;
    setInfiniteHp: (val: boolean) => void;
    noCooldown: boolean;
    setNoCooldown: (val: boolean) => void;
    // [NEW] Spawn Control
    disableSpawning: boolean;
    setDisableSpawning: (val: boolean) => void;

    // Actions
    onLevelUp: () => void;
    onKillAll: () => void;
    onHealFull: () => void;
    onSpawnBoss: (type: BossType) => void;
    onSpawnDummy: () => void;

    // Stats
    fps: number;
    entityCount: number;
    // [NEW] Character Switching
    characterClass?: CharacterClass;
    onSwitchClass?: (cls: CharacterClass) => void;
    // [NEW] Boar Spawner
    // [NEW] Boar Spawner
    onSpawnBoar?: () => void;
    // [NEW] Level Control
    onResetLevel?: () => void;
}

const DebugPanel: React.FC<DebugPanelProps> = ({
    infiniteHp,
    setInfiniteHp,
    noCooldown,
    setNoCooldown,
    onLevelUp,
    onKillAll,
    onHealFull,
    onSpawnBoss,
    onSpawnDummy,
    entityCount,
    fps,
    characterClass,
    onSwitchClass,
    onSpawnBoar,
    disableSpawning,
    setDisableSpawning,
    onResetLevel
}) => {
    return (
        <div
            className="absolute right-4 top-20 w-72 bg-slate-950 border border-slate-600 rounded-lg shadow-xl p-4 text-sm z-50 animate-in slide-in-from-right-10 duration-300 font-medium"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
        >
            <div className="flex items-center justify-between mb-4 border-b border-slate-600 pb-2">
                <div className="flex items-center gap-2">
                    <Bug size={18} className="text-red-500" />
                    <h3 className="font-black text-slate-50 tracking-wider">SANDBOX TOOLS</h3>
                </div>
                <div className="flex gap-2 text-xs text-slate-400 font-mono">
                    <span>{fps} FPS</span>
                    <span>|</span>
                    <span>{entityCount} ENT</span>
                </div>
            </div>

            <div className="space-y-4">
                {/* CHARACTER SWITCHER */}
                {characterClass !== undefined && onSwitchClass && (
                    <div className="space-y-2">
                        <h4 className="font-bold text-slate-300 uppercase tracking-wider text-xs">Character</h4>
                        <select
                            value={characterClass}
                            onChange={(e) => onSwitchClass(e.target.value as CharacterClass)}
                            className="w-full bg-slate-800 border border-slate-500 rounded px-2 py-2 text-slate-50 outline-none focus:border-indigo-500 text-sm font-bold"
                        >
                            <option value={CharacterClass.SAMURAI}>Samurai (太刀)</option>
                            <option value={CharacterClass.GUNNER}>Gunner (火枪)</option>
                            <option value={CharacterClass.MAGE}>Mage (法师)</option>
                        </select>
                    </div>
                )}

                {/* PLAYER STATE */}
                <div className="space-y-2">
                    <h4 className="font-bold text-slate-300 uppercase tracking-wider text-xs">Player State</h4>

                    <button
                        onClick={() => setInfiniteHp(!infiniteHp)}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded transition-colors border ${infiniteHp ? 'bg-indigo-500/30 border-indigo-400 text-indigo-200' : 'bg-slate-800 border-slate-600 text-slate-300 hover:bg-slate-700'
                            }`}
                    >
                        <span className="flex items-center gap-2 font-bold"><Shield size={16} /> 无敌模式 (God Mode)</span>
                        <div className={`w-2.5 h-2.5 rounded-full ${infiniteHp ? 'bg-indigo-400 shadow-[0_0_8px_rgba(129,140,248,0.8)]' : 'bg-slate-600'}`} />
                    </button>

                    <button
                        onClick={() => setNoCooldown(!noCooldown)}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded transition-colors border ${noCooldown ? 'bg-indigo-500/30 border-indigo-400 text-indigo-200' : 'bg-slate-800 border-slate-600 text-slate-300 hover:bg-slate-700'
                            }`}
                    >
                        <span className="flex items-center gap-2 font-bold"><Zap size={16} /> 无冷却 (No CD)</span>
                        <div className={`w-2.5 h-2.5 rounded-full ${noCooldown ? 'bg-indigo-400 shadow-[0_0_8px_rgba(129,140,248,0.8)]' : 'bg-slate-600'}`} />
                    </button>

                    <button
                        onClick={() => setDisableSpawning(!disableSpawning)}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded transition-colors border ${disableSpawning ? 'bg-red-500/30 border-red-400 text-red-200' : 'bg-slate-800 border-slate-600 text-slate-300 hover:bg-slate-700'
                            }`}
                    >
                        <span className="flex items-center gap-2 font-bold"><Skull size={16} /> 禁止刷怪 (No Spawns)</span>
                        <div className={`w-2.5 h-2.5 rounded-full ${disableSpawning ? 'bg-red-400 shadow-[0_0_8px_rgba(248,113,113,0.8)]' : 'bg-slate-600'}`} />
                    </button>
                </div>

                {/* ACTIONS */}
                <div className="space-y-2">
                    <h4 className="font-bold text-slate-300 uppercase tracking-wider text-xs">Actions</h4>
                    <div className="grid grid-cols-2 gap-2">
                        <button onClick={onLevelUp} className="bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded p-2.5 flex flex-col items-center gap-1 transition-colors group">
                            <Crown size={18} className="text-yellow-500 group-hover:scale-110 transition-transform" />
                            <span className="text-slate-200 font-bold">升级 (+Level)</span>
                        </button>
                        <button onClick={onHealFull} className="bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded p-2.5 flex flex-col items-center gap-1 transition-colors group">
                            <Plus size={18} className="text-green-500 group-hover:scale-110 transition-transform" />
                            <span className="text-slate-200 font-bold">回满血 (Heal)</span>
                        </button>
                    </div>

                    {/* [NEW] Reset Level Button */}
                    {onResetLevel && (
                        <button onClick={onResetLevel} className="w-full bg-slate-800 hover:bg-red-900/40 border border-slate-600 hover:border-red-500/60 rounded p-2.5 flex flex-col items-center gap-1 transition-colors group text-slate-200 hover:text-red-100">
                            <RotateCcw size={18} className="text-red-400 group-hover:-rotate-180 transition-transform duration-500" />
                            <span className="font-bold">重置等级 (Reset Lvl)</span>
                        </button>
                    )}

                    <button onClick={onKillAll} className="w-full bg-slate-800 hover:bg-red-900/40 border border-slate-600 hover:border-red-500/60 rounded p-2.5 flex flex-col items-center gap-1 transition-colors group text-slate-200 hover:text-red-100">
                        <Trash2 size={18} className="text-slate-400 group-hover:text-red-400 transition-colors" />
                        <span className="font-bold">清除敌人 (Kill All)</span>
                    </button>
                </div>

                {/* SPAWNER */}
                <div className="space-y-2">
                    <h4 className="font-bold text-slate-300 uppercase tracking-wider text-xs">Spawner</h4>

                    <button onClick={() => onSpawnBoss(BossType.SHOGUN)} className="w-full text-left px-3 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded flex items-center gap-3 group transition-colors">
                        <Skull size={16} className="text-red-500 group-hover:animate-pulse" />
                        <span className="text-slate-200 font-medium">召唤: 腐败将军</span>
                    </button>

                    <button onClick={() => onSpawnBoss(BossType.DEVIL_BOY)} className="w-full text-left px-3 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded flex items-center gap-3 group transition-colors">
                        <Skull size={16} className="text-purple-500 group-hover:animate-pulse" />
                        <span className="text-slate-200 font-medium">召唤: 鬼童子</span>
                    </button>

                    {onSpawnBoar && (
                        <button onClick={onSpawnBoar} className="w-full text-left px-3 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded flex items-center gap-3 group transition-colors">
                            <Origami size={16} className="text-orange-500 group-hover:animate-bounce" />
                            <span className="text-slate-200 font-medium">召唤: 暴怒野猪</span>
                        </button>
                    )}
                </div>

                {/* Target Dummy Section */}
                <div className="space-y-2">
                    <h4 className="font-bold text-slate-300 uppercase tracking-wider text-xs">Training Target</h4>
                    <button
                        onClick={onSpawnDummy}
                        className="w-full flex items-center gap-2 bg-indigo-900/50 hover:bg-indigo-800/70 p-2.5 rounded text-sm text-indigo-100 border border-indigo-500/50 transition-all group shadow-sm"
                    >
                        <Sword size={16} className="text-indigo-400 group-hover:scale-110 transition-transform" />
                        <span className="font-bold">投放演武人偶 (Spawn Dummy)</span>
                    </button>
                </div>

                <div className="text-xs text-slate-500 text-center pt-2 font-mono">
                    Training Mode v1.3
                </div>
            </div>
        </div>
    );
};

export default React.memo(DebugPanel);
