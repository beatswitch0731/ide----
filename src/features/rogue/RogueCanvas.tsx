
import React, { useRef, useEffect, useState } from 'react';
import { TILE_SIZE, CLASS_STATS, MAP_WIDTH, MAP_HEIGHT, INTERNAL_WIDTH, INTERNAL_HEIGHT, MAP_PALETTES, SPRITE_PALETTES, IAIDO_CHARGE_FRAMES } from '@/constants';
import { ALL_UPGRADES, GUNNER_EVOLUTIONS, SAMURAI_EVOLUTIONS } from '@/configs/upgrades';
import { Vector2, TileType, Entity, CharacterClass, GameState, WeatherType, FloatingText, ItemType, MapType, Upgrade, Decoration, DecorationType, ShrineType, BossType, PropType, ElementalType } from '@/types';
import { ChevronsUp, Settings, Volume2, VolumeX, Music, Zap, X, Disc, SkipForward, SkipBack, Anchor } from 'lucide-react';
import { audioManager } from '@/services/audioSystem';
import NewAudioManager from '@/services/AudioManager';
import UpgradeModal from '@/components/UpgradeModal';
import { generateMapData } from '@/systems/mapSystem';
import { SpatialHash } from '@/systems/spatialHash';
import * as RenderSystem from '@/systems/renderSystem';
import * as CombatSystem from '@/systems/combatSystem';
import { handleWindEndures } from '@/systems/combatSystem';
import UIOverlay from '@/components/UIOverlay';
import MiniMap from '@/components/game/MiniMap'; // [NEW] Import MiniMap
import { recalculatePlayerStats } from '@/src/features/combat/StatsLogic'; // [NEW] Stats Logic import

// New Systems
import { useGameInput } from '@/hooks/useGameInput';
import { useAssetLoader } from '@/hooks/useAssetLoader';
import * as PhysicsSystem from '@/systems/physicsSystem';
import * as EnemySystem from '@/systems/enemySystem';
import * as LootSystem from '@/systems/lootSystem';
import * as BossSystem from '@/src/features/bosses/core/BossSystem';
import * as EventSystem from '@/systems/eventSystem'; // Import Event System
import { getBossForMap } from '@/data/bosses/bossData';
import { useSandboxControls, GLOBAL_GOD_MODE } from '@/hooks/useSandboxControls';
import { drawDetailedTree } from '@/src/features/environment/TreeRenderer';
import { drawTileDetail } from '@/src/features/environment/TileRenderer';
import { ParticlePool } from '@/src/features/effects/ParticlePool';
// [REMOVED] import { updateSpiritSwordsActive } from '@/src/features/characters/swordsman/SwordsmanS2Logic'; // File deleted"

interface RogueCanvasProps {
    characterClass: CharacterClass;
    weather: WeatherType;
    isPaused: boolean;
    onTogglePause: () => void;
    onGameOver: (score: number) => void;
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
}

// Helper to check if entity is on screen
const isEntityOnScreen = (e: Entity, camera: Vector2) => {
    return e.pos.x >= camera.x - 100 &&
        e.pos.x <= camera.x + INTERNAL_WIDTH + 100 &&
        e.pos.y >= camera.y - 100 &&
        e.pos.y <= camera.y + INTERNAL_HEIGHT + 100;
};

const RogueCanvas: React.FC<RogueCanvasProps> = ({
    characterClass, weather, isPaused, onTogglePause, onGameOver, onStatsUpdate,
    isMuted, onToggleMute, bgmVolume, onSetBgmVolume, sfxVolume, onSetSfxVolume,
    bgmSource, onSetBgmSource,
    currentTrackName, onNextTrack, onPrevTrack
}) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const assets = useAssetLoader();
    const [levelUpOptions, setLevelUpOptions] = useState<Upgrade[] | null>(null);
    const [evolutionOptions, setEvolutionOptions] = useState<Upgrade[] | null>(null);
    const [showSettings, setShowSettings] = useState(false);
    const [internalBgmStyle, setInternalBgmStyle] = useState<'SPIRIT' | 'SUNFLOWER'>('SPIRIT');
    const [pendingLevelUps, setPendingLevelUps] = useState(0); // New state for batched leveling
    const [playerAmmo, setPlayerAmmo] = useState<number>(14);
    const [isReloading, setIsReloading] = useState<boolean>(false);
    const [showMiniMap, setShowMiniMap] = useState(false); // [NEW] MiniMap Toggle State

    // [FIX] Sandbox Controls (No CD mode for S2)
    const { noCooldownRef, noCooldown, setNoCooldown, infiniteHpRef, setInfiniteHp, infiniteHp } = useSandboxControls();

    // Transition State
    const [transition, setTransition] = useState<{ active: boolean, opacity: number, text: string }>({ active: false, opacity: 0, text: '' });
    const isTransitioningRef = useRef<boolean>(false);

    // Visual Effects State Refs
    const shatterProgressRef = useRef<number>(0);

    const statsRef = useRef<GameState>({
        isPlaying: true, isPaused: false, isGameOver: false, score: 0, wave: 1, enemiesKilled: 0, timeElapsed: 0, level: 1, xp: 0, xpToNextLevel: 100, weather: weather, playerHp: CLASS_STATS[characterClass].maxHp, playerMaxHp: CLASS_STATS[characterClass].maxHp, activeCooldowns: { 0: 0, 1: 0, 2: 0, 3: 0 }, currentDamage: CLASS_STATS[characterClass].damage, currentMapType: MapType.GRASSLAND, bossHp: 0, bossMaxHp: 0, dashCooldownPct: 100, activeEvent: null
    });

    const playerRef = useRef<Entity>({
        id: 'player', type: 'player', pos: { x: MAP_WIDTH * TILE_SIZE / 2, y: MAP_HEIGHT * TILE_SIZE / 2 }, velocity: { x: 0, y: 0 }, radius: 20, color: CLASS_STATS[characterClass].color, hp: CLASS_STATS[characterClass].maxHp, maxHp: CLASS_STATS[characterClass].maxHp, animFrame: 0, hitFlash: 0, attackAnim: 0, maxAttackAnim: 0, chargeTimer: 0, cooldowns: {}, buffs: {}, vampiricCharges: 0, facing: 1, onBoat: false, onRealmBoat: false, dashTimer: 0, dashCooldownTimer: 0, maxDashTimer: 10, dashDir: { x: 0, y: 0 }, stationaryTimer: 0, isIaidoCharged: false, footstepTimer: 0, funnelCooldowns: [],
        modifiers: {
            damageMult: 1.0, fireRateMult: 1.0, speedMult: 1.0, rangeMult: 1.0, maxHpMult: 1.0, extraProjectiles: 0, blockChance: 0, executionThreshold: 0, funnelCount: 0, funnelFireRateMult: 1.0, funnelElectricChance: 0, funnelBurnChance: 0, knockbackMult: 1.0, ricochetCount: 0,
            iaidoMultiplier: 0
        },
        ammo: 14, maxAmmo: 14, reloading: false, reloadTimer: 0, quickDrawStacks: 0, quickReloadBuffTimer: 0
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

    const spatialHashRef = useRef<SpatialHash>(new SpatialHash(200));

    // Loop State
    const cameraRef = useRef<Vector2>({ x: 0, y: 0 });
    const shakeRef = useRef<number>(0);
    const lastTimeRef = useRef<number>(Date.now());
    const passiveXpTimerRef = useRef<number>(0);
    const lastShotTimeRef = useRef<number>(0);
    const lastEnemySpawnTimeRef = useRef<number>(0);
    const timeRef = useRef<number>(0);
    const skill2HoldTimeRef = useRef(0);
    const skill2RotationRef = useRef(0); // [V5] Global rotation for Spirit Swords
    const wasSkill2HeldRef = useRef<boolean>(false);
    const swordOrbitProgressRef = useRef<number>(0);

    // Audio Init
    useEffect(() => {
        NewAudioManager.init();
        NewAudioManager.setSfxVolume(sfxVolume);
        NewAudioManager.setBgmVolume(bgmVolume);
        return () => { NewAudioManager.stopBGM(); };
    }, []);

    useEffect(() => {
        if (bgmSource === 'INTERNAL') {
            if (internalBgmStyle === 'SPIRIT') NewAudioManager.startSpiritOfSwordBGM();
            else NewAudioManager.startSunflowerBGM();
        } else {
            NewAudioManager.stopBGM();
        }
    }, [bgmSource, internalBgmStyle]);
    useEffect(() => { NewAudioManager.setMuted(isMuted); }, [isMuted]);
    useEffect(() => { NewAudioManager.setSfxVolume(sfxVolume); }, [sfxVolume]);
    useEffect(() => { NewAudioManager.setBgmVolume(bgmVolume); }, [bgmVolume]);

    // --- HELPERS ---
    const addFloatingText = (text: string, x: number, y: number, color: string, scale: number = 1) => {
        textsRef.current.push({ id: Math.random().toString(), text, x, y, color, life: 90, maxLife: 90, velocity: { x: (Math.random() - 0.5) * 1, y: -1.5 - Math.random() * scale } });
    };
    const triggerShake = (intensity: number, duration: number) => { shakeRef.current = Math.max(shakeRef.current, intensity); };

    // [PERF] Particle Pool Instance
    const particlePoolRef = useRef<ParticlePool>(new ParticlePool(2000));

    const spawnDeathParticles = (pos: Vector2, color: string, radius: number, isBoss: boolean = false) => {
        // Use Pool for Shockwave
        particlePoolRef.current.get(pos, { x: 0, y: 0 }, 1, color, isBoss ? 40 : 20, 'SHOCKWAVE');

        const count = isBoss ? 30 : 10; const speed = isBoss ? 12 : 6;
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2; const dist = Math.random() * speed;
            // Use Pool for Debris
            particlePoolRef.current.get(
                { x: pos.x + (Math.random() - 0.5) * radius, y: pos.y + (Math.random() - 0.5) * radius },
                { x: Math.cos(angle) * dist, y: Math.sin(angle) * dist },
                Math.random() * (radius * 0.4) + 2,
                color,
                30 + Math.random() * 20,
                'DEBRIS'
            );
        }

        if (isBoss) {
            BossSystem.spawnBossReward(pos, shrinesRef.current);
            addFloatingText("BOSS 已被击败!", pos.x, pos.y - 150, '#facc15', 4.0);
            statsRef.current.weather = WeatherType.SUNNY;
        }
    };

    const spawnParticle = (pos: Vector2, color: string, count: number, speed: number, size: number = 3) => {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const vel = Math.random() * speed;
            particlePoolRef.current.get(
                pos,
                { x: Math.cos(angle) * vel, y: Math.sin(angle) * vel },
                Math.random() * size + 1,
                color,
                20 + Math.random() * 20,
                'DEBRIS'
            );
        }
    };

    const initWeatherParticles = () => {
        weatherParticlesRef.current = []; lightShaftsRef.current = [];
        if (weather === WeatherType.RAIN) { for (let i = 0; i < 300; i++) weatherParticlesRef.current.push({ x: Math.random() * INTERNAL_WIDTH, y: Math.random() * INTERNAL_HEIGHT, speed: 25 + Math.random() * 10, len: 20 + Math.random() * 10, offset: Math.random() * 100 }); }
        else if (weather === WeatherType.NEON_NIGHT) { for (let i = 0; i < 60; i++) weatherParticlesRef.current.push({ x: Math.random() * INTERNAL_WIDTH, y: Math.random() * INTERNAL_HEIGHT, speed: 0.2 + Math.random() * 0.4, len: 2, offset: Math.random() * 100 }); }
        else if (weather === WeatherType.SUNNY) { for (let i = 0; i < 8; i++) lightShaftsRef.current.push({ x: Math.random() * INTERNAL_WIDTH, width: 80 + Math.random() * 150, alpha: 0.1 + Math.random() * 0.15, speed: 0.05 + Math.random() * 0.1 }); }
    };

    const generateMap = (mapType: MapType) => {
        const data = generateMapData(mapType, weather);
        mapRef.current = data.map; mapSeedsRef.current = data.seeds; decorationsRef.current = data.trees; puddlesRef.current = data.puddles; groundDecorationsRef.current = data.groundDetails; shrinesRef.current = data.shrines;
        boatsRef.current = data.boats; // Multiple boats
        ripplesRef.current = [];
        propsRef.current = data.props || [];
        initWeatherParticles();

        // [PERF] Initialize or Reset Decoration Spatial Hash
        const hash = new SpatialHash(200);
        decorationsRef.current.forEach(d => hash.insert(d));
        (globalThis as any).decorationHash = hash;
    };

    // --- ACTIONS ---
    const handleTriggerSkill = (slot: number) => {
        const ctx: CombatSystem.CombatContext = { player: playerRef.current, enemies: enemiesRef.current, projectiles: projectilesRef.current, particles: particlesRef.current, props: propsRef.current, stats: statsRef.current, mouse: mouseRef.current, camera: cameraRef.current, audioManager, addFloatingText, triggerShake, lastShotTime: lastShotTimeRef.current, setLastShotTime: (t) => lastShotTimeRef.current = t };
        CombatSystem.triggerSkill(ctx, slot, characterClass);
    };

    // NEW: Release skill callback for Xuanmen (MAGE) Charge/Release skills
    const handleReleaseSkill = (slot: number) => {
        const ctx: CombatSystem.CombatContext = { player: playerRef.current, enemies: enemiesRef.current, projectiles: projectilesRef.current, particles: particlesRef.current, props: propsRef.current, stats: statsRef.current, mouse: mouseRef.current, camera: cameraRef.current, audioManager, addFloatingText, triggerShake, lastShotTime: lastShotTimeRef.current, setLastShotTime: (t) => lastShotTimeRef.current = t };
        CombatSystem.releaseXuanmenSkill(ctx, slot, characterClass);
    };

    const handleTriggerDash = () => {
        const player = playerRef.current;
        // The ultimate is a rooted ritual. Reject dash before any movement
        // state, cooldown or trail can be created during the cast.
        if (player.mageS4Casting) return;
        if (player.dashCooldownTimer && player.dashCooldownTimer > 0) return;
        if (player.dashTimer && player.dashTimer > 0) return;
        if (player.omnislash && player.omnislash.active) return; // Disable dash during omnislash

        const dashSpeed = 15;
        let dirX = 0; let dirY = 0;
        if (keysRef.current.has('KeyW') || keysRef.current.has('ArrowUp')) dirY -= 1;
        if (keysRef.current.has('KeyS') || keysRef.current.has('ArrowDown')) dirY += 1;
        if (keysRef.current.has('KeyA') || keysRef.current.has('ArrowLeft')) dirX -= 1;
        if (keysRef.current.has('KeyD') || keysRef.current.has('ArrowRight')) dirX += 1;

        if (dirX === 0 && dirY === 0) dirX = player.facing || 1;
        else { const len = Math.sqrt(dirX * dirX + dirY * dirY); dirX /= len; dirY /= len; }

        player.dashTimer = player.maxDashTimer;
        player.dashCooldownTimer = 45;
        player.dashDir = { x: dirX * dashSpeed, y: dirY * dashSpeed };
        audioManager.playDash();
        spawnParticle(player.pos, '#fff', 5, 2);

        if (characterClass === CharacterClass.GUNNER) { if (player.upgradeCounts?.['quick_draw_prep']) { player.quickDrawStacks = 3; player.quickReloadBuffTimer = 3000; addFloatingText("速射准备!", player.pos.x, player.pos.y - 60, '#facc15', 1.2); } }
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
            audioManager.playPortal();
        }
    };

    const handleInteract = () => {
        const player = playerRef.current;

        // Portal
        if (portalRef.current && Math.hypot(player.pos.x - portalRef.current.pos.x, player.pos.y - portalRef.current.pos.y) < 80) {
            triggerShake(20, 30); audioManager.playPortal(); statsRef.current.currentMapType = MapType.ICE_WORLD; generateMap(MapType.ICE_WORLD); player.pos = { x: TILE_SIZE * 4, y: TILE_SIZE * 4 }; portalRef.current = null; enemiesRef.current = []; projectilesRef.current = []; addFloatingText("欢迎来到极寒废土", player.pos.x, player.pos.y - 50, '#bae6fd', 2);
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

        // [NEW] Level Up Altar
        const nearbyAltar = propsRef.current.find(p =>
            p.subtype === DecorationType.LEVEL_ALTAR &&
            Math.hypot(player.pos.x - p.pos.x, player.pos.y - p.pos.y) < 80
        );

        if (nearbyAltar) {
            if (statsRef.current.xp >= statsRef.current.xpToNextLevel) {
                // ===== BREAKTHROUGH EFFECTS (Enhanced) =====

                // Audio: Deep Resonance Hum + Level Up Chime
                NewAudioManager.stopChargeHum();
                NewAudioManager.startChargeHum();
                setTimeout(() => NewAudioManager.stopChargeHum(), 2500); // Longer hum
                audioManager.playLevelUp();

                // Visual Layer 1: Ground Shockwave (Expanding Ring)
                spawnParticle(player.pos, '#22d3ee', 80, 30); // Larger cyan ring
                spawnParticle(player.pos, '#5eead4', 60, 25); // Secondary teal ring

                // Visual Layer 2: Upward Particles (Spirit Energy Rising)
                for (let i = 0; i < 12; i++) {
                    const angle = (i / 12) * Math.PI * 2;
                    const p = {
                        x: player.pos.x + Math.cos(angle) * 30,
                        y: player.pos.y + Math.sin(angle) * 15 // Isometric
                    };
                    spawnParticle(p, '#a5f3fc', 3 + Math.random() * 3, 8);
                }

                // Visual Layer 3: Center Flash
                spawnParticle(player.pos, '#ffffff', 20, 15);

                // Screen Shake (Powerful but not nauseating)
                triggerShake(25, 30);

                // Floating Text
                addFloatingText("境界突破!", player.pos.x, player.pos.y - 80, '#22d3ee', 3.5);
                addFloatingText("✦", player.pos.x - 40, player.pos.y - 60, '#5eead4', 2.0);
                addFloatingText("✦", player.pos.x + 40, player.pos.y - 60, '#5eead4', 2.0);

                triggerLevelUp();
            } else {
                addFloatingText("修为不足...", player.pos.x, player.pos.y - 60, '#94a3b8', 1.5);
                audioManager.playUiSelect(); // Generic interact sound
            }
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
                    if (decor && decor.type === DecorationType.BOSS_ALTAR && decor.active !== false) {
                        const bossType = getBossForMap(statsRef.current.currentMapType);
                        decor.active = false;
                        BossSystem.spawnBoss(bossType, { x: tx * TILE_SIZE + TILE_SIZE / 2, y: ty * TILE_SIZE + TILE_SIZE / 2 }, enemiesRef.current, statsRef.current, triggerShake, addFloatingText, audioManager);
                        return;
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
    const { keysRef, mouseRef } = useGameInput(
        canvasRef, isPaused, levelUpOptions, evolutionOptions, onTogglePause, characterClass, playerRef,
        addFloatingText, audioManager, handleTriggerSkill, handleTriggerDash, handleInteract, cameraRef, handleReleaseSkill // NEW: releaseSkill for Xuanmen
    );

    const triggerLevelUp = () => {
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
        console.log('[V5] handleSelectUpgrade called, upgrade:', upgrade.id, 'class:', characterClass);
        NewAudioManager.playUiSelect();
        const p = playerRef.current;
        if (p.modifiers) {
            upgrade.apply(p.modifiers);
            if (!p.upgradeCounts) p.upgradeCounts = {};
            p.upgradeCounts[upgrade.id] = (p.upgradeCounts[upgrade.id] || 0) + 1;
            if (upgrade.stat === 'maxHp' || upgrade.id === 'hp_boost') {
                // [FIXED] Now handled centrally by recalculatePlayerStats
            }
            // [NEW] Recalculate Stats immediately (HP, Dmg, etc.)
            recalculatePlayerStats(p, statsRef.current, characterClass);
            addFloatingText("属性更新!", p.pos.x, p.pos.y - 60, '#22c55e', 2);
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
            } else if (characterClass === CharacterClass.SAMURAI) {
                // V5 二选一逻辑: 按 skillSlot 分组，只展示一组的两个分支
                const allEvos = SAMURAI_EVOLUTIONS;
                const ownedIds = new Set(Object.keys(currentUpgrades));

                console.log('[V5 Debug] All Evos:', allEvos.map(e => ({ id: e.id, slot: e.skillSlot })));
                console.log('[V5 Debug] Owned IDs:', Array.from(ownedIds));

                // 按 skillSlot 分组
                const groupedBySlot: Map<number, Upgrade[]> = new Map();
                for (const evo of allEvos) {
                    const slot = evo.skillSlot ?? -1;
                    if (!groupedBySlot.has(slot)) groupedBySlot.set(slot, []);
                    groupedBySlot.get(slot)!.push(evo);
                }

                // 按槽位顺序遍历 (0, 1, 2, 3)
                const sortedSlots = Array.from(groupedBySlot.keys()).sort((a, b) => a - b);
                console.log('[V5 Debug] Sorted Slots:', sortedSlots);

                for (const slot of sortedSlots) {
                    if (slot < 0) continue; // Skip unassigned
                    const slotEvos = groupedBySlot.get(slot)!;
                    console.log(`[V5 Debug] Slot ${slot} Evos:`, slotEvos.map(e => e.id));

                    // 检查该槽位中有多少未拥有的分支
                    const unownedInSlot = slotEvos.filter(e => !ownedIds.has(e.id));
                    console.log(`[V5 Debug] Slot ${slot} Unowned:`, unownedInSlot.map(e => e.id));

                    // 只有当该槽位有至少2个未拥有的分支时，才触发二选一
                    if (unownedInSlot.length >= 2) {
                        availableEvolutions = unownedInSlot.slice(0, 2);
                        console.log('[V5 Debug] Selected for 2-pick:', availableEvolutions.map(e => e.id));
                        break;
                    }
                }

                // 如果没有找到可二选一的槽位，不展示任何进化
                if (availableEvolutions.length === 0) {
                    console.log('[V5 Debug] No 2-pick available, skipping evolution screen');
                }
            }

            if (availableEvolutions.length > 0) {
                setEvolutionOptions(availableEvolutions);
                return;
            }
        }
        statsRef.current.isPaused = false;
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
        statsRef.current.isPaused = false;
    };

    // --- TRANSITION LOGIC ---
    const performMapTransition = (newMapType: MapType, playerPos: Vector2) => {
        const destName = newMapType === MapType.ICE_WORLD ? "极寒海域 (Frozen Seas)" : "无尽草原 (Endless Plains)";
        isTransitioningRef.current = true;
        setTransition({ active: true, opacity: 0, text: `正在前往: ${destName}` });

        // 1. Fade Out
        setTimeout(() => setTransition(prev => ({ ...prev, opacity: 1 })), 50);
        audioManager.playChargeReady();

        // 2. Switch (Hidden)
        setTimeout(() => {
            statsRef.current.currentMapType = newMapType;
            generateMap(newMapType);

            enemiesRef.current = [];
            projectilesRef.current = [];
            itemsRef.current = [];
            propsRef.current = [];

            if (playerPos.x < 0) playerRef.current.pos.x = MAP_WIDTH * TILE_SIZE - TILE_SIZE * 2;
            else if (playerPos.x > MAP_WIDTH * TILE_SIZE) playerRef.current.pos.x = TILE_SIZE * 2;
            if (playerPos.y < 0) playerRef.current.pos.y = MAP_HEIGHT * TILE_SIZE - TILE_SIZE * 2;
            else if (playerPos.y > MAP_HEIGHT * TILE_SIZE) playerRef.current.pos.y = TILE_SIZE * 2;

            if (playerRef.current.onBoat) {
            } else {
                boatsRef.current.push({
                    id: 'boat_arrival', type: 'boat',
                    pos: { x: playerRef.current.pos.x, y: playerRef.current.pos.y + 50 },
                    velocity: { x: 0, y: 0 }, radius: 30, color: '#8b4513', hp: 999, maxHp: 999,
                    rotation: 0
                });
            }

            // 3. Fade In
            setTimeout(() => {
                setTransition(prev => ({ ...prev, opacity: 0 }));
                setTimeout(() => {
                    setTransition(prev => ({ ...prev, active: false }));
                    isTransitioningRef.current = false;
                }, 1000);
            }, 500);

        }, 1500);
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

    const handleDebugLevelUp = () => {
        setPendingLevelUps(prev => prev + 1);
        NewAudioManager.playCoinPing();
    };

    // Initial Map
    useEffect(() => {
        generateMap(MapType.GRASSLAND);
        lastTimeRef.current = Date.now();
        // [NEW] Start-up Notification - REMOVED
    }, [characterClass]);

    useEffect(() => {
        const canvas = canvasRef.current; if (!canvas) return; const ctx = canvas.getContext('2d', { alpha: false }); if (!ctx) return; canvas.width = INTERNAL_WIDTH; canvas.height = INTERNAL_HEIGHT; let animationFrameId: number; lastTimeRef.current = Date.now();

        const gameLoop = () => {
            const now = Date.now();

            animationFrameId = requestAnimationFrame(gameLoop);

            if (statsRef.current.isGameOver) return;
            if (isPaused || statsRef.current.isPaused) return;

            if (isTransitioningRef.current) return;

            const rawDelta = now - lastTimeRef.current; lastTimeRef.current = now; const timeScale = Math.min(rawDelta / 16.667, 4.0);

            passiveXpTimerRef.current += rawDelta; if (passiveXpTimerRef.current >= 1000) { statsRef.current.xp += 1; passiveXpTimerRef.current = 0; const player = playerRef.current; const stats = CLASS_STATS[characterClass]; const mods = player.modifiers || { damageMult: 1 }; const dmgMult = (1 + (statsRef.current.level * 0.1)) * mods.damageMult; statsRef.current.currentDamage = stats.damage * dmgMult; }
            timeRef.current += timeScale; const currentPalette = MAP_PALETTES[statsRef.current.currentMapType][statsRef.current.weather];
            if (shakeRef.current > 0) shakeRef.current *= Math.pow(0.9, timeScale); const shakeX = (Math.random() - 0.5) * shakeRef.current; const shakeY = (Math.random() - 0.5) * shakeRef.current;

            // [PERF] Spatial Hash Updates
            // Reuse spatialHashRef for enemies
            spatialHashRef.current.clear();
            for (const enemy of enemiesRef.current) {
                spatialHashRef.current.insert(enemy);
            }
            (globalThis as any).enemyHash = spatialHashRef.current;

            const combatCtx: CombatSystem.CombatContext = { player: playerRef.current, enemies: enemiesRef.current, projectiles: projectilesRef.current, particles: particlesRef.current, props: propsRef.current, stats: statsRef.current, mouse: mouseRef.current, camera: cameraRef.current, audioManager, addFloatingText, triggerShake, lastShotTime: lastShotTimeRef.current, setLastShotTime: (t) => lastShotTimeRef.current = t, noCooldown: noCooldownRef?.current };
            CombatSystem.updateFunnels(combatCtx, now, characterClass);
            CombatSystem.updateElementalSwords(combatCtx, now);

            // --- SAMURAI SKILL 4: OMNISLASH UPDATE ---
            CombatSystem.updateOmnislash(combatCtx, timeScale);

            // --- 万剑归宗: 飞剑状态机更新 ---
            // [REMOVED] Logic is now in updateSwordsman -> handleSkill2
            // if (characterClass === CharacterClass.SAMURAI) {
            //     updateSpiritSwordsActive(combatCtx, timeScale);
            // }

            EventSystem.updateEvents(statsRef.current, playerRef.current, enemiesRef.current, itemsRef.current, propsRef.current, timeScale, audioManager, addFloatingText, triggerShake);

            const player = playerRef.current;

            // --- INK DOMAIN LOGIC (Background) ---
            const inkDomain = projectilesRef.current.find(p => p.projectileType === 'INK_DOMAIN');
            // If domain is active, enemies are frozen. 
            const enemyTimeScale = inkDomain ? 0 : timeScale;
            const playerTimeScale = player.omnislash?.active ? 0 : (inkDomain ? 0 : timeScale); // If slashing, physics stops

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


            // [FIX] Update player facing based on mouse position (ALWAYS, not just when onBoat)
            // This ensures Mage attack sprites flip correctly when clicking left/right
            const worldMouseX = mouseRef.current.x + cameraRef.current.x;
            const newFacing = worldMouseX < player.pos.x ? -1 : 1;
            player.facing = newFacing;

            // DEBUG: Log facing calculation (every 60 frames = ~1 second)
            if (Math.floor(timeRef.current) % 60 === 0) {
                console.log('[RogueCanvas] Facing:', {
                    mouseX: mouseRef.current.x,
                    cameraX: cameraRef.current.x,
                    worldMouseX: Math.floor(worldMouseX),
                    playerX: Math.floor(player.pos.x),
                    result: newFacing
                });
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
                    // [V2 Cleanup] Spirit Blade Logic handled in SwordsmanLogic.ts
                    playerRef.current.isSkill2Charging = keysRef.current.has('Digit2');
                }

                // NEW: Xuanmen (MAGE) Charging Update
                if (characterClass === CharacterClass.MAGE) {
                    CombatSystem.updateXuanmenCharging(combatCtx, now, characterClass);
                }

                if (player.quickReloadBuffTimer && player.quickReloadBuffTimer > 0) { player.quickReloadBuffTimer -= rawDelta; }
                if (player.reloading && player.reloadTimer && player.reloadTimer > 0) { player.reloadTimer -= rawDelta; if (player.reloadTimer <= 0) { player.reloading = false; player.ammo = player.maxAmmo; addFloatingText("装弹完成!", player.pos.x, player.pos.y - 50, '#ffffff', 1.0); } }

                const boss = enemiesRef.current.find(e => e.enemyType?.startsWith('BOSS') || (e.bossType && e.bossType !== BossType.NONE)); if (boss) { statsRef.current.bossHp = boss.hp; statsRef.current.bossMaxHp = boss.maxHp; } else { statsRef.current.bossHp = 0; }

                if (player.dashCooldownTimer && player.dashCooldownTimer > 0) { player.dashCooldownTimer -= timeScale; }
                if (statsRef.current.weather === WeatherType.RAIN && Math.random() > 0.8) { const rx = Math.random() * MAP_WIDTH * TILE_SIZE; const ry = Math.random() * MAP_HEIGHT * TILE_SIZE; const tileX = Math.floor(rx / TILE_SIZE); const tileY = Math.floor(ry / TILE_SIZE); if (mapRef.current[tileY]?.[tileX] === TileType.WATER || puddlesRef.current.some(p => rx > p.x && rx < p.x + p.w && ry > p.y && ry < p.y + p.h)) { ripplesRef.current.push({ x: rx, y: ry, r: 0, maxR: 5 + Math.random() * 5, life: 20 }); } }
                const pTileX = Math.floor(player.pos.x / TILE_SIZE); const pTileY = Math.floor(player.pos.y / TILE_SIZE); const inWater = mapRef.current[pTileY]?.[pTileX] === TileType.WATER; const inPuddle = !inWater && puddlesRef.current.some(p => player.pos.x > p.x && player.pos.x < p.x + p.w && player.pos.y > p.y && player.pos.y < p.y + p.h); if ((inWater || inPuddle) && (Math.abs(player.velocity.x) > 0.1 || Math.abs(player.velocity.y) > 0.1) && Math.floor(timeRef.current) % 5 === 0) { ripplesRef.current.push({ x: player.pos.x, y: player.pos.y + 10, r: 0, maxR: 10, life: 30 }); }
                for (let i = ripplesRef.current.length - 1; i >= 0; i--) { const r = ripplesRef.current[i]; r.r += 0.2 * timeScale; r.life -= timeScale; if (r.life <= 0) ripplesRef.current.splice(i, 1); }

                if (characterClass === CharacterClass.SAMURAI && player.modifiers?.iaidoMultiplier) {
                    if (!player.isIaidoCharged) {
                        player.stationaryTimer = (player.stationaryTimer || 0) + timeScale;
                        if (Math.floor(player.stationaryTimer) % 3 === 0) {
                            const angle = Math.random() * Math.PI * 2;
                            const startR = 130;
                            particlesRef.current.push({
                                id: Math.random().toString(),
                                type: 'particle',
                                particleType: 'LEAF',
                                leafType: 'CHARGE_ORBIT',
                                pos: { x: player.pos.x + Math.cos(angle) * startR, y: player.pos.y + Math.sin(angle) * startR },
                                velocity: { x: 0, y: 0 },
                                radius: 3 + Math.random() * 2,
                                color: '#4ade80',
                                hp: 0, maxHp: 0,
                                duration: 50,
                                rotation: Math.random() * Math.PI * 2,
                                orbitAngle: angle,
                                orbitRadius: startR
                            });
                        }
                        if (player.stationaryTimer >= IAIDO_CHARGE_FRAMES) {
                            player.isIaidoCharged = true;
                            triggerShake(10, 5);
                            spawnParticle(player.pos, '#22c55e', 30, 8);
                            addFloatingText("⚡ 居合准备 ⚡", player.pos.x, player.pos.y - 70, '#22c55e', 1.5);
                            audioManager.playChargeReady();
                        }
                    } else {
                        const currentLeaves = particlesRef.current.filter(p => p.particleType === 'LEAF' && p.leafType === 'ORBIT').length;
                        if (currentLeaves < 12 && Math.floor(timeRef.current) % 5 === 0) {
                            particlesRef.current.push({
                                id: Math.random().toString(),
                                type: 'particle',
                                particleType: 'LEAF',
                                leafType: 'ORBIT',
                                pos: { x: 0, y: 0 },
                                velocity: { x: 0, y: 0 },
                                radius: 4,
                                color: '#22c55e',
                                hp: 0, maxHp: 0,
                                duration: 9999,
                                orbitAngle: Math.random() * Math.PI * 2,
                                orbitRadius: 65 + Math.random() * 15,
                                orbitSpeed: 0.05 + Math.random() * 0.05
                            });
                        }
                    }
                }
                if (player.chargeTimer && player.chargeTimer > 0) { player.chargeTimer -= timeScale; if (player.chargeTimer <= 0) { const damageMult = 1 + (statsRef.current.level * 0.1); const angle = Math.atan2(mouseRef.current.y + cameraRef.current.y - player.pos.y, mouseRef.current.x + cameraRef.current.x - player.pos.x); projectilesRef.current.push({ id: Math.random().toString(), type: 'projectile', projectileType: 'DRAGON', owner: 'player', pos: { ...player.pos }, velocity: { x: Math.cos(angle) * 3, y: Math.sin(angle) * 3 }, radius: 200, color: '#10b981', hp: 999, maxHp: 999, damage: 300 * damageMult * 2.0, duration: 600 }); triggerShake(60, 60); } }

                PhysicsSystem.updatePlayerMovement(player, keysRef, mouseRef, cameraRef, mapRef.current, statsRef.current.currentMapType, decorationsRef.current, null, puddlesRef.current, ripplesRef.current, timeRef.current, playerTimeScale, projectilesRef.current, audioManager, CLASS_STATS[characterClass]);

                if (player.attackAnim && player.attackAnim > 0) player.attackAnim -= timeScale;

                // --- DASH DAMAGE ---
                if (player.dashTimer && player.dashTimer > 0 && !player.omnislash?.active) {
                    // Visuals (Throttled for performance)
                    if (Math.floor(timeRef.current) % 3 === 0) {
                        if (characterClass === CharacterClass.GUNNER) { particlesRef.current.push({ id: Math.random().toString(), type: 'player', pos: { ...player.pos }, velocity: { x: 0, y: 0 }, radius: player.radius, color: '#fff', hp: 0, maxHp: 0, duration: 12, alpha: 0.3, facing: player.facing, attackAnim: player.attackAnim }); spawnParticle({ x: player.pos.x, y: player.pos.y + 10 }, '#d6d3d1', 2, 1, 3); }
                        else if (characterClass === CharacterClass.MAGE) { particlesRef.current.push({ id: Math.random().toString(), type: 'player', pos: { ...player.pos }, velocity: { x: 0, y: 0 }, radius: player.radius, color: '#a855f7', hp: 0, maxHp: 0, duration: 12, alpha: 0.4, facing: player.facing }); }
                        else { particlesRef.current.push({ id: Math.random().toString(), type: 'particle', pos: { ...player.pos }, velocity: { x: 0, y: 0 }, radius: 20, color: '#fff', hp: 0, maxHp: 0, duration: 15, alpha: 0.5, particleType: 'SLASH' }); }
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


                // [REMOVED] Duplicate facing update - now handled globally before onBoat check
                if (keysRef.current.has('MOUSE_LEFT')) CombatSystem.fireWeapon(combatCtx, now, characterClass);

                lastEnemySpawnTimeRef.current = EnemySystem.spawnEnemy(enemiesRef.current, player, statsRef.current, lastEnemySpawnTimeRef.current, now, mapRef.current);

                BossSystem.updateBosses(enemiesRef.current, player, projectilesRef.current, particlesRef.current, statsRef.current, audioManager, addFloatingText, triggerShake, timeScale);

                const activeSwords = projectilesRef.current.filter(p => p.projectileType === 'SPIRIT_SWORD');
                if (activeSwords.length > 0) {
                    const angleStep = (Math.PI * 2) / activeSwords.length;
                    const leadSword = activeSwords[0];
                    const currentSpeed = leadSword.orbitSpeed || 0.08;
                    swordOrbitProgressRef.current += currentSpeed * timeScale;
                    activeSwords.forEach((sword, i) => { (sword as any).targetOrbitAngle = swordOrbitProgressRef.current + i * angleStep; });
                }

                for (let i = projectilesRef.current.length - 1; i >= 0; i--) {
                    const p = projectilesRef.current[i];

                    // S4 is a stationary ritual controller with its own phase,
                    // damage and cleanup logic. Never route it through ordinary
                    // projectile collisions (an enemy touch used to delete the
                    // whole altar in the middle of the cast).
                    if (p.projectileType === 'TAOIST_S4_ARRAY') {
                        if ((p.duration || 0) <= 0) {
                            projectilesRef.current.splice(i, 1);
                        }
                        continue;
                    }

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

                    if (p.damage && p.damage > 0 && p.owner !== 'enemy') {
                        for (let k = propsRef.current.length - 1; k >= 0; k--) {
                            const prop = propsRef.current[k];
                            if (prop.propType === PropType.BARREL && prop.propActive && Math.hypot(p.pos.x - prop.pos.x, p.pos.y - prop.pos.y) < prop.radius + p.radius) {
                                prop.propActive = false;

                                projectilesRef.current.push({
                                    id: Math.random().toString(), type: 'projectile', projectileType: 'EXPLOSIVE',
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
                        if (p.duration) { p.duration -= timeScale; if (p.duration <= 0) { projectilesRef.current.splice(i, 1); continue; } }
                        const distToPlayer = Math.hypot(p.pos.x - player.pos.x, p.pos.y - player.pos.y);
                        if (distToPlayer < p.radius + player.radius) {
                            // [V5] 居合·踏浪弹反: 踏浪蓄力(格挡) 或 冲刺期间 = 反弹敌人子弹
                            // [MOD] Removed isIaidoCharged requirement to make it a core skill mechanic
                            const s1 = player.swordsmanState?.skill1;
                            const isInkParrying = s1 && (s1.active || s1.chargePhase === 'CROUCH') && player.modifiers?.inkRider;

                            if (isInkParrying && p.projectileType !== 'AOE' && p.projectileType !== 'POISON_POOL') {
                                p.owner = 'player';
                                const angle = Math.atan2(p.velocity.y, p.velocity.x);
                                const speed = Math.hypot(p.velocity.x, p.velocity.y);
                                // 1.5x Speed Return
                                p.velocity = { x: -Math.cos(angle) * speed * 1.5, y: -Math.sin(angle) * speed * 1.5 };
                                p.damage = (p.damage || 10) * 2;
                                p.color = '#facc15';
                                // Reset duration for reflected bullet
                                p.duration = 60;
                                addFloatingText("弹反!", player.pos.x, player.pos.y - 80, '#facc15', 2.0);
                                triggerShake(8, 5);
                                spawnParticle(p.pos, '#facc15', 5, 5); // Spark effect
                                NewAudioManager.playParry(); // Audio feedback
                                continue;
                            }

                            if (!GLOBAL_GOD_MODE) {
                                player.hp -= (p.damage || 10);
                                statsRef.current.playerHp = player.hp;
                            }
                            triggerShake(5, 5);
                            spawnParticle(player.pos, '#ef4444', 5, 5);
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
                            if (e.deathTimer) continue;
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
                        if (p.duration! <= 0) {
                            projectilesRef.current.splice(i, 1);
                            if (player.swordsmanState?.skill1?.active) {
                                player.swordsmanState.skill1.active = false;
                                player.swordsmanState.skill1.cloneId = undefined;
                            }
                            continue;
                        }
                        // Clone logic (mimicry is handled in render/combat, here just existence)
                        continue;
                    }

                    if (p.projectileType === 'SLASH_WAVE' || p.projectileType === 'VOID_SLASH') {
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
                            projectilesRef.current.push({ id: Math.random().toString(), type: 'projectile', projectileType: 'MAGNETIC_FIELD', pos: { ...hitEnemy.pos }, velocity: { x: 0, y: 0 }, radius: 200, color: '#06b6d4', hp: 1, maxHp: 1, damage: 0.5, duration: 120, owner: 'player', teslaDetonation: p.teslaDetonation });
                            projectilesRef.current.splice(i, 1); continue;
                        } continue;
                    }
                    else if (p.projectileType === 'MAGNETIC_FIELD') {
                        p.duration! -= timeScale;
                        if (p.duration <= 0) {
                            if (p.teslaDetonation) {
                                projectilesRef.current.push({ id: Math.random().toString(), type: 'projectile', projectileType: 'ELECTRO_BLAST', pos: { ...p.pos }, velocity: { x: 0, y: 0 }, radius: p.radius, color: '#a855f7', hp: 1, maxHp: 1, duration: 30 });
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
                    else if (p.projectileType === 'VINE') {
                        p.duration! -= timeScale;
                        if (p.duration <= 0) { projectilesRef.current.splice(i, 1); continue; }
                        if (Math.hypot(p.pos.x - player.pos.x, p.pos.y - player.pos.y) < p.radius + player.radius) {
                            if (!GLOBAL_GOD_MODE) {
                                player.hp -= 0.5 * timeScale;
                                statsRef.current.playerHp = player.hp;
                            }
                            if (Math.floor(timeRef.current) % 10 === 0) triggerShake(2, 2);
                        }
                    }
                    else if (p.projectileType === 'BLIZZARD') { p.duration! -= timeScale; if (p.duration <= 0) { projectilesRef.current.splice(i, 1); continue; } if (Math.random() > 0.5) { const r = Math.random() * p.radius; const theta = Math.random() * Math.PI * 2; particlesRef.current.push({ id: Math.random().toString(), type: 'particle', pos: { x: p.pos.x + r * Math.cos(theta), y: p.pos.y + r * Math.sin(theta) }, velocity: { x: -2 + Math.random() * 4, y: 2 + Math.random() * 4 }, radius: 2, color: '#e0f2fe', hp: 0, maxHp: 0, duration: 20 }); } }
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
                                if (Math.abs(p.pos.x - e.pos.x) < e.radius + p.radius && Math.abs(p.pos.y - e.pos.y) < e.radius + p.radius) {
                                    if (player.modifiers?.explosiveShots && Math.random() < 0.2) {
                                        projectilesRef.current.push({ id: Math.random().toString(), type: 'projectile', projectileType: 'EXPLOSIVE', pos: { ...e.pos }, velocity: { x: 0, y: 0 }, radius: 80, color: '#ef4444', hp: 1, maxHp: 1, damage: p.damage * 1.5, duration: 10 });
                                        NewAudioManager.playCoinPing(); addFloatingText("BOOM!", e.pos.x, e.pos.y - 60, '#ef4444', 2.0); hitEnemy = true; break;
                                    }
                                    e.hp -= p.damage; e.hitFlash = 8;
                                    const pSpeed = Math.hypot(p.velocity.x, p.velocity.y);
                                    let kbStrength = 8 * (player.modifiers?.knockbackMult || 1.0); if (e.enemyType === 'TANK' || e.enemyType?.startsWith('BOSS') || (e.bossType && e.bossType !== BossType.NONE)) kbStrength *= 0.2; if (e.isElite) kbStrength *= 0.5;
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
                    propsRef.current,
                    (pos, color, count, speed, size) => spawnParticle(pos, color, count, speed),
                    infiniteHpRef.current // [FIX] Pass God Mode state
                );

                if (characterClass === CharacterClass.SAMURAI && player.isIaidoCharged) {
                    const activeSwords = projectilesRef.current.filter(p => p.projectileType === 'SPIRIT_SWORD');
                    if (activeSwords.length > 0) {
                        const s2Skill = CLASS_STATS[CharacterClass.SAMURAI].skills[1];
                        if (s2Skill) {
                            if (!player.cooldowns) player.cooldowns = {};
                            player.cooldowns[s2Skill.id] = now + s2Skill.cooldown;
                        }
                    }
                }

                // [V5] Ink Rider Duration Update
                const s1 = player.swordsmanState?.skill1;
                if (s1 && s1.active && s1.duration !== undefined) {
                    s1.duration -= rawDelta;
                    if (s1.duration <= 0) {
                        s1.active = false;
                        s1.duration = undefined;
                        if (player.modifiers?.speedMult) player.modifiers.speedMult /= 1.8;
                        addFloatingText("踏浪结束", player.pos.x, player.pos.y - 60, '#38bdf8', 1.0);
                    }
                    // [REMOVED] updateSpiritSwordsActive(combatCtx, timeScale);

                    // [NEW] Bullet Deflection
                    CombatSystem.checkProjectileDeflection(combatCtx);
                }

                // [MODIFIED] Altar Leveling System: Disable Auto Level Up
                // if (statsRef.current.xp >= statsRef.current.xpToNextLevel) { triggerLevelUp(); }
                if (statsRef.current.xp >= statsRef.current.xpToNextLevel) {
                    if (Math.floor(now / 5000) > Math.floor(lastTimeRef.current / 5000)) { // Notify every ~5s

                    }
                }

                const targetCamX = player.pos.x - INTERNAL_WIDTH / 2; const targetCamY = player.pos.y - INTERNAL_HEIGHT / 2; cameraRef.current.x += (targetCamX - cameraRef.current.x) * 0.1 * timeScale; cameraRef.current.y += (targetCamY - cameraRef.current.y) * 0.1 * timeScale; cameraRef.current.x = Math.max(0, Math.min(cameraRef.current.x, MAP_WIDTH * TILE_SIZE - INTERNAL_WIDTH)); cameraRef.current.y = Math.max(0, Math.min(cameraRef.current.y, MAP_HEIGHT * TILE_SIZE - INTERNAL_HEIGHT));

                ctx.fillStyle = currentPalette.BG; ctx.fillRect(0, 0, canvas.width, canvas.height);

                // --- START WORLD RENDER ---
                ctx.imageSmoothingEnabled = false; // [PERF] Disable smoothing to prevent seams and keep pixel-perfect look

                // 1. INK DOMAIN OVERLAY (Before World but over BG)
                if (inkDomain) {
                    RenderSystem.drawInkDomain(ctx, INTERNAL_WIDTH, INTERNAL_HEIGHT, timeRef.current);
                }

                if (statsRef.current.currentMapType === MapType.ICE_WORLD && statsRef.current.weather === WeatherType.NEON_NIGHT) { RenderSystem.drawAurora(ctx, timeRef.current); }
                ctx.save(); ctx.translate(-Math.floor(cameraRef.current.x) + shakeX, -Math.floor(cameraRef.current.y) + shakeY);
                const startCol = Math.floor(cameraRef.current.x / TILE_SIZE); const endCol = startCol + (INTERNAL_WIDTH / TILE_SIZE) + 1; const startRow = Math.floor(cameraRef.current.y / TILE_SIZE); const endRow = startRow + (INTERNAL_HEIGHT / TILE_SIZE) + 1;

                // ============================================
                // PHASE 1: RENDER WATER BODIES AS UNIFIED REGIONS
                // ============================================
                const waterRegions: { minX: number, minY: number, maxX: number, maxY: number }[] = [];
                const visitedWater = new Set<string>();

                for (let y = Math.max(0, startRow); y <= Math.min(MAP_HEIGHT - 1, endRow); y++) {
                    for (let x = Math.max(0, startCol); x <= Math.min(MAP_WIDTH - 1, endCol); x++) {
                        if (mapRef.current[y][x] === TileType.WATER && !visitedWater.has(`${x},${y} `)) {
                            let minWX = x, maxWX = x, minWY = y, maxWY = y;
                            const queue: [number, number][] = [[x, y]];
                            while (queue.length > 0) {
                                const [cx, cy] = queue.shift()!;
                                const key = `${cx},${cy} `;
                                if (visitedWater.has(key)) continue;
                                if (cx < 0 || cy < 0 || cx >= MAP_WIDTH || cy >= MAP_HEIGHT) continue;
                                if (mapRef.current[cy][cx] !== TileType.WATER) continue;
                                visitedWater.add(key);
                                minWX = Math.min(minWX, cx); maxWX = Math.max(maxWX, cx);
                                minWY = Math.min(minWY, cy); maxWY = Math.max(maxWY, cy);
                                queue.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
                            }
                            waterRegions.push({
                                minX: minWX * TILE_SIZE,
                                minY: minWY * TILE_SIZE,
                                maxX: (maxWX + 1) * TILE_SIZE,
                                maxY: (maxWY + 1) * TILE_SIZE
                            });
                        }
                    }
                }

                waterRegions.forEach(region => {
                    // SAFETY: Skip abnormally large water regions (prevents fullscreen water bug)
                    const regionW = region.maxX - region.minX;
                    const regionH = region.maxY - region.minY;
                    if (regionW > 4000 || regionH > 4000) {
                        console.warn('[RogueCanvas] Skipping oversized water region:', regionW, regionH);
                        return;
                    }

                    RenderSystem.drawEastSea(
                        ctx,
                        region.minX,
                        region.minY,
                        regionW,
                        regionH,
                        timeRef.current,
                        statsRef.current.weather
                    );
                });

                <MiniMap
                    isVisible={showMiniMap}
                    map={mapRef.current}
                    playerPos={playerRef.current.pos}
                    bossEntities={enemiesRef.current.filter(e => e.bossType && e.bossType !== BossType.NONE)}
                    decorations={decorationsRef.current}
                    props={propsRef.current} // [NEW] Pass props for Altars
                    mapType={statsRef.current.currentMapType}
                    weather={statsRef.current.weather}
                    onClose={() => setShowMiniMap(false)}
                />
                // ============================================
                // PHASE 2: RENDER NON-WATER TILES (Layer 1 - Ground)
                // ============================================
                for (let y = Math.max(0, startRow); y <= Math.min(MAP_HEIGHT - 1, endRow); y++) {
                    for (let x = Math.max(0, startCol); x <= Math.min(MAP_WIDTH - 1, endCol); x++) {
                        const tile = mapRef.current[y][x];
                        if (tile === TileType.WATER) continue;
                        const seed = mapSeedsRef.current[y][x];
                        const decoration = groundDecorationsRef.current[y][x];
                        // Render Base Only
                        drawTileDetail(ctx, x, y, tile, seed, decoration, currentPalette, timeRef.current, [], statsRef.current.weather, true);
                    }
                }

                // ============================================
                // PHASE 3: RENDER SPRITES (Layer 2 - Interactables & Decoration)
                // ============================================
                for (let y = Math.max(0, startRow); y <= Math.min(MAP_HEIGHT - 1, endRow); y++) {
                    for (let x = Math.max(0, startCol); x <= Math.min(MAP_WIDTH - 1, endCol); x++) {
                        const tile = mapRef.current[y][x];
                        if (tile === TileType.WATER) continue;
                        const seed = mapSeedsRef.current[y][x];
                        const decoration = groundDecorationsRef.current[y][x];
                        // Render Decor Only
                        RenderSystem.drawTileDetail(ctx, x, y, tile, seed, decoration, currentPalette, timeRef.current, puddlesRef.current, statsRef.current.weather, false, undefined, assets, true);
                    }
                }
                ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 1; ripplesRef.current.forEach(r => { ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke(); });

                const viewBuffer = 150; const minX = cameraRef.current.x - viewBuffer; const maxX = cameraRef.current.x + INTERNAL_WIDTH + viewBuffer; const minY = cameraRef.current.y - viewBuffer; const maxY = cameraRef.current.y + INTERNAL_HEIGHT + viewBuffer;
                const visibleEnemies = enemiesRef.current.filter(e => e.pos.x > minX && e.pos.x < maxX && e.pos.y > minY && e.pos.y < maxY);
                const visibleDecor = decorationsRef.current.filter(e => e.pos.x > minX && e.pos.x < maxX && e.pos.y > minY && e.pos.y < maxY);
                const visibleItems = itemsRef.current.filter(e => e.pos.x > minX && e.pos.x < maxX && e.pos.y > minY && e.pos.y < maxY);
                const visibleShrines = shrinesRef.current.filter(e => !e.shrineUsed && e.pos.x > minX && e.pos.x < maxX && e.pos.y > minY && e.pos.y < maxY);
                const visibleProps = propsRef.current.filter(e => e.propActive && e.pos.x > minX && e.pos.x < maxX && e.pos.y > minY && e.pos.y < maxY);
                const visibleBoats = boatsRef.current.filter(e => e.pos.x > minX && e.pos.x < maxX && e.pos.y > minY && e.pos.y < maxY);

                const renderList: Entity[] = [player, ...visibleEnemies, ...visibleDecor, ...visibleItems, ...visibleShrines, ...visibleProps, ...visibleBoats];
                if (portalRef.current) renderList.push(portalRef.current);
                for (let i = 0; i < particlesRef.current.length; i++) { if (particlesRef.current[i].type === 'player') renderList.push(particlesRef.current[i]); }
                renderList.sort((a, b) => a.pos.y - b.pos.y);
                renderList.forEach(e => {
                    if (e.type === 'tree') drawDetailedTree(ctx, e, currentPalette, timeRef.current, statsRef.current.currentMapType, assets);
                    else if (e.type === 'shrine') RenderSystem.drawShrine(ctx, e, timeRef.current);
                    else if (e.type === 'prop' && e.subtype === DecorationType.LEVEL_ALTAR) {
                        // [NEW] Level Up Altar Rendering
                        RenderSystem.drawLevelAltar(ctx, e.pos.x, e.pos.y, timeRef.current);
                    }
                    else if (e.type === 'player' && inkDomain) {
                        // --- VOID FORM RENDER ---
                        // Render as Void Dash always if moving or slashing
                        if ((player.dashTimer && player.dashTimer > 0) || player.omnislash?.active) {
                            RenderSystem.drawVoidDash(ctx, player, timeRef.current);
                        } else {
                            // [V5] Ink Rider Visuals
                            if (player.swordsmanState?.skill1?.active) {
                                RenderSystem.drawInkRider(ctx, player, timeRef.current);
                            }
                            RenderSystem.drawVoidPresence(ctx, player, timeRef.current);
                        }
                    }
                    else {
                        // [V5 Fix] Strict check for Ink Rider modifier
                        if (e.type === 'player' && player.swordsmanState?.skill1?.active && (player.modifiers as any)?.inkRider) {
                            RenderSystem.drawInkRider(ctx, player, timeRef.current);
                        }
                        RenderSystem.drawPixelSprite(ctx, e, currentPalette, timeRef.current, characterClass);
                    }
                });

                // Filter out invisible projectiles (like Ink Domain controller) for rendering
                const visibleProjectiles = projectilesRef.current.filter(p => (p.projectileType !== 'INK_DOMAIN' && p.projectileType !== 'FINALE_TRIGGER') && (p.projectileType === 'BEAM' || (p.pos.x > minX && p.pos.x < maxX && p.pos.y > minY && p.pos.y < maxY)));
                RenderSystem.batchRenderProjectiles(ctx, visibleProjectiles, timeRef.current, cameraRef.current);

                // ===== SAMURAI S2: STAR ARRAY WAVE RENDERING =====
                const s2State = player.swordsmanState?.skill2;
                if (s2State?.arrayLocked) {
                    // Get all STUCK blades for rendering wave connections
                    const stuckBlades = projectilesRef.current.filter(p =>
                        p.projectileType === 'SPIRIT_BLADE_V2' &&
                        p.ownerId === player.id &&
                        p.bladeState === 'STUCK'
                    );
                    if (stuckBlades.length >= 2) {
                        ctx.save();
                        ctx.strokeStyle = 'rgba(192, 132, 252, 0.4)';
                        ctx.lineWidth = 2;
                        ctx.setLineDash([4, 4]);
                        ctx.beginPath();
                        for (let i = 0; i < stuckBlades.length; i++) {
                            const p1 = stuckBlades[i].pos;
                            const p2 = stuckBlades[(i + 1) % stuckBlades.length].pos;
                            ctx.moveTo(p1.x, p1.y);
                            ctx.lineTo(p2.x, p2.y);
                        }
                        ctx.stroke();
                        ctx.restore();
                    }
                }

                // ===== XUANMEN VFX OVERLAYS =====
                // S1: Marked Enemy Indicator
                if (characterClass === CharacterClass.MAGE) {
                    enemiesRef.current.filter(e => e.markedByXuanmen && !e.deathTimer).forEach(e => {
                        ctx.save();
                        ctx.translate(e.pos.x, e.pos.y - e.radius - 20);
                        // Glow effect
                        ctx.shadowColor = '#fbbf24';
                        ctx.shadowBlur = 15;
                        ctx.fillStyle = '#fbbf24';
                        ctx.font = 'bold 16px serif';
                        ctx.textAlign = 'center';
                        ctx.fillText('定', 0, 0);
                        ctx.restore();
                    });

                    // S1 Aiming Cursor (Golden Crosshair)
                    if (player.skillState?.skillId === 'x1' && player.skillState.state === 'CHARGING') {
                        const mx = (mouseRef.current.x) + cameraRef.current.x;
                        const my = (mouseRef.current.y) + cameraRef.current.y;
                        ctx.save();
                        ctx.translate(mx, my);
                        ctx.strokeStyle = '#fbbf24';
                        ctx.lineWidth = 2;
                        ctx.shadowColor = '#fbbf24';
                        ctx.shadowBlur = 10;
                        // Crosshair
                        ctx.beginPath();
                        ctx.moveTo(-15, 0); ctx.lineTo(15, 0);
                        ctx.moveTo(0, -15); ctx.lineTo(0, 15);
                        ctx.stroke();
                        // Ring
                        ctx.beginPath();
                        ctx.arc(0, 0, 20, 0, Math.PI * 2);
                        ctx.stroke();
                        ctx.restore();
                    }

                    // S2 Aiming Cursor (Purple Reticle)
                    if (player.skillState?.skillId === 'x2' && player.skillState.state === 'AIMING' && player.s2TargetPos) {
                        ctx.save();
                        ctx.translate(player.s2TargetPos.x, player.s2TargetPos.y);
                        ctx.strokeStyle = '#a855f7';
                        ctx.lineWidth = 3;
                        ctx.shadowColor = '#a855f7';
                        ctx.shadowBlur = 15;
                        ctx.setLineDash([8, 8]);
                        // Circle
                        ctx.beginPath();
                        ctx.arc(0, 0, 80, 0, Math.PI * 2);
                        ctx.stroke();
                        // Inner cross
                        ctx.setLineDash([]);
                        ctx.beginPath();
                        ctx.moveTo(-10, 0); ctx.lineTo(10, 0);
                        ctx.moveTo(0, -10); ctx.lineTo(0, 10);
                        ctx.stroke();
                        ctx.restore();
                    }
                }
                // ===== END XUANMEN VFX OVERLAYS =====

                for (let i = particlesRef.current.length - 1; i >= 0; i--) {
                    const p = particlesRef.current[i];
                    if (p.type === 'player') { if (p.duration) p.duration -= timeScale; if (p.alpha) p.alpha -= 0.05 * timeScale; }
                    else if (p.particleType === 'LEAF') {
                        if (p.leafType === 'ORBIT') {
                            // [V5] 太极阵: 两圈叶子以相反方向旋转
                            const centerX = player.pos.x;
                            const centerY = player.pos.y;

                            p.orbitAngle = (p.orbitAngle || 0) + (p.orbitSpeed || 0.05) * timeScale;

                            const isInnerRing = (p.orbitRadius || 60) < 63;
                            const ySquash = isInnerRing ? 0.4 : 0.6;
                            const verticalOffset = isInnerRing ? -5 : 5;

                            p.pos.x = centerX + Math.cos(p.orbitAngle!) * (p.orbitRadius || 60);
                            p.pos.y = centerY + Math.sin(p.orbitAngle!) * (p.orbitRadius || 60) * ySquash + verticalOffset;

                            p.rotation = (p.rotation || 0) + 0.02 * timeScale;
                        }
                        else if (p.leafType === 'CHARGE_ORBIT') {
                            // [V5 Enhanced] Dynamic Iaido Charging Leaves
                            const minR = 50; // Final orbit radius (closer to player)
                            const chargeProgress = Math.min(1.0, (player.stationaryTimer || 0) / IAIDO_CHARGE_FRAMES);

                            // Spiral inward with easing
                            if (p.orbitRadius! > minR) {
                                const shrinkSpeed = 1.5 + chargeProgress * 2.5;
                                p.orbitRadius! -= shrinkSpeed * timeScale;
                            }

                            // Orbit speed: starts slow, accelerates with charge (reduced by 0.3)
                            const baseSpd = 0.08 * 0.7;
                            const maxSpd = 0.25 * 0.7;
                            const currentSpd = baseSpd + (maxSpd - baseSpd) * chargeProgress * chargeProgress;

                            // Update orbit angle
                            p.orbitAngle = (p.orbitAngle || 0) + currentSpd * timeScale;

                            // 3D effect: vertical bobbing
                            const verticalBob = Math.sin(p.orbitAngle! * 2 + (parseFloat(p.id.slice(-4)) || 0)) * 8 * (1 - chargeProgress * 0.5);

                            // Update position with bob
                            p.pos.x = player.pos.x + Math.cos(p.orbitAngle!) * p.orbitRadius!;
                            p.pos.y = player.pos.y + Math.sin(p.orbitAngle!) * p.orbitRadius! * 0.6 + verticalBob;

                            // Self-rotation (tumbling leaf effect)
                            p.rotation = (p.rotation || 0) + (0.1 + chargeProgress * 0.15) * timeScale;

                            // Scale pulsing near completion
                            if (chargeProgress > 0.8) {
                                p.scale = 1.0 + Math.sin(timeRef.current * 0.3) * 0.2;
                            }
                        }
                        else if (p.leafType === 'SUCTION') {
                            const dx = player.pos.x - p.pos.x;
                            const dy = player.pos.y - p.pos.y;
                            const dist = Math.sqrt(dx * dx + dy * dy);
                            if (dist > 10) {
                                p.pos.x += dx * 0.12 * timeScale;
                                p.pos.y += dy * 0.12 * timeScale;
                            } else {
                                p.duration = 0;
                            }
                        }
                    }
                    else if (p.particleType === 'DEBRIS') { p.rotation = (p.rotation || 0) + (p.rotationSpeed || 0.1) * timeScale; p.velocity.x *= 0.92; p.velocity.y *= 0.92; p.pos.x += p.velocity.x * timeScale; p.pos.y += p.velocity.y * timeScale; }
                    else { p.pos.x += p.velocity.x * timeScale; p.pos.y += p.velocity.y * timeScale; }
                    if (p.duration) p.duration -= timeScale; if (p.duration <= 0) particlesRef.current.splice(i, 1);
                }
                const visibleParticles = particlesRef.current.filter(p => p.pos.x > minX && p.pos.x < maxX && p.pos.y > minY && p.pos.y < maxY);
                RenderSystem.batchRenderParticles(ctx, visibleParticles, timeRef.current);

                if (weatherParticlesRef.current.length > 0) { ctx.fillStyle = statsRef.current.weather === WeatherType.NEON_NIGHT ? 'rgba(56, 189, 248, 0.6)' : 'rgba(255, 255, 255, 0.4)'; const windX = statsRef.current.weather === WeatherType.NEON_NIGHT ? 0.2 : -1.5; weatherParticlesRef.current.forEach(wp => { wp.y += wp.speed * timeScale * 0.1; wp.x += windX * timeScale; if (wp.y > INTERNAL_HEIGHT) { wp.y = -10; wp.x = Math.random() * INTERNAL_WIDTH; } if (wp.x < -10) wp.x = INTERNAL_WIDTH + 10; if (statsRef.current.weather === WeatherType.NEON_NIGHT) { const alpha = 0.5 + Math.sin(timeRef.current * 0.05 + wp.offset) * 0.5; ctx.globalAlpha = alpha; ctx.fillRect(wp.x, wp.y, 2, 2); } else { ctx.beginPath(); ctx.moveTo(wp.x, wp.y); ctx.lineTo(wp.x + windX * 5, wp.y + wp.len); ctx.stroke(); } ctx.globalAlpha = 1.0; }); }
                if (player.dashCooldownTimer && player.dashCooldownTimer > 0) { const w = 40; const h = 4; const pct = 1 - (player.dashCooldownTimer / 45); ctx.fillStyle = '#1e293b'; ctx.fillRect(player.pos.x - w / 2, player.pos.y + 35, w, h); ctx.fillStyle = '#bae6fd'; ctx.fillRect(player.pos.x - w / 2, player.pos.y + 35, w * pct, h); }
                ctx.font = '900 24px "Arial Black", sans-serif';
                ctx.textAlign = 'center';
                textsRef.current.forEach(t => {
                    ctx.globalAlpha = Math.min(1.0, t.life / 20);
                    ctx.fillStyle = 'black';
                    ctx.fillText(t.text, t.x + 2, t.y + 2);
                    ctx.fillStyle = t.color;
                    ctx.fillText(t.text, t.x, t.y);
                    ctx.globalAlpha = 1.0;
                    t.life -= timeScale;
                    t.x += t.velocity.x * timeScale;
                    t.y += t.velocity.y * timeScale;
                });
                textsRef.current = textsRef.current.filter(t => t.life > 0);

                ctx.restore();

                // 2. SHATTER EFFECT (Finale) - Screen Space
                if (shatterProgressRef.current > 0) {
                    RenderSystem.drawScreenShatter(ctx, INTERNAL_WIDTH, INTERNAL_HEIGHT, shatterProgressRef.current);
                }

                // --- END WORLD RENDER ---

                ctx.fillStyle = currentPalette.TINT; ctx.fillRect(0, 0, INTERNAL_WIDTH, INTERNAL_HEIGHT);

                if (Math.floor(timeRef.current) % 5 === 0) {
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
                }
            }; // End gameLoop

            animationFrameId = requestAnimationFrame(gameLoop);
            return () => cancelAnimationFrame(animationFrameId);
        }, [characterClass, isPaused, levelUpOptions, evolutionOptions]);

    return (
        <div className="relative w-full h-full">
            <canvas ref={canvasRef} className="block w-full h-full bg-slate-900" />

            {/* --- MAP TRANSITION OVERLAY --- */}
            {transition.active && (
                <div
                    className="absolute inset-0 bg-slate-950 z-[60] flex flex-col items-center justify-center transition-opacity duration-1000 pointer-events-auto"
                    style={{ opacity: transition.opacity }}
                >
                    <div className="relative">
                        <Anchor size={64} className="text-blue-400 mb-6 animate-bounce" />
                        <div className="absolute -inset-4 bg-blue-500/20 blur-xl rounded-full animate-pulse"></div>
                    </div>
                    <h2 className="text-3xl font-bold text-white tracking-widest uppercase mb-2 drop-shadow-lg">{transition.text}</h2>
                    <div className="w-64 h-1.5 bg-slate-800 rounded-full overflow-hidden mt-4 border border-slate-700">
                        <div className="h-full bg-blue-500 animate-[loading_1.5s_ease-in-out_infinite]" style={{ width: '50%' }}></div>
                    </div>
                </div>
            )}

            <div className="absolute bottom-32 left-6 z-50 pointer-events-auto flex flex-col items-start gap-2">
                {showSettings && (
                    <>
                        {/* Full Screen Dimmer for Settings */}
                        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[-1]" onClick={handleToggleSettings}></div>

                        <div className="bg-slate-900/95 border border-slate-600 p-4 rounded-lg shadow-xl w-60 animate-in slide-in-from-bottom-2 fade-in relative z-10">
                            <div className="flex justify-between items-center mb-3 pb-2 border-b border-slate-700">
                                <span className="text-xs font-bold text-slate-300 uppercase tracking-widest flex items-center gap-1"><Settings size={12} /> 系统设置</span>
                                <button onClick={handleToggleSettings} className="text-slate-400 hover:text-white"><X size={14} /></button>
                            </div>
                            <div className="mb-4">
                                <div className="flex justify-between text-[10px] text-gray-400 mb-2"><span className="flex items-center gap-1"><Disc size={10} /> 背景音乐源</span></div>
                                <div className="flex gap-2 mb-2">
                                    <button onClick={() => onSetBgmSource('INTERNAL')} className={`flex - 1 text - [10px] py - 1.5 rounded transition - all ${bgmSource === 'INTERNAL' ? 'bg-yellow-500 text-black font-bold shadow-sm' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'} `}>内置 (R&B)</button>
                                    <button onClick={() => onSetBgmSource('EXTERNAL')} className={`flex - 1 text - [10px] py - 1.5 rounded transition - all ${bgmSource === 'EXTERNAL' ? 'bg-yellow-500 text-black font-bold shadow-sm' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'} `}>本地 (MP3)</button>
                                </div>

                                {bgmSource === 'INTERNAL' ? (
                                    <div className="bg-slate-800/50 rounded p-2 mb-2 border border-slate-700 animate-in fade-in zoom-in duration-300">
                                        <div className="text-[10px] text-slate-400 uppercase tracking-wider font-bold mb-1 flex justify-between">
                                            <span>内置风格</span>
                                            <span className="text-yellow-500/80 text-[9px]">{internalBgmStyle === 'SPIRIT' ? 'SWORD' : 'POP'}</span>
                                        </div>
                                        <div className="flex gap-1">
                                            <button onClick={() => setInternalBgmStyle('SPIRIT')} className={`flex - 1 text - [9px] py - 1.5 rounded transition - all ${internalBgmStyle === 'SPIRIT' ? 'bg-yellow-500 text-black font-bold shadow-md ring-1 ring-yellow-400' : 'bg-slate-900/80 text-slate-500 hover:text-slate-300'} `}>剑魂 (激昂)</button>
                                            <button onClick={() => setInternalBgmStyle('SUNFLOWER')} className={`flex - 1 text - [9px] py - 1.5 rounded transition - all ${internalBgmStyle === 'SUNFLOWER' ? 'bg-yellow-500 text-black font-bold shadow-md ring-1 ring-yellow-400' : 'bg-slate-900/80 text-slate-500 hover:text-slate-300'} `}>向日葵 (轻快)</button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="bg-slate-800/50 rounded p-2 border border-slate-700 flex flex-col gap-2">
                                        <div className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">正在播放</div>
                                        <div className="text-xs text-yellow-400 font-mono truncate border-b border-slate-700 pb-1 mb-1" title={currentTrackName}>
                                            {currentTrackName}
                                        </div>
                                        <div className="flex justify-between items-center px-1">
                                            <button onClick={onPrevTrack} className="p-1 text-slate-400 hover:text-white hover:bg-slate-700 rounded transition-colors"><SkipBack size={14} /></button>
                                            <span className="text-[9px] text-slate-500">SWITCH</span>
                                            <button onClick={onNextTrack} className="p-1 text-slate-400 hover:text-white hover:bg-slate-700 rounded transition-colors"><SkipForward size={14} /></button>
                                        </div>
                                    </div>
                                )}
                            </div>
                            <div className="flex justify-between items-center mb-4"><span className="text-xs text-slate-400">静音</span><button onClick={onToggleMute} className="text-slate-200 hover:text-yellow-400">{isMuted ? <VolumeX size={16} className="text-red-400" /> : <Volume2 size={16} />}</button></div>
                            <div className="mb-3"><div className="flex justify-between text-[10px] text-gray-400 mb-1"><span className="flex items-center gap-1"><Music size={10} /> BGM 音量</span><span>{Math.round(bgmVolume * 100)}%</span></div>
                                <input type="range" min="0" max="1" step="0.05" value={bgmVolume} onChange={(e) => onSetBgmVolume(parseFloat(e.target.value))} className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-yellow-400" /></div>
                            <div className="mb-1"><div className="flex justify-between text-[10px] text-gray-400 mb-1"><span className="flex items-center gap-1"><Zap size={10} /> SFX 音量</span><span>{Math.round(sfxVolume * 100)}%</span></div>
                                <input type="range" min="0" max="1" step="0.05" value={sfxVolume} onChange={(e) => onSetSfxVolume(parseFloat(e.target.value))} className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-400" /></div>

                            {/* --- SANDBOX TOOLS --- */}
                            <div className="mt-4 pt-3 border-t border-slate-700">
                                <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider flex items-center gap-1 mb-2">
                                    <Zap size={10} /> Sandbox
                                </span>
                                <button
                                    onClick={() => setInfiniteHp(!infiniteHp)}
                                    className={`w-full flex items-center justify-between px-3 py-2 rounded transition-colors border text-xs mb-2 ${infiniteHp ? 'bg-yellow-500/30 border-yellow-400 text-yellow-200' : 'bg-slate-800 border-slate-600 text-slate-300 hover:bg-slate-700'}`}
                                >
                                    <span className="flex items-center gap-2 font-bold"><Anchor size={12} /> 无敌模式 (God Mode)</span>
                                    <div className={`w-2 h-2 rounded-full ${infiniteHp ? 'bg-yellow-400 shadow-[0_0_6px_rgba(250,204,21,0.8)]' : 'bg-slate-600'}`} />
                                </button>
                                <button
                                    onClick={() => setNoCooldown(!noCooldown)}
                                    className={`w-full flex items-center justify-between px-3 py-2 rounded transition-colors border text-xs ${noCooldown ? 'bg-indigo-500/30 border-indigo-400 text-indigo-200' : 'bg-slate-800 border-slate-600 text-slate-300 hover:bg-slate-700'}`}
                                >
                                    <span className="flex items-center gap-2 font-bold"><Zap size={12} /> 无冷却 (No CD)</span>
                                    <div className={`w-2 h-2 rounded-full ${noCooldown ? 'bg-indigo-400 shadow-[0_0_6px_rgba(129,140,248,0.8)]' : 'bg-slate-600'}`} />
                                </button>
                            </div>

                            {/* --- LEVEL CONTROL PANEL --- */}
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
                                        min={statsRef.current.level}
                                        max={100}
                                        className="flex-1 bg-transparent text-right text-sm font-mono font-bold text-white focus:outline-none"
                                        value={statsRef.current.level + pendingLevelUps}
                                        onChange={(e) => {
                                            const val = parseInt(e.target.value);
                                            if (!isNaN(val)) {
                                                const diff = Math.max(0, val - statsRef.current.level);
                                                setPendingLevelUps(diff);
                                            }
                                        }}
                                    />
                                </div>

                                {/* Quick Add Buttons */}
                                <div className="grid grid-cols-4 gap-1">
                                    <button onClick={() => setPendingLevelUps(p => p + 1)} className="bg-slate-700 hover:bg-slate-600 text-xs text-slate-200 py-1 rounded transition-colors">+1</button>
                                    <button onClick={() => setPendingLevelUps(p => p + 5)} className="bg-slate-700 hover:bg-slate-600 text-xs text-slate-200 py-1 rounded transition-colors">+5</button>
                                    <button onClick={() => setPendingLevelUps(p => p + 10)} className="bg-slate-700 hover:bg-slate-600 text-xs text-slate-200 py-1 rounded transition-colors">+10</button>
                                    <button onClick={() => setPendingLevelUps(0)} className="bg-red-900/50 hover:bg-red-900/80 text-xs text-red-200 py-1 rounded transition-colors">重置</button>
                                </div>
                            </div>
                        </div>
                    </>
                )}
                <button onClick={handleToggleSettings} className="bg-slate-800/80 hover:bg-slate-700 text-slate-200 p-2 rounded-full border border-slate-600 backdrop-blur-sm transition-all shadow-lg"><Settings size={20} className={showSettings ? "text-yellow-400" : ""} /></button>
            </div>
            {levelUpOptions && (<UpgradeModal options={levelUpOptions} onSelect={handleSelectUpgrade} title="系统升级" />)}
            {evolutionOptions && (<UpgradeModal options={evolutionOptions} onSelect={handleSelectEvolution} title="技能进化" />)}
            <div className="absolute inset-0 pointer-events-none">
                <UIOverlay
                    stats={statsRef.current}
                    characterClass={characterClass}
                    playerHp={statsRef.current.playerHp}
                    playerAmmo={playerAmmo}
                    playerMaxAmmo={playerRef.current.maxAmmo}
                    isReloading={isReloading}
                />
            </div>
        </div>
    );
};

export default RogueCanvas;
