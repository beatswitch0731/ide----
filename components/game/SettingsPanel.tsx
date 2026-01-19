/**
 * 游戏设置面板组件
 * 从 GameCanvas.tsx 提取的独立UI组件
 */

import React, { useRef } from 'react';
import { Settings, X, Volume2, VolumeX, Music, Zap, Disc, SkipForward, SkipBack, ChevronsUp, Plus, Shuffle, Trash2 } from 'lucide-react';
import { BgmTrack } from '../../services/AudioManager';
import { BossType } from '../../types';

interface SettingsPanelProps {
    // 可见性控制
    isVisible: boolean;
    onClose: () => void;

    // 音频控制
    isMuted: boolean;
    onToggleMute: () => void;
    bgmVolume: number;
    onSetBgmVolume: (v: number) => void;
    sfxVolume: number;
    onSetSfxVolume: (v: number) => void;

    // BGM 源控制
    bgmSource: 'INTERNAL' | 'EXTERNAL';
    onSetBgmSource: (source: 'INTERNAL' | 'EXTERNAL') => void;
    // 内置 BGM 风格切换
    internalBgmStyle?: 'SPIRIT' | 'SUNFLOWER' | 'TIANYA' | 'COMFORTABLE';
    onSetInternalBgmStyle?: (style: 'SPIRIT' | 'SUNFLOWER' | 'TIANYA' | 'COMFORTABLE') => void;
    currentTrackName: string;
    onNextTrack: () => void;
    onPrevTrack: () => void;

    // NEW: Enhanced BGM controls
    trackList?: BgmTrack[];
    onPlayTrack?: (index: number) => void;
    onAddTrack?: (file: File) => void;
    onRemoveTrack?: (trackId: string) => void;
    shuffleMode?: boolean;
    onSetShuffleMode?: (enabled: boolean) => void;
    currentTrackIndex?: number;

    // 调试升级控制
    currentLevel: number;
    pendingLevelUps: number;
    onSetPendingLevelUps: React.Dispatch<React.SetStateAction<number>>;
    onDebugSpawnBoss: (type: BossType) => void; // Updated to accept BossType

    // [NEW] Debug Tools
    infiniteHp?: boolean;
    onToggleInfiniteHp?: (enabled: boolean) => void;
    onAddScore?: (amount: number) => void;

    // [NEW] Flying Mode
    flyingMode?: boolean;
    onToggleFlyingMode?: (enabled: boolean) => void;

    // [NEW] Training Mode
    gameMode?: string; // Using string to avoid cyclic dependency if GameMode enum not imported
    onResetLevel?: () => void;
}

const SettingsPanel: React.FC<SettingsPanelProps> = ({
    isVisible,
    onClose,
    isMuted,
    onToggleMute,
    bgmVolume,
    onSetBgmVolume,
    sfxVolume,
    onSetSfxVolume,
    bgmSource,
    onSetBgmSource,
    internalBgmStyle = 'SPIRIT',
    onSetInternalBgmStyle,
    currentTrackName,
    onNextTrack,
    onPrevTrack,
    trackList = [],
    onPlayTrack,
    onAddTrack,
    onRemoveTrack,
    shuffleMode = false,
    onSetShuffleMode,
    currentTrackIndex = 0,
    currentLevel,
    pendingLevelUps,
    onSetPendingLevelUps,
    onDebugSpawnBoss, // New Prop
    infiniteHp,
    onToggleInfiniteHp,
    onAddScore,
    flyingMode,
    onToggleFlyingMode,
    gameMode,
    onResetLevel
}) => {
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file && onAddTrack) {
            onAddTrack(file);
        }
        // Reset input
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    if (!isVisible) return null;

    return (
        <>
            {/* Full Screen Dimmer for Settings */}
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[-1]" onClick={onClose}></div>

            <div className="bg-slate-900/95 border border-slate-600 p-4 rounded-lg shadow-xl w-80 animate-in slide-in-from-bottom-2 fade-in relative z-10">
                {/* Header */}
                <div className="flex justify-between items-center mb-3 pb-2 border-b border-slate-700">
                    <span className="text-xs font-bold text-slate-300 uppercase tracking-widest flex items-center gap-1">
                        <Settings size={12} /> 系统设置
                    </span>
                    <button onClick={onClose} className="text-slate-400 hover:text-white">
                        <X size={14} />
                    </button>
                </div>

                {/* BGM Source Section */}
                <div className="mb-4">
                    <div className="flex justify-between text-[10px] text-gray-400 mb-2">
                        <span className="flex items-center gap-1"><Disc size={10} /> 背景音乐源</span>
                    </div>
                    <div className="flex gap-2 mb-2">
                        <button
                            onClick={() => onSetBgmSource('INTERNAL')}
                            className={`flex-1 text-[10px] py-1.5 rounded transition-all ${bgmSource === 'INTERNAL' ? 'bg-yellow-500 text-black font-bold shadow-sm' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}
                        >
                            内置 (R&B)
                        </button>
                        <button
                            onClick={() => onSetBgmSource('EXTERNAL')}
                            className={`flex-1 text-[10px] py-1.5 rounded transition-all ${bgmSource === 'EXTERNAL' ? 'bg-yellow-500 text-black font-bold shadow-sm' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}
                        >
                            本地 (MP3)
                        </button>
                    </div>

                    {/* 内置 BGM 风格切换器 */}
                    {bgmSource === 'INTERNAL' && (
                        <div className="bg-slate-800/50 rounded p-2 mb-2 border border-slate-700 animate-in fade-in zoom-in duration-300">
                            <div className="text-[10px] text-slate-400 uppercase tracking-wider font-bold mb-1 flex justify-between">
                                <span>内置风格</span>
                                <span className="text-yellow-500/80 text-[9px]">
                                    {internalBgmStyle === 'SPIRIT' ? 'SWORD' : internalBgmStyle === 'SUNFLOWER' ? 'POP' : internalBgmStyle === 'TIANYA' ? 'RPG' : 'CHILL'}
                                </span>
                            </div>
                            <div className="flex gap-1 flex-wrap">
                                <button
                                    onClick={() => onSetInternalBgmStyle?.('SPIRIT')}
                                    className={`flex-1 text-[9px] py-1.5 rounded transition-all ${internalBgmStyle === 'SPIRIT' ? 'bg-yellow-500 text-black font-bold shadow-md ring-1 ring-yellow-400' : 'bg-slate-900/80 text-slate-500 hover:text-slate-300'}`}
                                >
                                    剑魂
                                </button>
                                <button
                                    onClick={() => onSetInternalBgmStyle?.('SUNFLOWER')}
                                    className={`flex-1 text-[9px] py-1.5 rounded transition-all ${internalBgmStyle === 'SUNFLOWER' ? 'bg-yellow-500 text-black font-bold shadow-md ring-1 ring-yellow-400' : 'bg-slate-900/80 text-slate-500 hover:text-slate-300'}`}
                                >
                                    向日葵
                                </button>
                                <button
                                    onClick={() => onSetInternalBgmStyle?.('TIANYA')}
                                    className={`flex-1 text-[9px] py-1.5 rounded transition-all ${internalBgmStyle === 'TIANYA' ? 'bg-yellow-500 text-black font-bold shadow-md ring-1 ring-yellow-400' : 'bg-slate-900/80 text-slate-500 hover:text-slate-300'}`}
                                >
                                    天涯
                                </button>
                                <button
                                    onClick={() => onSetInternalBgmStyle?.('COMFORTABLE')}
                                    className={`flex-1 text-[9px] py-1.5 rounded transition-all ${internalBgmStyle === 'COMFORTABLE' ? 'bg-yellow-500 text-black font-bold shadow-md ring-1 ring-yellow-400' : 'bg-slate-900/80 text-slate-500 hover:text-slate-300'}`}
                                >
                                    舒适
                                </button>
                            </div>
                        </div>
                    )}

                    {bgmSource === 'EXTERNAL' && (
                        <div className="bg-slate-800/50 rounded p-2 border border-slate-700 flex flex-col gap-2">
                            {/* Now Playing */}
                            <div className="text-[10px] text-slate-400 uppercase tracking-wider font-bold flex justify-between items-center">
                                <span>正在播放</span>
                                <span className="text-slate-500">{currentTrackIndex + 1} / {trackList.length}</span>
                            </div>
                            <div className="text-xs text-yellow-400 font-mono truncate border-b border-slate-700 pb-1 mb-1" title={currentTrackName}>
                                🎵 {currentTrackName}
                            </div>

                            {/* Playback Controls */}
                            <div className="flex justify-between items-center px-1">
                                <button onClick={onPrevTrack} className="p-1 text-slate-400 hover:text-white hover:bg-slate-700 rounded transition-colors">
                                    <SkipBack size={14} />
                                </button>
                                <button
                                    onClick={() => onSetShuffleMode?.(!shuffleMode)}
                                    className={`p-1 rounded transition-colors ${shuffleMode ? 'text-yellow-400 bg-yellow-500/20' : 'text-slate-400 hover:text-white hover:bg-slate-700'}`}
                                    title={shuffleMode ? '随机播放: 开' : '随机播放: 关'}
                                >
                                    <Shuffle size={12} />
                                </button>
                                <button onClick={onNextTrack} className="p-1 text-slate-400 hover:text-white hover:bg-slate-700 rounded transition-colors">
                                    <SkipForward size={14} />
                                </button>
                            </div>

                            {/* Track List */}
                            <div className="mt-2 border-t border-slate-700 pt-2">
                                <div className="text-[10px] text-slate-400 uppercase tracking-wider font-bold mb-1 flex justify-between">
                                    <span>🎶 歌曲列表</span>
                                    <span className="text-slate-500">{trackList.length} 首</span>
                                </div>
                                <div className="max-h-24 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-600 scrollbar-track-slate-800">
                                    {trackList.map((track, index) => (
                                        <div
                                            key={track.id}
                                            className={`flex items-center gap-1 py-1 px-1 rounded cursor-pointer group transition-all ${index === currentTrackIndex
                                                ? 'bg-yellow-500/20 text-yellow-400'
                                                : 'hover:bg-slate-700/50 text-slate-300'
                                                }`}
                                            onClick={() => onPlayTrack?.(index)}
                                        >
                                            <span className="text-[10px] w-4 text-center text-slate-500">
                                                {index === currentTrackIndex ? '▶' : (index + 1)}
                                            </span>
                                            <span className="flex-1 text-[10px] truncate" title={track.name}>
                                                {track.name}
                                            </span>
                                            <span className="text-[9px] text-slate-500 mr-1">{track.sizeFormatted}</span>
                                            {track.isUserTrack && (
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); onRemoveTrack?.(track.id); }}
                                                    className="opacity-0 group-hover:opacity-100 p-0.5 text-red-400 hover:text-red-300 transition-opacity"
                                                    title="删除"
                                                >
                                                    <Trash2 size={10} />
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                    {trackList.length === 0 && (
                                        <div className="text-[10px] text-slate-500 text-center py-2">暂无歌曲</div>
                                    )}
                                </div>
                            </div>

                            {/* Add Music Button */}
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="audio/*"
                                onChange={handleFileSelect}
                                className="hidden"
                            />
                            <button
                                onClick={() => fileInputRef.current?.click()}
                                className="mt-1 flex items-center justify-center gap-1 w-full bg-slate-700/50 hover:bg-slate-700 text-slate-300 text-[10px] py-1.5 rounded transition-colors border border-dashed border-slate-600"
                            >
                                <Plus size={12} /> 添加本地音乐
                            </button>
                        </div>
                    )}
                </div>

                {/* Mute Toggle */}
                <div className="flex justify-between items-center mb-4">
                    <span className="text-xs text-slate-400">静音</span>
                    <button onClick={onToggleMute} className="text-slate-200 hover:text-yellow-400">
                        {isMuted ? <VolumeX size={16} className="text-red-400" /> : <Volume2 size={16} />}
                    </button>
                </div>

                {/* BGM Volume */}
                <div className="mb-3">
                    <div className="flex justify-between text-[10px] text-gray-400 mb-1">
                        <span className="flex items-center gap-1"><Music size={10} /> BGM 音量</span>
                        <span>{Math.round(bgmVolume * 100)}%</span>
                    </div>
                    <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.05"
                        value={bgmVolume}
                        onChange={(e) => onSetBgmVolume(parseFloat(e.target.value))}
                        className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-yellow-400"
                    />
                </div>

                {/* SFX Volume */}
                <div className="mb-1">
                    <div className="flex justify-between text-[10px] text-gray-400 mb-1">
                        <span className="flex items-center gap-1"><Zap size={10} /> SFX 音量</span>
                        <span>{Math.round(sfxVolume * 100)}%</span>
                    </div>
                    <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.05"
                        value={sfxVolume}
                        onChange={(e) => onSetSfxVolume(parseFloat(e.target.value))}
                        className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-400"
                    />
                </div>

                {/* Debug Level Control Panel */}
                <div className="mt-4 pt-3 border-t border-slate-700">
                    <div className="flex justify-between items-end mb-2">
                        <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider flex items-center gap-1">
                            <ChevronsUp size={10} /> 测试升级
                        </span>
                        {pendingLevelUps > 0 && (
                            <span className="text-xs text-yellow-400 font-bold animate-pulse">
                                +{pendingLevelUps} 待处理
                            </span>
                        )}
                    </div>

                    {/* Target Level Input */}
                    <div className="flex items-center gap-2 mb-2 bg-slate-800 p-1.5 rounded border border-slate-700">
                        <span className="text-[10px] text-slate-400">目标等级</span>
                        <input
                            type="number"
                            min={currentLevel}
                            max={100}
                            className="flex-1 bg-transparent text-right text-sm font-mono font-bold text-white focus:outline-none"
                            value={currentLevel + pendingLevelUps}
                            onChange={(e) => {
                                const val = parseInt(e.target.value);
                                if (!isNaN(val)) {
                                    const diff = Math.max(0, val - currentLevel);
                                    onSetPendingLevelUps(diff);
                                }
                            }}
                        />
                    </div>

                    {/* Quick Add Buttons */}
                    <div className="grid grid-cols-4 gap-1 mb-2">
                        <button onClick={() => onSetPendingLevelUps(p => p + 1)} className="bg-slate-700 hover:bg-slate-600 text-xs text-slate-200 py-1 rounded transition-colors">+1</button>
                        <button onClick={() => onSetPendingLevelUps(p => p + 5)} className="bg-slate-700 hover:bg-slate-600 text-xs text-slate-200 py-1 rounded transition-colors">+5</button>
                        <button onClick={() => onSetPendingLevelUps(p => p + 10)} className="bg-slate-700 hover:bg-slate-600 text-xs text-slate-200 py-1 rounded transition-colors">+10</button>
                        <button onClick={() => onSetPendingLevelUps(0)} className="bg-red-900/50 hover:bg-red-900/80 text-xs text-red-200 py-1 rounded transition-colors">重置</button>
                    </div>


                    {/* Debug Boss Selection */}
                    <div className="flex flex-col gap-1">
                        <div className="text-[9px] text-slate-500 uppercase tracking-tight mb-1">选择调试 BOSS</div>
                        <div className="grid grid-cols-2 gap-1">
                            <button
                                onClick={() => onDebugSpawnBoss(BossType.TOXIC_TITAN)}
                                className="bg-green-900/40 hover:bg-green-800/60 text-green-300 border border-green-800/50 text-[9px] py-1.5 rounded transition-all font-bold"
                            >
                                剧毒泰坦
                            </button>
                            <button
                                onClick={() => onDebugSpawnBoss(BossType.SHOGUN)}
                                className="bg-red-900/40 hover:bg-red-800/60 text-red-300 border border-red-800/50 text-[9px] py-1.5 rounded transition-all font-bold"
                            >
                                腐朽将军
                            </button>
                            <button
                                onClick={() => onDebugSpawnBoss(BossType.CONSTRUCT)}
                                className="bg-blue-900/40 hover:bg-blue-800/60 text-blue-300 border border-blue-800/50 text-[9px] py-1.5 rounded transition-all font-bold"
                            >
                                极寒构造体
                            </button>
                            <button
                                onClick={() => onDebugSpawnBoss(BossType.DEVIL_BOY)}
                                className="bg-orange-900/50 hover:bg-orange-800/70 text-orange-300 border border-orange-700/50 text-[9px] py-1.5 rounded transition-all font-bold shadow-lg shadow-orange-900/20"
                            >
                                🔥 恶魔小子
                            </button>
                        </div>
                    </div>

                    {/* Debug Score & God Mode */}
                    <div className="mt-2 pt-2 border-t border-slate-700 flex flex-col gap-2">
                        <div className="flex justify-between items-center">
                            <span className="text-[9px] text-slate-500 uppercase tracking-tight">调试工具</span>
                            <button
                                onClick={() => onToggleInfiniteHp?.(!infiniteHp)}
                                className={`text-[9px] px-2 py-0.5 rounded border ${infiniteHp ? 'bg-yellow-500 text-black border-yellow-400 font-bold' : 'bg-slate-800 text-slate-400 border-slate-700'}`}
                            >
                                无敌: {infiniteHp ? 'ON' : 'OFF'}
                            </button>
                            <button
                                onClick={() => onToggleFlyingMode?.(!flyingMode)}
                                className={`text-[9px] px-2 py-0.5 rounded border ${flyingMode ? 'bg-cyan-500 text-black border-cyan-400 font-bold' : 'bg-slate-800 text-slate-400 border-slate-700'}`}
                            >
                                飞行: {flyingMode ? 'ON' : 'OFF'}
                            </button>
                        </div>
                        <div className="grid grid-cols-3 gap-1">
                            <button onClick={() => onAddScore?.(100)} className="bg-slate-700 hover:bg-slate-600 text-[9px] text-slate-200 py-1 rounded">+100分</button>
                            <button onClick={() => onAddScore?.(500)} className="bg-slate-700 hover:bg-slate-600 text-[9px] text-slate-200 py-1 rounded">+500分</button>
                            <button onClick={() => onAddScore?.(1000)} className="bg-slate-700 hover:bg-slate-600 text-[9px] text-slate-200 py-1 rounded">+1000分</button>
                        </div>

                        {/* [NEW] Training Mode Only Controls */}
                        {gameMode === 'TRAINING' && (
                            <div className="mt-2 pt-2 border-t border-slate-700">
                                <span className="text-[9px] text-slate-500 uppercase tracking-tight flex items-center gap-1 mb-1">
                                    <Zap size={10} /> 训练模式专属
                                </span>
                                <button
                                    onClick={onResetLevel}
                                    className="w-full bg-red-900/40 hover:bg-red-800/60 text-red-300 border border-red-800/50 text-[10px] py-1.5 rounded transition-all font-bold flex items-center justify-center gap-1"
                                >
                                    <Trash2 size={12} /> 重置等级 (Level 1)
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
};

export default SettingsPanel;
