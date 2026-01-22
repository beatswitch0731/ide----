
import React, { useState, useCallback, useRef, useEffect } from 'react';
import GameCanvas from './components/GameCanvas';
import MainMenu from './components/MainMenu';
import StoryMode from './components/StoryMode';
// import ModelViewer from './src/features/debug/ModelViewer'; // [DELETED] Replaced by GameCanvas Sandbox
import { useAssetLoader } from './hooks/useAssetLoader';
import { CharacterClass, GameState, WeatherType, MapType, GameMode } from './types';
import { generateMissionBriefing } from './services/geminiService';
import { getBriefingBackground } from './services/briefingAssets';
import { audioManager } from './services/audioSystem';
import { AssetManager } from './services/AssetManager';
import { initCollisionMask } from './src/features/story/StoryMapSystem';
import { loadStoryBackground } from './systems/renderSystem';
import { preloadVideo } from './utils/preload';
import { Loader2, RefreshCcw, LogOut, Pause, Play, Save, Feather, Scroll } from 'lucide-react';

enum AppPhase {
    MENU = 'MENU',
    LOADING = 'LOADING',
    GAME = 'GAME',
    GAME_OVER = 'GAME_OVER',
}

const App: React.FC = () => {
    const [phase, setPhase] = useState<AppPhase>(AppPhase.MENU);
    const [selectedClass, setSelectedClass] = useState<CharacterClass>(CharacterClass.SAMURAI);
    const [gameMode, setGameMode] = useState<GameMode>(GameMode.ROGUE);

    const [currentWeather, setCurrentWeather] = useState<WeatherType>(WeatherType.SUNNY);
    const [lore, setLore] = useState<string>('');
    const [finalScore, setFinalScore] = useState<number>(0);
    const [isPaused, setIsPaused] = useState<boolean>(false);
    const [isMuted, setIsMuted] = useState<boolean>(false);
    const [bgmVolume, setBgmVolume] = useState<number>(0.4);
    const [sfxVolume, setSfxVolume] = useState<number>(0.3); // Default to 30% as requested
    const [bgmSource, setBgmSource] = useState<'INTERNAL' | 'EXTERNAL'>('INTERNAL');
    const [loadingProgress, setLoadingProgress] = useState<number>(0);

    const assets = useAssetLoader();

    const [gameState, setGameState] = useState<GameState>({
        isPlaying: false,
        isPaused: false,
        isGameOver: false,
        score: 0,
        wave: 1,
        enemiesKilled: 0,
        timeElapsed: 0,
        level: 1,
        xp: 0,
        xpToNextLevel: 100,
        weather: WeatherType.SUNNY,
        playerHp: 100,
        playerMaxHp: 100,
        activeCooldowns: {},
        currentMapType: MapType.GRASSLAND,
        bossHp: 0,
        bossMaxHp: 0,
        dashCooldownPct: 100,
        currentDamage: 0
    });

    useEffect(() => {
        // initCollisionMask('/galmaps/map_story_01_mask.png');
        // loadStoryBackground('/galmaps/map_story_01.jpg');

        // [Phase 34] Silent Preload (Root Cure)
        const timer = setTimeout(() => {
            console.log("Start silent preload of gacha resources...");
            preloadVideo("/aaapick/picking.mp4");
            const img = new Image();
            img.src = "/aaapick/static_clean.png";
        }, 1000);
        return () => clearTimeout(timer);
    }, []);

    useEffect(() => {
        audioManager.setMuted(isMuted);
        audioManager.setSfxVolume(sfxVolume);
    }, [isMuted, sfxVolume]);

    const handleStartGame = async (charClass: CharacterClass, mode: GameMode) => {
        audioManager.init();
        audioManager.setSfxVolume(sfxVolume);

        setSelectedClass(charClass);
        setGameMode(mode);
        setPhase(AppPhase.LOADING);
        setIsPaused(false);

        // ROGUE, ENDLESS, and TIMED are all rogue-like modes
        if (mode === GameMode.ROGUE || mode === GameMode.ENDLESS || mode === GameMode.TIMED) {
            // Start loading text and assets in parallel
            const seed = Math.floor(Math.random() * 9999);
            const briefingPromise = generateMissionBriefing(charClass, seed);
            const assetsPromise = AssetManager.loadAll((progress) => {
                setLoadingProgress(progress);
            });

            // Wait for both to complete
            const [briefing] = await Promise.all([briefingPromise, assetsPromise]);
            setLore(briefing);

            // Give minimal time to read briefing, then proceed
            setTimeout(() => setPhase(AppPhase.GAME), 1500);
        } else if (mode === GameMode.TRAINING) {
            // For training, still load assets but skip briefing
            await AssetManager.loadAll((progress) => setLoadingProgress(progress));
            setPhase(AppPhase.GAME);
        } else {
            setLore("正在推演天机...\n连接江湖脉络...\n\n[江 湖 绘 卷 展 开 中]");
            await AssetManager.loadAll((progress) => setLoadingProgress(progress));
            setTimeout(() => setPhase(AppPhase.GAME), 1000);
        }
    };

    const handleGameOver = useCallback((score: number) => {
        setFinalScore(score);
        setPhase(AppPhase.GAME_OVER);
        setIsPaused(false);
    }, []);

    const handleStatsUpdate = useCallback((stats: GameState) => {
        setGameState(stats);
    }, []);

    const handleTogglePause = useCallback(() => {
        setIsPaused(prev => !prev);
    }, []);

    const handleSaveGame = () => {
        alert("游戏已保存! (Mock functionality)");
    };

    const handleReturnToMenu = () => {
        setPhase(AppPhase.MENU);
        setIsPaused(false);
        setGameState({
            isPlaying: false,
            isPaused: false,
            isGameOver: false,
            score: 0, wave: 1, enemiesKilled: 0, timeElapsed: 0, level: 1, xp: 0, xpToNextLevel: 100,
            weather: WeatherType.SUNNY, playerHp: 100, playerMaxHp: 100, activeCooldowns: {},
            currentMapType: MapType.GRASSLAND, bossHp: 0, bossMaxHp: 0, dashCooldownPct: 100, currentDamage: 0
        });
    };

    return (
        <div className="relative w-full h-screen overflow-hidden bg-[#eaddcf] font-serif text-slate-900">
            {phase === AppPhase.MENU && (
                <MainMenu onSelectClass={handleStartGame} />
            )}

            {phase === AppPhase.LOADING && (
                <div className="relative h-full w-full overflow-hidden bg-[#1c1917]">
                    {/* Background Image - HD & Bright */}
                    <div
                        className="absolute inset-0 z-0 bg-cover bg-center transition-all duration-1000 scale-105"
                        style={{
                            backgroundImage: `url(/background/1_upscayl_2x_upscayl-standard-4x.png)`,
                            filter: 'brightness(1.1) contrast(1.1) saturate(1.1)',
                        }}
                    />
                    {/* Vignette Overlay */}
                    <div className="absolute inset-0 z-10 bg-radial-gradient from-transparent via-black/20 to-black/60" />

                    {/* Left Side: Loader & Status */}
                    <div className="absolute bottom-16 left-16 z-20 flex flex-col items-start gap-6">
                        <div className='loader scale-75 origin-left'>
                            <span><span></span><span></span><span></span><span></span></span>
                            <div className='base'><span></span><div className='face'></div></div>
                        </div>
                        <div className="text-white/80 font-serif tracking-[0.5em] text-xl flex items-center gap-4">
                            <span className="h-px w-12 bg-white/50 inline-block"></span>
                            {gameMode === GameMode.STORY ? "江湖载入中" : "天道筹谋中"}
                        </div>
                        {/* Real Loading Progress Bar */}
                        <div className="w-64 flex flex-col gap-2">
                            <div className="h-1.5 w-full bg-white/20 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-gradient-to-r from-amber-500 to-amber-300 transition-all duration-300 ease-out"
                                    style={{ width: `${loadingProgress}%` }}
                                />
                            </div>
                            <div className="text-white/60 font-mono text-sm tracking-wider">
                                资源加载: {loadingProgress}%
                            </div>
                        </div>
                    </div>

                    {/* Right Side: Calligraphy Scroll Briefing */}
                    <div className="absolute top-0 right-16 z-30 h-[95vh] w-[420px] pt-8 drop-shadow-2xl flex flex-col items-center">

                        {/* Scroll Rollers & Body Container - Animate "Unrolling" */}
                        <div className="relative w-full h-full flex flex-col animate-in slide-in-from-top duration-[1500ms] ease-out origin-top">

                            {/* Top Roller */}
                            <div className="h-6 w-[106%] -ml-[3%] bg-gradient-to-r from-[#50301e] via-[#784421] to-[#50301e] rounded-full shadow-lg relative z-20 flex items-center justify-center">
                                <div className="w-[98%] h-[2px] bg-[#9a6b38]/50"></div>
                            </div>

                            {/* Scroll Body (Rice Paper) */}
                            <div
                                className="flex-1 w-full bg-[#f2e6d8] relative overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.5)] flex flex-col"
                                style={{
                                    backgroundImage: "url('https://www.transparenttextures.com/patterns/rice-paper.png')",
                                }}
                            >
                                {/* Decorative Borders */}
                                <div className="absolute top-0 bottom-0 left-2 w-px bg-black/10"></div>
                                <div className="absolute top-0 bottom-0 right-2 w-px bg-black/10"></div>
                                <div className="absolute top-0 bottom-0 left-3 w-px bg-black/5"></div>
                                <div className="absolute top-0 bottom-0 right-3 w-px bg-black/5"></div>

                                {/* Content Content */}
                                <div className="p-12 flex-1 flex flex-col items-center relative z-10">

                                    {/* Header Stamp */}
                                    <div className="w-20 h-20 border-4 border-red-900/80 rotate-3 flex items-center justify-center text-red-900 font-serif font-black text-2xl mb-8 mix-blend-multiply opacity-80">
                                        <div className="border border-red-900 p-2 w-full h-full flex items-center justify-center">
                                            机密
                                        </div>
                                    </div>

                                    {/* Title (Vertical) */}
                                    <h2 className="text-3xl font-black text-slate-900 tracking-widest mb-4">
                                        {gameMode === GameMode.STORY ? "江湖卷宗" : "任务简报"}
                                    </h2>

                                    {/* Divider */}
                                    <div className="w-full h-px bg-slate-900/20 mb-6 scale-x-75"></div>

                                    {/* Lore Text */}
                                    <div className="flex-1 w-full overflow-y-auto pr-2 custom-scrollbar">
                                        <p className="font-serif text-xl text-slate-800 leading-[2.5rem] tracking-widest whitespace-pre-line text-vertical-mixed">
                                            {lore}
                                        </p>
                                    </div>

                                </div>

                                {/* Bottom Fading / Texture overlay */}
                                <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-[#f2e6d8] to-transparent pointer-events-none z-20"></div>
                            </div>

                            {/* Bottom Roller */}
                            <div className="h-6 w-[106%] -ml-[3%] bg-gradient-to-r from-[#50301e] via-[#784421] to-[#50301e] rounded-full shadow-lg relative z-20 mt-[-10px] flex items-center justify-center">
                                <div className="w-[98%] h-[2px] bg-[#9a6b38]/50"></div>
                                {/* Tassels (Optional) */}
                                <div className="absolute top-full left-8 w-1 h-24 bg-red-900/80 shadow-sm origin-top animate-swing"></div>
                                <div className="absolute top-full right-8 w-1 h-20 bg-red-900/80 shadow-sm origin-top animate-swing delay-300"></div>
                            </div>

                        </div>
                    </div>

                    <style>{`
                        .writing-vertical-rl {
                            writing-mode: vertical-rl;
                        }
                        .text-vertical-mixed {
                             /* Optimizing for vertical scroll feeling, mostly standard text but centered/justified nicely */
                             text-align: justify;
                        }
                        @keyframes swing {
                            0%, 100% { transform: rotate(-2deg); }
                            50% { transform: rotate(2deg); }
                        }
                        .animate-swing {
                            animation: swing 4s ease-in-out infinite;
                        }
                        .bg-radial-gradient {
                            background-image: radial-gradient(circle at center, var(--tw-gradient-stops));
                        }
                    `}</style>
                </div>
            )}

            {phase === AppPhase.GAME && (
                <>
                    {gameMode === GameMode.ROGUE || gameMode === GameMode.ENDLESS || gameMode === GameMode.TIMED || gameMode === GameMode.TRAINING ? (
                        <GameCanvas
                            characterClass={selectedClass}
                            weather={currentWeather}
                            isPaused={isPaused}
                            onTogglePause={handleTogglePause}
                            onGameOver={handleGameOver}
                            onStatsUpdate={handleStatsUpdate}
                            isMuted={isMuted}
                            onToggleMute={() => setIsMuted(!isMuted)}
                            bgmVolume={bgmVolume}
                            onSetBgmVolume={setBgmVolume}
                            sfxVolume={sfxVolume}
                            onSetSfxVolume={setSfxVolume}
                            bgmSource={bgmSource}
                            onSetBgmSource={setBgmSource}
                            assets={assets}
                            gameMode={gameMode}
                            onClassChange={(cls) => setSelectedClass(cls)}
                        />
                    ) : (
                        <StoryMode
                            characterClass={selectedClass}
                            onExit={handleReturnToMenu}
                        />
                    )}

                    {isPaused && (gameMode === GameMode.ROGUE || gameMode === GameMode.ENDLESS || gameMode === GameMode.TIMED) && (
                        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center cursor-auto font-sans">
                            <div className="bg-slate-900 border-2 border-slate-700 p-8 rounded-2xl w-80 shadow-2xl">
                                <div className="flex items-center justify-center text-white mb-8 gap-2">
                                    <Pause size={32} /><h2 className="text-3xl font-black tracking-widest">已暂停</h2>
                                </div>
                                <div className="flex flex-col gap-4">
                                    <button onClick={handleTogglePause} className="bg-blue-600 hover:bg-blue-500 text-white font-bold py-3 rounded flex items-center justify-center gap-2 transition-colors">
                                        <Play size={20} /> 继续游戏
                                    </button>
                                    <button onClick={handleSaveGame} className="bg-slate-700 hover:bg-slate-600 text-white font-bold py-3 rounded flex items-center justify-center gap-2 transition-colors">
                                        <Save size={20} /> 保存游戏
                                    </button>
                                    <button onClick={handleReturnToMenu} className="bg-red-900/50 hover:bg-red-900 text-red-200 font-bold py-3 rounded flex items-center justify-center gap-2 transition-colors">
                                        <LogOut size={20} /> 返回主菜单
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}
                </>
            )}

            {phase === AppPhase.GAME_OVER && (
                <div className="absolute inset-0 bg-red-950/40 backdrop-blur-md flex items-center justify-center z-50 cursor-auto">
                    <div className="bg-[#eaddcf] border-4 border-red-900 p-12 rounded-sm text-center shadow-2xl max-w-lg w-full relative">
                        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/rice-paper.png')] opacity-50 pointer-events-none"></div>
                        <div className="relative z-10">
                            <h2 className="text-6xl font-black text-red-900 mb-2 tracking-[0.2em]" style={{ fontFamily: '"Noto Serif SC", serif' }}>胜败乃兵家常事</h2>
                            <div className="text-xl text-slate-600 mb-8 uppercase tracking-[0.5em] font-bold">—— 侠影消散 ——</div>
                            <div className="grid grid-cols-2 gap-4 mb-8 text-left bg-white/60 p-6 rounded border border-slate-300">
                                <div className="text-slate-500 font-bold">最终得分</div><div className="text-right font-black text-slate-900 text-xl">{finalScore}</div>
                                <div className="text-slate-500 font-bold">击杀敌人</div><div className="text-right font-black text-slate-900 text-xl">{gameState.enemiesKilled}</div>
                                <div className="text-slate-500 font-bold">达成等级</div><div className="text-right font-black text-slate-900 text-xl">{gameState.level}</div>
                            </div>
                            <div className="flex gap-4 justify-center">
                                <button onClick={() => handleStartGame(selectedClass, gameMode)} className="flex items-center gap-2 px-8 py-3 bg-red-800 hover:bg-red-700 text-[#eaddcf] rounded-sm font-bold transition-colors shadow-lg">
                                    <RefreshCcw size={20} /> 卷土重来
                                </button>
                                <button onClick={handleReturnToMenu} className="flex items-center gap-2 px-8 py-3 bg-slate-700 hover:bg-slate-600 text-[#eaddcf] rounded-sm font-bold transition-colors shadow-lg">
                                    <LogOut size={20} /> 归隐山林
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default App;
