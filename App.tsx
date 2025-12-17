
import React, { useState, useCallback, useRef, useEffect } from 'react';
import GameCanvas from './components/GameCanvas';
// UIOverlay moved inside GameCanvas
import MainMenu from './components/MainMenu';
import StoryMode from './components/StoryMode'; // NEW IMPORT
import { CharacterClass, GameState, WeatherType, MapType, GameMode } from './types';
import { generateMissionBriefing } from './services/geminiService';
import { getBriefingBackground } from './services/briefingAssets';
import { audioManager } from './services/audioSystem';
import { initCollisionMask } from './systems/storyMapSystem'; // Import collision init
import { loadStoryBackground } from './systems/renderSystem'; // Import image preload
import { Loader2, RefreshCcw, LogOut, Pause, Play, Save, Feather, Scroll } from 'lucide-react';

// --- MUSIC CONFIGURATION ---
const LOCAL_MUSIC_BASE = "/music/";
const BGM_PLAYLIST = [
  { title: "Sunflower - Post Malone", url: "post%20malone-swae%20lee-sunflower(1).mp3" },
  { title: "Montagem Miau - Lenar&Leonardo P", url: "Lenar&Leonardo%20P%20-%20Montagem%20Miau.mp3" },
  { title: "不凡2024变奏版 - 兜兜里有大伊万", url: "不凡2024变奏版%20-%20兜兜里有大伊万.mp3" },
];

const resolveTrackUrl = (index: number) => {
    if (index < 0 || index >= BGM_PLAYLIST.length) return '';
    const track = BGM_PLAYLIST[index];
    const url = track.url;
    if (url.startsWith('/') || url.startsWith('http')) {
        return url;
    }
    return `${LOCAL_MUSIC_BASE}${url}`;
};

enum AppPhase {
  MENU = 'MENU',
  LOADING = 'LOADING',
  GAME = 'GAME',
  GAME_OVER = 'GAME_OVER',
}

const App: React.FC = () => {
  const [phase, setPhase] = useState<AppPhase>(AppPhase.MENU);
  const [selectedClass, setSelectedClass] = useState<CharacterClass>(CharacterClass.SAMURAI);
  const [gameMode, setGameMode] = useState<GameMode>(GameMode.ROGUE); // NEW: Track Game Mode
  
  const [currentWeather, setCurrentWeather] = useState<WeatherType>(WeatherType.SUNNY);
  const [lore, setLore] = useState<string>('');
  const [finalScore, setFinalScore] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [bgmVolume, setBgmVolume] = useState<number>(0.4);
  const [sfxVolume, setSfxVolume] = useState<number>(0.5);
  // Default to INTERNAL for Wuxia vibes (Pentatonic generator)
  const [bgmSource, setBgmSource] = useState<'INTERNAL' | 'EXTERNAL'>('INTERNAL');
  const [currentTrackIndex, setCurrentTrackIndex] = useState<number>(0);
  
  const audioRef = useRef<HTMLAudioElement>(null);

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

  // --- INIT RESOURCES ---
  useEffect(() => {
      // 1. Preload Story Mode Collision Mask
      initCollisionMask('/map_story_01_mask.png');
      
      // 2. Preload Story Mode Visual Background
      loadStoryBackground('/map_story_01.jpg');
      
      console.log('正在初始化剧情模式资源...');
  }, []);

  // --- AUDIO LOGIC ---
  useEffect(() => {
      if (audioRef.current) {
          const resolvedUrl = resolveTrackUrl(currentTrackIndex);
          if (audioRef.current.getAttribute('src') !== resolvedUrl) {
              audioRef.current.src = resolvedUrl;
              if (phase === AppPhase.GAME && bgmSource === 'EXTERNAL' && !isPaused) {
                  audioRef.current.play().catch(e => console.log("Track switch play prevented:", e));
              }
          }
      }
  }, [currentTrackIndex, phase, bgmSource, isPaused]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    // Only play external BGM if source is EXTERNAL and we are in GAME mode (not Story, unless requested)
    // For Story mode, we might want quieter BGM, but keeping consistent for now
    if (phase === AppPhase.GAME && bgmSource === 'EXTERNAL') {
        audio.volume = isMuted ? 0 : bgmVolume; 
        if (!isPaused) {
            audio.play().catch(error => { console.log("Autoplay prevented:", error); });
        } else {
            audio.pause();
        }
    } else {
        audio.pause();
        if (phase === AppPhase.MENU) {
            audio.currentTime = 0;
        }
    }
  }, [phase, isMuted, bgmVolume, isPaused, bgmSource, currentTrackIndex]);

  useEffect(() => {
      audioManager.setMuted(isMuted);
      audioManager.setSfxVolume(sfxVolume);
      if (audioRef.current) {
          audioRef.current.muted = isMuted;
          audioRef.current.volume = bgmVolume;
      }
  }, [isMuted, sfxVolume, bgmVolume]);

  const handleStartGame = async (charClass: CharacterClass, mode: GameMode) => {
    audioManager.init();
    audioManager.setSfxVolume(sfxVolume);

    setSelectedClass(charClass);
    setGameMode(mode);
    setPhase(AppPhase.LOADING);
    setIsPaused(false);
    
    if (mode === GameMode.ROGUE) {
        const seed = Math.floor(Math.random() * 9999);
        const briefing = await generateMissionBriefing(charClass, seed);
        setLore(briefing);
        setTimeout(() => setPhase(AppPhase.GAME), 4000);
    } else {
        // Story Mode Loading (Wuxia Style)
        setLore("正在推演天机...\n连接江湖脉络...\n\n[江 湖 绘 卷 展 开 中]");
        setTimeout(() => setPhase(AppPhase.GAME), 2500);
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

  const handleNextTrack = () => setCurrentTrackIndex((prev) => (prev + 1) % BGM_PLAYLIST.length);
  const handlePrevTrack = () => setCurrentTrackIndex((prev) => (prev - 1 + BGM_PLAYLIST.length) % BGM_PLAYLIST.length);

  const handleReturnToMenu = () => {
    setPhase(AppPhase.MENU);
    setIsPaused(false);
    setGameState({ 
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
  };

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#eaddcf] font-serif text-slate-900">
      
      <audio ref={audioRef} src={resolveTrackUrl(0)} loop />

      {phase === AppPhase.MENU && (
        <MainMenu onSelectClass={handleStartGame} />
      )}

      {phase === AppPhase.LOADING && (
        <div className="relative flex flex-col items-center justify-center h-full w-full overflow-hidden bg-[#1c1917]">
           {/* Ink Wash Background */}
           <div 
             className="absolute inset-0 z-0 bg-cover bg-center transition-all duration-1000 scale-105 opacity-40"
             style={{ 
               backgroundImage: `url(${getBriefingBackground(selectedClass)})`,
               filter: 'grayscale(80%) sepia(20%) contrast(1.2)' 
             }}
           />
           <div className="absolute inset-0 z-10 bg-gradient-to-t from-[#1c1917] via-transparent to-[#1c1917]/80" />
           
           <div className="relative z-20 flex flex-col items-center justify-start text-center p-8 max-w-4xl w-full pt-24">
               <div className="flex flex-col items-center mb-12 opacity-80">
                   <div className="relative mb-6 p-4 border-2 border-slate-700/50 rounded-full">
                       <Loader2 className="animate-spin text-[#d6d3d1] relative z-10" size={32} />
                   </div>
                   <div className="text-[#a8a29e] font-serif tracking-[0.5em] text-lg animate-pulse border-b border-[#a8a29e]/30 pb-2">
                       {gameMode === GameMode.STORY ? "江 湖 载 入 中" : "天 道 筹 谋 中"}
                   </div>
               </div>
               
               <div className="relative w-full group">
                  <div 
                    className="relative bg-[#eaddcf] text-slate-900 p-10 md:p-16 shadow-2xl animate-in slide-in-from-bottom-8 duration-1000 overflow-hidden rounded-sm border-y-4 border-[#78350f]"
                    style={{ 
                        boxShadow: '0 20px 50px -12px rgba(0, 0, 0, 0.7)',
                        backgroundImage: "url('https://www.transparenttextures.com/patterns/rice-paper.png')"
                    }}
                  >
                      {/* Red Seal */}
                      <div className="absolute top-6 right-6 opacity-20 border-2 border-red-900 p-1 rotate-12">
                          <div className="w-12 h-12 border border-red-900 flex items-center justify-center text-red-900 font-black text-xs">
                              机密
                          </div>
                      </div>

                      <div className="flex justify-center items-center mb-8 pb-4 border-b border-slate-900/10">
                          <div className="flex flex-col items-center text-center">
                              <span className="text-xs text-slate-500 uppercase tracking-[0.4em] mb-2 font-bold">Classified Archive</span>
                              <h2 className="text-4xl font-black text-slate-900 tracking-widest flex items-center gap-3">
                                  <Scroll size={28} className="text-[#b45309]" /> 
                                  <span>{gameMode === GameMode.STORY ? "江湖卷宗" : "任务简报"}</span>
                                  <Scroll size={28} className="text-[#b45309] scale-x-[-1]" /> 
                              </h2>
                          </div>
                      </div>
                      <div className="relative z-10 min-h-[120px] flex items-center justify-center">
                          <p className="font-serif text-xl md:text-2xl text-slate-800 leading-[3rem] whitespace-pre-line text-center tracking-wider">
                             {lore}
                          </p>
                      </div>
                  </div>
               </div>
           </div>
        </div>
      )}

      {phase === AppPhase.GAME && (
        <>
          {gameMode === GameMode.ROGUE ? (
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
                currentTrackName={BGM_PLAYLIST[currentTrackIndex]?.title || "Unknown Track"}
                onNextTrack={handleNextTrack}
                onPrevTrack={handlePrevTrack}
              />
          ) : (
              <StoryMode 
                  characterClass={selectedClass}
                  onExit={handleReturnToMenu}
              />
          )}
          
          {/* Pause Menu Overlay */}
          {isPaused && gameMode === GameMode.ROGUE && (
             <div className="absolute inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center cursor-auto font-sans">
                 <div className="bg-slate-900 border-2 border-slate-700 p-8 rounded-2xl w-80 shadow-2xl">
                     <div className="flex items-center justify-center text-white mb-8 gap-2">
                        <Pause size={32} />
                        <h2 className="text-3xl font-black tracking-widest">已暂停</h2>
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
              {/* Paper Texture */}
              <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/rice-paper.png')] opacity-50 pointer-events-none"></div>
              
              <div className="relative z-10">
                  <h2 className="text-6xl font-black text-red-900 mb-2 tracking-[0.2em]" style={{ fontFamily: '"Noto Serif SC", serif' }}>胜败乃兵家常事</h2>
                  <div className="text-xl text-slate-600 mb-8 uppercase tracking-[0.5em] font-bold">—— 侠影消散 ——</div>
                  
                  <div className="grid grid-cols-2 gap-4 mb-8 text-left bg-white/60 p-6 rounded border border-slate-300">
                      <div className="text-slate-500 font-bold">最终得分</div>
                      <div className="text-right font-black text-slate-900 text-xl">{finalScore}</div>
                      <div className="text-slate-500 font-bold">击杀敌人</div>
                      <div className="text-right font-black text-slate-900 text-xl">{gameState.enemiesKilled}</div>
                      <div className="text-slate-500 font-bold">达成等级</div>
                      <div className="text-right font-black text-slate-900 text-xl">{gameState.level}</div>
                  </div>

                  <div className="flex gap-4 justify-center">
                      <button 
                        onClick={() => handleStartGame(selectedClass, GameMode.ROGUE)}
                        className="flex items-center gap-2 px-8 py-3 bg-red-800 hover:bg-red-700 text-[#eaddcf] rounded-sm font-bold transition-colors shadow-lg"
                      >
                        <RefreshCcw size={20} /> 卷土重来
                      </button>
                      <button 
                        onClick={handleReturnToMenu}
                        className="flex items-center gap-2 px-8 py-3 bg-slate-700 hover:bg-slate-600 text-[#eaddcf] rounded-sm font-bold transition-colors shadow-lg"
                      >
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
