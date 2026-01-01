import React from 'react';
import { Settings, Play, LogOut } from 'lucide-react';
import { GameMode } from '../../types';
import SettingsPanel from './SettingsPanel';

interface PauseSystemProps {
    isPaused: boolean;
    showSettings: boolean;
    gameMode: GameMode;
    onTogglePause: () => void;
    onToggleSettings: () => void;
    onGameOver: (score: number) => void;

    // Settings Panel Props
    settingsProps: any; // Using any for brevity in refactor to avoid massive prop drilling typing immediately, can refine later
}

const PauseSystem: React.FC<PauseSystemProps> = ({
    isPaused,
    showSettings,
    gameMode,
    onTogglePause,
    onToggleSettings,
    onGameOver,
    settingsProps
}) => {
    return (
        <>
            {/* Settings Toggle Button (Bottom Left) */}
            <div className={`absolute bottom-32 left-6 z-50 pointer-events-auto flex flex-col items-start gap-2 ${isPaused && !showSettings ? 'hidden' : ''}`}>
                <SettingsPanel
                    isVisible={showSettings}
                    onClose={onToggleSettings}
                    {...settingsProps}
                />
                {!showSettings && (
                    <button
                        onClick={onToggleSettings}
                        className="bg-slate-800/80 hover:bg-slate-700 text-slate-200 p-2 rounded-full border border-slate-600 backdrop-blur-sm transition-all shadow-lg"
                    >
                        <Settings size={20} className="text-slate-200" />
                    </button>
                )}
            </div>

            {/* Pause Menu Overlay */}
            {isPaused && !showSettings && (
                <div className="absolute inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm">
                    <div className="flex flex-col gap-4 p-8 bg-slate-900/90 border border-slate-700 rounded-xl shadow-2xl min-w-[300px]">
                        <h2 className="text-3xl text-white font-bold text-center mb-6 tracking-wider">
                            {gameMode === GameMode.TRAINING ? '演武暂停' : '游戏暂停'}
                        </h2>

                        <button
                            onClick={onTogglePause}
                            className="flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold transition-all border border-blue-400/30 hover:scale-105 active:scale-95"
                        >
                            <Play size={20} fill="currentColor" />
                            继续游戏
                        </button>

                        <button
                            onClick={onToggleSettings}
                            className="flex items-center justify-center gap-2 px-6 py-3 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-lg font-bold transition-all border border-slate-600 hover:scale-105 active:scale-95"
                        >
                            <Settings size={20} />
                            系统设置
                        </button>

                        <div className="h-px bg-slate-700 my-2" />

                        <button
                            onClick={() => onGameOver(0)}
                            className="flex items-center justify-center gap-2 px-6 py-3 bg-red-900/80 hover:bg-red-800 text-red-100 rounded-lg font-bold transition-all border border-red-700/50 hover:scale-105 active:scale-95 group"
                        >
                            <LogOut size={20} className="group-hover:-translate-x-1 transition-transform" />
                            {gameMode === GameMode.TRAINING ? '退出演武' : '放弃挑战'}
                        </button>
                    </div>
                </div>
            )}
        </>
    );
};

export default PauseSystem;
