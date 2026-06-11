import React, { useRef, useEffect, useState } from 'react';
import { TILE_SIZE, CLASS_STATS, MAP_WIDTH, MAP_HEIGHT, INTERNAL_WIDTH, INTERNAL_HEIGHT, CAMERA_ZOOM, MAP_PALETTES, SPRITE_PALETTES, IAIDO_CHARGE_FRAMES } from '@/constants';
import { ALL_UPGRADES, GUNNER_EVOLUTIONS, SAMURAI_EVOLUTIONS, MAGE_EVOLUTIONS } from '@/configs/upgrades';
import { Vector2, TileType, Entity, CharacterClass, GameState, WeatherType, FloatingText, ItemType, MapType, Upgrade, Decoration, DecorationType, ShrineType, BossType, PropType, BuildingType, ElementalType, BossTriggerState, GameMode } from '@/types';
import { WaveSystem, WaveState } from '@/systems/WaveSystem';
import { WAVE_CONFIGS, TIMED_MODE_DURATION } from '@/data/waveConfig';
import SettingsPanel from './game/SettingsPanel';
import PauseSystem from './game/PauseSystem';
import TransitionOverlay from './game/TransitionOverlay';
import MiniMap from './game/MiniMap';
import { audioManager } from '@/services/audioSystem';
import { drawDragonPlatform, loadDragonBg } from '@/src/features/environment/DragonRenderer';
import NewAudioManager from '@/services/AudioManager';
import UpgradeModal from './UpgradeModal';
import { generateMapData } from '@/systems/mapSystem';
import { SpatialHash } from '@/systems/spatialHash';
import * as RenderSystem from '@/systems/renderSystem';
import * as CombatSystem from '@/systems/combatSystem';
import { handleWindEndures } from '@/systems/combatSystem';
import UIOverlay from './UIOverlay';
import TutorialOverlay from './TutorialOverlay';
import ProTipDanmaku from './game/ProTipDanmaku';

// New Systems
import { inputManager } from '@/src/features/input/InputManager'; // [NEW] Input Manager
import { useSandboxControls } from '@/hooks/useSandboxControls';
import { useAssetLoader } from '@/hooks/useAssetLoader';
import * as PhysicsSystem from '@/systems/physicsSystem';
import * as EnemySystem from '@/systems/enemySystem';

// [V2.0] Core Engine Modules
import { EventQueue, bridgeCombatContext, consumeEvents, GameWorld, InputSnapshot, PhysicsContext } from '@/src/core';

import { EnemyRegistry } from '@/src/features/enemies/EnemyRegistry'; // [NEW] Used for SandBox Spawner
import * as LootSystem from '@/systems/lootSystem';
import * as BossSystem from '@/src/features/bosses/core/BossSystem';

// [NEW] Modular Feature Renderers
import { renderCampfire, isCampfire } from '@/src/features/props/CampfireRenderer';
import { CampManager } from '@/src/features/camp/CampManager';
import CampFloatingUI from '@/src/features/camp/CampFloatingUI';
import { renderLevelAltar, renderBossAltar, isLevelAltar, isBossAltar } from '@/src/features/props/AltarRenderer';
import { renderWater, drawEastSea } from '@/src/features/environment/WaterRenderer';
import { getCachedTree, renderDeadTree, renderIceCrystal, TreeType } from '@/src/features/environment/TreeRenderer';
import { renderMountain, renderCliff, renderRuinPillar } from '@/src/features/environment/MountainRenderer';
import { renderSlash, renderVoidSlash, renderInkSlash } from '@/src/features/effects/SlashRenderer';
import { renderImpactBurst, renderDebris, renderLeaf } from '@/src/features/effects/ParticlesRenderer';
import { renderBullet, renderMagicProjectile, renderElectroBlast, renderTornado } from '@/src/features/projectiles/ProjectilesRenderer';
import { renderDamageNumber, renderHealthBar, renderCooldownIndicator, renderAimLine } from '@/src/features/combat/CombatRenderer';
import { renderPlayerHealthBar, renderSkillSlot, renderExpBar, renderLevelIndicator } from '@/src/features/ui/HudRenderer';
import { RenderPipeline, RenderState } from '@/src/features/core/RenderPipeline';

// [NEW] Ascension Feature (Refactored)
import { updateLanding, updateDeparture, AscensionContext } from '@/src/features/ascension/AscensionLogic';
import { renderLanding } from '@/src/features/ascension/AscensionRenderer';

import * as EventSystem from '@/systems/eventSystem'; // Import Event System
import { getBossForMap } from '@/data/bosses/bossData';

// Narrative
import NarrativeOverlay from './game/NarrativeOverlay';
import {
    createBossManagerState,
    BossManagerState,
    checkPropActivation,
    canInteractWithProp,
    startBossIntro,
    updateBossIntro,
    findSafeSpawnPosition,
    spawnBoss as bossManagerSpawnBoss,
    updateBoss,
    renderBossIntro
} from '../src/features/bosses/core/BossManager';
import { NarrativeEvent } from '../types';
import { scoreManager } from '../src/features/rogue/systems/ScoreManager';
import { AscensionPlatform } from '../src/features/rogue/endless/AscensionPlatform';
import DebugPanel from '../src/features/debug/DebugPanel'; // [NEW] Sandbox UI
import { drawGridBackground } from '../src/features/debug/GridRenderer';
// [REMOVED] import { updateSpiritSwordsActive } from '@/src/features/characters/swordsman/SwordsmanS2Logic'; // File deleted
import { updateSwordsman } from '@/src/features/characters/swordsman/SwordsmanLogic'; // [V5] Main Swordsman Logic

interface GameCanvasProps {
    characterClass: CharacterClass;
    weather: WeatherType;
    isPaused: boolean;
    onTogglePause: () => void;
    onGameOver: (score: number) => void;
    onVictory?: (score: number) => void; // [NEW] Timed mode victory callback
    onStatsUpdate: (stats: GameState) => void;
    isMuted: boolean;
    onToggleMute: () => void;
    bgmVolume: number;
    onSetBgmVolume: (v: number) => void;
    sfxVolume: number;
    onSetSfxVolume: (v: number) => void;
    bgmSource: 'INTERNAL' | 'EXTERNAL';
    onSetBgmSource: (source: 'INTERNAL' | 'EXTERNAL') => void;
    currentTrackName: string;
    onNextTrack: () => void;
    onPrevTrack: () => void;
    assets: { tree1: HTMLImageElement; bush1: HTMLImageElement; loaded: boolean };
    gameMode?: GameMode; // [NEW] Game mode (ENDLESS, TIMED, etc.)
    onClassChange?: (cls: CharacterClass) => void;
}

// Helper to check if entity is on screen
const isEntityOnScreen = (e: Entity, camera: Vector2) => {
    return e.pos.x >= camera.x - 100 &&
        e.pos.x <= camera.x + INTERNAL_WIDTH + 100 &&
        e.pos.y >= camera.y - 100 &&
        e.pos.y <= camera.y + INTERNAL_HEIGHT + 100;
};

// --- PERFORMANCE: Module-level ID counter to avoid GC from Math.random().toString() ---
let _entityIdCounter = 0;
const nextId = () => `e${++_entityIdCounter}`;

// [V3.3] Ascension Visual Config (Moved to @/constants)

const GameCanvas: React.FC<GameCanvasProps> = ({
    characterClass, weather, isPaused, onTogglePause, onGameOver, onVictory, onStatsUpdate,
    isMuted, onToggleMute, bgmVolume, onSetBgmVolume, sfxVolume, onSetSfxVolume,
    bgmSource, onSetBgmSource, assets, gameMode = GameMode.ENDLESS, onClassChange
}) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const gameModeRef = useRef(gameMode); // [FIX] Ref for game loop access
    // Assets passed via props
    const [levelUpOptions, setLevelUpOptions] = useState<Upgrade[] | null>(null);
    const [evolutionOptions, setEvolutionOptions] = useState<Upgrade[] | null>(null);
    const [showSettings, setShowSettings] = useState(false);
    const [currentNarrative, setCurrentNarrative] = useState<NarrativeEvent | null>(null);
    const [showMiniMap, setShowMiniMap] = useState(false);
    const [pendingLevelUps, setPendingLevelUps] = useState(0); // New state for batched leveling
    const [skipUpgradeIntro, setSkipUpgradeIntro] = useState(false); // [FIX] Control animation state for chained upgrades
    const [playerAmmo, setPlayerAmmo] = useState<number>(14);
    const [isReloading, setIsReloading] = useState<boolean>(false);
    const [swordsmanHits, setSwordsmanHits] = useState<number>(0); // [NEW] Sync S1 hits for UI

    // [SANDBOX] Debug controls extracted to hook
    const {
        infiniteHp, setInfiniteHp, infiniteHpRef,
        flyingMode, setFlyingMode,
        noCooldown, setNoCooldown, noCooldownRef
    } = useSandboxControls();

    // Sync flyingMode to playerRef for physics system
    useEffect(() => { playerRef.current.flyingMode = flyingMode; }, [flyingMode]);

    // Sync player reference to V2.0 GameWorld core
    useEffect(() => {
        if (playerRef.current) {
            gameWorldRef.current.setPlayer(playerRef.current as any);
        }
    }, []);


    // [NEW] 性能优化：强制 10Hz 更新 React 状态
    const lastReactUpdateTimeRef = useRef<number>(0);

    // [NEW] 同步角色类、游戏模式和属性到 ref (解决一致性与性能问题)
    useEffect(() => {
        const player = playerRef.current;
        const stats = CLASS_STATS[characterClass];

        // Sync statsRef
        statsRef.current.characterClass = characterClass;
        statsRef.current.playerMaxHp = stats.maxHp;
        statsRef.current.playerHp = stats.maxHp;
        statsRef.current.currentDamage = stats.damage;
        statsRef.current.currentMapType = gameMode === GameMode.TRAINING ? MapType.TRAINING_GRID : MapType.DRAGON_PLATFORM;

        player.characterClass = characterClass;
        player.hp = stats.maxHp;
        player.maxHp = stats.maxHp;
        player.speed = stats.speed;
        player.color = stats.color;

        // Reset state for new mode
        player.cooldowns = {};
        statsRef.current.activeCooldowns = {};

        // [PERF] Clear potentially accumulated entities when entering training
        if (gameMode === GameMode.TRAINING) {
            particlesRef.current = [];
            projectilesRef.current = [];
            enemiesRef.current = [];
            ripplesRef.current = [];
        }

        // [FIX] Sync gameModeRef for game loop
        gameModeRef.current = gameMode;

    }, [characterClass, gameMode]);



    // [NEW] 英雄联盟式技能瞄准模式状态
    const [aimingSkillSlot, setAimingSkillSlot] = useState<number | null>(null);

    // [NEW] Wave System for Timed Mode
    const waveSystemRef = useRef<WaveSystem | null>(null);
    const [waveState, setWaveState] = useState<WaveState | null>(null);

    // NEW: BGM Track List State
    const [trackList, setTrackList] = useState<any[]>([]);
    const [shuffleMode, setShuffleMode] = useState(false);
    const [disableSpawning, _setDisableSpawning] = useState(false); // [NEW] Traverse Ban
    const disableSpawningRef = useRef(false); // [FIX] Ref for game loop access

    // Wrapper to sync Ref
    const setDisableSpawning = (val: boolean) => {
        _setDisableSpawning(val);
        disableSpawningRef.current = val;
    };

    const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
    const [localTrackName, setLocalTrackName] = useState('无歌曲');
    const [internalBgmStyle, setInternalBgmStyle] = useState<'SPIRIT' | 'SUNFLOWER' | 'TIANYA' | 'COMFORTABLE'>('SPIRIT');

    const [mapUpdateTrigger, setMapUpdateTrigger] = useState(0); // Force update for MiniMap props

    // Tutorial state - check localStorage if user has seen it
    const [showTutorial, setShowTutorial] = useState<boolean>(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem('tutorialSeen') !== 'true';
        }
        return true;
    });

    // [ROGUE] Ascension State (Win Condition)
    // Removed old buggy platform ref

    // Pro-Tips Danmaku - show for the first 15 seconds of gameplay
    const [showProTips, setShowProTips] = useState<boolean>(true);
    useEffect(() => {
        if (showProTips) {
            const timer = setTimeout(() => setShowProTips(false), 18000); // 18 seconds
            return () => clearTimeout(timer);
        }
    }, [showProTips]);

    // [NEW] Initialize WaveSystem for Timed Mode
    useEffect(() => {
        waveSystemRef.current = new WaveSystem(gameMode);
        // Initial state update
        setWaveState(waveSystemRef.current.update(0));

        // [NEW] Timed Mode: Set initial level to 2
        if (gameMode === GameMode.TIMED) {
            statsRef.current.level = 2;
            statsRef.current.xp = 0;
            statsRef.current.xpToNextLevel = 150;
        }
    }, [gameMode]);

    // [NEW] WaveSystem update interval - runs at 60fps equivalent
    useEffect(() => {
        if (gameMode !== GameMode.TIMED || isPaused) return;

        const intervalId = setInterval(() => {
            if (waveSystemRef.current) {
                const state = waveSystemRef.current.update(16);
                setWaveState(state);

                // Check victory condition
                if (state.isVictory && onVictory) {
                    onVictory(statsRef.current.score);
                }

                // [NEW] Wave transition: Grant 3 level-ups worth of XP
                if (state.waveJustChanged && state.currentWave > 1) {
                    const xpFor3Levels = statsRef.current.xpToNextLevel * 3.5;
                    statsRef.current.xp += Math.floor(xpFor3Levels);
                    addFloatingText(`波次 ${state.currentWave} 开始! +3级`, playerRef.current.pos.x, playerRef.current.pos.y - 80, '#facc15', 3);
                    audioManager.playLevelUp();
                }
            }
        }, 16);

        return () => clearInterval(intervalId);
    }, [gameMode, isPaused, onVictory]);

    // NEW: Effect to switch internal BGM style
    useEffect(() => {
        if (bgmSource === 'INTERNAL') {
            NewAudioManager.stopBGM();
            if (internalBgmStyle === 'SPIRIT') {
                NewAudioManager.startSpiritOfSwordBGM();
            } else if (internalBgmStyle === 'SUNFLOWER') {
                NewAudioManager.startSunflowerBGM();
            } else if (internalBgmStyle === 'TIANYA') {
                NewAudioManager.startTianYaBGM();
            } else {
                NewAudioManager.startComfortableBGM();
            }
        }
    }, [bgmSource, internalBgmStyle]);

    // [NEW] Camp Interaction State
    const [interactingCamp, setInteractingCamp] = useState<Entity | null>(null);

    const handleCampOption = (option: 'REST' | 'RED_BUFF' | 'BLUE_BUFF' | 'LEAVE') => {
        if (!interactingCamp) return;
        if (option === 'LEAVE') {
            setInteractingCamp(null);
            return;
        }
        CampManager.applyOption(option, playerRef.current, statsRef.current);
        interactingCamp.campState = 'USED';
        interactingCamp.locked = true; // Prevent further interaction
        addFloatingText(
            option === 'REST' ? "生命恢复!" : (option === 'RED_BUFF' ? " 暴怒之力!" : " 流水之形!"),
            interactingCamp.pos.x, interactingCamp.pos.y - 50,
            option === 'RED_BUFF' ? '#ef4444' : (option === 'BLUE_BUFF' ? '#3b82f6' : '#10b981'),
            2.0
        );
        audioManager.playLevelUp();
        setInteractingCamp(null);
    };

    // --- LANDING ANIMATION STATE ---
    const landingRef = useRef<{
        active: boolean;
        timer: number;
        duration: number;
        startY: number;
        targetY: number;
        dustSpawned: boolean;
        windParticles: Array<{ x: number, y: number, speed: number, len: number }>;
    }>({
        active: false,
        timer: 0,
        duration: 2500, // 2.5s descent
        startY: -400,
        targetY: 0, // will be set dynamic
        dustSpawned: false,
        windParticles: []
    });

    // Helper: Easing easeOutQuart
    const easeOutQuart = (x: number): number => {
        return 1 - Math.pow(1 - x, 4);
    };

    const startLandingSequence = (targetY: number) => {
        landingRef.current = {
            active: true,
            timer: 0,
            duration: 2800, // 2.8s descent (Slower, heavier)
            startY: targetY - 600, // Start high
            targetY: targetY,
            dustSpawned: false,
            windParticles: []
        };
        // Init wind
        for (let i = 0; i < 30; i++) {
            landingRef.current.windParticles.push({
                x: (Math.random() - 0.5) * 100,
                y: Math.random() * 600,
                speed: 15 + Math.random() * 20,
                len: 20 + Math.random() * 30
            });
        }
    };



    // Transition State (Restored)
    const [transition, setTransition] = useState<{ active: boolean, opacity: number, text: string, variant?: 'DEFAULT' | 'ASCENSION' }>({ active: false, opacity: 0, text: '' });
    const isTransitioningRef = useRef<boolean>(false);

    // [V3.3] Ascension Departure State
    const departureRef = useRef<{
        active: boolean;
        timer: number;
        phase: 'CHANNEL' | 'LAUNCH' | 'WHITEOUT';
    }>({ active: false, timer: 0, phase: 'CHANNEL' });

    // Visual Effects State Refs
    const shatterProgressRef = useRef<number>(0);

    const statsRef = useRef<GameState>({
        isPlaying: true, isPaused: false, isGameOver: false, score: 0, wave: 1, enemiesKilled: 0, timeElapsed: 0, level: 1, xp: 0, xpToNextLevel: 100, weather: weather, playerHp: CLASS_STATS[characterClass].maxHp, playerMaxHp: CLASS_STATS[characterClass].maxHp, activeCooldowns: { 0: 0, 1: 0, 2: 0, 3: 0 }, currentDamage: CLASS_STATS[characterClass].damage,
        currentMapType: gameMode === GameMode.TRAINING ? MapType.TRAINING_GRID : MapType.DRAGON_PLATFORM, // [FIX] Use infinite grid for training
        bossHp: 0, bossMaxHp: 0, dashCooldownPct: 100, activeEvent: null
    });

    const ascensionTimerRef = useRef<number>(0); // Timer for standing on Dragon Platform

    const playerRef = useRef<Entity>({
        id: 'player', type: 'player', characterClass, pos: { x: 2016, y: 2016 }, velocity: { x: 0, y: 0 }, radius: characterClass === CharacterClass.SAMURAI ? 16 : 20, color: CLASS_STATS[characterClass].color, hp: CLASS_STATS[characterClass].maxHp, maxHp: CLASS_STATS[characterClass].maxHp, animFrame: 0, hitFlash: 0, attackAnim: 0, maxAttackAnim: 0, chargeTimer: 0, cooldowns: {}, buffs: {}, vampiricCharges: 0, facing: 1, onBoat: false, onRealmBoat: false, dashTimer: 0, dashCooldownTimer: 0, maxDashTimer: 10, dashDir: { x: 0, y: 0 }, stationaryTimer: 0, isIaidoCharged: false, footstepTimer: 0, funnelCooldowns: [],
        modifiers: {
            damageMult: 1.0, fireRateMult: 1.0, speedMult: 1.0, rangeMult: 1.0, maxHpMult: 1.0, extraProjectiles: 0, blockChance: 0, executionThreshold: 0, funnelCount: 0, funnelFireRateMult: 1.0, funnelElectricChance: 0, funnelBurnChance: 0, knockbackMult: 1.0, ricochetCount: 0,
            iaidoMultiplier: 0
        },
        ammo: 14, maxAmmo: 14, reloading: false, reloadTimer: 0, quickDrawStacks: 0, quickReloadBuffTimer: 0,
        parryTimer: 0, parryCooldown: 0, parrySuccess: false  // [NEW] Active Parry
    });

    // Entities & World
    const boatsRef = useRef<Entity[]>([]); // Changed to Array
    const portalRef = useRef<Entity | null>(null);
    const enemiesRef = useRef<Entity[]>([]);
    const projectilesRef = useRef<Entity[]>([]);
    const particlesRef = useRef<Entity[]>([]);
    const itemsRef = useRef<Entity[]>([]);
    const decorationsRef = useRef<Entity[]>([]);
    const shrinesRef = useRef<Entity[]>([]);
    const propsRef = useRef<Entity[]>([]);
    const textsRef = useRef<FloatingText[]>([]);

    // World Details
    const weatherParticlesRef = useRef<{ x: number, y: number, speed: number, len: number, offset: number }[]>([]);
    const puddlesRef = useRef<{ x: number, y: number, w: number, h: number }[]>([]);
    const ripplesRef = useRef<{ x: number, y: number, r: number, maxR: number, life: number }[]>([]);
    const lightShaftsRef = useRef<{ x: number, width: number, alpha: number, speed: number }[]>([]);
    const groundDecorationsRef = useRef<Decoration[][]>([]);
    const mapRef = useRef<TileType[][]>([]);
    const mapSeedsRef = useRef<number[][]>([]);
    const waterRegionsRef = useRef<{ minX: number, minY: number, maxX: number, maxY: number }[]>([]);

    const spatialHashRef = useRef<SpatialHash>(new SpatialHash(200));
    const bossManagerStateRef = useRef<BossManagerState>(createBossManagerState());

    // [V2.0] 核心无头游戏世界与引擎事件队列
    const gameWorldRef = useRef<GameWorld>(new GameWorld());
    const coreEventQueueRef = useRef<EventQueue>(gameWorldRef.current.events);


    // Loop State
    const cameraRef = useRef<Vector2>({ x: 0, y: 0 });
    const shakeRef = useRef<number>(0);
    const flashRef = useRef<number>(0); // NEW: Full screen flash for impact frames
    const lastTimeRef = useRef<number>(Date.now());
    const passiveXpTimerRef = useRef<number>(0);
    const lastShotTimeRef = useRef<number>(0);
    const lastEnemySpawnTimeRef = useRef<number>(0);
    const timeRef = useRef<number>(0);
    const skill2HoldTimeRef = useRef<number>(0);
    const skill2RotationRef = useRef(0); // [V5] Global rotation for Spirit Swords
    const wasSkill2HeldRef = useRef<boolean>(false);
    const swordOrbitProgressRef = useRef<number>(0);
    const miningTimerRef = useRef<number>(0);

    // Audio Init
    useEffect(() => {
        NewAudioManager.init();
        NewAudioManager.setSfxVolume(sfxVolume);
        NewAudioManager.setBgmVolume(bgmVolume);

        // [NEW] Load Dragon Platform Background (5x Upscaled Version)
        loadDragonBg('/assets/dragon_platform/bg.png');

        return () => { NewAudioManager.stopBGM(); };
    }, []);

    // BGM Source Switching
    useEffect(() => {
        if (bgmSource === 'INTERNAL') {
            NewAudioManager.stopExternalBGM();
            NewAudioManager.setOnTrackChange(null);
            NewAudioManager.startComfortableBGM();
        } else {
            // EXTERNAL mode: fetch track list and start playback
            NewAudioManager.stopBGM();

            // Set callback to sync UI when track changes
            NewAudioManager.setOnTrackChange((index, name) => {
                setCurrentTrackIndex(index);
                setLocalTrackName(name);
            });

            NewAudioManager.fetchBgmList().then(tracks => {
                setTrackList(tracks);
                if (tracks.length > 0) {
                    // Play the first track and sync state
                    NewAudioManager.playTrackByIndex(0);
                    setCurrentTrackIndex(0);
                    setLocalTrackName(NewAudioManager.getCurrentTrackName());
                    NewAudioManager.startExternalBGM();
                }
            });
        }
    }, [bgmSource]);
    useEffect(() => { NewAudioManager.setMuted(isMuted); }, [isMuted]);
    useEffect(() => { NewAudioManager.setSfxVolume(sfxVolume); }, [sfxVolume]);
    useEffect(() => { NewAudioManager.setBgmVolume(bgmVolume); }, [bgmVolume]);

    // [PERFORMANCE] Font Pre-Warming - Render common characters once to cache fonts
    useEffect(() => {
        const canvas = document.createElement('canvas');
        canvas.width = 100; canvas.height = 100;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
            // Pre-warm all font styles used in the game
            ctx.font = '900 24px "Arial Black", sans-serif';
            ctx.fillText('天雷伤害1234567890', 0, 50);
            ctx.font = 'bold 24px Arial'; // Keep backup
            ctx.fillText('ABCDEFGHIJKLMNOP', 0, 80);
            console.log('[Performance] Fonts pre-warmed');
        }
    }, []);

    // --- HELPERS ---
    const addFloatingText = (text: string, x: number, y: number, color: string, scale: number = 1) => {
        textsRef.current.push({ id: Math.random().toString(), text, x, y, color, life: 90, maxLife: 90, velocity: { x: (Math.random() - 0.5) * 1, y: -1.5 - Math.random() * scale } });
    };
    const triggerShake = (intensity: number, duration: number) => { shakeRef.current = Math.max(shakeRef.current, intensity); };
    const triggerFlash = (intensity: number) => { flashRef.current = Math.max(flashRef.current, intensity); };

    const spawnDeathParticles = (pos: Vector2, color: string, radius: number, isBoss: boolean = false) => {
        // PERFORMANCE: Limit particle count
        const MAX_PARTICLES = 200;
        if (particlesRef.current.length >= MAX_PARTICLES) {
            particlesRef.current.splice(0, particlesRef.current.length - MAX_PARTICLES + 10); // Remove oldest
        }
        particlesRef.current.push({
            id: nextId(), type: 'particle', particleType: 'SHOCKWAVE',
            pos: { ...pos }, velocity: { x: 0, y: 0 }, radius: 1, color: color, hp: 0, maxHp: 0, duration: isBoss ? 40 : 20, maxDuration: isBoss ? 40 : 20
        });
        const count = isBoss ? 30 : 10; const speed = isBoss ? 12 : 6;
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2; const dist = Math.random() * speed;
            particlesRef.current.push({
                id: nextId(), type: 'particle', particleType: 'DEBRIS',
                pos: { x: pos.x + (Math.random() - 0.5) * radius, y: pos.y + (Math.random() - 0.5) * radius, },
                velocity: { x: Math.cos(angle) * dist, y: Math.sin(angle) * dist }, radius: Math.random() * (radius * 0.4) + 2, color: color, hp: 0, maxHp: 0, duration: 30 + Math.random() * 20, rotation: Math.random() * Math.PI * 2, rotationSpeed: (Math.random() - 0.5) * 0.5
            });
        }

        if (isBoss) {
            BossSystem.spawnBossReward(pos, shrinesRef.current);
            addFloatingText("BOSS 已被击败!", pos.x, pos.y - 150, '#facc15', 4.0);
            statsRef.current.weather = WeatherType.SUNNY;
        }
    };

    const spawnParticle = (pos: Vector2, color: string, count: number, speed: number, size: number = 3) => {
        // PERFORMANCE: Limit particle count
        const MAX_PARTICLES = 200;
        if (particlesRef.current.length >= MAX_PARTICLES) {
            particlesRef.current.splice(0, particlesRef.current.length - MAX_PARTICLES + 10);
        }
        for (let i = 0; i < count; i++) { const angle = Math.random() * Math.PI * 2; const vel = Math.random() * speed; particlesRef.current.push({ id: nextId(), type: 'particle', pos: { ...pos }, velocity: { x: Math.cos(angle) * vel, y: Math.sin(angle) * vel }, radius: Math.random() * size + 1, color: color, hp: 0, maxHp: 0, duration: 20 + Math.random() * 20, maxDuration: 40 }); }
    };

    const initWeatherParticles = () => {
        weatherParticlesRef.current = []; lightShaftsRef.current = [];
        if (weather === WeatherType.RAIN) { for (let i = 0; i < 300; i++) weatherParticlesRef.current.push({ x: Math.random() * INTERNAL_WIDTH, y: Math.random() * INTERNAL_HEIGHT, speed: 25 + Math.random() * 10, len: 20 + Math.random() * 10, offset: Math.random() * 100 }); }
        else if (weather === WeatherType.NEON_NIGHT) { for (let i = 0; i < 60; i++) weatherParticlesRef.current.push({ x: Math.random() * INTERNAL_WIDTH, y: Math.random() * INTERNAL_HEIGHT, speed: 0.2 + Math.random() * 0.4, len: 2, offset: Math.random() * 100 }); }
        else if (weather === WeatherType.SUNNY) { for (let i = 0; i < 8; i++) lightShaftsRef.current.push({ x: Math.random() * INTERNAL_WIDTH, width: 80 + Math.random() * 150, alpha: 0.1 + Math.random() * 0.15, speed: 0.05 + Math.random() * 0.1 }); }
    };

    // M Key for MiniMap toggle
    useEffect(() => {
        const handleMiniMapKey = (e: KeyboardEvent) => {
            if (e.code === 'KeyM' && !levelUpOptions && !evolutionOptions) {
                setShowMiniMap(prev => !prev);
            }
        };
        window.addEventListener('keydown', handleMiniMapKey);
        return () => window.removeEventListener('keydown', handleMiniMapKey);
    }, [levelUpOptions, evolutionOptions]);

    const generateMap = (mapType: MapType) => {
        const data = generateMapData(mapType, weather);
        mapRef.current = data.map; mapSeedsRef.current = data.seeds; decorationsRef.current = data.trees; puddlesRef.current = data.puddles; groundDecorationsRef.current = data.groundDetails; shrinesRef.current = data.shrines;
        boatsRef.current = data.boats; // Multiple boats
        ripplesRef.current = [];
        propsRef.current = data.props || [];
        waterRegionsRef.current = data.waterRegions || []; // PERFORMANCE: Cache water regions

        // [NEW] Load Initial Enemies & Items (for Monster Camps etc.)
        if ((data as any).enemies) enemiesRef.current = (data as any).enemies;
        else enemiesRef.current = [];

        if ((data as any).items) itemsRef.current = (data as any).items;
        else itemsRef.current = [];

        if ((data as any).playerSpawn) {
            // console.log(`[GameCanvas] Resetting player to generator spawn: ${(data as any).playerSpawn.x}, ${(data as any).playerSpawn.y}`);
            playerRef.current.pos.x = (data as any).playerSpawn.x;
            playerRef.current.pos.y = (data as any).playerSpawn.y;
            // Also reset camera
            cameraRef.current.x = Math.max(0, playerRef.current.pos.x - INTERNAL_WIDTH / 2);
            cameraRef.current.y = Math.max(0, playerRef.current.pos.y - INTERNAL_HEIGHT / 2);
        }

        bossManagerStateRef.current = createBossManagerState(); // Reset boss state on new map
        initWeatherParticles();
        setMapUpdateTrigger(prev => prev + 1); // Force re-render to update MiniMap props
    };

    // --- ACTIONS ---
    const handleTriggerSkill = (slot: number) => {
        const rawCtx: CombatSystem.CombatContext = { player: playerRef.current, enemies: enemiesRef.current, projectiles: projectilesRef.current, particles: particlesRef.current, props: propsRef.current, stats: statsRef.current, mouse: inputManager.mouse, camera: cameraRef.current, audioManager, addFloatingText, triggerShake, lastShotTime: lastShotTimeRef.current, setLastShotTime: (t) => lastShotTimeRef.current = t, noCooldown: noCooldownRef.current };
        const ctx = bridgeCombatContext(rawCtx, coreEventQueueRef.current) as CombatSystem.CombatContext;
        CombatSystem.triggerSkill(ctx, slot, characterClass);
        consumeEvents(coreEventQueueRef.current, audioManager, NewAudioManager, addFloatingText, triggerShake, ripplesRef.current);
    };

    // NEW: Release skill callback for Xuanmen (MAGE) Charge/Release skills
    const handleReleaseSkill = (slot: number) => {
        const rawCtx: CombatSystem.CombatContext = { player: playerRef.current, enemies: enemiesRef.current, projectiles: projectilesRef.current, particles: particlesRef.current, props: propsRef.current, stats: statsRef.current, mouse: inputManager.mouse, camera: cameraRef.current, audioManager, addFloatingText, triggerShake, lastShotTime: lastShotTimeRef.current, setLastShotTime: (t) => lastShotTimeRef.current = t, noCooldown: noCooldownRef.current };
        const ctx = bridgeCombatContext(rawCtx, coreEventQueueRef.current) as CombatSystem.CombatContext;
        CombatSystem.releaseXuanmenSkill(ctx, slot, characterClass);
        consumeEvents(coreEventQueueRef.current, audioManager, NewAudioManager, addFloatingText, triggerShake, ripplesRef.current);
    };

    const handleTriggerDash = () => {
        const player = playerRef.current;
        if (player.dashCooldownTimer && player.dashCooldownTimer > 0) return;
        if (player.dashTimer && player.dashTimer > 0) return;
        if (player.omnislash && player.omnislash.active) return; // Disable dash during omnislash

        const dashSpeed = 15;
        let dirX = 0; let dirY = 0;
        if (inputManager.isKeyDown('KeyW') || inputManager.isKeyDown('ArrowUp')) dirY -= 1;
        if (inputManager.isKeyDown('KeyS') || inputManager.isKeyDown('ArrowDown')) dirY += 1;
        if (inputManager.isKeyDown('KeyA') || inputManager.isKeyDown('ArrowLeft')) dirX -= 1;
        if (inputManager.isKeyDown('KeyD') || inputManager.isKeyDown('ArrowRight')) dirX += 1;

        if (dirX === 0 && dirY === 0) dirX = player.facing || 1;
        else { const len = Math.sqrt(dirX * dirX + dirY * dirY); dirX /= len; dirY /= len; }

        player.dashTimer = player.maxDashTimer;
        player.dashCooldownTimer = 45;
        player.dashDir = { x: dirX * dashSpeed, y: dirY * dashSpeed };
        audioManager.playDash();
        spawnParticle(player.pos, '#fff', 5, 2);

        if (characterClass === CharacterClass.GUNNER) { if (player.upgradeCounts?.['quick_draw_prep']) { player.quickDrawStacks = 3; player.quickReloadBuffTimer = 3000; addFloatingText("速射准备!", player.pos.x, player.pos.y - 60, '#facc15', 1.2); } }
    };

    // [NEW] 英雄联盟式技能瞄准 - 点击技能图标进入瞄准模式
    const handleSkillClickWithAutoTarget = (slot: number) => {
        // 如果正在瞄准同一技能，取消瞄准
        if (aimingSkillSlot === slot) {
            setAimingSkillSlot(null);
            return;
        }
        // 进入瞄准模式
        setAimingSkillSlot(slot);
    };

    // [NEW] 确认释放瞄准中的技能
    const confirmAimingSkill = () => {
        if (aimingSkillSlot === null) return;
        const player = playerRef.current;

        // [FIX] If player is already AIMING this skill, RELEASE it instead of re-triggering
        if (player.skillState && player.skillState.state === 'AIMING') {
            // Call release logic
            const rawCtx: CombatSystem.CombatContext = { player: playerRef.current, enemies: enemiesRef.current, projectiles: projectilesRef.current, particles: particlesRef.current, props: propsRef.current, stats: statsRef.current, mouse: inputManager.mouse, camera: cameraRef.current, audioManager, addFloatingText, triggerShake, lastShotTime: lastShotTimeRef.current, setLastShotTime: (t) => lastShotTimeRef.current = t, noCooldown: noCooldownRef.current };
            const ctx = bridgeCombatContext(rawCtx, coreEventQueueRef.current) as CombatSystem.CombatContext;
            CombatSystem.releaseXuanmenSkill(ctx, aimingSkillSlot, characterClass);
            consumeEvents(coreEventQueueRef.current, audioManager, NewAudioManager, addFloatingText, triggerShake, ripplesRef.current);
        } else {
            // Otherwise, trigger the skill normally
            handleTriggerSkill(aimingSkillSlot);
        }

        // 退出瞄准模式
        setAimingSkillSlot(null);
    };

    // [NEW] 取消瞄准模式
    const cancelAiming = () => {
        setAimingSkillSlot(null);
    };

    // [NEW] ESC 键取消瞄准模式
    useEffect(() => {
        const handleEscCancel = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && aimingSkillSlot !== null) {
                e.preventDefault();
                e.stopPropagation();
                cancelAiming();
            }
        };
        window.addEventListener('keydown', handleEscCancel, true); // 使用 capture 优先处理
        return () => window.removeEventListener('keydown', handleEscCancel, true);
    }, [aimingSkillSlot]);

    const spawnWaterPortal = (pos: Vector2) => {
        portalRef.current = {
            id: `PORTAL_${Date.now()}`,
            type: 'portal',
            subtype: DecorationType.WATER_PORTAL,
            pos: { ...pos },
            velocity: { x: 0, y: 0 },
            radius: 50,
            color: '#22d3ee',
            hp: 9999, maxHp: 9999,
            rotation: 0,
            alpha: 0, // Fade in
            animationState: 'OPENING' // Custom property for animation logic if needed
        } as any;

        // Massive particle effect
        spawnParticle(pos, '#22d3ee', 60, 6, 4);
        spawnParticle(pos, '#bae6fd', 40, 8, 3);
        spawnParticle(pos, '#ffffff', 20, 10, 2);

        // Sound
        audioManager.playPortal();
    };

    const handleBossDefeated = (pos: Vector2) => {
        const startTileX = Math.floor(pos.x / TILE_SIZE);
        const startTileY = Math.floor(pos.y / TILE_SIZE);
        let foundX = -1, foundY = -1;

        // Increased radius search for water
        for (let r = 1; r < 30; r++) {
            for (let i = -r; i <= r; i++) {
                for (let j = -r; j <= r; j++) {
                    if (Math.abs(i) !== r && Math.abs(j) !== r) continue;
                    const tx = startTileX + i;
                    const ty = startTileY + j;
                    if (tx >= 0 && tx < MAP_WIDTH && ty >= 0 && ty < MAP_HEIGHT) {
                        if (mapRef.current[ty][tx] === TileType.WATER) {
                            foundX = tx; foundY = ty;
                            break;
                        }
                    }
                }
                if (foundX !== -1) break;
            }
            if (foundX !== -1) break;
        }

        // FALLBACK: If boss died deep inland, force create a small lake/dock nearby
        if (foundX === -1) {
            foundX = startTileX + 5;
            foundY = startTileY;

            // Ensure within bounds
            if (foundX >= MAP_WIDTH) foundX = MAP_WIDTH - 2;
            if (foundX < 0) foundX = 1;
            if (foundY >= MAP_HEIGHT) foundY = MAP_HEIGHT - 2;
            if (foundY < 0) foundY = 1;

            // Force modify map to ensure boat spawns on water
            mapRef.current[foundY][foundX] = TileType.WATER;
            // Optional: Make adjacent tile also water or dock for aesthetics
            if (foundX > 0) mapRef.current[foundY][foundX - 1] = TileType.GRASS;
        }

        if (foundX !== -1) {
            const spawnPos = { x: foundX * TILE_SIZE + TILE_SIZE / 2, y: foundY * TILE_SIZE + TILE_SIZE / 2 };
            boatsRef.current.push({
                id: 'REALM_FERRY',
                type: 'boat',
                isSpecial: true,
                pos: spawnPos,
                velocity: { x: 0, y: 0 },
                radius: 35,
                color: '#450a0a',
                hp: 9999, maxHp: 9999,
                rotation: 0
            });
            // Visual cue
            addFloatingText("幽冥渡船已现世!", spawnPos.x, spawnPos.y - 50, '#3b82f6', 3.0);
            spawnParticle(spawnPos, '#3b82f6', 30, 8); // Huge splash/magic effect
            audioManager.playPortal(); // Existing sound

            // OPEN SPEC: Spawn Water Portal nearby (e.g., 3 tiles away)
            // Try to find another water tile nearby
            let portalX = foundX + 3;
            let portalY = foundY;
            if (portalX >= MAP_WIDTH || mapRef.current[portalY][portalX] !== TileType.WATER) {
                // Fallback: spawn closer or on same spot if needed, but let's try to offset
                // If not water, just force it to be water or spawn on top
                portalX = foundX + 2;
            }
            // Ensure portal location is water
            if (portalX < MAP_WIDTH && portalY < MAP_HEIGHT) {
                if (mapRef.current[portalY][portalX] !== TileType.WATER) {
                    mapRef.current[portalY][portalX] = TileType.WATER;
                }
                spawnWaterPortal({ x: portalX * TILE_SIZE + TILE_SIZE / 2, y: portalY * TILE_SIZE + TILE_SIZE / 2 });
                addFloatingText("传送门开启!", portalX * TILE_SIZE, portalY * TILE_SIZE - 60, '#22d3ee', 3.0);
            }
        }
    };

    const handleInteract = () => {
        const player = playerRef.current;

        // Portal
        if (portalRef.current && Math.hypot(player.pos.x - portalRef.current.pos.x, player.pos.y - portalRef.current.pos.y) < 80) {
            // [OPENSPEC] Water Portal Constraint: Only accessible via Ghost Ship
            if (portalRef.current.subtype === DecorationType.WATER_PORTAL) {
                if (!player.onRealmBoat) {
                    addFloatingText("唯有幽冥船方通过...", player.pos.x, player.pos.y - 60, '#ef4444', 2.0);
                    audioManager.playUiSelect();
                    return;
                }
            }

            triggerShake(20, 30); audioManager.playPortal(); statsRef.current.currentMapType = MapType.ICE_WORLD; generateMap(MapType.ICE_WORLD); player.pos = { x: TILE_SIZE * 4, y: TILE_SIZE * 4 }; portalRef.current = null; enemiesRef.current = []; projectilesRef.current = []; addFloatingText("欢迎来到极寒废土", player.pos.x, player.pos.y - 50, '#bae6fd', 2);
            return;
        }

        // [NEW] LEVEL UP ALTAR INTERACTION
        const nearbyAltar = propsRef.current.find(p =>
            p.subtype === DecorationType.LEVEL_ALTAR &&
            Math.hypot(player.pos.x - p.pos.x, player.pos.y - p.pos.y) < 80
        );

        if (nearbyAltar) {
            if (statsRef.current.xp >= statsRef.current.xpToNextLevel) {
                // ===== BREAKTHROUGH EFFECTS =====
                NewAudioManager.stopChargeHum();
                NewAudioManager.startChargeHum();
                setTimeout(() => NewAudioManager.stopChargeHum(), 2500);
                audioManager.playLevelUp();

                // Visuals: Multi-layer particles
                spawnParticle(player.pos, '#22d3ee', 80, 30);
                spawnParticle(player.pos, '#5eead4', 60, 25);
                for (let i = 0; i < 12; i++) {
                    const angle = (i / 12) * Math.PI * 2;
                    const p = { x: player.pos.x + Math.cos(angle) * 30, y: player.pos.y + Math.sin(angle) * 15 };
                    spawnParticle(p, '#a5f3fc', 3 + Math.random() * 3, 8);
                }
                spawnParticle(player.pos, '#ffffff', 20, 15);
                triggerShake(25, 30);

                addFloatingText("境界突破!", player.pos.x, player.pos.y - 80, '#22d3ee', 3.5);
                addFloatingText("✦", player.pos.x - 40, player.pos.y - 60, '#5eead4', 2.0);
                addFloatingText("✦", player.pos.x + 40, player.pos.y - 60, '#5eead4', 2.0);

                triggerLevelUp(false); // [FIX] Manual interaction = Play Intro
            } else {
                addFloatingText("修为不足...", player.pos.x, player.pos.y - 60, '#94a3b8', 1.5);
                audioManager.playUiSelect();
            }
            return;
        }
        // BOAT LOGIC (Boarding/Dismounting)
        if (player.onBoat) {
            const checkDist = 40;
            const angle = player.rotation || 0;
            const dx = Math.cos(angle) * checkDist;
            const dy = Math.sin(angle) * checkDist;
            const targetX = player.pos.x + dx;
            const targetY = player.pos.y + dy;

            const tx = Math.floor(targetX / TILE_SIZE);
            const ty = Math.floor(targetY / TILE_SIZE);

            const validLand = [TileType.GRASS, TileType.SAND, TileType.SNOW];
            const tile = mapRef.current[ty]?.[tx];

            if (validLand.includes(tile)) {
                const boatX = player.pos.x - dx * 1.5;
                const boatY = player.pos.y - dy * 1.5;

                boatsRef.current.push({
                    id: `boat_dropped_${Date.now()}`,
                    type: 'boat',
                    pos: { x: boatX, y: boatY },
                    velocity: { x: 0, y: 0 },
                    radius: 30, color: '#8b4513', hp: 999, maxHp: 999,
                    rotation: player.rotation,
                    isSpecial: player.onRealmBoat
                });

                player.onBoat = false;
                player.onRealmBoat = false;
                player.pos.x = targetX;
                player.pos.y = targetY;

                addFloatingText("已下船", player.pos.x, player.pos.y - 30, '#fff');
                audioManager.playUiSelect();
            } else {
                addFloatingText("无法在此处登陆", player.pos.x, player.pos.y - 50, '#ef4444');
            }
            return;
        } else {
            let nearestBoatIndex = -1;
            let minDist = 70;

            boatsRef.current.forEach((b, idx) => {
                const dist = Math.hypot(player.pos.x - b.pos.x, player.pos.y - b.pos.y);
                if (dist < minDist) {
                    minDist = dist;
                    nearestBoatIndex = idx;
                }
            });

            if (nearestBoatIndex !== -1) {
                const boat = boatsRef.current[nearestBoatIndex];
                player.onBoat = true;
                player.onRealmBoat = !!boat.isSpecial;
                player.pos = { ...boat.pos };
                player.rotation = boat.rotation || 0;

                boatsRef.current.splice(nearestBoatIndex, 1);

                if (player.onRealmBoat) {
                    addFloatingText("幽冥渡船 - 已登船", player.pos.x, player.pos.y - 30, '#facc15');
                } else {
                    addFloatingText("已登船", player.pos.x, player.pos.y - 30, '#fff');
                }
                audioManager.playUiSelect();
                return;
            }
        }

        // Props Interaction (Chests)
        const interactablePropIndex = propsRef.current.findIndex(p => p.propType === PropType.CHEST && p.propActive && Math.hypot(player.pos.x - p.pos.x, player.pos.y - p.pos.y) < 50);
        if (interactablePropIndex !== -1) {
            const chest = propsRef.current[interactablePropIndex];
            chest.propActive = false;
            audioManager.playUpgradeSelect();

            for (let i = 0; i < 5; i++) {
                LootSystem.spawnItem(itemsRef.current, { x: chest.pos.x + (Math.random() - 0.5) * 30, y: chest.pos.y + (Math.random() - 0.5) * 30 });
            }
            addFloatingText("宝藏!", chest.pos.x, chest.pos.y - 40, '#facc15', 1.5);
            spawnParticle(chest.pos, '#facc15', 20, 5);
            propsRef.current.splice(interactablePropIndex, 1);
            return;
        }

        // Boss Altar
        const tileX = Math.floor(player.pos.x / TILE_SIZE);
        const tileY = Math.floor(player.pos.y / TILE_SIZE);
        for (let oy = -1; oy <= 1; oy++) {
            for (let ox = -1; ox <= 1; ox++) {
                const tx = tileX + ox;
                const ty = tileY + oy;
                if (tx >= 0 && tx < MAP_WIDTH && ty >= 0 && ty < MAP_HEIGHT) {
                    const decor = groundDecorationsRef.current[ty][tx];
                    if (decor) {
                        const isBossTemple = decor.type === DecorationType.BOSS_ALTAR ||
                            decor.type === DecorationType.TOXIC_REACTOR ||
                            decor.type === DecorationType.SHOGUN_SHRINE ||
                            decor.type === DecorationType.HELLFIRE_TOTEM ||
                            decor.type === DecorationType.GLACIAL_CORE;

                        if (isBossTemple && decor.active !== false) {
                            const bossState = bossManagerStateRef.current;

                            // Check kill requirement (50 kills)
                            if (!checkPropActivation(bossState, statsRef.current.enemiesKilled)) {
                                if (decor.type === DecorationType.TOXIC_REACTOR) addFloatingText("需更强的生物质...", decor.pos.x, decor.pos.y - 50, '#a3e635', 1.0);
                                else if (decor.type === DecorationType.SHOGUN_SHRINE) addFloatingText("灵魂不足...", decor.pos.x, decor.pos.y - 50, '#60a5fa', 1.0);
                                else if (decor.type === DecorationType.HELLFIRE_TOTEM) addFloatingText("需更多祭品...", decor.pos.x, decor.pos.y - 50, '#f87171', 1.0);
                                else if (decor.type === DecorationType.GLACIAL_CORE) addFloatingText("核心能量不足...", decor.pos.x, decor.pos.y - 50, '#0ea5e9', 1.0);
                                else addFloatingText("封印尚未松动...", decor.pos.x, decor.pos.y - 50, '#9ca3af', 1.0);
                                audioManager.playUiSelect(); // "Negative" sound ideally
                                return;
                            }

                            // Interaction Logic
                            decor.active = false;

                            // Determine boss type from temple type
                            let bossType = BossType.SHOGUN; // Default fallback
                            if (decor.type === DecorationType.TOXIC_REACTOR) bossType = BossType.TOXIC_TITAN;
                            else if (decor.type === DecorationType.SHOGUN_SHRINE) bossType = BossType.SHOGUN;
                            else if (decor.type === DecorationType.HELLFIRE_TOTEM) bossType = BossType.DEVIL_BOY;
                            else if (decor.type === DecorationType.GLACIAL_CORE) bossType = BossType.CONSTRUCT;

                            // Specific Temple Effects
                            if (decor.type === DecorationType.TOXIC_REACTOR) {
                                if ((audioManager as any).playSludgeBubble) (audioManager as any).playSludgeBubble();
                                triggerShake(5, 10);
                                spawnParticle(decor.pos, '#a3e635', 30, 5);
                            } else if (decor.type === DecorationType.SHOGUN_SHRINE) {
                                if ((audioManager as any).playGhostWhisper) (audioManager as any).playGhostWhisper();
                                triggerShake(2, 5);
                                spawnParticle(decor.pos, '#60a5fa', 20, 3);
                            } else if (decor.type === DecorationType.HELLFIRE_TOTEM) {
                                if (player.hp > 10 && !infiniteHp) {
                                    player.hp -= 10;
                                    statsRef.current.playerHp = player.hp;
                                    addFloatingText("-10 HP 献祭", player.pos.x, player.pos.y - 40, '#ef4444', 1.5);
                                    if ((audioManager as any).playLavaHiss) (audioManager as any).playLavaHiss();
                                }
                                triggerShake(10, 20);
                                spawnParticle(decor.pos, '#ef4444', 40, 6);
                            } else if (decor.type === DecorationType.GLACIAL_CORE) {
                                // Ice Crack Sound
                                if ((audioManager as any).playIceCrack) (audioManager as any).playIceCrack();
                                triggerShake(8, 15);
                                spawnParticle(decor.pos, '#0ea5e9', 35, 4); // Cyan particles
                            }

                            startBossIntro(bossState, bossType, Date.now());
                            bossManagerSpawnBoss(bossState, bossType, { x: tx * TILE_SIZE + TILE_SIZE / 2, y: ty * TILE_SIZE + TILE_SIZE / 2 }, enemiesRef.current, statsRef.current, triggerShake, addFloatingText, audioManager);
                            return;
                        }
                        // NEW: Building Interactions
                        if (decor.subtype === DecorationType.BUILDING) {
                            const dist = Math.hypot(player.pos.x - decor.pos.x, player.pos.y - decor.pos.y);
                            if (dist < 100) {
                                if (decor.buildingType === BuildingType.FISHERMAN_HUT) {
                                    if (player.hp < player.maxHp) {
                                        player.hp = player.maxHp; statsRef.current.playerHp = player.hp;
                                        addFloatingText("在渔夫小屋休息: 生命已恢复", decor.pos.x, decor.pos.y - 60, '#22c55e', 2);
                                        audioManager.playUpgradeSelect();
                                    } else {
                                        addFloatingText("渔夫在忙碌地整理渔网...", decor.pos.x, decor.pos.y - 60, '#fff', 1.5);
                                    }
                                    return;
                                } else if (decor.buildingType === BuildingType.GUARDIAN_STATUE) {
                                    // Grant a temporary shield or buff
                                    if (!player.modifiers.defenseMult) player.modifiers.defenseMult = 1;
                                    player.modifiers.defenseMult += 0.1;
                                    addFloatingText("守护者祝福: 防御力提升!", decor.pos.x, decor.pos.y - 60, '#facc15', 2);
                                    spawnParticle(decor.pos, '#facc15', 20, 5);
                                    audioManager.playLevelUp();
                                    return;
                                } else if (decor.buildingType === BuildingType.ANCIENT_RUINS) {
                                    statsRef.current.xp += 500;
                                    addFloatingText("发现遗迹: +500 XP", decor.pos.x, decor.pos.y - 60, '#a855f7', 2);
                                    spawnParticle(decor.pos, '#a855f7', 15, 5);
                                    audioManager.playCoinPing();
                                    return;
                                }
                            }
                        }
                    }
                }
            }
        }

        // Shrines
        const nearbyShrine = shrinesRef.current.find(s => !s.shrineUsed && Math.hypot(player.pos.x - s.pos.x, player.pos.y - s.pos.y) < 60);
        if (nearbyShrine) {
            nearbyShrine.shrineUsed = true; audioManager.playUpgradeSelect(); triggerShake(10, 10); spawnParticle(nearbyShrine.pos, nearbyShrine.color, 30, 8);
            if (nearbyShrine.shrineType === ShrineType.LEGENDARY) {
                if (!player.modifiers) player.modifiers = { damageMult: 1 } as any;
                player.modifiers!.damageMult += 0.3;
                player.modifiers!.maxHpMult += 0.3;
                player.maxHp *= 1.3;
                player.hp = player.maxHp;
                addFloatingText("传说之力: 全属性大幅提升!", player.pos.x, player.pos.y - 60, '#facc15', 3);
            }
            else if (nearbyShrine.shrineType === ShrineType.HEAL) { player.hp = player.maxHp; statsRef.current.playerHp = player.hp; addFloatingText("完全恢复!", player.pos.x, player.pos.y - 50, '#22c55e', 2); }
            else if (nearbyShrine.shrineType === ShrineType.BLOOD) { const dmg = player.maxHp * 0.2; player.hp = Math.max(1, player.hp - dmg); statsRef.current.playerHp = player.hp; if (!player.modifiers) player.modifiers = { damageMult: 1 } as any; player.modifiers!.damageMult += 0.15; addFloatingText("鲜血祭祀: 伤害 +15%", player.pos.x, player.pos.y - 50, '#ef4444', 2); }
            else { const r = Math.random(); if (r < 0.4) { statsRef.current.xp += 300; addFloatingText("意外之财! +300 XP", player.pos.x, player.pos.y - 50, '#facc15', 2); } else if (r < 0.7) { EnemySystem.spawnEnemy(enemiesRef.current, player, statsRef.current, 0, Date.now(), mapRef.current); EnemySystem.spawnEnemy(enemiesRef.current, player, statsRef.current, 0, Date.now(), mapRef.current); addFloatingText("陷阱!", player.pos.x, player.pos.y - 50, '#ef4444', 2); } else { if (!player.modifiers) player.modifiers = { speedMult: 1 } as any; player.modifiers!.speedMult += 0.2; addFloatingText("神速之力!", player.pos.x, player.pos.y - 50, '#bae6fd', 2); } }
        }
    };

    // --- USE HOOKS ---
    // [NEW] Input System & Bindings
    useEffect(() => {
        if (canvasRef.current) inputManager.init(canvasRef.current);
        inputManager.setPaused(isPaused);

        // Define Bindings
        const unbindDown = inputManager.onKeyDown((code) => {
            // Escape handled in separate effect (Line 1224) - but we can consolidate if we want?
            // Existing handler at 1224 handles 'Escape'. We can leave it or merge. 
            // Let's leave escape to the existing listener to avoid conflict/duplication for now.
            // Wait, useGameInput handled Escape? Yes. And GameCanvas at 1224 ALSO handles Escape? (Step 5152)
            // Line 1224: window.addEventListener('keydown', handleKeyDown) checks Escape.
            // So duplicate escape handling? 
            // useGameInput called onTogglePause.
            // 1224 calls onTogglePause OR setShowSettings(false).
            // It seems redundant. I will skip Escape here.

            if (isPaused || levelUpOptions || evolutionOptions) return;

            // Reload
            if (code === 'KeyR' && characterClass === 'GUNNER') {
                const player = playerRef.current;
                if (player.ammo! < player.maxAmmo! && !player.reloading) {
                    player.reloading = true;
                    const isFastReload = player.quickReloadBuffTimer && player.quickReloadBuffTimer > 0;
                    player.reloadTimer = isFastReload ? 1000 : 2000;
                    if (isFastReload) addFloatingText("快速装填!", player.pos.x, player.pos.y - 70, '#38bdf8', 1.2);
                    else addFloatingText("装弹中...", player.pos.x, player.pos.y - 50, '#9ca3af', 1.2);
                }
            }

            // Skills
            if (code === 'Digit1') handleTriggerSkill(0);
            if (code === 'Digit2') handleTriggerSkill(1);
            if (code === 'Digit3') handleTriggerSkill(2);
            if (code === 'Digit4') handleTriggerSkill(3);
            if (code === 'KeyQ') handleTriggerSkill(3);

            // Dash
            if (code === 'ShiftLeft' || code === 'ShiftRight') handleTriggerDash();

            // Interact
            if ((code === 'KeyE' || code === 'KeyF') && typeof handleInteract === 'function') handleInteract();

            // Parry
            if (code === 'Space') {
                if (characterClass === 'MAGE' && (!playerRef.current.parryCooldown || playerRef.current.parryCooldown <= 0)) {
                    NewAudioManager.playTaijiParry();
                }
            }
        });

        const unbindUp = inputManager.onKeyUp((code) => {
            // Mage Release
            if (characterClass === 'MAGE') {
                if (code === 'Digit1') handleReleaseSkill(0);
                if (code === 'Digit2') handleReleaseSkill(1);
            }
            // [FIX] Samurai S2 Release
            if (characterClass === 'SAMURAI') {
                if (code === 'Digit2') handleReleaseSkill(1);
            }
        });

        return () => {
            unbindDown();
            unbindUp();
            inputManager.cleanup();
        };
    }, [isPaused, levelUpOptions, evolutionOptions, characterClass, showSettings]); // Removed onTogglePause dependency if not using escape here

    // Shim for Refs (Legacy Support)
    const keysRef = { current: inputManager.keys };
    const mouseRef = { current: inputManager.mouse };

    const triggerLevelUp = (chained: boolean = false) => {
        // [FIX] If chained (subsequent level up in same batch), skip intro animation.
        setSkipUpgradeIntro(chained);
        audioManager.playLevelUp(); statsRef.current.isPaused = true;
        const availableUpgrades = ALL_UPGRADES.filter(u => {
            if (u.maxStacks) { const currentCount = playerRef.current.upgradeCounts?.[u.id] || 0; if (currentCount >= u.maxStacks) return false; }
            if (u.classSpecific && u.classSpecific !== characterClass) return false;
            if (u.prerequisite) {
                const hasPrereq = (playerRef.current.upgradeCounts?.[u.prerequisite] || 0) > 0;
                if (!hasPrereq) return false;
            }
            return true;
        });
        setLevelUpOptions([...availableUpgrades].sort(() => 0.5 - Math.random()).slice(0, 3));
    };

    const handleSelectUpgrade = (upgrade: Upgrade) => {
        NewAudioManager.playUiSelect();
        const p = playerRef.current;
        if (p.modifiers) {
            upgrade.apply(p.modifiers);
            if (!p.upgradeCounts) p.upgradeCounts = {};
            p.upgradeCounts[upgrade.id] = (p.upgradeCounts[upgrade.id] || 0) + 1;
            if (upgrade.stat === 'maxHp' || upgrade.id === 'hp_boost') {
                const baseMaxHp = CLASS_STATS[characterClass].maxHp * (1 + (statsRef.current.level * 0.1));
                p.maxHp = baseMaxHp * p.modifiers.maxHpMult;
                p.hp = p.maxHp;
                statsRef.current.playerMaxHp = p.maxHp;
                statsRef.current.playerHp = p.hp;
                addFloatingText("最大生命值提升!", p.pos.x, p.pos.y - 60, '#22c55e', 2);
            }
        }
        const newLevel = statsRef.current.level + 1;

        // Deduct XP cost instead of resetting to 0 to support queued/batch leveling
        statsRef.current.xp = Math.max(0, statsRef.current.xp - statsRef.current.xpToNextLevel);

        statsRef.current.level = newLevel;
        statsRef.current.xpToNextLevel = Math.floor(statsRef.current.xpToNextLevel * 1.4);

        // [V5] Samurai: Auto-learn Iaido at Level 5
        if (newLevel === 5 && characterClass === CharacterClass.SAMURAI && p.modifiers) {
            if (!p.modifiers.iaidoMultiplier || p.modifiers.iaidoMultiplier === 0) {
                p.modifiers.iaidoMultiplier = 3.0; // 300% damage multiplier
                addFloatingText("⚔ 居合术·解锁 ⚔", p.pos.x, p.pos.y - 80, '#facc15', 2.5);
                triggerShake(8, 4);
            }
        }

        if (upgrade.id !== 'hp_boost') { p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.2); statsRef.current.playerHp = p.hp; }

        setLevelUpOptions(null);
        if (newLevel % 2 === 0) {
            const currentUpgrades = p.upgradeCounts || {};
            let availableEvolutions: Upgrade[] = [];

            if (characterClass === CharacterClass.GUNNER) {
                availableEvolutions = GUNNER_EVOLUTIONS.filter(u => !currentUpgrades[u.id]);
            }
            else if (characterClass === CharacterClass.SAMURAI) {
                // V5 二选一: 按 skillSlot 顺序选择 (S1=0, S2=1, S3=2, S4=3)
                const skillSlotOrder = [0, 1, 2, 3]; // S1, S2, S3, S4

                for (const targetSlot of skillSlotOrder) {
                    // 找到该槽位的所有分支
                    const slotEvolutions = SAMURAI_EVOLUTIONS.filter(u =>
                        u.skillSlot === targetSlot && !currentUpgrades[u.id]
                    );

                    // 检查玩家是否已经拥有该槽位的进化
                    const hasSlotEvolution = SAMURAI_EVOLUTIONS.some(u =>
                        u.skillSlot === targetSlot && currentUpgrades[u.id]
                    );

                    // 如果该槽位还没选过，且有至少2个可选分支，展示选项
                    // [FIX] S4 has 3 branches, so show all available (up to 3)
                    if (!hasSlotEvolution && slotEvolutions.length >= 2) {
                        availableEvolutions = slotEvolutions.slice(0, 3); // [FIX] Show up to 3
                        break;
                    }
                }
            }
            else if (characterClass === CharacterClass.MAGE) {
                // Mage uses skill-specific branching: level 2=S1, 4=S2, 6=S3, 8=S4, 10=Passive
                const skillSlotOrder = [0, 1, 2, 3, 4]; // S1, S2, S3, S4, Passive
                const evolutionIndex = Math.floor((newLevel - 2) / 2); // 0, 1, 2, 3, 4

                if (evolutionIndex < skillSlotOrder.length) {
                    const targetSlot = skillSlotOrder[evolutionIndex];
                    // Find the 2 evolutions for this skill slot that haven't been picked
                    const slotEvolutions = MAGE_EVOLUTIONS.filter(u =>
                        u.skillSlot === targetSlot && !currentUpgrades[u.id]
                    );

                    // Check if player already has an evolution for this slot
                    const hasSlotEvolution = MAGE_EVOLUTIONS.some(u =>
                        u.skillSlot === targetSlot && currentUpgrades[u.id]
                    );

                    if (!hasSlotEvolution && slotEvolutions.length > 0) {
                        availableEvolutions = slotEvolutions;
                    }
                }
            }

            if (availableEvolutions.length > 0) {
                setEvolutionOptions(availableEvolutions);
                setSkipUpgradeIntro(true); // [FIX] Ensure Evolution also skips intro if coming from Upgrade
                return;
            }
        }
        // [FIX] Chained Level-Up: If XP still sufficient, trigger another level-up
        if (statsRef.current.xp >= statsRef.current.xpToNextLevel) {
            triggerLevelUp(true); // [FIX] Chained level up = Skip Intro
        } else {
            statsRef.current.isPaused = false;
        }
    };

    const handleSelectEvolution = (upgrade: Upgrade) => {
        NewAudioManager.playUpgradeSelect();
        const p = playerRef.current;
        if (p.modifiers) {
            upgrade.apply(p.modifiers);
            if (!p.upgradeCounts) p.upgradeCounts = {};
            p.upgradeCounts[upgrade.id] = 1;
        }
        addFloatingText("技能进化!", p.pos.x, p.pos.y - 80, '#facc15', 2.5);
        setEvolutionOptions(null);
        // [FIX] Chained Level-Up: If XP still sufficient, trigger another level-up
        if (statsRef.current.xp >= statsRef.current.xpToNextLevel) {
            triggerLevelUp(true); // [FIX] Chained level up = Skip Intro
        } else {
            statsRef.current.isPaused = false;
        }
    };

    // --- TRANSITION LOGIC ---
    const performMapTransition = (newMapType: MapType, playerPos: Vector2, duration: number = 1500, silent: boolean = false) => {
        const destName = newMapType === MapType.ICE_WORLD ? "极寒海域 (Frozen Seas)" : "无尽草原 (Endless Plains)";
        isTransitioningRef.current = true;

        if (!silent) {
            setTransition({ active: true, opacity: 0, text: `正在前往: ${destName}` });
            // 1. Fade Out
            setTimeout(() => setTransition(prev => ({ ...prev, opacity: 1 })), 50);
            audioManager.playChargeReady();
        }

        // 2. Switch (Hidden) - Use requestAnimationFrame to give browser breathing room
        setTimeout(() => {
            statsRef.current.currentMapType = newMapType;
            // Defer heavy map generation to next frame to prevent stutter
            requestAnimationFrame(() => {
                generateMap(newMapType);

                enemiesRef.current = [];
                projectilesRef.current = [];
                itemsRef.current = [];
                // NOTE: Do NOT clear propsRef here - it was just populated by generateMap!

                if (playerPos.x < 0) playerRef.current.pos.x = MAP_WIDTH * TILE_SIZE - TILE_SIZE * 2;
                else if (playerPos.x > MAP_WIDTH * TILE_SIZE) playerRef.current.pos.x = TILE_SIZE * 2;
                if (playerPos.y < 0) playerRef.current.pos.y = MAP_HEIGHT * TILE_SIZE - TILE_SIZE * 2;
                else if (playerPos.y > MAP_HEIGHT * TILE_SIZE) playerRef.current.pos.y = TILE_SIZE * 2;

                // [FIX] Boat Logic: Only spawn/keep boat if NOT transitioning to Grassland (Descent)
                if (newMapType !== MapType.GRASSLAND) {
                    if (playerRef.current.onBoat) {
                        // Keep boat if already on one and not Grassland
                    } else {
                        // Auto-spawn boat for water maps if needed (e.g. Ice World if implemented)
                        boatsRef.current.push({
                            id: 'boat_arrival', type: 'boat',
                            pos: { x: playerRef.current.pos.x, y: playerRef.current.pos.y + 50 },
                            velocity: { x: 0, y: 0 }, radius: 30, color: '#8b4513', hp: 999, maxHp: 999,
                            rotation: 0
                        });
                    }
                } else {
                    // FORCE RESET BOAT STATE for Grassland (Descent)
                    playerRef.current.onBoat = false;
                    playerRef.current.onRealmBoat = false;
                    isTransitioningRef.current = false;
                }

                // 3. Fade In
                if (newMapType !== MapType.DRAGON_PLATFORM && newMapType !== MapType.ICE_WORLD) {
                    // [V3.3] Cinematic Landing
                    startLandingSequence(playerRef.current.pos.y);

                    // [FIX] Descent Visuals: Keep Overlay Active!
                    // Do NOT fade out immediately. Keep opacity 1 so we see the Transparent Vignette & Beam

                    // Dismiss overlay ONLY after landing finishes (2.8s + buffer = 3.0s)
                    setTimeout(() => {
                        setTransition(prev => ({ ...prev, opacity: 0 })); // Fade out vignette
                        setTimeout(() => {
                            setTransition(prev => ({ ...prev, active: false }));
                            isTransitioningRef.current = false;
                        }, 500); // 0.5s fade out
                    }, 3000); // Wait for descent
                } else {
                    // Standard Fade In
                    setTimeout(() => {
                        setTransition(prev => ({ ...prev, opacity: 0 }));
                        setTimeout(() => {
                            setTransition(prev => ({ ...prev, active: false }));
                            isTransitioningRef.current = false;
                        }, 1000);
                    }, 500);
                }

            }); // End of requestAnimationFrame callback
        }, duration);
    };

    const handleToggleSettings = () => {
        if (showSettings) {
            // Closing Settings
            setShowSettings(false);
            statsRef.current.isPaused = false; // Resume Game

            if (pendingLevelUps > 0) {
                // Apply pending levels by injecting massive XP calculated via geometric series
                // Sum = currentReq * ((1.4^N - 1) / 0.4)
                // We add a 1.1x buffer to ensure we safely cross the threshold even with rounding issues
                const growthFactor = 1.4;
                const currentReq = statsRef.current.xpToNextLevel;
                const totalXpNeeded = currentReq * ((Math.pow(growthFactor, pendingLevelUps) - 1) / (growthFactor - 1)) * 1.1;

                statsRef.current.xp += Math.floor(totalXpNeeded);

                // Visual Feedback for debug action
                addFloatingText(`DEBUG: 注入 XP +${Math.floor(totalXpNeeded)}`, playerRef.current.pos.x, playerRef.current.pos.y - 100, '#facc15', 2);

                setPendingLevelUps(0);
            }
        } else {
            // Opening Settings
            setShowSettings(true);
            statsRef.current.isPaused = true; // Pause Game
        }
    };

    // [NEW] ESC Key Listener for Settings Toggle
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.code === 'Escape') {
                if (showSettings) {
                    setShowSettings(false); // If settings open, close it back to pause menu or game
                } else {
                    onTogglePause(); // Toggle Pause Menu
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [showSettings, onTogglePause]);

    const handleDebugLevelUp = () => {
        setPendingLevelUps(prev => prev + 1);
        NewAudioManager.playCoinPing();
    };

    const handleDebugSpawnBoss = (type: BossType) => {
        const state = bossManagerStateRef.current;
        // Reset state
        state.bossSpawned = false;
        state.bossDefeated = false;
        state.introActive = false;
        state.propActivated = true; // Force activate

        // Remove existing boss if any - filter more broadly to catch all boss types
        enemiesRef.current = enemiesRef.current.filter(e =>
            e.type !== 'enemy' ||
            (e.enemyType !== 'BOSS_GRASS' && e.enemyType !== 'BOSS_ICE' && !e.bossType)
        );

        // Start intro immediately
        const now = Date.now();
        startBossIntro(state, type, now);

        // Unpause if paused by settings
        setShowSettings(false);
        statsRef.current.isPaused = false;

        addFloatingText(`DEBUG: 重置为 ${type}!`, playerRef.current.pos.x, playerRef.current.pos.y - 100, '#ef4444', 2);
    };

    // [DEBUG] Add Score
    const handleDebugAddScore = (amount: number) => {
        scoreManager.addScore(amount);
        addFloatingText(`DEBUG: +${amount} 积分`, playerRef.current.pos.x, playerRef.current.pos.y - 60, '#facc15', 2.0);
    };

    // [NEW] Reset Level (Training Mode) - HARD RESET
    const handleResetLevel = () => {
        // 1. Reset Base Stats
        statsRef.current.level = 1;
        statsRef.current.xp = 0;
        statsRef.current.xpToNextLevel = 100; // Default base
        statsRef.current.activeCooldowns = {};

        // 2. Clear Upgrades & Modifiers (Deep Reset)
        playerRef.current.upgradeCounts = {};
        playerRef.current.modifiers = {
            damageMult: 1.0, fireRateMult: 1.0, speedMult: 1.0, rangeMult: 1.0, maxHpMult: 1.0, extraProjectiles: 0, blockChance: 0, executionThreshold: 0, funnelCount: 0, funnelFireRateMult: 1.0, funnelElectricChance: 0, funnelBurnChance: 0, knockbackMult: 1.0, ricochetCount: 0,
            iaidoMultiplier: 0
        };
        // Clear Class Specific States (Critical for removing lingering effects like Spirit Swords)
        playerRef.current.swordsmanState = undefined;
        playerRef.current.skillState = undefined;
        playerRef.current.talismanStacks = 0;

        // 3. Recalculate Derived Stats
        const stats = CLASS_STATS[characterClass];
        // Reset valid stats from ClassStats
        statsRef.current.currentDamage = stats.damage;
        statsRef.current.playerHp = stats.maxHp;
        statsRef.current.playerMaxHp = stats.maxHp;

        // Sync Player Entity
        playerRef.current.hp = stats.maxHp;
        playerRef.current.maxHp = stats.maxHp;
        playerRef.current.maxAmmo = stats.maxAmmo;
        playerRef.current.ammo = stats.maxAmmo;

        // 4. [CRITICAL] Clear Active Entities & Effects to prevent Crash/Lingering
        projectilesRef.current = [];
        particlesRef.current = [];
        // Optional: Clear enemies if desired, or keep them. Let's keep enemies for training continuity.

        // 5. Reset Boss Manager (if any boss active)
        bossManagerStateRef.current = createBossManagerState();

        // Visual Feedback
        addFloatingText("等级重置!", playerRef.current.pos.x, playerRef.current.pos.y - 100, '#ef4444', 2.0);
        NewAudioManager.playUiSelect();
    };

    // Initial Map - 只在角色类型改变时生成地图，避免暂停/升级时重复生成
    useEffect(() => {
        generateMap(MapType.DRAGON_PLATFORM); // Start at Dragon Platform
        loadDragonBg('/assets/dragon_platform/bg.png');
        lastTimeRef.current = Date.now();
    }, [characterClass]);

    useEffect(() => {
        const canvas = canvasRef.current; if (!canvas) return; const ctx = canvas.getContext('2d', { alpha: false }); if (!ctx) return; canvas.width = INTERNAL_WIDTH; canvas.height = INTERNAL_HEIGHT; let animationFrameId: number; lastTimeRef.current = Date.now();

        const gameLoop = () => {
            const now = Date.now();

            // PERFORMANCE: Limit projectile count to prevent frame drops
            const MAX_PROJECTILES = 100;
            if (projectilesRef.current.length > MAX_PROJECTILES) {
                // Remove oldest non-tracking projectiles first
                const excess = projectilesRef.current.length - MAX_PROJECTILES;
            }

            // [V3.3] Ascension Departure Update
            // [V3.3] Ascension Departure Update (Removed duplicate - now handled at line ~4121)


            // [V3.3] Cinematic Landing Update (Modular)
            if (landingRef.current.active) {
                updateLanding({
                    player: playerRef.current,
                    landingState: landingRef.current,
                    departureState: departureRef.current,
                    props: propsRef.current,
                    particles: particlesRef.current,
                    triggerShake,
                    audioManager,
                    setTransition,
                    performMapTransition,
                    scoreManager,
                    stats: statsRef.current
                });
            }

            // NEW BOSS SYSTEM: Check prop activation (50 kills)
            if (!statsRef.current.isPaused && !statsRef.current.isGameOver) {
                const bossState = bossManagerStateRef.current;

                // 1. Check if prop should be activated (50 kills)
                checkPropActivation(bossState, statsRef.current.enemiesKilled);

                // 2. E key interaction REMOVED - Triggered by destroying Altar instead


                // 3. Update intro animation if active
                if (bossState.introActive) {
                    const introComplete = updateBossIntro(bossState, now);
                    if (introComplete && !bossState.bossSpawned) {
                        // Spawn boss after intro
                        const spawnPos = findSafeSpawnPosition(playerRef.current, mapRef.current);
                        bossManagerSpawnBoss(
                            bossState,
                            bossState.currentBossType, // Use dynamic type!
                            spawnPos,
                            enemiesRef.current,
                            statsRef.current,
                            triggerShake,
                            addFloatingText,
                            NewAudioManager
                        );
                    }
                }

                // 4. Update boss AI - Pass 0 if paused to stop boss skills
                const bossTimeScale = (isPaused || statsRef.current.isPaused) ? 0 : 1;
                updateBoss(
                    bossState,
                    enemiesRef.current,
                    playerRef.current,
                    projectilesRef.current,
                    particlesRef.current,
                    statsRef.current,
                    audioManager, // Use audioManager from audioSystem.ts which has playEarthRupture
                    addFloatingText,
                    triggerShake,
                    bossTimeScale
                );
            }

            animationFrameId = requestAnimationFrame(gameLoop);

            // [CRITICAL] GOD MODE: Force HP to max BEFORE any game over checks
            // Use ref to avoid React closure issue
            if (infiniteHpRef.current) {
                const player = playerRef.current;
                if (player.hp < player.maxHp) {
                    player.hp = player.maxHp;
                    statsRef.current.playerHp = player.hp;
                }
                // Also prevent game over while god mode is on
                statsRef.current.isGameOver = false;
            }

            if (statsRef.current.isGameOver) return;
            if (isPaused || statsRef.current.isPaused) return;

            if (isTransitioningRef.current) return;

            const rawDelta = now - lastTimeRef.current; lastTimeRef.current = now; const timeScale = Math.min(rawDelta / 16.667, 4.0);

            if (gameMode !== GameMode.TRAINING) {
                passiveXpTimerRef.current += rawDelta;
                if (passiveXpTimerRef.current >= 1000) {
                    statsRef.current.xp += 1;
                    passiveXpTimerRef.current = 0;
                    const player = playerRef.current;
                    const stats = CLASS_STATS[characterClass];
                    const mods = player.modifiers || { damageMult: 1 };
                    const dmgMult = (1 + (statsRef.current.level * 0.1)) * mods.damageMult;
                    statsRef.current.currentDamage = stats.damage * dmgMult;
                }
            }
            timeRef.current += timeScale; const currentPalette = MAP_PALETTES[statsRef.current.currentMapType][statsRef.current.weather];
            if (shakeRef.current > 0) shakeRef.current *= Math.pow(0.9, timeScale);
            if (flashRef.current > 0) flashRef.current -= 0.1 * timeScale; // Faster fade for impact frames

            // [NEW] HITSTOP: Freeze game briefly for impact effect (parry, big hits)
            if (statsRef.current.hitStopTimer && statsRef.current.hitStopTimer > 0) {
                statsRef.current.hitStopTimer -= 1;
                // During hitstop, only render - skip physics/combat
                // Still update camera shake for visual feedback
                const shakeX = (Math.random() - 0.5) * shakeRef.current * 2; // Extra shake during hitstop
                const shakeY = (Math.random() - 0.5) * shakeRef.current * 2;
                // Early return to skip game logic but continue rendering
                // Note: requestAnimationFrame is called at the end, so we just skip the update portion
                if (statsRef.current.hitStopTimer > 0) {
                    lastTimeRef.current = now; // Prevent delta accumulation
                    // Continue to render phase below (no return here, skip is done via timeScale)
                }
            }
            const shakeX = (Math.random() - 0.5) * shakeRef.current;
            const shakeY = (Math.random() - 0.5) * shakeRef.current;

            spatialHashRef.current.clear(); for (const enemy of enemiesRef.current) { spatialHashRef.current.insert(enemy); }

            // PERFORMANCE: Cache SPIRIT_SWORD filter result for this frame (avoids 3x O(n) iterations)
            const activeSwordsCache = projectilesRef.current.filter(p => p.projectileType === 'SPIRIT_SWORD');

            // [V2.0] 每帧清空事件队列，通过 bridgeCombatContext 桥接音效/视觉事件
            const frameEventQueue = coreEventQueueRef.current;
            const rawCombatCtx: CombatSystem.CombatContext = { player: playerRef.current, enemies: enemiesRef.current, projectiles: projectilesRef.current, particles: particlesRef.current, props: propsRef.current, stats: statsRef.current, mouse: inputManager.mouse, camera: cameraRef.current, audioManager, addFloatingText, triggerShake, lastShotTime: lastShotTimeRef.current, setLastShotTime: (t) => lastShotTimeRef.current = t };
            const combatCtx = bridgeCombatContext(rawCombatCtx, frameEventQueue) as CombatSystem.CombatContext;

            // [PERF] Skip Camp & Event systems in Training Mode (no camps/events exist)
            // [FIX] Use Ref to avoid stale closure
            if (gameModeRef.current !== GameMode.TRAINING) {
                CampManager.update(rawDelta / 1000, playerRef.current, propsRef.current, enemiesRef.current, statsRef.current, audioManager, addFloatingText);
                EventSystem.updateEvents(statsRef.current, playerRef.current, enemiesRef.current, itemsRef.current, propsRef.current, timeScale, audioManager, addFloatingText, triggerShake);
            }

            CombatSystem.updateFunnels(combatCtx, now, characterClass);

            CombatSystem.updateElementalSwords(combatCtx, now);
            CombatSystem.updateXuanmenCharging(combatCtx, now, characterClass);
            CombatSystem.updateStarfallVoidSeal(combatCtx, now);

            // --- SAMURAI SKILL 4: OMNISLASH UPDATE ---
            CombatSystem.updateOmnislash(combatCtx, timeScale);

            // --- 万剑归宗: 飞剑状态机更新 ---\n            // [REMOVED] Logic is now in updateSwordsman -> handleSkill2\n            // if (characterClass === CharacterClass.SAMURAI) {\n            //     updateSpiritSwordsActive(combatCtx, timeScale);\n            // }"


            const player = playerRef.current;

            // [CRITICAL] GOD MODE: Force HP to max every frame
            if (infiniteHp && player.hp < player.maxHp) {
                player.hp = player.maxHp;
                statsRef.current.playerHp = player.hp;
            }

            // --- INK DOMAIN LOGIC (Background) ---
            const inkDomain = projectilesRef.current.find(p => p.projectileType === 'INK_DOMAIN');
            // If domain is active, enemies are frozen. 
            const enemyTimeScale = inkDomain ? 0 : timeScale;
            // Safety: Ensure omnislash.active is truly boolean true, not just truthy object
            const isOmnislashActive = player.omnislash && player.omnislash.active === true;
            const playerTimeScale = isOmnislashActive ? 0 : (inkDomain ? 0 : timeScale);

            if (inkDomain) {
                // Player partially fades or is invisible if teleporting
                player.alpha = player.omnislash?.active ? 0.3 : 1.0;
            } else {
                player.alpha = 1;
            }

            // Shatter animation tracking
            if (shatterProgressRef.current > 0) {
                shatterProgressRef.current -= 0.02 * timeScale;
                if (shatterProgressRef.current < 0) shatterProgressRef.current = 0;
            }

            if (player.onBoat && !isTransitioningRef.current) {
                const margin = TILE_SIZE;
                const atEdge = player.pos.x < -margin || player.pos.x > MAP_WIDTH * TILE_SIZE + margin || player.pos.y < -margin || player.pos.y > MAP_HEIGHT * TILE_SIZE + margin;

                if (atEdge) {
                    if (player.onRealmBoat) {
                        const newMap = statsRef.current.currentMapType === MapType.GRASSLAND ? MapType.ICE_WORLD : MapType.GRASSLAND;
                        performMapTransition(newMap, player.pos);
                    } else {
                        if (player.pos.x < -margin) player.pos.x = -margin + 10;
                        if (player.pos.x > MAP_WIDTH * TILE_SIZE + margin) player.pos.x = MAP_WIDTH * TILE_SIZE + margin - 10;
                        if (player.pos.y < -margin) player.pos.y = -margin + 10;
                        if (player.pos.y > MAP_HEIGHT * TILE_SIZE + margin) player.pos.y = MAP_HEIGHT * TILE_SIZE + margin - 10;

                        player.velocity = { x: 0, y: 0 };

                        if (Math.random() > 0.95) addFloatingText("这艘船无法穿越虚空风暴", player.pos.x, player.pos.y - 50, '#ef4444');
                    }
                }
            }

            if (characterClass === CharacterClass.SAMURAI) {
                // [FIX] Set isSkill2Charging flag for handleSkill2 to detect input
                playerRef.current.isSkill2Charging = keysRef.current.has('Digit2');

                // [V5] Update Consolidate Swordsman Logic
                updateSwordsman({
                    player: playerRef.current,
                    enemies: enemiesRef.current,
                    projectiles: projectilesRef.current,
                    particles: particlesRef.current,
                    props: propsRef.current,
                    stats: statsRef.current,
                    mouse: mouseRef.current,
                    camera: cameraRef.current,
                    audioManager: NewAudioManager as any,
                    addFloatingText,
                    triggerShake,
                    lastShotTime: lastShotTimeRef.current,
                    setLastShotTime: (t) => lastShotTimeRef.current = t,
                    zoom: CAMERA_ZOOM,
                    noCooldown: noCooldownRef.current // [FIX] Add No CD support
                }, 16.67 * timeScale);

                // [NEW] Bullet Deflection Check (Buzzsaw)
                CombatSystem.checkProjectileDeflection(combatCtx);
            }

            if (player.quickReloadBuffTimer && player.quickReloadBuffTimer > 0) { player.quickReloadBuffTimer -= rawDelta; }
            if (player.reloading && player.reloadTimer && player.reloadTimer > 0) { player.reloadTimer -= rawDelta; if (player.reloadTimer <= 0) { player.reloading = false; player.ammo = player.maxAmmo; addFloatingText("装弹完成!", player.pos.x, player.pos.y - 50, '#ffffff', 1.0); } }

            const boss = enemiesRef.current.find(e => e.enemyType?.startsWith('BOSS') || (e.bossType && e.bossType !== BossType.NONE)); if (boss) { statsRef.current.bossHp = boss.hp; statsRef.current.bossMaxHp = boss.maxHp; } else { statsRef.current.bossHp = 0; }

            if (player.dashCooldownTimer && player.dashCooldownTimer > 0) { player.dashCooldownTimer -= timeScale; }
            if (statsRef.current.weather === WeatherType.RAIN && Math.random() > 0.8) { const rx = Math.random() * MAP_WIDTH * TILE_SIZE; const ry = Math.random() * MAP_HEIGHT * TILE_SIZE; const tileX = Math.floor(rx / TILE_SIZE); const tileY = Math.floor(ry / TILE_SIZE); if (mapRef.current[tileY]?.[tileX] === TileType.WATER || puddlesRef.current.some(p => rx > p.x && rx < p.x + p.w && ry > p.y && ry < p.y + p.h)) { ripplesRef.current.push({ x: rx, y: ry, r: 0, maxR: 5 + Math.random() * 5, life: 20 }); } }
            const pTileX = Math.floor(player.pos.x / TILE_SIZE); const pTileY = Math.floor(player.pos.y / TILE_SIZE); const inWater = mapRef.current[pTileY]?.[pTileX] === TileType.WATER; const inPuddle = !inWater && puddlesRef.current.some(p => player.pos.x > p.x && player.pos.x < p.x + p.w && player.pos.y > p.y && player.pos.y < p.y + p.h); if ((inWater || inPuddle) && (Math.abs(player.velocity.x) > 0.1 || Math.abs(player.velocity.y) > 0.1) && Math.floor(timeRef.current) % 5 === 0) { ripplesRef.current.push({ x: player.pos.x, y: player.pos.y + 10, r: 0, maxR: 10, life: 30 }); }
            for (let i = ripplesRef.current.length - 1; i >= 0; i--) { const r = ripplesRef.current[i]; r.r += 0.2 * timeScale; r.life -= timeScale; if (r.life <= 0) ripplesRef.current.splice(i, 1); }

            // ============================================
            // [NEW] ACTIVE PARRY SYSTEM
            // ============================================
            // 1. Countdown timers
            if (player.parryTimer && player.parryTimer > 0) {
                player.parryTimer -= timeScale;
                if (player.parryTimer <= 0) {
                    player.parryTimer = 0;
                    // If parry window ended without success, start cooldown
                    if (!player.parrySuccess) {
                        player.parryCooldown = 120; // 2 seconds base cooldown
                    }
                }
            }
            if (player.parryCooldown && player.parryCooldown > 0) {
                player.parryCooldown -= timeScale;
            }

            // 2. Trigger parry on Space key (check keysRef for PARRY_KEY or InputManager)
            const isParryInput = keysRef.current.has('PARRY_KEY') || inputManager.isKeyDown('Space');
            if (isParryInput && !player.parryTimer && (!player.parryCooldown || player.parryCooldown <= 0)) {
                player.parryTimer = 18; // ~0.3s window at 60fps
                player.parrySuccess = false;
                if (keysRef.current.has('PARRY_KEY')) keysRef.current.delete('PARRY_KEY'); // Consume if from ref

                // [NEW] Class Specific Visuals
                if (characterClass === 'MAGE') {
                    // [AUDIO] Play Sound (Restored from useGameInput)
                    NewAudioManager.playTaijiParry();

                    projectilesRef.current.push({
                        id: nextId(), type: 'projectile', projectileType: 'TAIJI_STANCE',
                        pos: { ...player.pos }, velocity: { x: 0, y: 0 }, radius: 60, color: '#fff',
                        hp: 0, maxHp: 0, damage: 0, duration: 18,
                        facing: player.facing || 1
                    });
                }

                spawnParticle(player.pos, '#ffffff', 8, 3);
                audioManager.playDash(); // Placeholder for parry anticipation sound
            }

            // NEW: Mantra Chanting (Passive for Mage)
            if (characterClass === CharacterClass.MAGE && player.modifiers?.hasMantraChanting) {
                const isMoving = Math.abs(player.velocity.x) > 0.1 || Math.abs(player.velocity.y) > 0.1;

                if (!isMoving) {
                    player.stationaryTimer = (player.stationaryTimer || 0) + timeScale;

                    // Visual Channeling Effect (Removed per user request for a cleaner look)
                    if (Math.floor(timeRef.current) % 10 === 0) {
                        // spawnParticle({ x: player.pos.x, y: player.pos.y }, '#fbbf24', 2, 2);
                    }

                    // Apply Buff every 1s stationary (60 frames)
                    if (player.stationaryTimer > 60) {
                        // Max 50 stacks? Implicitly bounded by how long you can stand vs damage
                        // We probably want to set a transient damage multiplier here or in fireWeapon
                        // For now, let's add a visual indicator (Throttle to 3s)
                        if (Math.floor(timeRef.current) % 180 === 0) {

                        }

                        // Note: Actual damage calculation in CombatSystem should check stationaryTimer
                        // We might need to inject this into modifiers temporarily or handle it in damage Calc
                        // Just setting a "chanting" flag on modifiers might be unsafe if it persists.
                        // But we can use player.stationaryTimer directly in damage calc.
                    }
                } else {
                    player.stationaryTimer = 0;
                }
            }

            // (Legacy ascension logic removed - now uses Hold F mechanic at line ~3020)

            // NEW: Five Elements Cycle (Passive for Mage)
            if (characterClass === CharacterClass.MAGE && player.modifiers?.hasFiveElements) {
                player.fiveElementsTimer = (player.fiveElementsTimer || 0) + timeScale;
                const CYCLE_DURATION = 300; // 5 Seconds

                if (player.fiveElementsPhase === undefined) player.fiveElementsPhase = 0;

                if (player.fiveElementsTimer > CYCLE_DURATION) {
                    player.fiveElementsTimer = 0;
                    player.fiveElementsPhase = (player.fiveElementsPhase + 1) % 5;

                    const phases = ['金 · 锐', '木 · 生', '水 · 灵', '火 · 爆', '土 · 御']; // Metal, Wood, Water, Fire, Earth
                    const colors = ['#facc15', '#22c55e', '#3b82f6', '#ef4444', '#d97706']; // yellow, green, blue, red, orange(earthish)
                    const pName = phases[player.fiveElementsPhase];
                    const pColor = colors[player.fiveElementsPhase];

                    // addFloatingText(pName, player.pos.x, player.pos.y - 80, pColor, 1.5);
                    // spawnParticle(player.pos, pColor, 15, 4); // Removed to keep character visuals clean
                    // Sound?
                }

                // Passive Effects handling (Per Frame or Tick)
                // WOOD (Phase 1): Regen
                if (player.fiveElementsPhase === 1) {
                    if (Math.floor(timeRef.current) % 60 === 0 && player.hp < player.maxHp) {
                        player.hp = Math.min(player.maxHp, player.hp + 1); // 1 HP/sec
                        statsRef.current.playerHp = player.hp;
                        addFloatingText("+1", player.pos.x + 20, player.pos.y - 20, '#22c55e', 0.8);
                    }
                }

                // NEW: Chaos Barrier Cooldown
                if (player.modifiers?.hasChaosBarrier && player.modifiers.chaosBarrierCooldown && player.modifiers.chaosBarrierCooldown > 0) {
                    player.modifiers.chaosBarrierCooldown -= timeScale;
                }
            }
            if (player.chargeTimer && player.chargeTimer > 0) { player.chargeTimer -= timeScale; if (player.chargeTimer <= 0) { const damageMult = 1 + (statsRef.current.level * 0.1); const angle = Math.atan2(mouseRef.current.y + cameraRef.current.y - player.pos.y, mouseRef.current.x + cameraRef.current.x - player.pos.x); projectilesRef.current.push({ id: nextId(), type: 'projectile', projectileType: 'DRAGON', owner: 'player', pos: { ...player.pos }, velocity: { x: Math.cos(angle) * 3, y: Math.sin(angle) * 3 }, radius: 200, color: '#10b981', hp: 999, maxHp: 999, damage: 300 * damageMult * 2.0, duration: 600 }); triggerShake(60, 60); } }

            // [V2.0] 构建输入快照和物理上下文，交给 GameWorld 物理 Tick 执行
            const inputSnapshot: InputSnapshot = {
                keysDown: keysRef.current,
                mouseWorldPos: {
                    x: (mouseRef.current.x / (zoomRef?.current || 1.0)) + cameraRef.current.x,
                    y: (mouseRef.current.y / (zoomRef?.current || 1.0)) + cameraRef.current.y
                },
                mouseDown: false, // 临时非攻击检测输入
                mouseRightDown: false
            };
            const physicsCtx: PhysicsContext = {
                map: mapRef.current,
                currentMapType: statsRef.current.currentMapType,
                decorations: decorationsRef.current,
                puddles: puddlesRef.current,
                time: timeRef.current,
                timeScale: playerTimeScale,
                projectiles: projectilesRef.current,
                stats: { speed: CLASS_STATS[characterClass].speed },
                isStoryMode: false,
                spatialHash: spatialHashRef.current,
                cameraPos: cameraRef.current,
                zoom: zoomRef?.current || 1.0
            };
            // 独立逻辑 Tick。以帧为单位的时差转为秒数(60fps)传入
            gameWorldRef.current.tick(playerTimeScale / 60, inputSnapshot, physicsCtx);


            if (player.attackAnim && player.attackAnim > 0) player.attackAnim -= timeScale;

            // --- DASH DAMAGE ---
            if (player.dashTimer && player.dashTimer > 0 && !player.omnislash?.active) {
                // Visuals (Throttled for performance)
                if (Math.floor(timeRef.current) % 3 === 0) {
                    if (characterClass === CharacterClass.GUNNER) { particlesRef.current.push({ id: nextId(), type: 'player', pos: { ...player.pos }, velocity: { x: 0, y: 0 }, radius: player.radius, color: '#fff', hp: 0, maxHp: 0, duration: 12, alpha: 0.3, facing: player.facing, attackAnim: player.attackAnim }); spawnParticle({ x: player.pos.x, y: player.pos.y + 10 }, '#d6d3d1', 2, 1, 3); }
                    else if (characterClass === CharacterClass.MAGE) {
                        particlesRef.current.push({ id: nextId(), type: 'player', pos: { ...player.pos }, velocity: { x: 0, y: 0 }, radius: player.radius, color: '#a855f7', hp: 0, maxHp: 0, duration: 12, alpha: 0.4, facing: player.facing });

                        // NEW: Void Walker (Dash leaves Black Hole)
                        if (player.modifiers?.voidWalker) {
                            // Rate limit black hole spawn to once per dash effectively (or throttle)
                            if (Math.random() < 0.2) { // Only 1-2 per dash
                                projectilesRef.current.push({
                                    id: `VOID_STEP_${nextId()}`, type: 'projectile', projectileType: 'GRAVITY_VORTEX', // Reuse vortex
                                    pos: { ...player.pos }, velocity: { x: 0, y: 0 },
                                    radius: 80, color: '#1e293b',
                                    hp: 1, maxHp: 1, damage: statsRef.current.currentDamage * 0.5,
                                    duration: 60 // 1s Duration
                                });
                            }
                        }
                    }
                    else { particlesRef.current.push({ id: nextId(), type: 'particle', pos: { ...player.pos }, velocity: { x: 0, y: 0 }, radius: 20, color: '#fff', hp: 0, maxHp: 0, duration: 15, alpha: 0.5, particleType: 'SLASH' }); }
                }

                const hitRadius = 50;
                const nearby = spatialHashRef.current.query(player.pos, 50);
                nearby.forEach(e => {
                    if (Math.hypot(e.pos.x - player.pos.x, e.pos.y - player.pos.y) < hitRadius) {
                        if (!e.hitFlash) {
                            // Normal Dash Damage
                            if (Math.floor(timeRef.current) % 5 === 0) {
                                const dmg = statsRef.current.currentDamage * 0.5;
                                e.hp -= dmg; e.hitFlash = 10; addFloatingText(dmg.toFixed(0), e.pos.x, e.pos.y, '#fff', 0.8);
                                if (characterClass === CharacterClass.SAMURAI) audioManager.playImpact();
                                handleWindEndures(player, e, statsRef.current, addFloatingText, particlesRef.current, audioManager);
                            }
                        }
                    }
                });
            }

            // [FIX] Update player facing based on mouse position
            // IMPORTANT: Use inputManager.mouse directly, NOT mouseRef.current (stale reference bug)
            const worldMouseX = inputManager.mouse.x + cameraRef.current.x;
            player.facing = worldMouseX < player.pos.x ? -1 : 1;
            if (keysRef.current.has('MOUSE_LEFT')) CombatSystem.fireWeapon(combatCtx, now, characterClass);

            // Only spawn enemies if NOT on Dragon Platform and NOT in Training Mode
            // [FIX] Check disableSpawning (Use Ref to avoid stale closure)
            if (!disableSpawningRef.current && statsRef.current.currentMapType !== MapType.DRAGON_PLATFORM && gameModeRef.current !== GameMode.TRAINING) {
                lastEnemySpawnTimeRef.current = EnemySystem.spawnEnemy(enemiesRef.current, player, statsRef.current, lastEnemySpawnTimeRef.current, now, mapRef.current);
            }

            // [FIX] Update Enemies explicitly (Passing infiniteHp for God Mode)
            EnemySystem.updateEnemies(
                enemiesRef.current,
                player,
                timeScale,
                statsRef.current,
                projectilesRef.current,
                audioManager,
                addFloatingText,
                (pos) => LootSystem.spawnItem(itemsRef.current, pos), // Spawn Item
                spawnDeathParticles,
                triggerShake,
                (score) => { if (!statsRef.current.isGameOver) { statsRef.current.isGameOver = true; onGameOver(score); } }, // Handle Game Over SAFE
                handleBossDefeated,
                mapRef.current,
                decorationsRef.current,
                propsRef.current,
                spawnParticle,
                infiniteHp
            );

            BossSystem.updateBosses(enemiesRef.current, player, projectilesRef.current, particlesRef.current, statsRef.current, audioManager, addFloatingText, triggerShake, timeScale);

            // PERFORMANCE: Use cached activeSwords instead of filtering again
            if (activeSwordsCache.length > 0) {
                const angleStep = (Math.PI * 2) / activeSwordsCache.length;
                const leadSword = activeSwordsCache[0];
                const currentSpeed = leadSword.orbitSpeed || 0.08;
                swordOrbitProgressRef.current += currentSpeed * timeScale;
                activeSwordsCache.forEach((sword, i) => { (sword as any).targetOrbitAngle = swordOrbitProgressRef.current + i * angleStep; });
            }

            for (let i = projectilesRef.current.length - 1; i >= 0; i--) {
                const p = projectilesRef.current[i];
                // PERFORMANCE: Removed debug console.log
                p.pos.x += p.velocity.x * timeScale; p.pos.y += p.velocity.y * timeScale;

                // --- INK DOMAIN PROCESSING ---
                if (p.projectileType === 'INK_DOMAIN') {
                    p.duration! -= timeScale;
                    if (p.duration <= 0) {
                        projectilesRef.current.splice(i, 1);
                    }
                    continue;
                }

                // --- FINALE TRIGGER (Auto Omnislash End) ---
                if (p.projectileType === 'FINALE_TRIGGER') {
                    // Trigger global shatter effect
                    shatterProgressRef.current = 1.0;

                    // Burst Damage + Execution Logic (500%)
                    const burstDmg = statsRef.current.currentDamage * 5.0;
                    enemiesRef.current.forEach(e => {
                        if (!e.deathTimer && isEntityOnScreen(e, cameraRef.current)) {
                            e.hp -= burstDmg;
                            e.hitFlash = 30;
                            addFloatingText(burstDmg.toFixed(0), e.pos.x, e.pos.y, '#ef4444', 3.0);
                            spawnParticle(e.pos, '#ef4444', 10, 8);

                            // Execution
                            if (e.hp <= 0 || e.hp <= e.maxHp * 0.2) {
                                e.hp = 0;
                                e.deathTimer = 1;
                                addFloatingText("斩绝", e.pos.x, e.pos.y - 40, '#ef4444', 2.5);
                            } else {
                                // Knockback if survived
                                e.velocity.x += (Math.random() - 0.5) * 40;
                                e.velocity.y += (Math.random() - 0.5) * 40;
                            }
                        }
                    });

                    projectilesRef.current.splice(i, 1);

                    // Remove Ink Domain if active to clean up
                    const domainIndex = projectilesRef.current.findIndex(proj => proj.projectileType === 'INK_DOMAIN');
                    if (domainIndex !== -1) projectilesRef.current.splice(domainIndex, 1);

                    continue;
                }

                // OLD BOSS TRIGGER: Removed - now using E key interaction with bossManager


                // Skip prop collision for area-effect skills
                const isAreaSkill = p.projectileType === 'VOID_RIFT' || p.projectileType === 'CHIBAKU_CORE' || p.projectileType === 'TAIJI_DOMAIN' || p.projectileType === 'TIANGANG_ARRAY_SPAWNER' || p.projectileType === 'TIANGANG_SWORD' || p.projectileType === 'GRAVITY_WELL' || p.projectileType === 'GRAVITY_VORTEX';
                if (p.damage && p.damage > 0 && p.owner !== 'enemy' && !isAreaSkill) {
                    for (let k = propsRef.current.length - 1; k >= 0; k--) {
                        const prop = propsRef.current[k];

                        // Check ALL Boss Altar types (not just BOSS_ALTAR)
                        const isBossTemple = prop.subtype === DecorationType.BOSS_ALTAR ||
                            prop.subtype === DecorationType.TOXIC_REACTOR ||
                            prop.subtype === DecorationType.SHOGUN_SHRINE ||
                            prop.subtype === DecorationType.HELLFIRE_TOTEM ||
                            prop.subtype === DecorationType.GLACIAL_CORE;

                        if (isBossTemple) {
                            // FIXED: Add collision check first!
                            const dist = Math.hypot(p.pos.x - prop.pos.x, p.pos.y - prop.pos.y);
                            if (dist < prop.radius + p.radius) {
                                const bossState = bossManagerStateRef.current;
                                if (bossState.propActivated && !bossState.bossSpawned && !bossState.introActive) {
                                    // Vulnerable
                                    prop.hp -= p.damage || 10;
                                    // Visual feedback
                                    spawnParticle(prop.pos, '#ef4444', 3, 3);
                                    addFloatingText(`${(p.damage || 10).toFixed(0)}`, prop.pos.x, prop.pos.y - 40, '#ffffff', 1.0);
                                    triggerShake(2, 2);

                                    if (prop.hp <= 0) {
                                        // Trigger Boss based on Map
                                        const bType = getBossForMap(statsRef.current.mapType);
                                        startBossIntro(bossState, bType, Date.now());

                                        projectilesRef.current.push({
                                            id: nextId(), type: 'projectile', projectileType: 'EXPLOSIVE',
                                            pos: { ...prop.pos }, velocity: { x: 0, y: 0 }, radius: 150, color: '#ef4444',
                                            hp: 1, maxHp: 1, damage: 0, duration: 40
                                        });
                                        addFloatingText("封印解除!", prop.pos.x, prop.pos.y - 80, '#ef4444', 3.0);
                                        audioManager.playExplosion();
                                        triggerShake(40, 40);
                                    }
                                } else {
                                    // Invulnerable feedback
                                    if (Math.random() > 0.8) {
                                        addFloatingText("需献祭更多灵魂...", prop.pos.x, prop.pos.y - 50, '#9ca3af', 1.0);
                                        audioManager.playImpact();
                                    }
                                }

                                // Absorb projectile only on hit
                                if (!p.piercing) {
                                    p.hp = 0;
                                    projectilesRef.current.splice(i, 1);
                                }
                                break;
                            }
                            // If not hitting altar, continue to check other props
                        }

                        if (prop.propType === PropType.BARREL && prop.propActive && Math.hypot(p.pos.x - prop.pos.x, p.pos.y - prop.pos.y) < prop.radius + p.radius) {
                            prop.propActive = false;

                            projectilesRef.current.push({
                                id: nextId(), type: 'projectile', projectileType: 'EXPLOSIVE',
                                pos: { ...prop.pos }, velocity: { x: 0, y: 0 }, radius: 100, color: '#f97316',
                                hp: 1, maxHp: 1, damage: statsRef.current.currentDamage * 5.0, duration: 40
                            });
                            addFloatingText("BOOM!", prop.pos.x, prop.pos.y - 60, '#f97316', 2.5);
                            spawnParticle(prop.pos, '#f97316', 30, 8);
                            audioManager.playExplosion();
                            triggerShake(30, 20);

                            propsRef.current.splice(k, 1);

                            if (!p.piercing && p.projectileType !== 'VOID_SLASH' && p.projectileType !== 'SLASH_WAVE') {
                                p.hp = 0;
                                projectilesRef.current.splice(i, 1);
                            }
                            break;
                        }
                    }
                    if (p.hp <= 0 && !p.piercing && p.projectileType !== 'EXPLOSIVE') continue;
                }

                if (p.owner === 'enemy') {
                    // if (p.projectileType === 'VOID_RIFT') // console.log('[TRACE] ERROR: VOID_RIFT in enemy owner block!');
                    if (p.duration) {
                        p.duration -= timeScale;
                        if (p.duration <= 0) {
                            // [NEW] Lightning Scorch Mark on Expiration (Miss)
                            if (p.projectileType === 'LIGHTNING_STRIKE') {
                                particlesRef.current.push({
                                    id: nextId(), type: 'particle', particleType: 'SCORCH',
                                    pos: { ...p.pos }, velocity: { x: 0, y: 0 },
                                    radius: 45, color: '#000', hp: 300, maxHp: 300, // 5 seconds
                                    duration: 300
                                });
                            }

                            // SPECIAL: VENOM_BULB detonation - spawn explosion and pool
                            if (p.projectileType === 'VENOM_BULB') {
                                // 1. Shockwave explosion (visual)
                                projectilesRef.current.push({
                                    id: Math.random().toString(), type: 'projectile', owner: 'enemy',
                                    projectileType: 'VENOM_EXPLOSION',
                                    pos: { ...p.pos }, velocity: { x: 0, y: 0 },
                                    radius: 120, color: '#84cc16', hp: 999, maxHp: 999,
                                    damage: 0, duration: 20
                                });
                                // 2. Poison pool (area denial)
                                projectilesRef.current.push({
                                    id: Math.random().toString(), type: 'projectile', owner: 'enemy',
                                    projectileType: 'POISON_POOL',
                                    pos: { ...p.pos }, velocity: { x: 0, y: 0 },
                                    radius: 80, color: '#84cc16', hp: 999, maxHp: 999,
                                    damage: 8, duration: 300 // 5 seconds
                                });
                                // 3. Damage player if in explosion radius
                                const distToPlayer = Math.hypot(p.pos.x - player.pos.x, p.pos.y - player.pos.y);
                                if (distToPlayer < 120) {
                                    // CAP: Max 40% of player max HP
                                    const rawDmg = 25;
                                    const maxDmg = player.maxHp * 0.4;
                                    const cappedDmg = Math.min(rawDmg, maxDmg);

                                    if (!infiniteHp) {
                                        player.hp -= cappedDmg;
                                        statsRef.current.playerHp = player.hp;
                                        triggerShake(15, 15);
                                        addFloatingText(`-${cappedDmg.toFixed(0)}`, player.pos.x, player.pos.y - 40, '#84cc16', 1.5);
                                    }
                                }
                                // 4. Audio + Shake
                                triggerShake(10, 10);
                            }
                            projectilesRef.current.splice(i, 1);
                            continue;
                        }
                    }
                    const distToPlayer = Math.hypot(p.pos.x - player.pos.x, p.pos.y - player.pos.y);
                    if (distToPlayer < p.radius + player.radius) {
                        // [V5] 居合·踏浪弹反: 踏浪激活 + 居合蓄满 = 反弹敌人子弹
                        const isInkSurfing = player.swordsmanState?.skill1?.active && player.modifiers?.inkRider;
                        if (isInkSurfing && player.isIaidoCharged && p.projectileType !== 'AOE' && p.projectileType !== 'POISON_POOL') {
                            // Deflect the projectile back!
                            p.owner = 'player';
                            const angle = Math.atan2(p.velocity.y, p.velocity.x);
                            const speed = Math.hypot(p.velocity.x, p.velocity.y);
                            p.velocity = { x: -Math.cos(angle) * speed * 1.5, y: -Math.sin(angle) * speed * 1.5 };
                            p.damage = (p.damage || 10) * 2; // Double damage on deflect
                            p.color = '#facc15'; // Golden deflected projectile
                            addFloatingText("弹反!", player.pos.x, player.pos.y - 80, '#facc15', 2.0);
                            triggerShake(8, 5);
                            continue; // Skip damage to player
                        }

                        // [NEW] Lightning Strike Status Effect
                        if (p.projectileType === 'LIGHTNING_STRIKE') {
                            // [FIX] Warning Phase Protection
                            // [FIX] Warning Phase Protection - Use continue to skip collision, NOT return
                            if (p.duration && p.duration > 20) continue;

                            if (!player.buffs) player.buffs = {};
                            player.buffs['slow'] = Date.now() + 2000; // 2s Slow
                            addFloatingText("麻痹!", player.pos.x, player.pos.y - 60, '#facc15', 1.0);
                        }

                        // CAP: Max 40% of player max HP per hit
                        const rawDmg = p.damage || 10;
                        const maxDmg = player.maxHp * 0.4;
                        const cappedDmg = Math.min(rawDmg, maxDmg);

                        if (!infiniteHp) {
                            player.hp -= cappedDmg;
                            statsRef.current.playerHp = player.hp;
                            triggerShake(5, 5);
                            spawnParticle(player.pos, '#ef4444', 5, 5);
                        }

                        // [NEW] Lightning Scorch Mark on Hit
                        if (p.projectileType === 'LIGHTNING_STRIKE') {
                            particlesRef.current.push({
                                id: nextId(), type: 'particle', particleType: 'SCORCH',
                                pos: { ...p.pos }, velocity: { x: 0, y: 0 },
                                radius: 45, color: '#000', hp: 300, maxHp: 300, // 5 seconds
                                duration: 300
                            });
                        }

                        projectilesRef.current.splice(i, 1);
                    }

                    // --- SHOGUN BOSS PROJECTILE LOGIC ---
                    if (p.projectileType === 'GHOST_SPIRIT') {
                        // Homing Logic (Only track for first 2 seconds)
                        const timeAlive = p.maxDuration! - p.duration!;

                        // Limit tracking to first 2 seconds (assuming 60fps)
                        if (timeAlive < 120) {
                            const dx = player.pos.x - p.pos.x;
                            const dy = player.pos.y - p.pos.y;
                            const dist = Math.hypot(dx, dy);

                            if (dist > 5) {
                                // Acceleration Logic: Speed up when close
                                const baseSpeed = 5;
                                const boostSpeed = 10;
                                const speed = dist < 250 ? boostSpeed : baseSpeed;
                                const turnRate = (dist < 250 ? 0.12 : 0.05) * timeScale; // Sharper turn when close

                                const targetVx = (dx / dist) * speed;
                                const targetVy = (dy / dist) * speed;

                                p.velocity.x += (targetVx - p.velocity.x) * turnRate;
                                p.velocity.y += (targetVy - p.velocity.y) * turnRate;
                            }
                        }
                        // Sway animation
                        if (p.swayPhase !== undefined) p.swayPhase += 0.2 * timeScale;

                        // Trail particles
                        if (Math.random() > 0.7) {
                            particlesRef.current.push({
                                id: nextId(), type: 'particle', pos: { ...p.pos },
                                velocity: { x: (Math.random() - 0.5) * 2, y: (Math.random() - 0.5) * 2 },
                                radius: 2, color: (p as any).isPhase2 ? '#ef4444' : '#8b5cf6', hp: 0, maxHp: 0, duration: 20
                            });
                        }
                    }
                    if (p.projectileType === 'SHOGUN_SLASH') {
                        // Slash logic: move and fade
                        p.pos.x += p.velocity.x * 0.5 * timeScale; // Extra speed boost
                        p.pos.y += p.velocity.y * 0.5 * timeScale;

                        // Spawn shadow trail
                        if (Math.random() > 0.5) {
                            particlesRef.current.push({
                                id: nextId(), type: 'particle', pos: { ...p.pos },
                                velocity: { x: 0, y: 0 },
                                radius: 5 + Math.random() * 10, color: '#4c1d95', hp: 0, maxHp: 0, duration: 15,
                                alpha: 0.5
                            });
                        }
                    }

                    continue;
                }

                // --- S1 VISUALS EXPIRATION ---
                if (p.projectileType === 'S1_GATHERING' || p.projectileType === 'S1_IMPACT') {
                    p.duration! -= timeScale;
                    if (p.duration <= 0) projectilesRef.current.splice(i, 1);
                    continue;
                }

                // --- S1: VOID SLASH V2 (Three-Stage) ---
                if (p.projectileType === 'S1_SLASH_V2') {
                    p.duration! -= timeScale;

                    // Expiry Impact
                    if (p.duration <= 0) {
                        projectilesRef.current.push({
                            id: Math.random().toString(), type: 'projectile', projectileType: 'S1_IMPACT',
                            pos: { ...p.pos }, velocity: { x: 0, y: 0 },
                            radius: 60, color: '#ccfbf1', damage: 0, duration: 20, maxDuration: 20
                        } as any);
                        projectilesRef.current.splice(i, 1);
                        continue;
                    }

                    // Collision Logic
                    const hitRadius = p.radius || 50;
                    const nearby = spatialHashRef.current.query(p.pos, hitRadius);

                    for (const e of nearby) {
                        if (!e.deathTimer && Math.hypot(p.pos.x - e.pos.x, p.pos.y - e.pos.y) < hitRadius) {
                            const now = Date.now();
                            if (!e.cooldowns) e.cooldowns = {};
                            if (!e.cooldowns[p.id] || e.cooldowns[p.id] < now) {
                                e.cooldowns[p.id] = now + 200;

                                // Damage
                                e.hp -= p.damage || 10;
                                e.hitFlash = 10;
                                addFloatingText((p.damage || 10).toFixed(0), e.pos.x, e.pos.y - 30, '#ccfbf1', 1.0);
                                triggerShake(5, 5);

                                // [NEW] Yi Qi Stack Accumulation
                                if (!player.swordsmanState) player.swordsmanState = { skill1: { comboStage: 0, hits: 0 }, skill3: {} };
                                if (!player.swordsmanState.skill1) player.swordsmanState.skill1 = { comboStage: 0, hits: 0 };
                                player.swordsmanState.skill1.hits = (player.swordsmanState.skill1.hits || 0) + 1;

                                // Visual feedback
                                addFloatingText(`炁 ${player.swordsmanState.skill1.hits}`, player.pos.x, player.pos.y - 100, '#67e8f9', 1.0);
                                if (player.swordsmanState.skill1.hits === 5) {
                                    addFloatingText("九炁·开!", player.pos.x, player.pos.y - 130, '#ef4444', 2.0);
                                    NewAudioManager.playChargeReady();
                                }

                                // Impact VFX
                                projectilesRef.current.push({
                                    id: Math.random().toString(), type: 'projectile', projectileType: 'S1_IMPACT',
                                    pos: { x: (p.pos.x + e.pos.x) / 2, y: (p.pos.y + e.pos.y) / 2 },
                                    velocity: { x: 0, y: 0 },
                                    radius: 60, color: '#ccfbf1', damage: 0, duration: 20, maxDuration: 20
                                } as any);

                                // Knockback Logic with Resistance
                                if (p.velocity) {
                                    const speed = Math.hypot(p.velocity.x, p.velocity.y);
                                    if (speed > 0) {
                                        // [FIX] Jitter: Apply Resistance
                                        const resist = typeof e.knockbackResistance === 'number' ? e.knockbackResistance : 0;
                                        if (resist < 1.0) {
                                            const force = (1.0 - resist) * (p.knockback || 10);
                                            // Safety check for NaN
                                            if (!isNaN(force) && !isNaN(speed) && speed > 0.0001) {
                                                e.velocity.x += (p.velocity.x / speed) * force;
                                                e.velocity.y += (p.velocity.y / speed) * force;
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                    continue;
                }

                // --- TAOIST SKILL LOGIC ---
                // if (p.projectileType === 'VOID_RIFT') // console.log('[TRACE] Checkpoint 3: Before TAOIST skills');

                // S2: GRAVITY VORTEX (Cinematic Upgrade: Gathering -> Burst -> Aftermath)
                if (p.projectileType === 'GRAVITY_VORTEX') {
                    // if (p.projectileType === 'VOID_RIFT') // console.log('[TRACE] ERROR: VOID_RIFT in GRAVITY_VORTEX block!');
                    p.duration! -= timeScale;
                    if (p.duration <= 0) { projectilesRef.current.splice(i, 1); continue; }

                    const maxDur = p.maxDuration || 180;
                    const lifeT = 1 - (p.duration / maxDur);

                    // Cinematic Phases
                    const T_GATHER = 0.76; // Extended suction to ~1.9s
                    const T_BURST = 0.80; // Burst triggers at 1.9s+

                    // AUDIO TRIGGERS
                    // 1. Start Gathering Sound (Only once)
                    if (!p.hasPlayedGather) {
                        audioManager.playShenraGather();
                        p.hasPlayedGather = true;
                    }

                    // 2. Burst Sound (At transition)
                    if (lifeT >= T_GATHER && !p.hasPlayedBurst) {
                        audioManager.playShenraPing(); // The brief silence/ping
                        setTimeout(() => audioManager.playShenraBurst(), 100); // The Boom (delayed slightly for impact)
                        p.hasPlayedBurst = true;
                    }

                    // 1. GATHERING PHASE (Suction & Tick Damage)
                    if (lifeT < T_GATHER) {
                        const suctionRange = p.radius + 150;
                        const nearby = spatialHashRef.current.query(p.pos, suctionRange);

                        // Scale pull strength with implosion (stronger at the end of gather)
                        const pullBase = 1.5 + (lifeT / T_GATHER) * 2.0;

                        for (const e of nearby) {
                            if (!e || e.deathTimer) continue;
                            const dx = p.pos.x - e.pos.x;
                            const dy = p.pos.y - e.pos.y;
                            const dist = Math.hypot(dx, dy);

                            if (dist < suctionRange && dist > 10) {
                                const pullStrength = pullBase * timeScale;
                                e.velocity.x += (dx / dist) * pullStrength;
                                e.velocity.y += (dy / dist) * pullStrength;
                            }

                            if (dist < p.radius) {
                                // High-frequency minor tick damage
                                if (Math.floor(timeRef.current) % 15 === 0) {
                                    const tickDmg = (p.damage || 50) * 0.1;
                                    e.hp -= tickDmg;
                                    e.hitFlash = 3;
                                }

                                // EVO: Gravity Crush
                                if (player.modifiers?.hasGravityCrush && dist < p.radius * 0.2) {
                                    e.hp -= (p.damage || 50) * 0.05 * timeScale;
                                    e.hitFlash = 5;
                                }
                            }
                        }

                        // EVO: Void Reflection (Projectiles)
                        if (player.modifiers?.hasVoidReflection) {
                            for (let j = projectilesRef.current.length - 1; j >= 0; j--) {
                                const proj = projectilesRef.current[j];
                                if (proj.owner === 'enemy' && Math.hypot(proj.pos.x - p.pos.x, proj.pos.y - p.pos.y) < p.radius) {
                                    proj.owner = 'player';
                                    proj.color = '#c084fc';
                                    proj.damage = (proj.damage || 10) * 1.5;
                                    const angle = Math.random() * Math.PI * 2;
                                    proj.velocity = { x: Math.cos(angle) * 15, y: Math.sin(angle) * 15 };
                                }
                            }
                        }
                    }
                    // 2. BURST PHASE (Trigger exactly once)
                    else if (lifeT < T_BURST && !p.hasImpacted) {
                        p.hasImpacted = true; // One-time flag
                        triggerShake(50, 40); // Increased for "Pain" style
                        triggerFlash(1.0); // Full screen impact frame
                        audioManager.playExplosion();

                        const burstRadius = p.radius * 1.8;
                        const nearby = spatialHashRef.current.query(p.pos, burstRadius);
                        for (const e of nearby) {
                            if (!e || e.deathTimer) continue;
                            const dist = Math.hypot(p.pos.x - e.pos.x, p.pos.y - e.pos.y);
                            if (dist < burstRadius) {
                                const finalDmg = (p.damage || 50) * 1.5;
                                e.hp -= finalDmg;
                                e.hitFlash = 15;
                                addFloatingText(Math.floor(finalDmg).toString(), e.pos.x, e.pos.y - 40, '#a855f7', 1.5);

                                // Strong Repulsion
                                const angle = Math.atan2(e.pos.y - p.pos.y, e.pos.x - p.pos.x);
                                e.velocity.x += Math.cos(angle) * 20;
                                e.velocity.y += Math.sin(angle) * 20;
                            }
                        }
                    }

                    continue;
                }

                // S3: VOID RIFT (Zone Damage + Slow)
                if (p.projectileType === 'VOID_RIFT') {
                    // Audio Init (Play Tearing + Drone on first frame)
                    if (!p.hasPlayedInit) {
                        audioManager.playVoidOpen();  // Phase 1: Tear
                        audioManager.playVoidGrasp(); // Phase 2: Drone
                        p.hasPlayedInit = true;
                    }

                    p.duration! -= timeScale;
                    if (p.duration <= 0) {
                        audioManager.playVoidImpact(); // Phase 3: Celestial Gong
                        projectilesRef.current.splice(i, 1);
                        continue;
                    }

                    // EVO: Void Gate (Summon Swords)
                    if (player.modifiers?.hasVoidGate && Math.floor(timeRef.current) % 40 === 0) {
                        projectilesRef.current.push({
                            id: nextId(), type: 'projectile', projectileType: 'VOID_SPIRIT_SWORD',
                            pos: { ...p.pos }, velocity: { x: (Math.random() - 0.5) * 10, y: (Math.random() - 0.5) * 10 },
                            radius: 15, color: '#a855f7', hp: 999, maxHp: 999,
                            damage: statsRef.current.currentDamage * 1.5, duration: 120,
                            piercing: true, homing: true, turnRate: 0.15
                        });
                        NewAudioManager.playFlyingSwordAttack();
                    }

                    const nearby = spatialHashRef.current.query(p.pos, p.radius);
                    for (const e of nearby) {
                        if (Math.hypot(p.pos.x - e.pos.x, p.pos.y - e.pos.y) < p.radius) {
                            // Heavy Slow
                            e.velocity.x *= 0.8;
                            e.velocity.y *= 0.8;

                            // High Tick Damage (Every 5 frames)
                            if (Math.floor(timeRef.current) % 5 === 0) {
                                const dmg = (p.damage || 50) * 0.2; // Distributed damage
                                e.hp -= dmg;
                                e.hitFlash = 5;
                                addFloatingText(dmg.toFixed(0), e.pos.x, e.pos.y - 30, '#8b5cf6', 0.8);
                            }
                        }
                    }
                    continue;
                }

                // S4: CHIBAKU TENSEI (Cinematic Drop: 2s Drop + 1s Aftermath)
                // S4: SOVEREIGN TALISMAN ORDER (万符·朝宗)
                if (p.projectileType === 'TAOIST_S4_ARRAY') {
                    p.duration! -= timeScale;
                    p.s4Timer = (p.s4Timer || 0) + timeScale;

                    // --- STATE MACHINE ---
                    if (p.s4State === 'RISING') {
                        // Phase 1: Rising (0 -> 120 frames) (2s)
                        // Logic: Talismans floating up (Renderer handles visuals)

                        // Oppressive Slow (Preparation)
                        enemiesRef.current.forEach(e => {
                            if (e.deathTimer) return;
                            const d = Math.hypot(e.pos.x - p.pos.x, e.pos.y - p.pos.y);
                            if (d < p.radius) {
                                e.velocity.x *= 0.9;
                                e.velocity.y *= 0.9;
                            }
                        });

                        if (p.s4Timer >= 100) {
                            p.s4State = 'ACTIVE';
                            // Visual Trigger: Beam Impact
                            triggerShake(50, 60);
                            triggerFlash(1.0); // Blind the player with grandeur
                            NewAudioManager.playExplosion(); // BOOM
                            addFloatingText("敕令!!", p.pos.x, p.pos.y - 150, '#ef4444', 4.0);
                        }
                    }
                    else if (p.s4State === 'ACTIVE') {
                        // Phase 2: Active (120 -> 540 frames) (7s)
                        // Beam Damage & Control

                        // 1. Extreme Slow (Time Freeze in Beam)
                        enemiesRef.current.forEach(e => {
                            if (e.deathTimer) return;
                            const d = Math.hypot(e.pos.x - p.pos.x, e.pos.y - p.pos.y);
                            if (d < 200) { // Core Beam
                                e.velocity.x *= 0.1; // Almost frozen
                                e.velocity.y *= 0.1;
                            } else if (d < p.radius) { // Array Area
                                e.velocity.x *= 0.6; // Heavy drag
                                e.velocity.y *= 0.6;
                            }
                        });

                        // 2. Tick Damage (Every 4 frames)
                        if (Math.floor(timeRef.current) % 4 === 0) {
                            const beamRadius = 250;
                            const victims = spatialHashRef.current.query(p.pos, beamRadius);
                            victims.forEach(e => {
                                if (e.deathTimer) return;
                                if (Math.hypot(e.pos.x - p.pos.x, e.pos.y - p.pos.y) < beamRadius) {
                                    // High DPS
                                    const tickDmg = (p.damage || 100) * 0.02; // Total 10.0x over duration
                                    e.hp -= tickDmg;
                                    e.hitFlash = 10;
                                    if (Math.random() > 0.8) {
                                        addFloatingText(tickDmg.toFixed(0), e.pos.x, e.pos.y - 40, '#facc15', 1.0);
                                    }
                                }
                            });
                        }

                        // 3. Random Lightning/Explosions in Array
                        if (Math.random() > 0.85) {
                            const ang = Math.random() * Math.PI * 2;
                            const r = Math.random() * p.radius;
                            const ex = p.pos.x + Math.cos(ang) * r;
                            const ey = p.pos.y + Math.sin(ang) * r;
                            // Visual only explosion
                            spawnParticle(ex, '#facc15', 10, 5);
                            // Maybe small AOE dmg?
                        }

                        if (p.s4Timer >= 500) {
                            p.s4State = 'BURNING';
                            // NewAudioManager.playPaperHit(); // Burning sound?
                        }
                    }
                    else if (p.s4State === 'BURNING') {
                        // Phase 3: Burning/Ending (540 -> 600) (1s)
                        // Just let it fade
                    }

                    if (p.duration <= 0) {
                        projectilesRef.current.splice(i, 1);
                    }
                    continue;
                }

                if (p.projectileType === 'TORNADO') {
                    p.duration! -= timeScale;
                    if (p.duration <= 0) { projectilesRef.current.splice(i, 1); continue; }

                    const suctionRange = p.radius + 150;
                    const nearby = spatialHashRef.current.query(p.pos, suctionRange);

                    for (const e of nearby) {
                        if (!e || !e.pos || e.deathTimer) continue;
                        const dx = p.pos.x - e.pos.x;
                        const dy = p.pos.y - e.pos.y;
                        const distSq = dx * dx + dy * dy;
                        const dist = Math.sqrt(distSq);

                        if (dist < suctionRange && dist > 10) {
                            const pullStrength = 0.8 * timeScale;
                            e.velocity.x += (dx / dist) * pullStrength;
                            e.velocity.y += (dy / dist) * pullStrength;

                            const spinStrength = 0.5 * timeScale;
                            e.velocity.x += (-dy / dist) * spinStrength;
                            e.velocity.y += (dx / dist) * spinStrength;
                        }

                        if (dist < p.radius) {
                            if (Math.random() < 0.25) {
                                e.hp -= p.damage!;
                                e.hitFlash = 5;
                                if (Math.random() > 0.7) {
                                    addFloatingText(Math.floor(p.damage!).toString(), e.pos.x, e.pos.y - 20, '#f97316', 0.8);
                                }
                                spawnParticle(e.pos, '#f97316', 1, 3);
                                handleWindEndures(player, e, statsRef.current, addFloatingText, particlesRef.current, audioManager);
                            }
                        }
                    }
                    continue;
                }

                if (p.projectileType === 'SPIRIT_SWORD') {
                    // if (p.projectileType === 'VOID_RIFT') // console.log('[TRACE] ERROR: VOID_RIFT in SPIRIT_SWORD block!');
                    const isSamuraiIaido = characterClass === CharacterClass.SAMURAI && player.isIaidoCharged;
                    // [V5] Homing Swords should expire naturally even if Iaido is charged
                    if (!isSamuraiIaido || p.swordState === 'HOMING') {
                        p.duration! -= timeScale;
                        if (p.duration! <= 0) { projectilesRef.current.splice(i, 1); continue; }
                    }

                    // Initialize State if missing
                    if (!p.swordState) p.swordState = 'ORBIT';

                    // --- SWORD STATE MACHINE ---
                    if (p.swordState === 'ATTACKING') {
                        const target = enemiesRef.current.find(e => e.id === p.targetEntityId);
                        if (target && !target.deathTimer) {
                            // Oscillation Logic (Back and Forth Pierce)
                            p.piercePhase = (p.piercePhase || 0) + 0.3 * timeScale; // Speed of stab

                            // Vector from Player to Enemy (Stable Axis for flying sword style)
                            const dx = target.pos.x - player.pos.x;
                            const dy = target.pos.y - player.pos.y;
                            const distToTarget = Math.hypot(dx, dy);
                            const dir = { x: dx / distToTarget || 0, y: dy / distToTarget || 0 };

                            // Pierce Offset (Sine wave)
                            // Range: -120 to +120 relative to enemy center along attack axis
                            const pierceDist = Math.sin(p.piercePhase) * 120;

                            const targetX = target.pos.x + dir.x * pierceDist;
                            const targetY = target.pos.y + dir.y * pierceDist;

                            // Spring force to target point
                            const sx = targetX - p.pos.x;
                            const sy = targetY - p.pos.y;
                            p.velocity.x += sx * 0.2 * timeScale;
                            p.velocity.y += sy * 0.2 * timeScale;
                            p.velocity.x *= 0.8; // Damp
                            p.velocity.y *= 0.8;

                            // Decrease Duration
                            if (p.swordAttackDuration !== undefined) {
                                p.swordAttackDuration -= timeScale * 16.6;
                                if (p.swordAttackDuration <= 0) p.swordState = 'RETURNING';
                            }
                        } else {
                            // Target dead or lost
                            p.swordState = 'RETURNING';
                        }
                    }
                    else if (p.swordState === 'RETURNING') {
                        // Calculate Orbit Destination
                        const targetAngle = (p as any).targetOrbitAngle || 0;
                        // Important: Update orbitAngle smoothly even when returning so it doesn't snap rotation visual
                        p.orbitAngle = targetAngle;

                        const r = p.orbitRadius || 150;
                        const destX = player.pos.x + Math.cos(p.orbitAngle) * r;
                        const destY = player.pos.y + Math.sin(p.orbitAngle) * r;

                        const dx = destX - p.pos.x;
                        const dy = destY - p.pos.y;
                        const dist = Math.hypot(dx, dy);

                        // Arcing return: Low steering force, low friction => drifted arc
                        p.velocity.x += dx * 0.05 * timeScale;
                        p.velocity.y += dy * 0.05 * timeScale;
                        p.velocity.x *= 0.94; // Higher value = more slippery/momentum
                        p.velocity.y *= 0.94;

                        // Snap back to ORBIT state if close enough
                        if (dist < 30) {
                            p.swordState = 'ORBIT';
                        }
                    }
                    else if (p.swordState === 'HOMING') {
                        // [V5] Homing Logic
                        let target = enemiesRef.current.find(e => e.id === p.targetEntityId && !e.deathTimer);
                        if (!target) {
                            const nearby = spatialHashRef.current.query(p.pos, 600);
                            let minDist = 600;
                            for (const e of nearby) {
                                if (e.deathTimer) continue;
                                const d = Math.hypot(e.pos.x - p.pos.x, e.pos.y - p.pos.y);
                                if (d < minDist) { minDist = d; target = e; p.targetEntityId = e.id; }
                            }
                        }

                        if (target) {
                            const dx = target.pos.x - p.pos.x;
                            const dy = target.pos.y - p.pos.y;
                            const dist = Math.hypot(dx, dy);
                            if (dist > 10) {
                                const speed = 16;
                                const desiredVx = (dx / dist) * speed;
                                const desiredVy = (dy / dist) * speed;
                                const turn = (p.turnRate || 0.15) * timeScale;
                                p.velocity.x += (desiredVx - p.velocity.x) * turn;
                                p.velocity.y += (desiredVy - p.velocity.y) * turn;
                            }
                        }
                    }
                    else {
                        // ORBIT STATE (Default)
                        const targetAngle = (p as any).targetOrbitAngle || 0;
                        let currentAngle = p.orbitAngle || targetAngle;
                        let angleDiff = targetAngle - currentAngle;
                        while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
                        while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
                        currentAngle += angleDiff * 0.2 * timeScale;
                        p.orbitAngle = currentAngle;
                        const r = p.orbitRadius || 150;
                        const destX = player.pos.x + Math.cos(p.orbitAngle) * r;
                        const destY = player.pos.y + Math.sin(p.orbitAngle) * r;
                        const dx = destX - p.pos.x; const dy = destY - p.pos.y;
                        p.velocity.x += dx * 0.1 * timeScale; p.velocity.y += dy * 0.1 * timeScale;
                        p.velocity.x *= 0.8; p.velocity.y *= 0.8;
                    }

                    p.rotation = Math.atan2(p.velocity.y, p.velocity.x) + Math.PI / 2;

                    // Damage Logic (Active for all states)
                    const nearbyEnemies = spatialHashRef.current.query(p.pos, p.radius + 30);
                    for (const e of nearbyEnemies) {
                        if (e.deathTimer || (e.hitFlash && e.hitFlash > 0)) continue;
                        if (Math.hypot(e.pos.x - p.pos.x, e.pos.y - p.pos.y) < p.radius + e.radius) {
                            const contactDmg = p.damage! * 0.5;
                            // Full damage if attacking state
                            const finalDmg = p.swordState === 'ATTACKING' ? p.damage! : contactDmg;

                            e.hp -= finalDmg; e.hitFlash = 12;
                            addFloatingText(Math.floor(finalDmg).toString(), e.pos.x, e.pos.y - 20, p.color);
                            spawnParticle(e.pos, p.color, 3, 4);

                            // Elemental Effects
                            if (p.element === 'METAL') { e.hp -= finalDmg * 0.5; spawnParticle(e.pos, '#facc15', 3, 5); }
                            else if (p.element === 'WOOD') { player.hp = Math.min(player.maxHp, player.hp + 1); }
                            else if (p.element === 'WATER') { e.velocity.x *= 0.5; e.velocity.y *= 0.5; }
                            else if (p.element === 'FIRE') { e.burnTimer = 60; }
                            else if (p.element === 'EARTH') { const pushAngle = Math.atan2(e.pos.y - player.pos.y, e.pos.x - player.pos.x); e.velocity.x += Math.cos(pushAngle) * 10; e.velocity.y += Math.sin(pushAngle) * 10; }

                            const pushAngle = Math.atan2(e.pos.y - player.pos.y, e.pos.x - player.pos.x); e.velocity.x += Math.cos(pushAngle) * 5; e.velocity.y += Math.sin(pushAngle) * 5;
                            handleWindEndures(player, e, statsRef.current, addFloatingText, particlesRef.current, audioManager);
                        }
                    }
                    continue;
                }

                if (p.projectileType === 'SHADOW_CLONE') {
                    p.duration! -= timeScale;
                    if (p.duration <= 0) { projectilesRef.current.splice(i, 1); }
                    continue;
                }

                if (p.projectileType === 'SLASH_WAVE' || p.projectileType === 'VOID_SLASH') {
                    // if (p.projectileType === 'VOID_RIFT') // console.log('[TRACE] ERROR: VOID_RIFT in SLASH_WAVE block!');
                    p.duration! -= timeScale;
                    if (p.projectileType === 'VOID_SLASH') { p.radius *= 1.02; }
                    else { p.radius *= Math.pow(1.02, timeScale); const friction = Math.pow(0.95, timeScale); p.velocity.x *= friction; p.velocity.y *= friction; }
                    const nearbyEnemies = spatialHashRef.current.query(p.pos, p.radius);
                    for (const e of nearbyEnemies) {
                        if (e.deathTimer) continue;
                        if (p.projectileType === 'VOID_SLASH') { if (!p.hitList) p.hitList = []; if (p.hitList.includes(e.id)) continue; }
                        if (Math.hypot(p.pos.x - e.pos.x, p.pos.y - e.pos.y) < p.radius + e.radius) {
                            if (p.projectileType === 'VOID_SLASH') p.hitList!.push(e.id);
                            e.hp -= p.damage!; e.hitFlash = 5; addFloatingText(Math.floor(p.damage!).toString(), e.pos.x, e.pos.y - 20, '#aaa'); e.velocity.x += p.velocity.x * 0.5; e.velocity.y += p.velocity.y * 0.5;
                            handleWindEndures(player, e, statsRef.current, addFloatingText, particlesRef.current, audioManager);
                        }
                    }
                    if (p.duration <= 0) { projectilesRef.current.splice(i, 1); continue; }
                }
                else if (p.projectileType === 'ELECTRO_LASSO_THROW') {
                    p.duration! -= timeScale; if (p.duration <= 0) { projectilesRef.current.splice(i, 1); continue; }
                    const nearby = spatialHashRef.current.query(p.pos, p.radius + 30);
                    let hitEnemy = null; for (const e of nearby) { if (e.deathTimer) continue; if (Math.hypot(p.pos.x - e.pos.x, p.pos.y - e.pos.y) < p.radius + e.radius) { hitEnemy = e; break; } }
                    if (hitEnemy) {
                        triggerShake(20, 20); audioManager.playLassoImpact(); addFloatingText("电磁场!", hitEnemy.pos.x, hitEnemy.pos.y - 40, '#06b6d4', 2.0);
                        hitEnemy.hp -= p.damage!; hitEnemy.hitFlash = 15; hitEnemy.stunTimer = 120; hitEnemy.stunType = 'ELECTRIC';
                        projectilesRef.current.push({ id: nextId(), type: 'projectile', projectileType: 'MAGNETIC_FIELD', pos: { ...hitEnemy.pos }, velocity: { x: 0, y: 0 }, radius: 200, color: '#06b6d4', hp: 1, maxHp: 1, damage: 0.5, duration: 120, owner: 'player', teslaDetonation: p.teslaDetonation });
                        projectilesRef.current.splice(i, 1); continue;
                    } continue;
                }
                else if (p.projectileType === 'MAGNETIC_FIELD') {
                    p.duration! -= timeScale;
                    if (p.duration <= 0) {
                        if (p.teslaDetonation) {
                            projectilesRef.current.push({ id: nextId(), type: 'projectile', projectileType: 'ELECTRO_BLAST', pos: { ...p.pos }, velocity: { x: 0, y: 0 }, radius: p.radius, color: '#a855f7', hp: 1, maxHp: 1, duration: 30 });
                            const blastDmg = statsRef.current.currentDamage * 1.8;
                            const victims = spatialHashRef.current.query(p.pos, p.radius);
                            victims.forEach(e => { if (e.deathTimer) return; if (Math.hypot(e.pos.x - p.pos.x, e.pos.y - p.pos.y) < p.radius) { e.hp -= blastDmg; addFloatingText(blastDmg.toFixed(0), e.pos.x, e.pos.y - 40, '#a855f7', 2.0); e.stunTimer = 60; } });
                            triggerShake(20, 10); NewAudioManager.playWaterBalloonPop();
                        }
                        projectilesRef.current.splice(i, 1); continue;
                    }
                    const nearby = spatialHashRef.current.query(p.pos, p.radius);
                    const hasTeslaUpgrade = player.modifiers?.lassoShock;
                    if (hasTeslaUpgrade && Math.random() > 0.92) { const rx = p.pos.x + (Math.random() - 0.5) * p.radius * 1.5; const ry = p.pos.y + (Math.random() - 0.5) * p.radius * 1.5; spawnParticle({ x: rx, y: ry }, '#a855f7', 1, 0, 2); }
                    for (const e of nearby) {
                        if (e.deathTimer) continue; const dist = Math.hypot(p.pos.x - e.pos.x, p.pos.y - e.pos.y);
                        if (dist < p.radius && dist > 15) {
                            const angle = Math.atan2(p.pos.y - e.pos.y, p.pos.x - e.pos.x); const force = 1.2 * timeScale; e.velocity.x += Math.cos(angle) * force; e.velocity.y += Math.sin(angle) * force;
                            if (Math.random() > 0.95) { e.hp -= 2; addFloatingText("2", e.pos.x, e.pos.y, '#bae6fd', 0.8); }
                            if (hasTeslaUpgrade && Math.random() > 0.9) { const zapDmg = statsRef.current.currentDamage * 0.2; e.hp -= zapDmg; addFloatingText(zapDmg.toFixed(0), e.pos.x, e.pos.y - 20, '#a855f7', 1.0); }
                        }
                    } continue;
                }
                else if (p.projectileType === 'BEAM' || p.projectileType === 'SNIPER_HIT' || p.projectileType === 'HIGH_NOON_IMPACT' || p.projectileType === 'ELECTRO_BLAST') {
                    p.duration! -= timeScale; if (p.duration <= 0) { projectilesRef.current.splice(i, 1); continue; }
                }
                else if (p.projectileType === 'INK_PUDDLE') {
                    p.duration! -= timeScale; if (p.duration <= 0) { projectilesRef.current.splice(i, 1); continue; }
                    const nearby = spatialHashRef.current.query(p.pos, p.radius);
                    if (Math.random() > 0.8) { spawnParticle({ x: p.pos.x + (Math.random() - 0.5) * p.radius * 2, y: p.pos.y + (Math.random() - 0.5) * p.radius * 2 }, '#000', 1, 0.2, 2); }
                    for (const e of nearby) {
                        if (e.deathTimer) continue;
                        if (Math.hypot(e.pos.x - p.pos.x, e.pos.y - p.pos.y) < p.radius) { e.velocity.x *= 0.5; e.velocity.y *= 0.5; if (Math.random() > 0.9) { e.hp -= 5; addFloatingText("5", e.pos.x, e.pos.y, '#94a3b8', 0.8); } }
                    } continue;
                }
                else if (p.projectileType === 'VINE') { p.duration! -= timeScale; if (p.duration <= 0) { projectilesRef.current.splice(i, 1); continue; } if (!infiniteHp && Math.hypot(p.pos.x - player.pos.x, p.pos.y - player.pos.y) < p.radius + player.radius) { player.hp -= 0.5 * timeScale; statsRef.current.playerHp = player.hp; if (Math.floor(timeRef.current) % 10 === 0) triggerShake(2, 2); } }
                else if (p.projectileType === 'BLIZZARD') { p.duration! -= timeScale; if (p.duration <= 0) { projectilesRef.current.splice(i, 1); continue; } if (Math.random() > 0.5) { const r = Math.random() * p.radius; const theta = Math.random() * Math.PI * 2; particlesRef.current.push({ id: nextId(), type: 'particle', pos: { x: p.pos.x + r * Math.cos(theta), y: p.pos.y + r * Math.sin(theta) }, velocity: { x: -2 + Math.random() * 4, y: 2 + Math.random() * 4 }, radius: 2, color: '#e0f2fe', hp: 0, maxHp: 0, duration: 20 }); } }
                // --- XUANMEN PROJECTILE LOGIC ---
                else if (p.projectileType === 'SPIRIT_TALISMAN') {
                    p.duration! -= timeScale;
                    if (p.duration <= 0) { projectilesRef.current.splice(i, 1); continue; }

                    // Weaving & Homing Logic
                    if (p.homing) {
                        // 1. Find Target
                        let target = enemiesRef.current.find(e => e.id === p.targetEntityId && !e.deathTimer);
                        if (!target || target.deathTimer) {
                            let minDist = 600;
                            // Prefer targets in front of velocity
                            for (const e of enemiesRef.current) {
                                if (e.deathTimer) continue;
                                const d = Math.hypot(e.pos.x - p.pos.x, e.pos.y - p.pos.y);
                                if (d < minDist) { minDist = d; target = e; p.targetEntityId = e.id; }
                            }
                        }

                        // 2. Apply Forces
                        if (target) {
                            const dx = target.pos.x - p.pos.x;
                            const dy = target.pos.y - p.pos.y;
                            const dist = Math.hypot(dx, dy);

                            if (dist > 10) {
                                // Steering Force
                                const desiredVx = (dx / dist) * 16; // Top speed
                                const desiredVy = (dy / dist) * 16;
                                const steerStrength = (p.turnRate || 0.1) * timeScale;

                                p.velocity.x += (desiredVx - p.velocity.x) * steerStrength;
                                p.velocity.y += (desiredVy - p.velocity.y) * steerStrength;
                            }
                        }

                        // 3. Add Sway (Butterfly Effect)
                        if (p.swayPhase !== undefined) {
                            p.swayPhase += 0.2 * timeScale;
                            const swayX = Math.cos(p.swayPhase) * 0.5 * timeScale;
                            const swayY = Math.sin(p.swayPhase) * 0.5 * timeScale;
                            p.velocity.x += swayY; // Perpendicular sway roughly
                            p.velocity.y -= swayX;
                        }
                    }

                    // Trail (Ribbon-like)
                    if (Math.floor(timeRef.current) % 2 === 0) {
                        particlesRef.current.push({
                            id: nextId(), type: 'particle',
                            pos: { ...p.pos },
                            velocity: { x: p.velocity.x * 0.1, y: p.velocity.y * 0.1 },
                            radius: 2 + Math.random() * 2,
                            color: Math.random() > 0.5 ? '#facc15' : '#60a5fa', // Gold/Blue mix
                            hp: 0, maxHp: 0,
                            duration: 10
                        });
                    }

                    // Collision
                    const nearby = spatialHashRef.current.query(p.pos, p.radius + 20);
                    for (const e of nearby) {
                        if (e.deathTimer) continue;
                        if (Math.hypot(e.pos.x - p.pos.x, e.pos.y - p.pos.y) < p.radius + e.radius) {
                            e.hp -= p.damage!;
                            e.hitFlash = 10;

                            // Audio: "Pupu" sound (Paper Hit)
                            NewAudioManager.playPaperHit();

                            // Visual: Bagua Burst & Energy
                            // 1. Bagua Flash (Static image or procedural shape)
                            projectilesRef.current.push({
                                id: nextId(), type: 'projectile',
                                projectileType: 'TALISMAN_HIT_BAGUA',
                                pos: { ...e.pos }, velocity: { x: 0, y: 0 },
                                radius: 50, color: '#facc15',
                                hp: 1, maxHp: 1, damage: 0, duration: 15
                            });

                            // 2. Sparks
                            spawnParticle(e.pos, '#facc15', 8, 8); // Gold sparks
                            spawnParticle(e.pos, '#60a5fa', 4, 6); // Blue sparks

                            addFloatingText(Math.floor(p.damage!).toString(), e.pos.x, e.pos.y - 30, '#facc15', 1.2);

                            projectilesRef.current.splice(i, 1);
                            break;
                        }
                    }
                    continue;
                }
                // NEW: Soul-Fixing Curse Talisman (Marks enemies, no direct damage)
                else if (p.projectileType === 'SOUL_FIX_TALISMAN') {
                    p.duration! -= timeScale;
                    if (p.duration <= 0) { projectilesRef.current.splice(i, 1); continue; }

                    // Homing towards cursor (fire direction already set in combatSystem)
                    p.pos.x += p.velocity.x * timeScale;
                    p.pos.y += p.velocity.y * timeScale;

                    // Trail particle (Gold dust)
                    if (Math.random() > 0.6) {
                        particlesRef.current.push({
                            id: nextId(), type: 'particle', pos: { ...p.pos },
                            velocity: { x: (Math.random() - 0.5) * 3, y: (Math.random() - 0.5) * 3 },
                            radius: 2, color: '#fbbf24', hp: 0, maxHp: 0, duration: 18
                        });
                    }

                    // Collision: Mark enemy instead of dealing damage
                    const nearby = spatialHashRef.current.query(p.pos, p.radius + 20);
                    for (const e of nearby) {
                        if (e.deathTimer) continue;
                        if (Math.hypot(e.pos.x - p.pos.x, e.pos.y - p.pos.y) < p.radius + e.radius) {
                            // Stack talisman logic
                            e.talismanStacks = (e.talismanStacks || 0) + 1;
                            e.hitFlash = 8;
                            // Visual feedback (Particles)
                            spawnParticle(e.pos, '#fbbf24', 5, 3);

                            // NEW: Nine-Characters Seal Logic (9 Stacks = Detonate)
                            if (player.modifiers?.hasSealingArray && e.talismanStacks >= 9) {
                                e.talismanStacks = 0; // Reset
                                const sealDmg = (CLASS_STATS[CharacterClass.MAGE].damage) * 8.0 * ((1 + (statsRef.current.level * 0.1)) * (player.modifiers.damageMult || 1));
                                e.hp -= sealDmg;
                                e.stunTimer = 60; // 1s Stun
                                e.hitFlash = 30;
                                addFloatingText("九字真言·雷罚!", e.pos.x, e.pos.y - 80, '#f59e0b', 2.0);
                                NewAudioManager.playThunder();
                                triggerShake(15, 15);
                                // Lightning Visual
                                projectilesRef.current.push({
                                    id: `LIGHTNING_${nextId()}`, type: 'projectile', projectileType: 'LIGHTNING_STRIKE',
                                    pos: { ...e.pos }, velocity: { x: 0, y: 0 }, radius: 60, color: '#f59e0b', hp: 1, maxHp: 1, damage: 0, duration: 15
                                });
                            }

                            // NEW: Talisman Storm (Chain Lightning on Detonate)
                            if (player.modifiers?.hasTalismanStorm && e.talismanStacks && e.talismanStacks > 0) {
                                // Find up to 3 nearby enemies for chain
                                const chainTargets: Entity[] = [];
                                enemiesRef.current.forEach(other => {
                                    if (other.id === e.id || other.deathTimer) return;
                                    const d = Math.hypot(other.pos.x - e.pos.x, other.pos.y - e.pos.y);
                                    if (d < 200 && chainTargets.length < 3) {
                                        chainTargets.push(other);
                                    }
                                });

                                if (chainTargets.length > 0) {
                                    const chainDmg = p.damage! * 0.5;
                                    chainTargets.forEach(ct => {
                                        ct.hp -= chainDmg;
                                        ct.hitFlash = 15;
                                        addFloatingText(chainDmg.toFixed(0), ct.pos.x, ct.pos.y, '#a855f7', 0.8);
                                        // Chain Lightning Visual
                                        projectilesRef.current.push({
                                            id: `CHAIN_BOLT_${nextId()}`, type: 'projectile', projectileType: 'CHAIN_LIGHTNING',
                                            pos: { ...e.pos }, velocity: { x: 0, y: 0 },
                                            targetPos: { ...ct.pos },
                                            radius: 5, color: '#c084fc', hp: 1, maxHp: 1, damage: 0, duration: 8
                                        });
                                    });
                                    spawnParticle(e.pos, '#c084fc', 8, 5);
                                }
                            }

                            projectilesRef.current.splice(i, 1);
                            break;
                        }
                    }
                    continue;
                }
                // [FIX] HEAVEN_EXECUTION Logic (Duration & Damage)
                else if (p.projectileType === 'HEAVEN_EXECUTION') {
                    p.duration! -= timeScale; // Frame-based duration (Standard)

                    if (p.duration <= 0) { projectilesRef.current.splice(i, 1); continue; }

                    // Damage Logic (Phase 3 Impact)
                    // Progress: 1 - (cur / max). Phase 3 starts at 0.7.
                    const progress = 1 - (p.duration! / (p.maxDuration || 80));

                    if (progress > 0.7) { // Impact Phase
                        if (p.hitCooldown && p.hitCooldown > 0) {
                            p.hitCooldown -= timeScale;
                        } else {
                            // Deal Damage
                            p.hitCooldown = 15; // Reset cooldown (every ~0.25s)
                            triggerShake(20, 5);

                            const nearby = spatialHashRef.current.query(p.pos, p.radius);
                            nearby.forEach(e => {
                                if (e.deathTimer) return;
                                if (Math.hypot(e.pos.x - p.pos.x, e.pos.y - p.pos.y) < p.radius) {
                                    e.hp -= p.damage!;
                                    e.hitFlash = 10;
                                    spawnParticle(e.pos, '#ef4444', 3, 5);
                                }
                            });
                        }
                    }
                    continue;
                }
                else if (p.projectileType === 'GODLY_REPULSION' || p.projectileType === 'TALISMAN_BURST') {
                    // Visual only, expand and fade
                    p.duration! -= timeScale;
                    p.radius *= 1.15; // Expand
                    if (p.duration <= 0) { projectilesRef.current.splice(i, 1); }
                    continue;
                }

                // [FIX] DEVIL BOY BOSS PROJECTILES - Damage Player
                else if (p.projectileType === 'TRIDENT' || p.projectileType === 'VOID_TICK' || p.projectileType === 'SHRIEK_WAVE' || p.projectileType === 'VOID_SLASH') {
                    p.duration! -= timeScale;
                    if (p.duration <= 0) { projectilesRef.current.splice(i, 1); continue; }

                    // Movement Logic (Basic Linear/Tracking)
                    if (p.velocity) {
                        // [FIX] Anti-Drift for TRIDENT: Stop moving when landed (approx 70% duration remains)
                        const landed = p.projectileType === 'TRIDENT' && p.duration! <= 45;
                        if (!landed) {
                            p.pos.x += p.velocity.x * timeScale;
                            p.pos.y += p.velocity.y * timeScale;
                        }
                    }

                    // Rotation (Visual)
                    if (p.projectileType === 'TRIDENT') {
                        // Tridents might rotate to face velocity? Handled in Render.
                    }

                    // PLAYER COLLISION (Damage)
                    const distToPlayer = Math.hypot(p.pos.x - player.pos.x, p.pos.y - player.pos.y);
                    if (distToPlayer < (p.radius || 30) + (player.radius || 20)) {
                        // [FIX] GOD MODE CHECK (Infinite HP)
                        if (!infiniteHp) { // Only damage if NOT in God Mode
                            const dmg = p.damage || 10;
                            player.hp -= dmg;
                            statsRef.current.playerHp = player.hp;

                            triggerShake(5, 5);
                            addFloatingText(`-${Math.floor(dmg)}`, player.pos.x, player.pos.y - 40, '#ef4444', 1.2);
                            audioManager.playImpact();
                        } else {
                            addFloatingText("BLOCK", player.pos.x, player.pos.y - 40, '#fbbf24', 1.0);
                        }

                        // Destroy projectile on hit (except maybe SHRIEK_WAVE / VOID_TICK if they persist)
                        if (p.projectileType === 'TRIDENT') {
                            // Explosion visual
                            spawnParticle(p.pos, '#ef4444', 10, 5);
                            projectilesRef.current.splice(i, 1);
                            continue;
                        }
                    }
                    continue;
                }
                // NEW: VOID_RIFT (Xuanmen S3 - Dimensional Tear)
                // if (p.projectileType === 'VOID_RIFT') // console.log('[TRACE] Checkpoint 4: About to enter VOID_RIFT handler!');
                else if (p.projectileType === 'VOID_RIFT') {
                    // Audio Init (Play Tearing + Drone on first frame)
                    // console.log('[VOID_RIFT] Checking hasPlayedInit:', p.hasPlayedInit);
                    if (!p.hasPlayedInit) {
                        // console.log('[VOID_RIFT] Playing audio init!');
                        audioManager.playVoidOpen();  // Phase 1: Tear
                        audioManager.playVoidGrasp(); // Phase 2: Drone
                        p.hasPlayedInit = true;
                    }
                    p.duration! -= timeScale;

                    if (p.duration! <= 0) {
                        // Final Collapse Damage
                        projectilesRef.current.splice(i, 1);
                        audioManager.playVoidImpact(); // Phase 3: Celestial Gong
                        triggerShake(20, 20);

                        // Spawn Explosion Visual
                        projectilesRef.current.push({
                            id: `VOID_POP_${nextId()}`,
                            type: 'projectile', projectileType: 'TALISMAN_BURST', // Reuse burst
                            pos: { ...p.pos }, velocity: { x: 0, y: 0 },
                            radius: p.radius || 180, color: '#8b5cf6',
                            hp: 1, maxHp: 1, damage: 0, duration: 15, maxDuration: 15
                        });

                        // Massive Damage
                        const nearby = spatialHashRef.current.query(p.pos, p.radius || 180);
                        nearby.forEach(e => {
                            if (!e.deathTimer && Math.hypot(e.pos.x - p.pos.x, e.pos.y - p.pos.y) < p.radius!) {
                                e.hp -= p.damage!; // Full explosion damage
                                e.hitFlash = 20;
                                if (e.hp <= 0) { e.deathTimer = 1; statsRef.current.enemiesKilled++; }
                            }
                        });
                        continue;
                    }

                    // DOT Phase (Every 0.5s approx)
                    if (Math.random() < 0.1) {
                        const nearby = spatialHashRef.current.query(p.pos, p.radius || 180);
                        nearby.forEach(e => {
                            if (!e.deathTimer && Math.hypot(e.pos.x - p.pos.x, e.pos.y - p.pos.y) < p.radius!) {
                                e.hp -= (p.damage! * 0.05); // 5% of burst per tick
                                e.hitFlash = 5;
                                spawnParticle(e.pos, '#8b5cf6', 3, 2);
                            }
                        });
                    }

                    // NEW: Void Gate (Spawn Spirit Swords)
                    if (player.modifiers?.hasVoidGate) {
                        // Approx every 0.3s (at 60fps, 0.05 chance is ~3/sec)
                        if (Math.random() < 0.05) {
                            const angle = Math.random() * Math.PI * 2;
                            // Spawn sword launching out
                            projectilesRef.current.push({
                                id: nextId(), type: 'projectile', projectileType: 'VOID_SPIRIT_SWORD',
                                pos: { x: p.pos.x, y: p.pos.y },
                                velocity: { x: Math.cos(angle) * 12, y: Math.sin(angle) * 12 },
                                radius: 10, color: '#c084fc',
                                hp: 1, maxHp: 1, damage: p.damage! * 0.4,
                                duration: 120,
                                swordState: 'ATTACKING', // Auto-seek behavior
                                targetEntityId: enemiesRef.current.length > 0 ? enemiesRef.current[Math.floor(Math.random() * enemiesRef.current.length)].id : undefined,
                                element: 'METAL' // Visual style
                            });
                            NewAudioManager.playSwordUnsheathe();
                        }
                    }
                    continue;
                }

                // NEW: CHIBAKU_CORE (Xuanmen S4 - Ultimate Planetary Devastation)
                else if (p.projectileType === 'VOID_SPIRIT_SWORD') {
                    p.duration! -= timeScale;
                    if (p.duration <= 0) { projectilesRef.current.splice(i, 1); continue; }

                    // Homing Logic - PERFORMANCE: Use spatial hash instead of full enemy list
                    let target = enemiesRef.current.find(e => e.id === p.targetEntityId && !e.deathTimer);
                    if (!target) {
                        let minDist = 800;
                        // Query only nearby enemies using spatial hash
                        const nearbyEnemies = spatialHashRef.current.query(p.pos, 800);
                        for (const e of nearbyEnemies) {
                            if (e.deathTimer) continue;
                            const d = Math.hypot(e.pos.x - p.pos.x, e.pos.y - p.pos.y);
                            if (d < minDist) { minDist = d; target = e; p.targetEntityId = e.id; }
                        }
                    }

                    if (target) {
                        const dx = target.pos.x - p.pos.x;
                        const dy = target.pos.y - p.pos.y;
                        const targetAngle = Math.atan2(dy, dx);

                        // Add steering force
                        p.velocity.x += Math.cos(targetAngle) * 1.5 * timeScale;
                        p.velocity.y += Math.sin(targetAngle) * 1.5 * timeScale;
                    }

                    // Cap Speed
                    const speed = Math.hypot(p.velocity.x, p.velocity.y);
                    const maxSpeed = 18;
                    if (speed > maxSpeed) {
                        p.velocity.x = (p.velocity.x / speed) * maxSpeed;
                        p.velocity.y = (p.velocity.y / speed) * maxSpeed;
                    }

                    p.pos.x += p.velocity.x * timeScale;
                    p.pos.y += p.velocity.y * timeScale;

                    // Collision
                    const nearby = spatialHashRef.current.query(p.pos, p.radius + 20);
                    for (const e of nearby) {
                        if (e.deathTimer) continue;
                        if (Math.hypot(e.pos.x - p.pos.x, e.pos.y - p.pos.y) < p.radius + e.radius) {
                            e.hp -= p.damage!;
                            e.hitFlash = 10;
                            spawnParticle(e.pos, '#c084fc', 5, 5);
                            NewAudioManager.playPaperHit();
                            projectilesRef.current.splice(i, 1);
                            break;
                        }
                    }
                    continue;
                }
                // === TAIJI DOMAIN (两仪微尘阵) - S4 Evo Branch 1 ===
                else if (p.projectileType === 'TAIJI_DOMAIN') {
                    p.duration! -= timeScale;
                    if (p.duration! <= 0) { projectilesRef.current.splice(i, 1); continue; }

                    // Gold/amber dust rising from ground (REMOVED to keep texture clean)

                    // --- Player Buff: Speed + Block Chance ---
                    const distToPlayer = Math.hypot(player.pos.x - p.pos.x, player.pos.y - p.pos.y);
                    if (distToPlayer < p.radius) {
                        player.velocity.x *= 1.08;
                        player.velocity.y *= 1.08;
                        // Temporary block chance is applied in DamageLogic via modifier
                    }

                    // --- Enemy Slow + DoT (every ~0.5s = 30 frames) ---
                    if (Math.floor(timeRef.current) % 30 === 0) {
                        const nearby = spatialHashRef.current.query(p.pos, p.radius);
                        nearby.forEach(e => {
                            if (!e.deathTimer && Math.hypot(e.pos.x - p.pos.x, e.pos.y - p.pos.y) < p.radius) {
                                // Slow: reduce velocity by 40%
                                e.velocity.x *= 0.6;
                                e.velocity.y *= 0.6;
                                // DoT damage
                                const dotDmg = p.damage || 10;
                                e.hp -= dotDmg;
                                e.hitFlash = 5;
                                addFloatingText(dotDmg.toFixed(0), e.pos.x, e.pos.y - 30, '#fbbf24', 1.0);
                                // Removed spawnParticle(e.pos, '#fbbf24', 2, 2);
                            }
                        });
                    }
                    continue;
                }
                // === TIANGANG ARRAY SPAWNER (神雷·天罡阵全屏生成器) ===
                else if (p.projectileType === 'TIANGANG_ARRAY_SPAWNER') {
                    p.duration! -= timeScale;
                    if (p.duration! <= 0) { projectilesRef.current.splice(i, 1); continue; }

                    // 全屏高频洒落实体巨剑 (约 15% 概率每帧 -> 1秒 9 把剑)
                    if (Math.random() < 0.15) {
                        // 在玩家全屏幕范围内随机抽取掉落点
                        const screenRangeX = 1600;
                        const screenRangeY = 1000;
                        const dropTargetX = player.pos.x + (Math.random() - 0.5) * screenRangeX;
                        const dropTargetY = player.pos.y + (Math.random() - 0.5) * screenRangeY;

                        // 高空坠落 (-800 ~ -1000 px)
                        const swordSpawnY = dropTargetY - 800 - Math.random() * 200;

                        projectilesRef.current.push({
                            id: `TGSWORD_${nextId()}`, type: 'projectile', projectileType: 'TIANGANG_SWORD',
                            pos: { x: dropTargetX, y: swordSpawnY },
                            // 初始给予极高向下速度，模拟流星坠落物理
                            velocity: { x: (Math.random() - 0.5) * 2, y: 22 + Math.random() * 8 },
                            targetPos: { x: dropTargetX, y: dropTargetY },
                            radius: 35 + Math.random() * 15, color: '#38bdf8',
                            hp: 1, maxHp: 1, damage: p.damage!,
                            duration: 100 // 用做备用清理
                        });
                    }
                    continue;
                }
                // === TIANGANG_SWORD (Individual sword dropping) ===
                else if (p.projectileType === 'TIANGANG_SWORD') {
                    p.duration! -= timeScale;

                    if (!(p as any).isStuck) {
                        // Accelerate downward (gravity)
                        p.velocity.y += 0.8 * timeScale;
                        p.pos.x += p.velocity.x * timeScale;
                        p.pos.y += p.velocity.y * timeScale;

                        // Check if reached ground target
                        if (p.targetPos && p.pos.y >= p.targetPos.y) {
                            p.rotation = Math.atan2(p.velocity.y, p.velocity.x); // Record impact angle
                            (p as any).isStuck = true;
                            p.pos.y = p.targetPos.y; // Snap to ground
                            p.velocity.y = 0;
                            p.velocity.x = 0;
                            p.duration = 45; // 0.75s Linger

                            const impactRadius = p.radius * 2.5;
                            const nearby = spatialHashRef.current.query(p.pos, impactRadius);
                            nearby.forEach(e => {
                                if (!e.deathTimer && Math.hypot(e.pos.x - p.pos.x, e.pos.y - p.pos.y) < impactRadius) {
                                    e.hp -= p.damage!;
                                    e.hitFlash = 10;
                                    // Apply Vulnerability debuff: stunTimer reused as 'vulnerable' marker for 3s
                                    e.stunTimer = Math.max(e.stunTimer || 0, 180); // 3 seconds
                                    e.stunType = 'VULNERABLE';
                                    addFloatingText(p.damage!.toFixed(0), e.pos.x, e.pos.y, '#38bdf8', 1.2);
                                }
                            });

                            triggerShake(5, 5); // HEAVY physical shake
                        }
                    } else {
                        // It is stuck. Wait for duration to hit 0 and slowly fade out in renderer
                    }

                    if (p.duration! <= 0) { projectilesRef.current.splice(i, 1); }
                    continue;
                }
                else if (p.projectileType === 'CHIBAKU_CORE') {
                    p.duration! -= timeScale;

                    // State Management
                    if (p.duration! <= 0) {
                        // 1. Spawn Shockwave Visual
                        projectilesRef.current.push({
                            id: `SHOCKWAVE_${nextId()}`,
                            type: 'projectile',
                            projectileType: 'CHIBAKU_SHOCKWAVE',
                            pos: { ...p.pos },
                            velocity: { x: 0, y: 0 },
                            radius: 800, // Grows to this
                            color: '#fff',
                            hp: 1, maxHp: 1, damage: 0,
                            duration: 30 // 0.5s flash
                        });

                        // 2. Massive Damage Nuke
                        const nearby = spatialHashRef.current.query(p.pos, 600);
                        const playerDmg = (statsRef.current.currentDamage || 10) * 20; // 2000% Damage
                        let killCount = 0;

                        nearby.forEach(e => {
                            if (e.deathTimer) return;
                            const dist = Math.hypot(e.pos.x - p.pos.x, e.pos.y - p.pos.y);
                            if (dist < 600) {
                                e.hp -= playerDmg;
                                e.hitFlash = 30; // Long flash
                                spawnParticle(e.pos, '#a855f7', 10, 8); // Purple gore
                                if (e.hp <= 0) {
                                    e.deathTimer = 1;
                                    killCount++;
                                }
                            }
                        });
                        statsRef.current.enemiesKilled += killCount;
                        audioManager.playExplosion();
                        triggerShake(40, 40); // Massive shake

                        // Clean up Core
                        projectilesRef.current.splice(i, 1);
                        continue;
                    }
                    else if (p.duration! < 60) { p.chibakuState = 'SEAL'; } // Last second
                    else { p.chibakuState = 'PULL'; }

                    // Active Effects
                    if (p.chibakuState === 'PULL') {
                        // Strong Gravity
                        const pullR = 450; // Massive range
                        const nearby = spatialHashRef.current.query(p.pos, pullR);
                        for (const e of nearby) {
                            if (e.deathTimer) continue;
                            const dx = p.pos.x - e.pos.x;
                            const dy = p.pos.y - e.pos.y;
                            const dist = Math.hypot(dx, dy);
                            if (dist < pullR && dist > 10) {
                                // Pull harder as they get closer
                                const force = (1 - dist / pullR) * 12.0 * timeScale;
                                e.velocity.x += (dx / dist) * force;
                                e.velocity.y += (dy / dist) * force;
                            }
                        }
                    } else if (p.chibakuState === 'SEAL') {
                        // Hold them in place (Stun/Crush)
                        const nearby = spatialHashRef.current.query(p.pos, 150);
                        for (const e of nearby) {
                            if (Math.hypot(e.pos.x - p.pos.x, e.pos.y - p.pos.y) < 150) {
                                e.velocity.x *= 0.8;
                                e.velocity.y *= 0.8;
                                e.stunTimer = 5;
                                // Crush damage
                                if (Math.random() > 0.8) {
                                    e.hp -= statsRef.current.currentDamage * 0.5;
                                    e.hitFlash = 5;
                                }
                            }
                        }
                    }
                    continue;
                }
                else if (p.projectileType === 'GRAVITY_WELL') {
                    p.duration! -= timeScale;
                    if (p.duration <= 0) { projectilesRef.current.splice(i, 1); continue; }

                    // Pull enemies
                    const pullRadius = p.radius * 1.5;
                    const nearby = spatialHashRef.current.query(p.pos, pullRadius);
                    for (const e of nearby) {
                        if (e.deathTimer) continue;
                        const dx = p.pos.x - e.pos.x;
                        const dy = p.pos.y - e.pos.y;
                        const dist = Math.hypot(dx, dy);
                        if (dist < pullRadius && dist > 20) {
                            const pullStrength = 2.0 * timeScale;
                            e.velocity.x += (dx / dist) * pullStrength;
                            e.velocity.y += (dy / dist) * pullStrength;
                        }
                        // Damage in core
                        if (dist < p.radius * 0.5) {
                            if (Math.random() > 0.85) {
                                e.hp -= p.damage!;
                                e.hitFlash = 5;
                                addFloatingText(Math.floor(p.damage!).toString(), e.pos.x, e.pos.y - 20, '#7c3aed', 0.8);
                            }
                        }
                    }
                    // Suction particles
                    if (Math.random() > 0.6) {
                        const angle = Math.random() * Math.PI * 2;
                        const dist = pullRadius * 0.8;
                        particlesRef.current.push({
                            id: nextId(), type: 'particle',
                            pos: { x: p.pos.x + Math.cos(angle) * dist, y: p.pos.y + Math.sin(angle) * dist },
                            velocity: { x: -Math.cos(angle) * 4, y: -Math.sin(angle) * 4 },
                            radius: 2, color: '#7c3aed', hp: 0, maxHp: 0, duration: 20
                        });
                    }
                    continue;
                }
                // NEW: Void Rift (Starfall Void Seal - 3 Phase)
                // NEW: Void Rift (Starfall Void Seal - 3 Phase)
                else if (p.projectileType === 'VOID_RIFT') {
                    // console.log('[GAME LOOP] VOID_RIFT block entered, hasPlayedInit:', p.hasPlayedInit);
                    // Audio Init
                    if (!p.hasPlayedInit) {
                        audioManager.playVoidOpen();  // Phase 1: Tear
                        audioManager.playVoidGrasp(); // Phase 2: Drone
                        p.hasPlayedInit = true;
                    }

                    p.duration! -= timeScale;
                    const maxDur = p.maxDuration || 300;
                    const elapsed = maxDur - p.duration!;
                    const t = elapsed / maxDur; // 0 -> 1

                    if (p.duration <= 0) {
                        // PHASE 3: Explode
                        audioManager.playVoidImpact(); // Phase 3: Gong
                        triggerShake(25, 20);
                        addFloatingText("虚空湮灭!", p.pos.x, p.pos.y - 50, '#ef4444', 3.0);
                        const nearby = spatialHashRef.current.query(p.pos, p.radius);
                        for (const e of nearby) {
                            if (e.deathTimer) continue;
                            e.hp -= p.damage! * 3.4; // 340% Damage
                            e.hitFlash = 20;
                            addFloatingText(Math.floor(p.damage! * 3.4).toString(), e.pos.x, e.pos.y - 30, '#ef4444', 2.0);
                        }
                        // Explosion particles
                        for (let j = 0; j < 30; j++) {
                            const angle = Math.random() * Math.PI * 2;
                            const speed = 5 + Math.random() * 10;
                            particlesRef.current.push({
                                id: nextId(), type: 'particle', particleType: 'EXPLOSION',
                                pos: { ...p.pos }, velocity: { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed },
                                radius: 4, color: '#8b5cf6', hp: 0, maxHp: 0, duration: 30
                            });
                        }
                        projectilesRef.current.splice(i, 1);
                        continue;
                    }

                    // PHASE 1 (0-0.2): Opening Visual
                    if (t < 0.2) {
                        // Cosmic rift opening particles
                        if (Math.random() > 0.5) {
                            particlesRef.current.push({
                                id: nextId(), type: 'particle',
                                pos: { x: p.pos.x + (Math.random() - 0.5) * 50, y: p.pos.y + (Math.random() - 0.5) * 50 },
                                velocity: { x: (Math.random() - 0.5) * 2, y: (Math.random() - 0.5) * 2 },
                                radius: 2, color: '#c4b5fd', hp: 0, maxHp: 0, duration: 25
                            });
                        }
                    }
                    // PHASE 2 (0.2-0.8): Pull Enemies
                    else if (t < 0.8) {
                        const pullRadius = p.radius * 1.5;
                        const nearby = spatialHashRef.current.query(p.pos, pullRadius);
                        for (const e of nearby) {
                            if (e.deathTimer) continue;
                            const dx = p.pos.x - e.pos.x;
                            const dy = p.pos.y - e.pos.y;
                            const dist = Math.hypot(dx, dy);
                            if (dist < pullRadius && dist > 15) {
                                const pullForce = 3.0 * timeScale;
                                e.velocity.x += (dx / dist) * pullForce;
                                e.velocity.y += (dy / dist) * pullForce;
                            }
                        }
                        // Astral hand particles (hint)
                        if (Math.random() > 0.85) {
                            const angle = Math.random() * Math.PI * 2;
                            particlesRef.current.push({
                                id: nextId(), type: 'particle', particleType: 'ASTRAL_HAND',
                                pos: { x: p.pos.x + Math.cos(angle) * pullRadius * 0.6, y: p.pos.y + Math.sin(angle) * pullRadius * 0.6 },
                                velocity: { x: -Math.cos(angle) * 2, y: -Math.sin(angle) * 2 },
                                radius: 8, color: '#60a5fa', hp: 0, maxHp: 0, duration: 35
                            });
                        }
                    }
                    // PHASE 3 (0.8-1.0): Charging for Explosion
                    else {
                        // Intense particles converging
                        if (Math.random() > 0.3) {
                            const angle = Math.random() * Math.PI * 2;
                            const dist = p.radius * 0.8;
                            particlesRef.current.push({
                                id: nextId(), type: 'particle',
                                pos: { x: p.pos.x + Math.cos(angle) * dist, y: p.pos.y + Math.sin(angle) * dist },
                                velocity: { x: -Math.cos(angle) * 6, y: -Math.sin(angle) * 6 },
                                radius: 3, color: '#ef4444', hp: 0, maxHp: 0, duration: 15
                            });
                        }
                    }
                    continue;
                }
                else if (p.projectileType === 'CHIBAKU_CORE') {
                    p.duration! -= timeScale;
                    const maxDuration = 300;
                    const elapsed = maxDuration - p.duration!;

                    // STATE MACHINE
                    if (!p.chibakuState) p.chibakuState = 'PULL';

                    if (p.chibakuState === 'PULL') {
                        // Pull ALL enemies on screen toward core
                        const pullRadius = INTERNAL_WIDTH; // Huge
                        for (const e of enemiesRef.current) {
                            if (e.deathTimer) continue;
                            const dx = p.pos.x - e.pos.x;
                            const dy = p.pos.y - e.pos.y;
                            const dist = Math.hypot(dx, dy);
                            if (dist > 30) {
                                const pullStrength = 5.0 * timeScale;
                                e.velocity.x += (dx / dist) * pullStrength;
                                e.velocity.y += (dy / dist) * pullStrength;
                            } else {
                                // Lock in place
                                e.velocity.x *= 0.1;
                                e.velocity.y *= 0.1;
                                e.stunTimer = 60; // Stun
                            }
                        }
                        // Debris particles flying in
                        if (Math.random() > 0.5) {
                            const angle = Math.random() * Math.PI * 2;
                            const dist = 300 + Math.random() * 200;
                            particlesRef.current.push({
                                id: nextId(), type: 'particle', particleType: 'DEBRIS',
                                pos: { x: p.pos.x + Math.cos(angle) * dist, y: p.pos.y + Math.sin(angle) * dist },
                                velocity: { x: -Math.cos(angle) * 8, y: -Math.sin(angle) * 8 },
                                radius: 4 + Math.random() * 6, color: '#78716c', hp: 0, maxHp: 0, duration: 40
                            });
                        }
                        // Grow core radius
                        p.radius = 50 + elapsed * 0.5;

                        // Transition to SEAL after 2 seconds
                        if (elapsed > 120) {
                            p.chibakuState = 'SEAL';
                            addFloatingText("封印!", p.pos.x, p.pos.y - 80, '#000', 2.5);
                        }
                    }
                    else if (p.chibakuState === 'SEAL') {
                        // Hold enemies in sphere, grow sphere
                        for (const e of enemiesRef.current) {
                            if (e.deathTimer) continue;
                            const dx = p.pos.x - e.pos.x;
                            const dy = p.pos.y - e.pos.y;
                            const dist = Math.hypot(dx, dy);
                            if (dist > 10) {
                                e.pos.x += dx * 0.1 * timeScale;
                                e.pos.y += dy * 0.1 * timeScale;
                            }
                            e.stunTimer = 30;
                        }
                        // Sphere visual grows
                        p.radius = Math.min(200, 110 + (elapsed - 120) * 2);

                        // Transition to EXPLODE after 3 seconds total
                        if (elapsed > 200) {
                            p.chibakuState = 'EXPLODE';
                        }
                    }
                    else if (p.chibakuState === 'EXPLODE') {
                        // MASSIVE EXPLOSION
                        triggerShake(50, 30);
                        audioManager.playExplosion();
                        addFloatingText("崩!", p.pos.x, p.pos.y, '#ef4444', 4.0);

                        // Damage all enemies caught
                        const blastDmg = statsRef.current.currentDamage * 8.0; // Massive
                        for (const e of enemiesRef.current) {
                            if (e.deathTimer) continue;
                            const dist = Math.hypot(e.pos.x - p.pos.x, e.pos.y - p.pos.y);
                            if (dist < p.radius + 50) {
                                e.hp -= blastDmg;
                                e.hitFlash = 20;
                                addFloatingText(Math.floor(blastDmg).toString(), e.pos.x, e.pos.y - 40, '#ef4444', 2.0);
                                // Knockback outward
                                const angle = Math.atan2(e.pos.y - p.pos.y, e.pos.x - p.pos.x);
                                e.velocity.x += Math.cos(angle) * 30;
                                e.velocity.y += Math.sin(angle) * 30;
                            }
                        }
                        // Explosion particles
                        spawnParticle(p.pos, '#ef4444', 50, 15);
                        spawnParticle(p.pos, '#fff', 30, 10);
                        spawnParticle(p.pos, '#000', 40, 8);

                        // Shockwave visual
                        projectilesRef.current.push({
                            id: nextId(), type: 'projectile', projectileType: 'CHIBAKU_SHOCKWAVE',
                            pos: { ...p.pos }, velocity: { x: 0, y: 0 },
                            radius: 50, color: '#000', hp: 1, maxHp: 1, damage: 0, duration: 30
                        });

                        projectilesRef.current.splice(i, 1);
                        continue;
                    }

                    if (p.duration <= 0) { projectilesRef.current.splice(i, 1); }
                    continue;
                }
                else if (p.projectileType === 'CHIBAKU_SHOCKWAVE') {
                    p.duration! -= timeScale;
                    p.radius *= 1.15; // Expand fast
                    if (p.duration <= 0) { projectilesRef.current.splice(i, 1); }
                    continue;
                }
                // [NEW] CLASS SPECIFIC PARRY PROJECTILES
                else if (p.projectileType === 'INK_SLASH') {
                    p.duration! -= timeScale;
                    // Move with velocity (already set)
                    p.pos.x += p.velocity.x * timeScale;
                    p.pos.y += p.velocity.y * timeScale;
                    // Damage Hitbox
                    const nearby = spatialHashRef.current.query(p.pos, p.radius);
                    for (const e of nearby) {
                        if (e.deathTimer || (e.hitFlash && e.hitFlash > 0)) continue;
                        if (Math.hypot(e.pos.x - p.pos.x, e.pos.y - p.pos.y) < p.radius) {
                            e.hp -= p.damage!;
                            e.hitFlash = 10;
                            addFloatingText("斩!", e.pos.x, e.pos.y - 40, '#1e293b', 1.5);
                            // Crit effect
                            if (Math.random() < 0.5) {
                                spawnParticle(e.pos, '#000', 5, 2);
                            }
                        }
                    }
                    if (p.duration! <= 0) { projectilesRef.current.splice(i, 1); }
                    continue;
                }
                else if (p.projectileType === 'TAIJI_FIELD') {
                    p.duration! -= timeScale;

                    // [NEW] Follow Player (Softly)
                    if ((p as any).ownerId === playerRef.current.id) {
                        p.pos.x = playerRef.current.pos.x;
                        p.pos.y = playerRef.current.pos.y;
                    }

                    // Stationary but rotates (visual) and PUSHES
                    const nearby = spatialHashRef.current.query(p.pos, p.radius);
                    for (const e of nearby) {
                        const dist = Math.hypot(e.pos.x - p.pos.x, e.pos.y - p.pos.y);
                        if (dist < p.radius) {
                            // Gentle push
                            const angle = Math.atan2(e.pos.y - p.pos.y, e.pos.x - p.pos.x);
                            e.velocity.x += Math.cos(angle) * 2; // Continuous push
                            e.velocity.y += Math.sin(angle) * 2;
                            // DoT
                            if (Math.floor(timeRef.current) % 10 === 0) e.hp -= p.damage! * 0.1;
                        }
                    }
                    if (p.duration! <= 0) { projectilesRef.current.splice(i, 1); }
                    continue;
                }
                else if (p.projectileType === 'GRENADE') {
                    p.duration! -= timeScale;
                    // Friction
                    p.velocity.x *= 0.9;
                    p.velocity.y *= 0.9;
                    p.pos.x += p.velocity.x * timeScale;
                    p.pos.y += p.velocity.y * timeScale;

                    if (p.duration! <= 0) {
                        // Explode!
                        projectilesRef.current.push({
                            id: nextId(), type: 'projectile', projectileType: 'EXPLOSIVE',
                            pos: { ...p.pos }, velocity: { x: 0, y: 0 }, radius: 100, color: '#f97316',
                            hp: 1, maxHp: 1, damage: p.damage!, duration: 15
                        });
                        projectilesRef.current.splice(i, 1);
                    }
                    continue;
                }
                else if (p.projectileType === 'PARRY_SHOCKWAVE') {
                    // [NEW] Active Parry counter-shockwave
                    p.duration! -= timeScale;
                    p.radius *= 1.15; // Expand outward
                    const nearby = spatialHashRef.current.query(p.pos, p.radius);
                    for (const e of nearby) {
                        if (e.deathTimer || (e.hitFlash && e.hitFlash > 5)) continue;
                        const dist = Math.hypot(e.pos.x - p.pos.x, e.pos.y - p.pos.y);
                        if (dist < p.radius) {
                            e.hp -= p.damage! * 0.3;
                            e.hitFlash = 10;
                            // Knockback
                            const angle = Math.atan2(e.pos.y - p.pos.y, e.pos.x - p.pos.x);
                            e.velocity.x += Math.cos(angle) * 10;
                            e.velocity.y += Math.sin(angle) * 10;
                        }
                    }
                    if (p.duration! <= 0) { projectilesRef.current.splice(i, 1); }
                    continue;
                }
                else if (p.projectileType === 'EXPLOSIVE') {
                    p.duration! -= timeScale; const friction = Math.pow(0.9, timeScale); p.velocity.x *= friction; p.velocity.y *= friction;
                    if (p.duration > 20) continue;
                    const nearby = spatialHashRef.current.query(p.pos, p.radius + 10);
                    let impact = false;
                    if (Math.hypot(p.velocity.x, p.velocity.y) < 0.1) { for (let e of nearby) { if (e.deathTimer) continue; if (Math.hypot(e.pos.x - p.pos.x, e.pos.y - p.pos.y) < e.radius + p.radius) { impact = true; break; } } } else { for (let e of nearby) { if (e.deathTimer) continue; if (Math.hypot(e.pos.x - p.pos.x, e.pos.y - p.pos.y) < e.radius + p.radius) { impact = true; break; } } }
                    if (p.duration <= 0 || impact) {
                        spawnParticle(p.pos, '#f97316', 30, 10); spawnParticle(p.pos, '#fff', 15, 5);
                        triggerShake(15, 10); audioManager.playExplosion();
                        const blastRadius = 120; const victims = spatialHashRef.current.query(p.pos, blastRadius);
                        victims.forEach(e => { if (Math.hypot(e.pos.x - p.pos.x, e.pos.y - p.pos.y) < blastRadius) { e.hp -= p.damage!; e.hitFlash = 10; addFloatingText(p.damage!.toFixed(0), e.pos.x, e.pos.y, '#f97316', 1.5); } }); projectilesRef.current.splice(i, 1); continue;
                    }
                }
                else {
                    if (p.duration) { p.duration -= timeScale; if (p.duration <= 0) { projectilesRef.current.splice(i, 1); continue; } }
                    if (p.damage && p.damage > 0) {
                        let hitEnemy = false;
                        const possibleTargets = spatialHashRef.current.query(p.pos, p.radius + 40);
                        for (const e of possibleTargets) {
                            if (e.deathTimer && e.deathTimer > 0) continue;
                            if (p.piercing && e.hitFlash && e.hitFlash > 0) continue;

                            // [NEW] Passive: Mist Stalker Evasion (Shadow Veil: 30% Miss)
                            if (e.enemyType === 'MIST_STALKER' && Math.random() < 0.3) {
                                addFloatingText("MISS", e.pos.x, e.pos.y - 40, '#a8a29e', 1.0);
                                continue;
                            }

                            if (Math.abs(p.pos.x - e.pos.x) < e.radius + p.radius && Math.abs(p.pos.y - e.pos.y) < e.radius + p.radius) {

                                if (player.modifiers?.explosiveShots && Math.random() < 0.2) {
                                    projectilesRef.current.push({ id: nextId(), type: 'projectile', projectileType: 'EXPLOSIVE', pos: { ...e.pos }, velocity: { x: 0, y: 0 }, radius: 80, color: '#ef4444', hp: 1, maxHp: 1, damage: p.damage * 1.5, duration: 10 });
                                    NewAudioManager.playCoinPing(); addFloatingText("BOOM!", e.pos.x, e.pos.y - 60, '#ef4444', 2.0); hitEnemy = true; break;
                                }
                                e.hp -= p.damage; e.hitFlash = 8;
                                const pSpeed = Math.hypot(p.velocity.x, p.velocity.y);
                                let kbStrength = 8 * (player.modifiers?.knockbackMult || 1.0);
                                if (e.enemyType === 'TANK' || e.enemyType?.startsWith('BOSS') || (e.bossType && e.bossType !== BossType.NONE)) kbStrength *= 0.2;
                                if (e.isElite) kbStrength *= 0.5;
                                // [NEW] Passive: Thunder Drummer Iron Belly (KB Immunity)
                                if (e.enemyType === 'THUNDER_DRUMMER') kbStrength = 0;

                                if (pSpeed > 0) { e.velocity.x = (p.velocity.x / pSpeed) * kbStrength; e.velocity.y = (p.velocity.y / pSpeed) * kbStrength; }
                                if (p.isFunnelShot) { if (player.modifiers?.funnelElectricChance && Math.random() < player.modifiers.funnelElectricChance) e.stunTimer = 60; if (player.modifiers?.funnelBurnChance && Math.random() < player.modifiers.funnelBurnChance) e.burnTimer = 180; }
                                if (p.isInferno) e.burnTimer = 120;
                                spawnParticle(e.pos, '#ffffff', 5, 4, 2); spawnParticle(e.pos, e.color || '#991b1b', 6, 3, 3);
                                addFloatingText(Math.floor(p.damage).toString(), e.pos.x, e.pos.y - 30, '#fff');
                                if (p.projectileType === 'FUNNEL_SHOT') audioManager.playElectricImpact(); else audioManager.playImpact();
                                hitEnemy = true;

                                handleWindEndures(player, e, statsRef.current, addFloatingText, particlesRef.current, audioManager);
                                if (p.ricochetsLeft && p.ricochetsLeft > 0) { p.ricochetsLeft--; let closest = null; let minD = 400; for (const other of enemiesRef.current) { if (other === e || other.deathTimer) continue; const d = Math.hypot(other.pos.x - e.pos.x, other.pos.y - e.pos.y); if (d < minD) { minD = d; closest = other; } } if (closest) { const angle = Math.atan2(closest.pos.y - e.pos.y, closest.pos.x - e.pos.x); p.velocity.x = Math.cos(angle) * 15; p.velocity.y = Math.sin(angle) * 15; p.pos.x = e.pos.x; p.pos.y = e.pos.y; p.duration = 40; hitEnemy = false; } }
                                if (p.piercing) { hitEnemy = false; }
                                if (hitEnemy && p.projectileType !== 'DRAGON' && p.projectileType !== 'TORNADO' && p.projectileType !== 'VOID_SLASH') { projectilesRef.current.splice(i, 1); break; }
                            }
                        }
                    }
                }
            }

            // RE MOVED DEBUG XP SPAWN HERE

            LootSystem.updateItems(itemsRef.current, player, timeScale, statsRef.current, addFloatingText, audioManager, now);

            EnemySystem.updateEnemies(
                enemiesRef.current, player, enemyTimeScale, statsRef.current, projectilesRef.current, audioManager, addFloatingText,
                (pos) => LootSystem.spawnItem(itemsRef.current, pos),
                spawnDeathParticles,
                triggerShake,
                onGameOver,
                handleBossDefeated,
                mapRef.current,
                decorationsRef.current,
                propsRef.current, // [NEW] Pass Props
                spawnParticle // [NEW] Passed for skills
            ); // End EnemySystem update

            // Update Bosses (New System)
            BossSystem.updateBosses(
                enemiesRef.current, player, projectilesRef.current, particlesRef.current,
                statsRef.current, audioManager, addFloatingText, triggerShake, timeScale
            );

            // [FIX] Update Swordsman Logic (Skills, Passives)
            if (characterClass === CharacterClass.SAMURAI) {
                // [FIX] Set isSkill2Charging flag for handleSkill2
                player.isSkill2Charging = keysRef.current.has('Digit2');

                const isDragonLoop = statsRef.current.currentMapType === MapType.DRAGON_PLATFORM;
                const zoomLoop = isDragonLoop ? CAMERA_ZOOM : CAMERA_ZOOM;

                updateSwordsman({
                    player,
                    enemies: enemiesRef.current,
                    projectiles: projectilesRef.current,
                    particles: particlesRef.current,
                    stats: statsRef.current,
                    audioManager,
                    addFloatingText,
                    triggerShake,
                    mouse: mouseRef.current,
                    camera: cameraRef.current,
                    zoom: zoomLoop,
                    lastShotTime: lastShotTimeRef.current,
                    noCooldown: noCooldownRef.current, // [FIX] Support Sandbox No CD
                } as any, timeScale * 16.67);
            }

            if (characterClass === CharacterClass.SAMURAI && player.isIaidoCharged) {
                // PERFORMANCE: Use cached activeSwords
                if (activeSwordsCache.length > 0) {
                    const s2Skill = CLASS_STATS[CharacterClass.SAMURAI].skills[1];
                    if (s2Skill) {
                        if (!noCooldownRef.current) { // [FIX] Start CD only if not in Sandbox No CD
                            if (!player.cooldowns) player.cooldowns = {};
                            player.cooldowns[s2Skill.id] = now + s2Skill.cooldown;
                        }
                    }
                }
            }

            // [MODIFIED] Altar Leveling System: Re-enabled for Training/Gameplay
            // [MODIFIED] Altar Leveling System:
            // ROGUE/ENDLESS: Must use Altar (User Request)
            // TRAINING/TIMED: Auto-level for convenience/pacing
            if (gameMode === GameMode.TRAINING || gameMode === GameMode.TIMED) {
                if (statsRef.current.xp >= statsRef.current.xpToNextLevel) {
                    triggerLevelUp();
                }
            } else if (statsRef.current.xp >= statsRef.current.xpToNextLevel) {
                // [OPTIONAL] Visual cue for full XP?
                if (Math.floor(timeRef.current) % 120 === 0) {

                }
            }


            // Camera follows player with zoom consideration
            // [MODIFIED] Dynamic Zoom for Dragon Platform (Closer View)
            const isDragonStage = statsRef.current.currentMapType === MapType.DRAGON_PLATFORM;

            // ========================================
            // [MODIFIED] ENEMY SPAWNING (Wave System or Endless)
            // ========================================
            if (!statsRef.current.isPaused && !statsRef.current.isGameOver) {
                // [NEW] Block normal spawns during Camp Event AND on Dragon Platform
                if (!CampManager.isEventActive && !isDragonStage) {
                    if (gameMode === GameMode.TIMED) {
                        // ... Timed Mode Logic ...
                    } else {
                        // Standard Endless/Rogue Spawning
                        statsRef.current.lastSpawnTime = EnemySystem.spawnEnemy(
                            enemiesRef.current, playerRef.current, statsRef.current, statsRef.current.lastSpawnTime, now, mapRef.current
                        );
                    }
                }
            }

            // ========================================
            // [NEW] CAMP MANAGER UPDATE
            // ========================================
            if (statsRef.current.currentMapType === MapType.GRASSLAND) {
                CampManager.update(timeScale / 60, playerRef.current, propsRef.current, enemiesRef.current, statsRef.current, audioManager, addFloatingText);
            }
            // ========================================
            // [NEW] MINING SYSTEM (Hold F to Break Mountains/Trees)
            // ========================================
            if (keysRef.current.has('KeyF') && !isDragonStage) {
                const miningRange = 60;
                let targetMount: { x: number, y: number } | null = null;
                let targetTreeIndex = -1;
                let minDist = miningRange;

                // 1. Scan for Mountains
                const pTx = Math.floor(player.pos.x / TILE_SIZE);
                const pTy = Math.floor(player.pos.y / TILE_SIZE);
                for (let dy = -1; dy <= 1; dy++) {
                    for (let dx = -1; dx <= 1; dx++) {
                        if (dx === 0 && dy === 0) continue;
                        const tx = pTx + dx;
                        const ty = pTy + dy;
                        if (tx >= 0 && tx < MAP_WIDTH && ty >= 0 && ty < MAP_HEIGHT) {
                            if (mapRef.current[ty][tx] === TileType.MOUNTAIN) {
                                const worldX = tx * TILE_SIZE + TILE_SIZE / 2;
                                const worldY = ty * TILE_SIZE + TILE_SIZE / 2;
                                const d = Math.hypot(worldX - player.pos.x, worldY - player.pos.y);
                                if (d < minDist) {
                                    minDist = d;
                                    targetMount = { x: tx, y: ty };
                                    targetTreeIndex = -1; // Prioritize mountain if closer?
                                }
                            }
                        }
                    }
                }

                // 2. Scan for Trees (if no mountain found or check closest)
                // Performance optimization: only check if no mountain locked or very close
                if (!targetMount) {
                    for (let i = 0; i < decorationsRef.current.length; i++) {
                        const d = decorationsRef.current[i];
                        if (d.type === 'tree') {
                            const dist = Math.hypot(d.pos.x - player.pos.x, d.pos.y - player.pos.y);
                            if (dist < minDist) {
                                minDist = dist;
                                targetTreeIndex = i;
                                targetMount = null;
                            }
                        }
                    }
                }

                if (targetMount || targetTreeIndex !== -1) {
                    miningTimerRef.current += timeScale;
                    const hitPos = targetMount
                        ? { x: targetMount.x * TILE_SIZE + TILE_SIZE / 2, y: targetMount.y * TILE_SIZE + TILE_SIZE / 2 }
                        : decorationsRef.current[targetTreeIndex].pos;

                    // Shake & Sound
                    if (Math.random() > 0.8) triggerShake(1, 2);
                    if (Math.floor(miningTimerRef.current) % 15 === 0) {
                        spawnParticle(hitPos, '#78350f', 4, 3);
                        audioManager.playImpact();
                    }

                    // Completion
                    if (miningTimerRef.current > 45) { // 0.75s to break
                        audioManager.playExplosion();
                        triggerShake(5, 10);
                        miningTimerRef.current = 0;

                        // BIG EXPLOSION
                        spawnParticle(hitPos, '#78350f', 50, 8, 4); // Dirt chunks
                        spawnParticle(hitPos, '#a8a29e', 30, 5, 2); // Dust smoke

                        if (targetMount) {
                            mapRef.current[targetMount.y][targetMount.x] = TileType.GRASS; // Convert to grass (User Request)
                            addFloatingText("开山!", hitPos.x, hitPos.y - 40, '#fca5a5', 2.0);
                        } else if (targetTreeIndex !== -1) {
                            decorationsRef.current.splice(targetTreeIndex, 1);
                            addFloatingText("断木!", hitPos.x, hitPos.y - 40, '#86efac', 2.0);
                        }
                    }
                } else {
                    miningTimerRef.current = 0;
                }
            } else {
                miningTimerRef.current = 0;
            }

            // ========================================
            // [ROGUE] ASCENSION CHECK (Spawn Platform)
            // ========================================
            // ========================================
            // [ROGUE] ASCENSION TRIGGER (Center of Plaza)
            // ========================================
            if (statsRef.current.currentMapType === MapType.GRASSLAND && !player.onBoat) {
                // Check if at Center (Ascension Point)
                const cx = (MAP_WIDTH / 2) * TILE_SIZE + TILE_SIZE / 2;
                const cy = (MAP_HEIGHT / 2) * TILE_SIZE + TILE_SIZE / 2;
                const dist = Math.hypot(player.pos.x - cx, player.pos.y - cy);

                if (dist < 60) { // Near center
                    // Show interaction prompt?
                    // Or auto-win if Score Ready?
                    // Verify Score again just in case (Win Condition)
                    const progress = scoreManager.getProgress();
                    if (progress.isReady) {
                        // Trigger Ascension!
                        // Visual feedback
                        if (Math.floor(timeRef.current) % 60 === 0) {
                            addFloatingText("按 F 飞升!", player.pos.x, player.pos.y - 80, '#fbbf24', 1.5);
                        }
                    }
                }
            }

            // ========================================
            // [NEW] CAMP INTERACTION (Approach & Interact)
            // ========================================
            // Find nearby unlocked campfire
            if (statsRef.current.currentMapType === MapType.GRASSLAND || statsRef.current.currentMapType === MapType.ICE_WORLD) { // Support Rogue Maps
                // Simple proximity check optimization
                if (Math.floor(timeRef.current) % 10 === 0) {
                    const campfire = propsRef.current.find(p => isCampfire(p) && !p.locked && p.campState !== 'USED' && Math.hypot(p.pos.x - player.pos.x, p.pos.y - player.pos.y) < 80);
                    if (campfire) {
                        // Auto-trigger UI interaction if close
                        if (interactingCamp !== campfire) {
                            setInteractingCamp(campfire);
                        }
                    } else {
                        // Close if far
                        if (interactingCamp && Math.hypot(interactingCamp.pos.x - player.pos.x, interactingCamp.pos.y - player.pos.y) > 100) {
                            setInteractingCamp(null);
                        }
                    }
                }
                // Handle Buffs Update
                CampManager.updateBuffs(player, rawDelta / 1000, enemiesRef.current, addFloatingText, audioManager);
            }

            // ========================================
            // [NEW] DRAGON PLATFORM ASCENSION (Hold F)
            // ========================================
            const currentIsDragon = statsRef.current.currentMapType === MapType.DRAGON_PLATFORM;
            if (currentIsDragon) {
                const CENTER_X_WORLD = 2016; // Same as in dragonRenderSystem.ts
                const CENTER_Y_WORLD = 2016;
                const ASCENSION_RADIUS = 80; // How close to center
                // [V3] Taiji Platform Ascension (Duration extended to 5s as per request)
                // 300 frames @ 60fps = 5.0 seconds
                const ASCENSION_CHARGE_DURATION = 300; // ~3 seconds at 60fps

                const distToCenter = Math.hypot(player.pos.x - CENTER_X_WORLD, player.pos.y - CENTER_Y_WORLD);
                const isNearCenter = distToCenter < ASCENSION_RADIUS;
                const isHoldingF = keysRef.current.has('KeyF');

                if (isNearCenter && isHoldingF) {
                    // Start grind sound when charging begins
                    if (ascensionTimerRef.current === 0) {
                        NewAudioManager.startAscensionGrind();
                    }

                    ascensionTimerRef.current += timeScale;

                    // Update grind sound with current progress
                    const grindProgress = Math.min(1.0, ascensionTimerRef.current / ASCENSION_CHARGE_DURATION);
                    NewAudioManager.updateAscensionGrind(grindProgress);

                    // Visual Feedback: Charging Particles - REMOVED (User Request)
                    // (Clean visual, no leaf particles)

                    // Progress Feedback: Removed periodic floating text, now shown in HUD

                    // Trigger Ascension Departure!
                    if (ascensionTimerRef.current >= ASCENSION_CHARGE_DURATION) {
                        if (!departureRef.current.active) {
                            departureRef.current.active = true;
                            departureRef.current.phase = 'LAUNCH';
                            departureRef.current.timer = 0;
                            // Stop grind and play teleport sound
                            NewAudioManager.stopAscensionGrind(true);
                            audioManager.playChargeReady();
                            addFloatingText("飞升证道!", player.pos.x, player.pos.y - 120, '#fbbf24', 2.0);
                        }
                    }
                } else {
                    // Reset if not holding or not in center
                    if (ascensionTimerRef.current > 0) {
                        ascensionTimerRef.current = Math.max(0, ascensionTimerRef.current - timeScale * 2); // Decay faster
                        // Stop grind sound with 0.1s delay fade out
                        NewAudioManager.stopAscensionGrind(false);
                    }
                }
            }


            // [NEW] Dragon Platform Collision (Boundary + Pillars)
            if (currentIsDragon && !departureRef.current.active) {
                const CENTER_X_WORLD = 2016;
                const CENTER_Y_WORLD = 2016;
                const distToCenter = Math.hypot(player.pos.x - CENTER_X_WORLD, player.pos.y - CENTER_Y_WORLD);
                const LIMIT_R = 520; // 0.5 scale * ~1050 width approx
                const PILLAR_DIST = 380;
                const PILLAR_R = 30;

                // 1. Boundary Constraint (Simple Circle for now, smooth enough for octagon feel)
                // [FIX] Disable boundary clamp during ascension to allow vertical movement!
                if (!departureRef.current.active && distToCenter > LIMIT_R) {
                    const angle = Math.atan2(player.pos.y - CENTER_Y_WORLD, player.pos.x - CENTER_X_WORLD);
                    player.pos.x = CENTER_X_WORLD + Math.cos(angle) * LIMIT_R;
                    player.pos.y = CENTER_Y_WORLD + Math.sin(angle) * LIMIT_R;
                }

                // 2. Pillar Collision (8 Directions)
                for (let i = 0; i < 8; i++) {
                    const angle = i * Math.PI / 4;
                    const px = CENTER_X_WORLD + Math.cos(angle) * PILLAR_DIST;
                    const py = CENTER_Y_WORLD + Math.sin(angle) * PILLAR_DIST;
                    const dx = player.pos.x - px;
                    const dy = player.pos.y - py;
                    const d = Math.hypot(dx, dy);
                    if (d < PILLAR_R + 15) { // 15 = player radius approx
                        const push = (PILLAR_R + 15 - d) + 1;
                        const pushAngle = Math.atan2(dy, dx);
                        player.pos.x += Math.cos(pushAngle) * push;
                        player.pos.y += Math.sin(pushAngle) * push;
                    }
                }
            }

            // Camera Zoom: Same as Grassland (User requested consistent proportions)
            const dynamicZoom = currentIsDragon ? CAMERA_ZOOM : CAMERA_ZOOM;

            const zoomViewW = INTERNAL_WIDTH / dynamicZoom;
            const zoomViewH = INTERNAL_HEIGHT / dynamicZoom;
            const targetCamX = player.pos.x - zoomViewW / 2;
            const targetCamY = player.pos.y - zoomViewH / 2;
            // Camera Logic
            if (!departureRef.current.active && !landingRef.current.active) {
                // Smooth follow for all modes
                cameraRef.current.x += (targetCamX - cameraRef.current.x) * 0.1 * timeScale;
                cameraRef.current.y += (targetCamY - cameraRef.current.y) * 0.1 * timeScale;
            } else {
                // LOCK CAMERA during Ascension & Landing (Cinematic)
                // We lock both X and Y to keep the reception altar in focus
                if (departureRef.current.active) {
                    try {
                        updateDeparture({
                            player,
                            landingState: landingRef.current,
                            departureState: departureRef.current,
                            props: propsRef.current,
                            particles: particlesRef.current,
                            triggerShake,
                            audioManager,
                            setTransition,
                            performMapTransition: () => { }, // unused fallback
                            scoreManager: null, // [FIX] Prevent ReferenceError crash
                            stats: statsRef.current,
                            onAscensionComplete: () => {
                                // [FIX] Ascension sequence complete -> Reset map to endless grassland!
                                statsRef.current.currentMapType = MapType.GRASSLAND;
                                generateMap(MapType.GRASSLAND);

                                // Clean up visuals for fresh start
                                enemiesRef.current = [];
                                projectilesRef.current = [];
                                particlesRef.current = [];
                                itemsRef.current = [];
                                textsRef.current = [];

                                // Locate the newly spawned altar to ensure we drop precisely on it
                                const altar = propsRef.current.find(p => p.subtype === DecorationType.RECEPTION_ALTAR);
                                const destX = altar ? altar.pos.x : (MAP_WIDTH * TILE_SIZE / 2);
                                const destY = altar ? altar.pos.y : (MAP_HEIGHT * TILE_SIZE / 2);

                                player.pos.x = destX;
                                player.pos.y = destY;

                                // [CRITICAL] Snap Camera to destination Altar immediately!
                                cameraRef.current.x = destX - zoomViewW / 2;
                                cameraRef.current.y = destY - zoomViewH / 2;

                                // Re-activate Cinematic Landing Sequence
                                landingRef.current.active = true;
                                landingRef.current.timer = 0;
                                landingRef.current.duration = 40; // ~0.7s descent (snappier)
                                landingRef.current.startY = destY - 1200;
                                landingRef.current.targetY = destY;
                                landingRef.current.dustSpawned = false;
                                landingRef.current.windParticles = Array.from({ length: 20 }, () => ({
                                    x: (Math.random() - 0.5) * 100,
                                    y: Math.random() * 600,
                                    speed: Math.random() * 10 + 10,
                                    len: Math.random() * 60 + 20
                                }));

                                departureRef.current.active = false;

                                // [FIX] Immediate transition: Mask the teleport, then clear quickly.
                                setTransition({ active: true, opacity: 1, text: '', variant: 'CELESTIAL' });
                                setTimeout(() => {
                                    setTransition(prev => ({ ...prev, opacity: 0 }));
                                    setTimeout(() => {
                                        setTransition(prev => ({ ...prev, active: false, variant: 'DEFAULT' }));
                                    }, 300); // Shorter fade
                                }, 50); // Instant mask
                            }
                        }, timeScale);
                    } catch (e: any) {
                        console.error("ASCENSION ERRORED:", e);
                        addFloatingText("飞升错误: " + e.message, player.pos.x, player.pos.y, '#ef4444', 10.0);
                        departureRef.current.active = false;
                    }
                } else if (landingRef.current.active) {
                    updateLanding({
                        player,
                        landingState: landingRef.current,
                        departureState: departureRef.current,
                        props: propsRef.current,
                        particles: particlesRef.current,
                        triggerShake,
                        audioManager,
                        setTransition,
                        performMapTransition: () => { },
                        scoreManager: null,
                        stats: statsRef.current
                    }, timeScale);
                }
            }
            if (gameMode !== GameMode.TRAINING) {
                cameraRef.current.x = Math.max(0, Math.min(cameraRef.current.x, MAP_WIDTH * TILE_SIZE - zoomViewW));
                cameraRef.current.y = Math.max(0, Math.min(cameraRef.current.y, MAP_HEIGHT * TILE_SIZE - zoomViewH));
            }

            // [RenderPipeline] World Rendering delegation
            // ... Logic moved to RenderPipeline.renderFrame ...

            for (let i = particlesRef.current.length - 1; i >= 0; i--) {
                const p = particlesRef.current[i];
                if (p.type === 'player') { if (p.duration) p.duration -= timeScale; if (p.alpha) p.alpha -= 0.05 * timeScale; }
                else if (p.particleType === 'LEAF') {
                    if (p.leafType === 'ORBIT') {
                        // [V5] 太极阵: 两圈叶子以相反方向旋转
                        const centerX = player.pos.x;
                        const centerY = player.pos.y;

                        // Update angle (supports negative speed for reverse rotation)
                        p.orbitAngle = (p.orbitAngle || 0) + (p.orbitSpeed || 0.05) * timeScale;

                        // Determine if inner (Yin) or outer (Yang) ring based on radius
                        const isInnerRing = (p.orbitRadius || 60) < 63;

                        // 3D elliptical orbit: inner ring more tilted for depth
                        const ySquash = isInnerRing ? 0.4 : 0.6; // Inner ring more tilted
                        const verticalOffset = isInnerRing ? -5 : 5; // Slight vertical separation

                        p.pos.x = centerX + Math.cos(p.orbitAngle!) * (p.orbitRadius || 60);
                        p.pos.y = centerY + Math.sin(p.orbitAngle!) * (p.orbitRadius || 60) * ySquash + verticalOffset;

                        // Gentle rotation for the leaf itself
                        p.rotation = (p.rotation || 0) + 0.02 * timeScale;
                    }
                    else if (p.leafType === 'CHARGE_ORBIT') {
                        // [V5 Enhanced] Dynamic Iaido Charging Leaves
                        const minR = 50; // Final orbit radius (closer to player)
                        const chargeProgress = Math.min(1.0, (player.stationaryTimer || 0) / IAIDO_CHARGE_FRAMES);

                        // Spiral inward with easing
                        if (p.orbitRadius! > minR) {
                            const shrinkSpeed = 1.5 + chargeProgress * 2.5; // Faster as charge builds
                            p.orbitRadius! -= shrinkSpeed * timeScale;
                        }

                        // Orbit speed: starts slow, accelerates with charge (reduced by 0.3)
                        const baseSpd = 0.08 * 0.7;
                        const maxSpd = 0.25 * 0.7;
                        const currentSpd = baseSpd + (maxSpd - baseSpd) * chargeProgress * chargeProgress; // Quadratic easing

                        // Update orbit angle
                        p.orbitAngle = (p.orbitAngle || 0) + currentSpd * timeScale;

                        // 3D effect: vertical bobbing based on orbit position
                        const verticalBob = Math.sin(p.orbitAngle! * 2 + (parseFloat(p.id.slice(-4)) || 0)) * 8 * (1 - chargeProgress * 0.5);

                        // Update position with bob
                        p.pos.x = player.pos.x + Math.cos(p.orbitAngle!) * p.orbitRadius!;
                        p.pos.y = player.pos.y + Math.sin(p.orbitAngle!) * p.orbitRadius! * 0.6 + verticalBob; // Elliptical for 3D

                        // Self-rotation (tumbling leaf effect)
                        p.rotation = (p.rotation || 0) + (0.1 + chargeProgress * 0.15) * timeScale;

                        // Scale pulsing near completion
                        if (chargeProgress > 0.8) {
                            p.scale = 1.0 + Math.sin(timeRef.current * 0.3) * 0.2;
                        }

                        // Duration countdown
                        if (p.duration) p.duration -= timeScale;
                        if (p.duration! <= 0) particlesRef.current.splice(i, 1);
                    }
                }
                else if (p.particleType === 'DEBRIS') {
                    p.rotation = (p.rotation || 0) + (p.rotationSpeed || 0.1) * timeScale;
                    p.velocity.x *= 0.92;
                    p.velocity.y *= 0.92;
                    p.pos.x += p.velocity.x * timeScale;
                    p.pos.y += p.velocity.y * timeScale;
                }
                else {
                    // [FIX] Safety check for particles without velocity
                    if (p.velocity) {
                        p.pos.x += p.velocity.x * timeScale;
                        p.pos.y += p.velocity.y * timeScale;
                    }
                }

                if (p.duration) p.duration -= timeScale;
                if (p.duration <= 0) particlesRef.current.splice(i, 1);
            }

            // [PERF] Filter visible particles ONCE outside the loop
            // [RenderPipeline] Batch Render & Highlights delegation

            // Update Floating Texts (Logic retained in GameCanvas, Render moved)
            textsRef.current.forEach(t => {
                t.life -= timeScale;
                t.x += t.velocity.x * timeScale;
                t.y += t.velocity.y * timeScale;
            });
            textsRef.current = textsRef.current.filter(t => t.life > 0);

            // --- UNIFIED RENDER PIPELINE ---
            const renderState: RenderState = {
                time: timeRef.current,
                camera: cameraRef.current,
                stats: statsRef.current,

                // Entities
                player,
                enemies: enemiesRef.current,
                projectiles: projectilesRef.current,
                particles: particlesRef.current,
                items: itemsRef.current,
                shrines: shrinesRef.current,
                props: propsRef.current,
                boats: boatsRef.current,
                portal: portalRef.current,

                // Map Data
                map: mapRef.current,
                mapSeeds: mapSeedsRef.current,
                groundDecorations: groundDecorationsRef.current,
                decorations: decorationsRef.current,
                waterRegions: waterRegionsRef.current,
                ripples: ripplesRef.current,
                puddles: puddlesRef.current,

                // Environment
                weatherParticles: weatherParticlesRef.current,
                floatingTexts: textsRef.current,

                // Context
                gameMode,
                characterClass,
                currentPalette,
                assets,
                inkDomain,
                isDragonStage,

                // Dynamic
                ascensionTimer: ascensionTimerRef.current,
                departureState: departureRef.current,
                landingState: landingRef.current,
                bossState: bossManagerStateRef.current,
                shatterProgress: shatterProgressRef.current,
                flashIntensity: flashRef.current,
                shakeX,
                shakeY
            };
            RenderPipeline.renderFrame(ctx, renderState);

            // [V2.0] 消费本帧产生的所有引擎事件 (音效/浮动文字/屏幕震动/控制台事件)
            consumeEvents(
                coreEventQueueRef.current,
                audioManager,
                NewAudioManager,
                addFloatingText,
                triggerShake,
                ripplesRef.current,
                {
                    onSpawnEnemy: (type, isElite, count) => {
                        const spawnPos = {
                            x: cameraRef.current.x + INTERNAL_WIDTH / 2 + (Math.random() - 0.5) * 100,
                            y: cameraRef.current.y + INTERNAL_HEIGHT / 2 - 100 + (Math.random() - 0.5) * 100
                        };
                        for (let i = 0; i < count; i++) {
                            const enemy = EnemyRegistry.createEnemy(type, spawnPos, statsRef.current);
                            if (isElite) {
                                enemy.isElite = true;
                            }
                            enemiesRef.current.push(enemy);
                            spatialHashRef.current.insert(enemy);
                        }
                        addFloatingText(`召唤: ${type} x${count}`, spawnPos.x, spawnPos.y - 40, '#818cf8', 1.5);
                    },
                    onTriggerBoss: (bossType) => {
                        const spawnPos = {
                            x: playerRef.current.pos.x + 200,
                            y: playerRef.current.pos.y - 200
                        };
                        BossSystem.spawnBoss(
                            bossType as any,
                            spawnPos,
                            enemiesRef.current,
                            statsRef.current,
                            triggerShake,
                            addFloatingText,
                            audioManager
                        );
                    },
                    onUnlockSkill: (skillId, level) => {
                        const p = playerRef.current;
                        if (!p.upgradeCounts) p.upgradeCounts = {};
                        p.upgradeCounts[skillId] = (p.upgradeCounts[skillId] || 0) + 1;
                        addFloatingText(`技能升级: ${skillId} (Lv.${p.upgradeCounts[skillId]})`, p.pos.x, p.pos.y - 80, '#facc15', 2.0);
                    },
                    onGiveItem: (itemType, count) => {
                        if (itemType === 'GOLD' || itemType === 'gold') {
                            statsRef.current.gold = (statsRef.current.gold || 0) + count;
                            addFloatingText(`获得金币: +${count}`, playerRef.current.pos.x, playerRef.current.pos.y - 60, '#facc15', 2.0);
                        }
                    },
                    onKillAll: () => {
                        enemiesRef.current.forEach(enemy => {
                            if (!enemy.deathTimer) {
                                enemy.hp = 0; // EnemySystem.updateEnemies handles the rest
                            }
                        });
                        addFloatingText("全图秒杀!", playerRef.current.pos.x, playerRef.current.pos.y - 120, '#ef4444', 3.0);
                        triggerShake(30, 20);
                        spatialHashRef.current.clear();
                    }
                }
            );



            // [PERF] Strict Time-based throttle (100ms / 10Hz) to prevent React render spikes
            const currentTime = Date.now();
            if (currentTime - lastReactUpdateTimeRef.current >= 100) {
                lastReactUpdateTimeRef.current = currentTime;
                const cds: Record<number, number> = {};
                const skills = CLASS_STATS[characterClass].skills;
                skills.forEach((s, i) => {
                    const ready = player.cooldowns?.[s.id] || 0;
                    const rem = Math.max(0, ready - now);
                    if (rem > 0) cds[i] = rem;
                });
                statsRef.current.activeCooldowns = cds;
                onStatsUpdate({ ...statsRef.current });
                setPlayerAmmo(player.ammo || 0); setIsReloading(!!player.reloading);

                // [NEW] Sync Swordsman UI State
                if (characterClass === CharacterClass.SAMURAI) {
                    setSwordsmanHits(player.swordsmanState?.skill1?.hits || 0);
                }
            }
        };

        animationFrameId = requestAnimationFrame(gameLoop);
        return () => cancelAnimationFrame(animationFrameId);
    }, [characterClass, isPaused, levelUpOptions, evolutionOptions]);

    return (
        <div className="relative w-full h-full flex justify-center items-center bg-slate-900 overflow-hidden"
            style={{
                background: 'radial-gradient(circle at center, #1e1b4b 0%, #020617 100%)'
            }}>
            <canvas
                ref={canvasRef}
                style={{
                    width: '100%',
                    height: '100%',
                    // [USER_REQUEST] Fixed Ratio Removed for Full Screen Stretching
                    // aspectRatio: `${INTERNAL_WIDTH}/${INTERNAL_HEIGHT}`, 
                    objectFit: 'fill', // Force stretch to fill
                    boxShadow: '0 0 20px rgba(0,0,0,0.5)'
                }}
                className={`block bg-slate-900 ${aimingSkillSlot !== null ? 'cursor-crosshair' : ''}`}
                onClick={(e) => {
                    // [NEW] 瞄准模式下左键点击释放技能
                    if (aimingSkillSlot !== null) {
                        e.preventDefault();
                        confirmAimingSkill();
                    }
                }}
                onContextMenu={(e) => {
                    // [NEW] 右键取消瞄准
                    if (aimingSkillSlot !== null) {
                        e.preventDefault();
                        cancelAiming();
                    }
                }}
            />

            {/* --- MAP TRANSITION OVERLAY --- */}
            <TransitionOverlay
                isActive={transition.active}
                opacity={transition.opacity}
                text={transition.text}
                variant={transition.variant}
            />

            {gameMode === GameMode.TRAINING && (
                <DebugPanel
                    infiniteHp={infiniteHp}
                    setInfiniteHp={(val) => {
                        setInfiniteHp(val);
                        gameWorldRef.current.commands.enqueue({ type: 'TOGGLE_CHEAT', cheatId: 'GOD_MODE', enabled: val });
                    }}
                    noCooldown={noCooldown}
                    setNoCooldown={(val) => {
                        setNoCooldown(val);
                        gameWorldRef.current.commands.enqueue({ type: 'TOGGLE_CHEAT', cheatId: 'NO_COOLDOWN', enabled: val });
                    }}
                    onLevelUp={() => {
                        gameWorldRef.current.commands.enqueue({ type: 'UNLOCK_SKILL', skillId: 'LEVEL_UP' });
                    }}
                    onKillAll={() => {
                        gameWorldRef.current.commands.enqueue({ type: 'KILL_ALL_ENEMIES' });
                    }}
                    onHealFull={() => {
                        gameWorldRef.current.commands.enqueue({
                            type: 'MODIFY_PLAYER',
                            overrides: { hp: statsRef.current.playerMaxHp }
                        });
                    }}
                    onSpawnBoss={(type) => {
                        if (disableSpawningRef.current) return;
                        gameWorldRef.current.commands.enqueue({ type: 'TRIGGER_BOSS', bossType: type as any });
                    }}
                    onSpawnDummy={() => {
                        gameWorldRef.current.commands.enqueue({ type: 'SPAWN_ENEMY', enemyType: 'DUMMY', count: 1 });
                    }}
                    fps={Math.round(1000 / 16)} // Mock FPS
                    entityCount={enemiesRef.current.length}
                    characterClass={characterClass}
                    onSwitchClass={(cls) => {
                        gameWorldRef.current.commands.enqueue({ type: 'SET_CLASS', characterClass: cls });
                        if (onClassChange) {
                            onClassChange(cls);
                            addFloatingText("切换角色...", playerRef.current.pos.x, playerRef.current.pos.y - 40, '#ffffff', 1.5);
                        }
                    }}
                    onSpawnBoar={() => {
                        if (disableSpawningRef.current) return;
                        gameWorldRef.current.commands.enqueue({ type: 'SPAWN_ENEMY', enemyType: 'TANK', count: 1 });
                    }}
                    onSpawnEnemy={(type, isElite, affix) => {
                        if (disableSpawningRef.current) return;
                        gameWorldRef.current.commands.enqueue({
                            type: 'SPAWN_ENEMY',
                            enemyType: type,
                            count: 1
                        });
                        // 额外如果有精英/词缀，通过临时的浮动文字展示
                        if (isElite) {
                            addFloatingText(`Elite ${type} requested`, playerRef.current.pos.x, playerRef.current.pos.y - 60, '#f87171', 1.5);
                        }
                    }}
                    disableSpawning={disableSpawning}
                    setDisableSpawning={setDisableSpawning}
                    onResetLevel={handleResetLevel} // [NEW] Reset Level
                />
            )}

            <NarrativeOverlay key={currentNarrative?.id || 'empty'} event={currentNarrative} />

            <PauseSystem
                isPaused={isPaused}
                showSettings={showSettings}
                gameMode={gameMode}
                onTogglePause={onTogglePause}
                onToggleSettings={handleToggleSettings}
                onGameOver={onGameOver}
                settingsProps={{
                    isMuted,
                    onToggleMute,
                    bgmVolume,
                    onSetBgmVolume,
                    sfxVolume,
                    onSetSfxVolume,
                    bgmSource,
                    onSetBgmSource,
                    internalBgmStyle,
                    onSetInternalBgmStyle: setInternalBgmStyle,
                    currentTrackName: localTrackName,
                    onNextTrack: () => NewAudioManager.nextTrack(),
                    onPrevTrack: () => NewAudioManager.prevTrack(),
                    trackList,
                    onPlayTrack: (index: number) => {
                        NewAudioManager.playTrackByIndex(index);
                        setCurrentTrackIndex(index);
                        setLocalTrackName(NewAudioManager.getCurrentTrackName());
                    },
                    onAddTrack: async (file: File) => {
                        await NewAudioManager.addUserTrack(file);
                        const tracks = NewAudioManager.getAllTracks();
                        setTrackList(tracks);
                    },
                    onRemoveTrack: async (trackId: string) => {
                        await NewAudioManager.removeUserTrack(trackId);
                        const tracks = NewAudioManager.getAllTracks();
                        setTrackList(tracks);
                    },
                    shuffleMode,
                    onSetShuffleMode: (enabled: boolean) => {
                        setShuffleMode(enabled);
                        NewAudioManager.setShuffleMode(enabled);
                    },
                    currentTrackIndex,
                    currentLevel: statsRef.current.level,
                    pendingLevelUps,
                    onSetPendingLevelUps: setPendingLevelUps,
                    onDebugSpawnBoss: handleDebugSpawnBoss,
                    infiniteHp,
                    onToggleInfiniteHp: setInfiniteHp,
                    onAddScore: handleDebugAddScore,
                    flyingMode,
                    onToggleFlyingMode: setFlyingMode,
                    gameMode, // [NEW] Pass GameMode for conditional UI
                    onResetLevel: handleResetLevel // [NEW] Reset Handler
                }}
            />

            {levelUpOptions && (<UpgradeModal options={levelUpOptions} onSelect={handleSelectUpgrade} title="系统升级" skipIntro={skipUpgradeIntro} />)}
            {evolutionOptions && (<UpgradeModal options={evolutionOptions} onSelect={handleSelectEvolution} title="技能进化" skipIntro={skipUpgradeIntro} />)}
            <div className="absolute inset-0 pointer-events-none">
                <UIOverlay
                    stats={{
                        ...statsRef.current,
                        swordsmanHits: (playerRef.current.swordsmanState?.skill1?.hits || 0)
                    } as any}
                    characterClass={characterClass}
                    playerHp={statsRef.current.playerHp}
                    playerAmmo={playerAmmo}
                    playerMaxAmmo={playerRef.current.maxAmmo}
                    isReloading={isReloading}
                    onSkillClick={handleSkillClickWithAutoTarget}
                    aimingSlot={aimingSkillSlot}
                    activeBuffs={playerRef.current.activeBuffs}
                    gameMode={gameMode}
                    timedModeInfo={waveState ? {
                        gameMode,
                        currentWave: waveState.currentWave,
                        totalWaves: WAVE_CONFIGS.length,
                        timeRemainingMs: waveState.timeRemainingMs,
                        waveDescription: waveState.waveConfig?.description
                    } : undefined}
                />
            </div>

            {showMiniMap && (
                <MiniMap
                    key={mapUpdateTrigger}
                    isVisible={showMiniMap}
                    map={mapRef.current}
                    playerPos={playerRef.current.pos}
                    bossEntities={[...enemiesRef.current.filter(e => e.type === 'boss'), ...(bossManagerStateRef.current.activeBoss ? [bossManagerStateRef.current.activeBoss as any] : [])]}
                    decorations={[...decorationsRef.current]}
                    props={propsRef.current}
                    items={itemsRef.current}
                    mapType={statsRef.current.currentMapType}
                    weather={weather}
                    onClose={() => setShowMiniMap(false)}
                />
            )} {/* Tutorial Overlay - shown on first game */}
            {showTutorial && (
                <TutorialOverlay onClose={() => setShowTutorial(false)} />
            )}

            {/* Pro-Tips Danmaku - shown for ~15 seconds at game start */}
            <ProTipDanmaku characterClass={characterClass} isActive={showProTips && !showTutorial} />

            {/* [NEW] Camp Floating UI */}
            {interactingCamp && (
                <CampFloatingUI
                    campfire={interactingCamp}
                    onSelectOption={handleCampOption}
                    worldToScreen={(pos) => {
                        // Simple Project Logic: (worldX - cameraX) * zoom + center?
                        // Actually standard canvas is: x - camera.x
                        // But here we need CSS pixels. Assuming 1:1 for simplicity or adjust if canvas scales.
                        // Canvas is w-full h-full. Logic:
                        const x = pos.x - cameraRef.current.x;
                        const y = pos.y - cameraRef.current.y;
                        return { x, y };
                    }}
                />
            )}

            {/* [ROGUE] Remove old AscensionPlatform overlay */}
        </div>
    );
};

export default GameCanvas;
