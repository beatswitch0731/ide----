
import React, { useRef, useEffect, useState } from 'react';
import { TILE_SIZE, CLASS_STATS, MAP_WIDTH, MAP_HEIGHT, INTERNAL_WIDTH, INTERNAL_HEIGHT, MAP_PALETTES, SPRITE_PALETTES, ALL_UPGRADES, IAIDO_CHARGE_FRAMES, GUNNER_EVOLUTIONS, SAMURAI_EVOLUTIONS } from '../constants';
import { Vector2, TileType, Entity, CharacterClass, GameState, WeatherType, FloatingText, ItemType, MapType, Upgrade, Decoration, DecorationType, ShrineType, BossType, PropType, ElementalType } from '../types';
import { ChevronsUp, Settings, Volume2, VolumeX, Music, Zap, X, Disc, SkipForward, SkipBack, Anchor } from 'lucide-react';
import { audioManager } from '../services/audioSystem';
import NewAudioManager from '../services/AudioManager'; 
import UpgradeModal from './UpgradeModal';
import { generateMapData } from '../systems/mapSystem';
import { SpatialHash } from '../systems/spatialHash';
import * as RenderSystem from '../systems/renderSystem';
import * as CombatSystem from '../systems/combatSystem';
import { handleWindEndures } from '../systems/combatSystem';
import UIOverlay from './UIOverlay'; 

// New Systems
import { useGameInput } from '../hooks/useGameInput';
import * as PhysicsSystem from '../systems/physicsSystem';
import * as EnemySystem from '../systems/enemySystem';
import * as LootSystem from '../systems/lootSystem';
import * as BossSystem from '../systems/boss/bossSystem';
import * as EventSystem from '../systems/eventSystem'; // Import Event System
import { getBossForMap } from '../data/bosses/bossData';

interface GameCanvasProps {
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

const StoryCanvas: React.FC<GameCanvasProps> = ({ 
    characterClass, weather, isPaused, onTogglePause, onGameOver, onStatsUpdate,
    isMuted, onToggleMute, bgmVolume, onSetBgmVolume, sfxVolume, onSetSfxVolume,
    bgmSource, onSetBgmSource,
    currentTrackName, onNextTrack, onPrevTrack
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [showSettings, setShowSettings] = useState(false);
  
  // Transition State
  const [transition, setTransition] = useState<{ active: boolean, opacity: number, text: string }>({ active: false, opacity: 0, text: '' });
  const isTransitioningRef = useRef<boolean>(false);
  
  const statsRef = useRef<GameState>({
    isPlaying: true, isPaused: false, isGameOver: false, score: 0, wave: 1, enemiesKilled: 0, timeElapsed: 0, level: 1, xp: 0, xpToNextLevel: 100, weather: weather, playerHp: CLASS_STATS[characterClass].maxHp, playerMaxHp: CLASS_STATS[characterClass].maxHp, activeCooldowns: {0:0, 1:0, 2:0, 3:0}, currentDamage: CLASS_STATS[characterClass].damage, currentMapType: MapType.GRASSLAND, bossHp: 0, bossMaxHp: 0, dashCooldownPct: 100, activeEvent: null
  });

  const playerRef = useRef<Entity>({
    id: 'player', type: 'player', pos: { x: MAP_WIDTH * TILE_SIZE / 2, y: MAP_HEIGHT * TILE_SIZE / 2 }, velocity: { x: 0, y: 0 }, radius: 20, color: CLASS_STATS[characterClass].color, hp: CLASS_STATS[characterClass].maxHp, maxHp: CLASS_STATS[characterClass].maxHp, animFrame: 0, hitFlash: 0, attackAnim: 0, maxAttackAnim: 0, chargeTimer: 0, cooldowns: {}, buffs: {}, vampiricCharges: 0, facing: 1, onBoat: false, onRealmBoat: false, dashTimer: 0, dashCooldownTimer: 0, maxDashTimer: 10, dashDir: {x:0, y:0}, stationaryTimer: 0, isIaidoCharged: false, footstepTimer: 0, funnelCooldowns: [], 
    modifiers: { 
        damageMult: 1.0, fireRateMult: 1.0, speedMult: 1.0, rangeMult: 1.0, maxHpMult: 1.0, extraProjectiles: 0, blockChance: 0, executionThreshold: 0, funnelCount: 0, funnelFireRateMult: 1.0, funnelElectricChance: 0, funnelBurnChance: 0, knockbackMult: 1.0, ricochetCount: 0,
        iaidoMultiplier: 0
    },
    ammo: 14, maxAmmo: 14, reloading: false, reloadTimer: 0, quickDrawStacks: 0, quickReloadBuffTimer: 0
  });

  // Entities & World
  const boatsRef = useRef<Entity[]>([]); 
  const portalRef = useRef<Entity | null>(null);
  const particlesRef = useRef<Entity[]>([]);
  const itemsRef = useRef<Entity[]>([]); // Kept for loot from chests, but no drops from enemies
  const decorationsRef = useRef<Entity[]>([]);
  const shrinesRef = useRef<Entity[]>([]);
  const propsRef = useRef<Entity[]>([]); 
  const textsRef = useRef<FloatingText[]>([]);
  
  // World Details
  const weatherParticlesRef = useRef<{x: number, y: number, speed: number, len: number, offset: number}[]>([]);
  const puddlesRef = useRef<{x: number, y: number, w: number, h: number}[]>([]);
  const ripplesRef = useRef<{x: number, y: number, r: number, maxR: number, life: number}[]>([]); 
  const lightShaftsRef = useRef<{x: number, width: number, alpha: number, speed: number}[]>([]);
  const groundDecorationsRef = useRef<Decoration[][]>([]);
  const mapRef = useRef<TileType[][]>([]);
  const mapSeedsRef = useRef<number[][]>([]);

  // Loop State
  const cameraRef = useRef<Vector2>({ x: 0, y: 0 });
  const shakeRef = useRef<number>(0); 
  const lastTimeRef = useRef<number>(Date.now());
  const timeRef = useRef<number>(0); 

  // Audio Init
  useEffect(() => {
    NewAudioManager.init();
    NewAudioManager.setSfxVolume(sfxVolume);
    NewAudioManager.setBgmVolume(bgmVolume);
    return () => { NewAudioManager.stopBGM(); };
  }, []);

  useEffect(() => { if (bgmSource === 'INTERNAL') NewAudioManager.startSunflowerBGM(); else NewAudioManager.stopBGM(); }, [bgmSource]);
  useEffect(() => { NewAudioManager.setMuted(isMuted); }, [isMuted]);
  useEffect(() => { NewAudioManager.setSfxVolume(sfxVolume); }, [sfxVolume]);
  useEffect(() => { NewAudioManager.setBgmVolume(bgmVolume); }, [bgmVolume]);

  // --- HELPERS ---
  const addFloatingText = (text: string, x: number, y: number, color: string, scale: number = 1) => {
      textsRef.current.push({ id: Math.random().toString(), text, x, y, color, life: 90, maxLife: 90, velocity: { x: (Math.random() - 0.5) * 1, y: -1.5 - Math.random() * scale } });
  };
  const triggerShake = (intensity: number, duration: number) => { shakeRef.current = Math.max(shakeRef.current, intensity); };
  
  const spawnParticle = (pos: Vector2, color: string, count: number, speed: number, size: number = 3) => {
    for (let i = 0; i < count; i++) { const angle = Math.random() * Math.PI * 2; const vel = Math.random() * speed; particlesRef.current.push({ id: Math.random().toString(), type: 'particle', pos: { ...pos }, velocity: { x: Math.cos(angle) * vel, y: Math.sin(angle) * vel }, radius: Math.random() * size + 1, color: color, hp: 0, maxHp: 0, duration: 20 + Math.random() * 20, maxDuration: 40 }); }
  };

  const initWeatherParticles = () => {
    weatherParticlesRef.current = []; lightShaftsRef.current = [];
    if (weather === WeatherType.RAIN) { for(let i=0; i<300; i++) weatherParticlesRef.current.push({ x: Math.random() * INTERNAL_WIDTH, y: Math.random() * INTERNAL_HEIGHT, speed: 25 + Math.random() * 10, len: 20 + Math.random() * 10, offset: Math.random() * 100 }); }
    else if (weather === WeatherType.NEON_NIGHT) { for(let i=0; i<60; i++) weatherParticlesRef.current.push({ x: Math.random() * INTERNAL_WIDTH, y: Math.random() * INTERNAL_HEIGHT, speed: 0.2 + Math.random() * 0.4, len: 2, offset: Math.random() * 100 }); }
    else if (weather === WeatherType.SUNNY) { for(let i=0; i<8; i++) lightShaftsRef.current.push({ x: Math.random() * INTERNAL_WIDTH, width: 80 + Math.random() * 150, alpha: 0.1 + Math.random() * 0.15, speed: 0.05 + Math.random() * 0.1 }); }
  };

  const generateMap = (mapType: MapType) => {
    const data = generateMapData(mapType, weather);
    mapRef.current = data.map; mapSeedsRef.current = data.seeds; decorationsRef.current = data.trees; puddlesRef.current = data.puddles; groundDecorationsRef.current = data.groundDetails; shrinesRef.current = data.shrines; 
    boatsRef.current = data.boats; // Multiple boats
    ripplesRef.current = []; 
    propsRef.current = data.props || []; 
    initWeatherParticles();
  };

  // --- ACTIONS ---
  const handleTriggerSkill = (slot: number) => {
    // No combat in Story Canvas
  };

  const handleTriggerDash = () => {
      const player = playerRef.current; 
      if (player.dashCooldownTimer && player.dashCooldownTimer > 0) return; 
      if (player.dashTimer && player.dashTimer > 0) return;
      
      const dashSpeed = 15; 
      let dirX = 0; let dirY = 0; 
      if (keysRef.current.has('KeyW') || keysRef.current.has('ArrowUp')) dirY -= 1; 
      if (keysRef.current.has('KeyS') || keysRef.current.has('ArrowDown')) dirY += 1; 
      if (keysRef.current.has('KeyA') || keysRef.current.has('ArrowLeft')) dirX -= 1; 
      if (keysRef.current.has('KeyD') || keysRef.current.has('ArrowRight')) dirX += 1;
      
      if (dirX === 0 && dirY === 0) dirX = player.facing || 1; 
      else { const len = Math.sqrt(dirX*dirX + dirY*dirY); dirX /= len; dirY /= len; }
      
      player.dashTimer = player.maxDashTimer; 
      player.dashCooldownTimer = 45; 
      player.dashDir = { x: dirX * dashSpeed, y: dirY * dashSpeed }; 
      audioManager.playDash(); 
      spawnParticle(player.pos, '#fff', 5, 2);
  };

  const handleInteract = () => {
    const player = playerRef.current;
    
    // Portal
    if (portalRef.current && Math.hypot(player.pos.x - portalRef.current.pos.x, player.pos.y - portalRef.current.pos.y) < 80) { 
        triggerShake(20, 30); audioManager.playPortal(); statsRef.current.currentMapType = MapType.ICE_WORLD; generateMap(MapType.ICE_WORLD); player.pos = { x: TILE_SIZE * 4, y: TILE_SIZE * 4 }; portalRef.current = null; itemsRef.current = []; addFloatingText("欢迎来到极寒废土", player.pos.x, player.pos.y - 50, '#bae6fd', 2); 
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
        
        // Spawn loot only (no combat logic attached)
        for(let i=0; i<5; i++) {
            LootSystem.spawnItem(itemsRef.current, {x: chest.pos.x + (Math.random()-0.5)*30, y: chest.pos.y + (Math.random()-0.5)*30});
        }
        addFloatingText("宝藏!", chest.pos.x, chest.pos.y - 40, '#facc15', 1.5);
        spawnParticle(chest.pos, '#facc15', 20, 5);
        propsRef.current.splice(interactablePropIndex, 1);
        return;
    }

    // Boss Altar
    // Removed Boss Altar interaction for Story Mode Canvas
  };

  // --- USE HOOKS ---
  const { keysRef, mouseRef } = useGameInput(
    canvasRef, isPaused, null, null, onTogglePause, characterClass, playerRef,
    addFloatingText, audioManager, handleTriggerSkill, handleTriggerDash, handleInteract, cameraRef
  );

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
                  velocity: {x:0, y:0}, radius: 30, color: '#8b4513', hp: 999, maxHp: 999,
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
          setShowSettings(false);
          statsRef.current.isPaused = false; 
      } else {
          setShowSettings(true);
          statsRef.current.isPaused = true; 
      }
  };

  // Initial Map
  useEffect(() => { generateMap(MapType.GRASSLAND); lastTimeRef.current = Date.now(); }, [characterClass, isPaused]);

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return; const ctx = canvas.getContext('2d', { alpha: false }); if (!ctx) return; canvas.width = INTERNAL_WIDTH; canvas.height = INTERNAL_HEIGHT; let animationFrameId: number; lastTimeRef.current = Date.now();

    const gameLoop = () => {
        const now = Date.now(); 
        
        animationFrameId = requestAnimationFrame(gameLoop);

        if (statsRef.current.isGameOver) return; 
        if (isPaused || statsRef.current.isPaused) return;
        
        if (isTransitioningRef.current) return;

        const rawDelta = now - lastTimeRef.current; lastTimeRef.current = now; const timeScale = Math.min(rawDelta / 16.667, 4.0);
        
        timeRef.current += timeScale; const currentPalette = MAP_PALETTES[statsRef.current.currentMapType][statsRef.current.weather];
        if(shakeRef.current > 0) shakeRef.current *= Math.pow(0.9, timeScale); const shakeX = (Math.random() - 0.5) * shakeRef.current; const shakeY = (Math.random() - 0.5) * shakeRef.current;
        
        // No combat systems or enemy spawns here

        const player = playerRef.current;
        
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
                     
                     player.velocity = {x:0, y:0};
                     
                     if (Math.random() > 0.95) addFloatingText("这艘船无法穿越虚空风暴", player.pos.x, player.pos.y - 50, '#ef4444');
                }
            }
        }

        if (player.dashCooldownTimer && player.dashCooldownTimer > 0) { player.dashCooldownTimer -= timeScale; }
        if (statsRef.current.weather === WeatherType.RAIN && Math.random() > 0.8) { const rx = Math.random() * MAP_WIDTH * TILE_SIZE; const ry = Math.random() * MAP_HEIGHT * TILE_SIZE; const tileX = Math.floor(rx/TILE_SIZE); const tileY = Math.floor(ry/TILE_SIZE); if (mapRef.current[tileY]?.[tileX] === TileType.WATER || puddlesRef.current.some(p => rx > p.x && rx < p.x + p.w && ry > p.y && ry < p.y + p.h)) { ripplesRef.current.push({x: rx, y: ry, r: 0, maxR: 5 + Math.random()*5, life: 20}); } }
        const pTileX = Math.floor(player.pos.x/TILE_SIZE); const pTileY = Math.floor(player.pos.y/TILE_SIZE); const inWater = mapRef.current[pTileY]?.[pTileX] === TileType.WATER; const inPuddle = !inWater && puddlesRef.current.some(p => player.pos.x > p.x && player.pos.x < p.x+p.w && player.pos.y > p.y && player.pos.y < p.y+p.h); if ((inWater || inPuddle) && (Math.abs(player.velocity.x) > 0.1 || Math.abs(player.velocity.y) > 0.1) && Math.floor(timeRef.current) % 5 === 0) { ripplesRef.current.push({x: player.pos.x, y: player.pos.y + 10, r: 0, maxR: 10, life: 30}); } 
        for (let i = ripplesRef.current.length - 1; i >= 0; i--) { const r = ripplesRef.current[i]; r.r += 0.2 * timeScale; r.life -= timeScale; if (r.life <= 0) ripplesRef.current.splice(i, 1); }

        PhysicsSystem.updatePlayerMovement(player, keysRef, mouseRef, cameraRef, mapRef.current, statsRef.current.currentMapType, decorationsRef.current, null, puddlesRef.current, ripplesRef.current, timeRef.current, timeScale, [], audioManager, CLASS_STATS[characterClass]);
        
        // --- DASH EFFECT ---
        if (player.dashTimer && player.dashTimer > 0) {
            // Visuals (Throttled for performance)
            if (Math.floor(timeRef.current) % 3 === 0) {
                 if (characterClass === CharacterClass.GUNNER) { particlesRef.current.push({ id: Math.random().toString(), type: 'player', pos: { ...player.pos }, velocity: {x:0,y:0}, radius: player.radius, color: '#fff', hp: 0, maxHp: 0, duration: 12, alpha: 0.3, facing: player.facing, attackAnim: player.attackAnim }); spawnParticle({x: player.pos.x, y: player.pos.y + 10}, '#d6d3d1', 2, 1, 3); } 
                 else if (characterClass === CharacterClass.MAGE) { particlesRef.current.push({ id: Math.random().toString(), type: 'player', pos: { ...player.pos }, velocity: {x:0,y:0}, radius: player.radius, color: '#a855f7', hp: 0, maxHp: 0, duration: 12, alpha: 0.4, facing: player.facing }); } 
                 else { particlesRef.current.push({ id: Math.random().toString(), type: 'particle', pos: { ...player.pos }, velocity: {x:0,y:0}, radius: 20, color: '#fff', hp: 0, maxHp: 0, duration: 15, alpha: 0.5, particleType: 'SLASH' }); }
            }
        }

        const worldMouseX = mouseRef.current.x + cameraRef.current.x; if (worldMouseX < player.pos.x) player.facing = -1; else player.facing = 1; 
        
        // Loot update
        LootSystem.updateItems(itemsRef.current, player, timeScale, statsRef.current, addFloatingText, audioManager, now);

        const targetCamX = player.pos.x - INTERNAL_WIDTH / 2; const targetCamY = player.pos.y - INTERNAL_HEIGHT / 2; cameraRef.current.x += (targetCamX - cameraRef.current.x) * 0.1 * timeScale; cameraRef.current.y += (targetCamY - cameraRef.current.y) * 0.1 * timeScale; cameraRef.current.x = Math.max(0, Math.min(cameraRef.current.x, MAP_WIDTH * TILE_SIZE - INTERNAL_WIDTH)); cameraRef.current.y = Math.max(0, Math.min(cameraRef.current.y, MAP_HEIGHT * TILE_SIZE - INTERNAL_HEIGHT));
        
        ctx.fillStyle = currentPalette.BG; ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // --- START WORLD RENDER ---
        if (statsRef.current.currentMapType === MapType.ICE_WORLD && statsRef.current.weather === WeatherType.NEON_NIGHT) { RenderSystem.drawAurora(ctx, timeRef.current); }
        ctx.save(); ctx.translate(-Math.floor(cameraRef.current.x) + shakeX, -Math.floor(cameraRef.current.y) + shakeY);
        const startCol = Math.floor(cameraRef.current.x / TILE_SIZE); const endCol = startCol + (INTERNAL_WIDTH / TILE_SIZE) + 1; const startRow = Math.floor(cameraRef.current.y / TILE_SIZE); const endRow = startRow + (INTERNAL_HEIGHT / TILE_SIZE) + 1; 
        for (let y = Math.max(0, startRow); y <= Math.min(MAP_HEIGHT - 1, endRow); y++) { for (let x = Math.max(0, startCol); x <= Math.min(MAP_WIDTH - 1, endCol); x++) { const tile = mapRef.current[y][x]; const seed = mapSeedsRef.current[y][x]; const decoration = groundDecorationsRef.current[y][x]; RenderSystem.drawTileDetail(ctx, x, y, tile, seed, decoration, currentPalette, timeRef.current, puddlesRef.current, statsRef.current.weather); } }
        ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 1; ripplesRef.current.forEach(r => { ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI*2); ctx.stroke(); });

        const viewBuffer = 150; const minX = cameraRef.current.x - viewBuffer; const maxX = cameraRef.current.x + INTERNAL_WIDTH + viewBuffer; const minY = cameraRef.current.y - viewBuffer; const maxY = cameraRef.current.y + INTERNAL_HEIGHT + viewBuffer;
        
        const visibleDecor = decorationsRef.current.filter(e => e.pos.x > minX && e.pos.x < maxX && e.pos.y > minY && e.pos.y < maxY);
        const visibleItems = itemsRef.current.filter(e => e.pos.x > minX && e.pos.x < maxX && e.pos.y > minY && e.pos.y < maxY);
        const visibleShrines = shrinesRef.current.filter(e => !e.shrineUsed && e.pos.x > minX && e.pos.x < maxX && e.pos.y > minY && e.pos.y < maxY);
        const visibleProps = propsRef.current.filter(e => e.propActive && e.pos.x > minX && e.pos.x < maxX && e.pos.y > minY && e.pos.y < maxY);
        const visibleBoats = boatsRef.current.filter(e => e.pos.x > minX && e.pos.x < maxX && e.pos.y > minY && e.pos.y < maxY);
        
        const renderList: Entity[] = [player, ...visibleDecor, ...visibleItems, ...visibleShrines, ...visibleProps, ...visibleBoats];
        if(portalRef.current) renderList.push(portalRef.current);
        for(let i=0; i<particlesRef.current.length; i++) { if(particlesRef.current[i].type === 'player') renderList.push(particlesRef.current[i]); }
        renderList.sort((a, b) => a.pos.y - b.pos.y); 
        renderList.forEach(e => { 
            if (e.type === 'tree') RenderSystem.drawDetailedTree(ctx, e, currentPalette, timeRef.current, statsRef.current.currentMapType); 
            else if (e.type === 'shrine') RenderSystem.drawShrine(ctx, e, timeRef.current); 
            else if (e.type === 'player') {
                RenderSystem.drawVoidPresence(ctx, player, timeRef.current);
            }
            else RenderSystem.drawPixelSprite(ctx, e, currentPalette, timeRef.current, characterClass); 
        });
        
        for (let i = particlesRef.current.length - 1; i >= 0; i--) { 
             const p = particlesRef.current[i]; 
             if (p.type === 'player') { if (p.duration) p.duration -= timeScale; if(p.alpha) p.alpha -= 0.05 * timeScale; }
             else if (p.particleType === 'DEBRIS') { p.rotation = (p.rotation || 0) + (p.rotationSpeed || 0.1) * timeScale; p.velocity.x *= 0.92; p.velocity.y *= 0.92; p.pos.x += p.velocity.x * timeScale; p.pos.y += p.velocity.y * timeScale; } 
             else { p.pos.x += p.velocity.x * timeScale; p.pos.y += p.velocity.y * timeScale; }
             if (p.duration) p.duration -= timeScale; if (p.duration <= 0) particlesRef.current.splice(i, 1);
        }
        const visibleParticles = particlesRef.current.filter(p => p.pos.x > minX && p.pos.x < maxX && p.pos.y > minY && p.pos.y < maxY);
        RenderSystem.batchRenderParticles(ctx, visibleParticles, timeRef.current);
        
        if (weatherParticlesRef.current.length > 0) { ctx.fillStyle = statsRef.current.weather === WeatherType.NEON_NIGHT ? 'rgba(56, 189, 248, 0.6)' : 'rgba(255, 255, 255, 0.4)'; const windX = statsRef.current.weather === WeatherType.NEON_NIGHT ? 0.2 : -1.5; weatherParticlesRef.current.forEach(wp => { wp.y += wp.speed * timeScale * 0.1; wp.x += windX * timeScale; if (wp.y > INTERNAL_HEIGHT) { wp.y = -10; wp.x = Math.random() * INTERNAL_WIDTH; } if (wp.x < -10) wp.x = INTERNAL_WIDTH + 10; if (statsRef.current.weather === WeatherType.NEON_NIGHT) { const alpha = 0.5 + Math.sin(timeRef.current * 0.05 + wp.offset) * 0.5; ctx.globalAlpha = alpha; ctx.fillRect(wp.x, wp.y, 2, 2); } else { ctx.beginPath(); ctx.moveTo(wp.x, wp.y); ctx.lineTo(wp.x + windX * 5, wp.y + wp.len); ctx.stroke(); } ctx.globalAlpha = 1.0; }); }
        if (player.dashCooldownTimer && player.dashCooldownTimer > 0) { const w = 40; const h = 4; const pct = 1 - (player.dashCooldownTimer / 45); ctx.fillStyle = '#1e293b'; ctx.fillRect(player.pos.x - w/2, player.pos.y + 35, w, h); ctx.fillStyle = '#bae6fd'; ctx.fillRect(player.pos.x - w/2, player.pos.y + 35, w * pct, h); }
        ctx.font = '900 24px "Arial Black", sans-serif'; ctx.textAlign = 'center'; textsRef.current.forEach(t => { ctx.globalAlpha = Math.min(1.0, t.life / 20); ctx.fillStyle = 'black'; ctx.fillText(t.text, t.x + 2, t.y + 2); ctx.fillStyle = t.color; ctx.fillText(t.text, t.x, t.y); ctx.globalAlpha = 1.0; t.life -= timeScale; t.x += t.velocity.x * timeScale; t.y += t.velocity.y * timeScale; }); textsRef.current = textsRef.current.filter(t => t.life > 0);
        
        ctx.restore();
        
        // --- END WORLD RENDER ---

        ctx.fillStyle = currentPalette.TINT; ctx.fillRect(0, 0, INTERNAL_WIDTH, INTERNAL_HEIGHT);
        
        if (Math.floor(timeRef.current) % 5 === 0) { 
            const cds: Record<number, number> = {}; 
            statsRef.current.activeCooldowns = cds; 
            onStatsUpdate({...statsRef.current}); 
        }
    };

    animationFrameId = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(animationFrameId);
  }, [characterClass, isPaused]);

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
                    <div className="h-full bg-blue-500 animate-[loading_1.5s_ease-in-out_infinite]" style={{width: '50%'}}></div>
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
                      <span className="text-xs font-bold text-slate-300 uppercase tracking-widest flex items-center gap-1"><Settings size={12}/> 系统设置</span>
                      <button onClick={handleToggleSettings} className="text-slate-400 hover:text-white"><X size={14} /></button>
                    </div>
                    <div className="mb-4">
                        <div className="flex justify-between text-[10px] text-gray-400 mb-2"><span className="flex items-center gap-1"><Disc size={10}/> 背景音乐源</span></div>
                        <div className="flex gap-2 mb-2">
                            <button onClick={() => onSetBgmSource('INTERNAL')} className={`flex-1 text-[10px] py-1.5 rounded transition-all ${bgmSource === 'INTERNAL' ? 'bg-yellow-500 text-black font-bold shadow-sm' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}>内置 (R&B)</button>
                            <button onClick={() => onSetBgmSource('EXTERNAL')} className={`flex-1 text-[10px] py-1.5 rounded transition-all ${bgmSource === 'EXTERNAL' ? 'bg-yellow-500 text-black font-bold shadow-sm' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}>本地 (MP3)</button>
                        </div>
                        {bgmSource === 'EXTERNAL' && (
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
                    <div className="mb-3"><div className="flex justify-between text-[10px] text-gray-400 mb-1"><span className="flex items-center gap-1"><Music size={10}/> BGM 音量</span><span>{Math.round(bgmVolume * 100)}%</span></div>
                    <input type="range" min="0" max="1" step="0.05" value={bgmVolume} onChange={(e) => onSetBgmVolume(parseFloat(e.target.value))} className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-yellow-400" /></div>
                    <div className="mb-1"><div className="flex justify-between text-[10px] text-gray-400 mb-1"><span className="flex items-center gap-1"><Zap size={10}/> SFX 音量</span><span>{Math.round(sfxVolume * 100)}%</span></div>
                    <input type="range" min="0" max="1" step="0.05" value={sfxVolume} onChange={(e) => onSetSfxVolume(parseFloat(e.target.value))} className="w-full h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-400" /></div>
                </div>
                </>
            )}
            <button onClick={handleToggleSettings} className="bg-slate-800/80 hover:bg-slate-700 text-slate-200 p-2 rounded-full border border-slate-600 backdrop-blur-sm transition-all shadow-lg"><Settings size={20} className={showSettings ? "text-yellow-400" : ""} /></button>
        </div>
        <div className="absolute inset-0 pointer-events-none">
            <UIOverlay 
                stats={statsRef.current}
                characterClass={characterClass}
                playerHp={statsRef.current.playerHp}
                playerAmmo={14}
                playerMaxAmmo={14}
                isReloading={false}
            />
        </div>
    </div>
  );
};

export default StoryCanvas;
