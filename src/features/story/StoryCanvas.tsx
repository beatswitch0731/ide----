
import React, { useState, useEffect, useRef } from 'react';
import { CharacterClass, GameState, WeatherType, MapType, Entity, TileType, QuestStep, DialogueLine, InteractionMenuState, InteractionOption, StoryRegion, StoryNPC, PlayerProfile, GameMode, FloatingText, DecorationType, BuildingType } from '../../types';
import { generateMapData } from '../../systems/mapSystem';
import * as RenderSystem from '../../systems/renderSystem';
import * as PhysicsSystem from '../../systems/physicsSystem';
import * as CombatSystem from '../../systems/combatSystem';
import { updateNPCBehavior } from '../../systems/aiSystem'; 
import { worldTime } from '../../services/worldTime'; 
import { useGameInput } from '../../hooks/useGameInput';
import { audioManager } from '../../services/audioSystem';
import { npcManager } from '../../services/npcManager';
import { storyAgent } from '../../services/storyAgent'; 
import { saveManager } from '../../services/saveManager'; 
import { MAP_WIDTH, MAP_HEIGHT, TILE_SIZE, INTERNAL_WIDTH, INTERNAL_HEIGHT, CLASS_STATS, MAP_PALETTES, SPRITE_PALETTES } from '../../constants';
import { CAMPAIGN_STEPS, LOCATIONS } from '../../data/storyCampaign';
import { Play, Scroll, Clock, Sun, Moon, Loader2, Save, Trash2, Pause, LogOut, ChevronRight, Eye } from 'lucide-react';

// --- STORY MODE SPECIFIC BALANCING ---
const STORY_STATS = {
    PLAYER_DAMAGE: 20, 
    DUMMY_HP: 3,       
    DUMMY_DAMAGE_CAP: 1, 
    SCOUT_HP: 100,     
    BOSS_HP: 500       
};

// CASINO SHOUTS
const CASINO_SHOUTS = ["大！", "小！", "给老子开！", "他奶奶的！", "通吃！", "财神爷保佑！", "梭哈！", "赢了！"];

interface StoryModeProps {
    characterClass: CharacterClass;
    onExit: () => void;
}

const StoryMode: React.FC<StoryModeProps> = ({ characterClass, onExit }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const bgImageRef = useRef<HTMLImageElement | null>(null);
    const [currentTimeString, setCurrentTimeString] = useState("08:00");
    const [currentChineseTime, setCurrentChineseTime] = useState("辰时");
    const [aiGenerating, setAiGenerating] = useState(false);
    const [isPaused, setIsPaused] = useState(false);
    const [isSpiritualSenseActive, setIsSpiritualSenseActive] = useState(false);
    
    // Zoom Control
    const zoomRef = useRef<number>(1.0);

    // --- GAME STATE ---
    const statsRef = useRef<GameState>({
        isPlaying: true, isPaused: false, isGameOver: false, score: 0, wave: 0, enemiesKilled: 0, timeElapsed: 0, 
        level: 1, xp: 0, xpToNextLevel: 100, weather: WeatherType.SUNNY, 
        playerHp: CLASS_STATS[characterClass].maxHp, playerMaxHp: CLASS_STATS[characterClass].maxHp, 
        activeCooldowns: {}, currentDamage: CLASS_STATS[characterClass].damage, currentMapType: MapType.GRASSLAND, 
        bossHp: 0, bossMaxHp: 0, dashCooldownPct: 100, activeEvent: null
    });

    const playerRef = useRef<Entity>({
        id: 'player', type: 'player', pos: { ...LOCATIONS.SPAWN }, velocity: { x: 0, y: 0 }, 
        radius: 20, color: CLASS_STATS[characterClass].color, hp: CLASS_STATS[characterClass].maxHp, maxHp: CLASS_STATS[characterClass].maxHp, 
        facing: 1, modifiers: { damageMult: 1, speedMult: 1, rangeMult: 1, fireRateMult: 1, maxHpMult: 1, extraProjectiles: 0 }
    });

    const [questState, setQuestState] = useState<{
        currentStepId: string | null;
        dialogueQueue: DialogueLine[];
        isDialogueOpen: boolean;
    }>({
        currentStepId: 'INTRO',
        dialogueQueue: [],
        isDialogueOpen: false
    });

    const [interactionMenu, setInteractionMenu] = useState<InteractionMenuState>({
        isOpen: false,
        targetId: null,
        options: [],
        selectedIndex: 0
    });

    // World Entities
    const enemiesRef = useRef<Entity[]>([]);
    const npcsRef = useRef<Entity[]>([]);
    const projectilesRef = useRef<Entity[]>([]);
    const particlesRef = useRef<Entity[]>([]);
    const textsRef = useRef<FloatingText[]>([]); 
    const mapRef = useRef<TileType[][]>([]);
    const decorationsRef = useRef<Entity[]>([]);
    const puddlesRef = useRef<any[]>([]);
    const groundDetailsRef = useRef<any[]>([]);
    const cameraRef = useRef({ x: 0, y: 0 });
    
    const timeRef = useRef(0);
    const lastTimeRef = useRef(Date.now());
    const lastAttackTimeRef = useRef(0);
    const shakeRef = useRef(0);
    const saveTimerRef = useRef(0);
    const shoutTimerRef = useRef(0);

    // --- HELPERS ---
    const addFloatingText = (text: string, x: number, y: number, color: string, scale: number = 1) => {
        textsRef.current.push({ 
            id: Math.random().toString(), text, x, y, color, 
            life: 60, maxLife: 60, velocity: { x: (Math.random() - 0.5) * 1, y: -1.5 - Math.random() * scale } 
        });
    };

    const triggerShake = (intensity: number, duration: number) => {
        shakeRef.current = Math.max(shakeRef.current, intensity);
    };

    const spawnParticle = (pos: {x:number, y:number}, color: string, count: number, speed: number) => {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const vel = Math.random() * speed;
            particlesRef.current.push({
                id: Math.random().toString(), type: 'particle',
                pos: { ...pos },
                velocity: { x: Math.cos(angle) * vel, y: Math.sin(angle) * vel },
                radius: Math.random() * 3 + 1,
                color: color, hp: 0, maxHp: 0, duration: 20 + Math.random() * 20, maxDuration: 40
            });
        }
    };

    // --- INIT WORLD ---
    useEffect(() => {
        const cached = RenderSystem.getStoryBackground();
        if (cached) {
            bgImageRef.current = cached;
        } else {
            const img = new Image();
            img.src = '/map_story_01.jpg'; 
            img.onload = () => { bgImageRef.current = img; };
        }

        const data = generateMapData(MapType.GRASSLAND, WeatherType.SUNNY, GameMode.STORY);
        mapRef.current = data.map;
        decorationsRef.current = data.trees;
        puddlesRef.current = data.puddles;
        groundDetailsRef.current = data.groundDetails;

        const allNPCs = npcManager.getAllNPCs();
        const savedData = saveManager.loadGame();
        
        if (savedData) {
            if (savedData.currentStepId) {
                setQuestState(prev => ({ ...prev, currentStepId: savedData.currentStepId }));
                setupWorldForStep(savedData.currentStepId);
            }
            npcsRef.current = allNPCs.filter(n => n.defaultPos).map(n => {
                const savedState = savedData.npcStates[n.id];
                const isDead = savedState && savedState.dead;
                return {
                    id: n.id, type: 'npc' as const, npcName: n.name,
                    pos: { ...n.defaultPos! }, velocity: { x: 0, y: 0 }, radius: 20,
                    color: n.color || '#fff', hp: isDead ? 0 : 999, maxHp: 999, facing: 1,
                    visualType: n.visualType, schedule: n.schedule,
                    attitude: savedState ? savedState.attitude : n.attitude,
                    deathTimer: isDead ? 1 : 0 
                } as Entity;
            }).filter(n => !n.deathTimer);
        } else {
            npcsRef.current = allNPCs.filter(n => n.defaultPos).map(n => ({
                id: n.id, type: 'npc' as const, npcName: n.name,
                pos: { ...n.defaultPos! }, velocity: { x: 0, y: 0 }, radius: 20,
                color: n.color || '#fff', hp: 999, maxHp: 999, facing: 1,
                visualType: n.visualType, schedule: n.schedule, attitude: n.attitude
            } as Entity));

            const step = CAMPAIGN_STEPS['INTRO'];
            if (step && step.startDialogue) {
                setQuestState(prev => ({ ...prev, isDialogueOpen: true, dialogueQueue: [...step.startDialogue!] }));
            }
        }
    }, []);

    // --- KEYBOARD HANDLING ---
    useEffect(() => {
        const handleKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                if (interactionMenu.isOpen) closeInteractionMenu();
                else setIsPaused(prev => !prev);
            }
            
            // Zoom Reset
            if (e.key === 'y' || e.key === 'Y') {
                zoomRef.current = 1.0;
            }

            if (e.code === 'Space') {
                setIsSpiritualSenseActive(true);
            }

            if (interactionMenu.isOpen) {
                if (e.code === 'ArrowUp' || e.code === 'KeyW') {
                    setInteractionMenu(prev => ({ ...prev, selectedIndex: (prev.selectedIndex - 1 + prev.options.length) % prev.options.length }));
                    audioManager.playUiSelect();
                } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
                    setInteractionMenu(prev => ({ ...prev, selectedIndex: (prev.selectedIndex + 1) % prev.options.length }));
                    audioManager.playUiSelect();
                } else if (e.code === 'Enter' || e.code === 'KeyF') {
                    executeMenuOption();
                }
            }
        };

        const handleKeyUp = (e: KeyboardEvent) => {
            if (e.code === 'Space') {
                setIsSpiritualSenseActive(false);
            }
        };
        
        const handleWheel = (e: WheelEvent) => {
            if (isPaused) return;
            // Scroll down = Zoom Out (Smaller scale), Scroll up = Zoom In (Larger scale)
            const delta = e.deltaY * -0.001; 
            const newZoom = Math.min(Math.max(zoomRef.current + delta, 0.5), 2.5); // Clamp between 0.5x and 2.5x
            zoomRef.current = newZoom;
        };

        window.addEventListener('keydown', handleKey);
        window.addEventListener('keyup', handleKeyUp);
        window.addEventListener('wheel', handleWheel);
        return () => {
            window.removeEventListener('keydown', handleKey);
            window.removeEventListener('keyup', handleKeyUp);
            window.removeEventListener('wheel', handleWheel);
        };
    }, [interactionMenu, isPaused]);

    // --- LOGIC HELPERS ---
    const advanceQuest = () => {
        const step = CAMPAIGN_STEPS[questState.currentStepId || ''];
        if (!step) return;
        if (step.endDialogue && step.endDialogue.length > 0) {
            setQuestState(prev => ({ ...prev, isDialogueOpen: true, dialogueQueue: step.endDialogue || [] }));
        } else {
            finalizeStep(step);
        }
    };

    const checkKillObjective = (killedId: string) => {
        const step = CAMPAIGN_STEPS[questState.currentStepId || ''];
        if (step && step.objective.type === 'KILL') {
            if (killedId.includes(step.objective.targetId) || step.objective.targetId === 'TRAINING_DUMMY') {
                step.objective.current = (step.objective.current || 0) + 1;
                if (step.objective.current >= (step.objective.count || 1)) {
                    advanceQuest();
                }
            }
        }
    };

    const finalizeStep = (step: QuestStep) => {
        const nextId = step.nextStepId;
        if (nextId) {
            const nextStep = CAMPAIGN_STEPS[nextId];
            setQuestState(prev => ({
                ...prev, currentStepId: nextId,
                dialogueQueue: nextStep.startDialogue || [],
                isDialogueOpen: !!(nextStep.startDialogue && nextStep.startDialogue.length > 0)
            }));
            setupWorldForStep(nextId);
            performSave(nextId);
        } else {
            setQuestState(prev => ({ ...prev, currentStepId: null }));
            alert("To be continued...");
            onExit();
        }
    };

    const performSave = (stepId: string | null) => { saveManager.saveGame(stepId, npcsRef.current, {}); };
    const handleManualSave = () => { performSave(questState.currentStepId); audioManager.playCoinPing(); };
    const handleClearSave = () => { if(confirm("确定要删除存档吗？这将重置剧情进度。")) { saveManager.clearSave(); onExit(); } };

    const setupWorldForStep = (stepId: string) => {
        if (stepId === 'TRAINING') {
            if (!enemiesRef.current.some(e => e.id.startsWith('TRAINING_DUMMY'))) {
                for(let i=0; i<3; i++) {
                    enemiesRef.current.push({
                        id: `TRAINING_DUMMY_${i}`, 
                        type: 'enemy', 
                        enemyType: 'TANK',
                        pos: { x: LOCATIONS.DUMMY.x + i * 50, y: LOCATIONS.DUMMY.y },
                        velocity: {x:0, y:0}, 
                        radius: 20, 
                        color: '#8b4513', 
                        hp: STORY_STATS.DUMMY_HP, 
                        maxHp: STORY_STATS.DUMMY_HP, 
                        facing: 1, 
                        isElite: false
                    });
                }
            }
        } else if (stepId === 'INTRUDER') {
            if (!enemiesRef.current.some(e => e.id === 'SCOUT_ENEMY')) {
                enemiesRef.current.push({
                    id: 'SCOUT_ENEMY', 
                    type: 'enemy', 
                    enemyType: 'CHASER',
                    pos: { x: LOCATIONS.ELDER.x, y: LOCATIONS.ELDER.y + 200 },
                    velocity: {x:0, y:0}, 
                    radius: 20, 
                    color: '#7f1d1d', 
                    hp: STORY_STATS.SCOUT_HP, 
                    maxHp: STORY_STATS.SCOUT_HP, 
                    facing: -1, 
                    isElite: true
                });
            }
        }
    };

    const openInteractionMenu = (npc: Entity) => {
        const options: InteractionOption[] = [
            { label: '交谈', action: 'TALK' },
            { label: '偷窃', action: 'STEAL', risk: 'HIGH' },
            { label: '观察', action: 'EXAMINE' }
        ];
        setInteractionMenu({ isOpen: true, targetId: npc.id, options, selectedIndex: 0 });
        audioManager.playUiSelect();
    };

    const closeInteractionMenu = () => { setInteractionMenu(prev => ({ ...prev, isOpen: false, targetId: null })); };

    const executeMenuOption = async () => {
        const option = interactionMenu.options[interactionMenu.selectedIndex];
        const npc = npcsRef.current.find(n => n.id === interactionMenu.targetId);
        closeInteractionMenu();
        if (!npc) return;

        if (option.action === 'TALK') {
            if (npc.attitude === 'HOSTILE') {
                setQuestState(prev => ({ ...prev, isDialogueOpen: true, dialogueQueue: [{ speaker: npc.npcName || 'Enemy', text: '滚开！(对方充满敌意，无法交谈)' }] }));
            } else {
                await handleAIChat(npc);
            }
        } else if (option.action === 'STEAL') {
            handleSteal(npc);
        } else if (option.action === 'EXAMINE') {
            setQuestState(prev => ({ ...prev, isDialogueOpen: true, dialogueQueue: [{ speaker: 'Narrator', text: `${npc.npcName}: 态度 ${npc.attitude || '普通'}。` }] }));
        }
    };

    const handleAIChat = async (npc: Entity) => {
        setAiGenerating(true);
        const storyNPC = npcManager.getNPC(npc.id) || { name: npc.npcName || 'Unknown', faction: 'Neutral', attitude: npc.attitude || 'NEUTRAL' } as StoryNPC;
        storyNPC.attitude = npc.attitude || 'NEUTRAL';
        const profile: PlayerProfile = { faction: 'Wanderer', rank: 'Novice', reputation: { 'VILLAGE': 10 }, skills: [] };
        const region: StoryRegion = { id: 'VILLAGE', name: '隐叶村', description: '新手村', factionInfluence: 'VILLAGE', environment: 'Peaceful', type: MapType.GRASSLAND };
        const result = await storyAgent.processAction('CHAT', { region, npcs: [storyNPC], profile, time: currentTimeString });
        setAiGenerating(false);
        if (result && result.script) {
            setQuestState(prev => ({ ...prev, isDialogueOpen: true, dialogueQueue: result.script.map((line: any) => ({ speaker: line.speaker === 'Player' ? '我' : line.speaker, text: line.text })) }));
        }
    };

    const handleSteal = (npc: Entity) => {
        const roll = Math.random();
        if (roll < 0.3) {
            audioManager.playCoinPing();
            setQuestState(prev => ({ ...prev, isDialogueOpen: true, dialogueQueue: [{ speaker: 'System', text: `妙手空空！你从 ${npc.npcName} 身上摸到了几枚碎银。` }] }));
        } else {
            audioManager.playImpact(); 
            npc.color = '#ef4444'; npc.attitude = 'HOSTILE'; 
            performSave(questState.currentStepId);
            setQuestState(prev => ({ ...prev, isDialogueOpen: true, dialogueQueue: [{ speaker: npc.npcName || 'NPC', text: '小贼！竟敢在太岁头上动土！(对方已变为敌对)' }] }));
        }
    };

    const handleDialogueContinue = () => {
        if (questState.dialogueQueue.length > 1) {
            setQuestState(prev => ({ ...prev, dialogueQueue: prev.dialogueQueue.slice(1) }));
        } else {
            const currentStep = CAMPAIGN_STEPS[questState.currentStepId || ''];
            const lastLine = questState.dialogueQueue[0];
            const isEndDialogue = currentStep?.endDialogue?.some(d => d.text === lastLine.text);
            setQuestState(prev => ({ ...prev, isDialogueOpen: false, dialogueQueue: [] }));
            if (isEndDialogue && currentStep) { finalizeStep(currentStep); }
        }
    };

    // --- GAME LOOP ---
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d', { alpha: false });
        if (!ctx) return;
        canvas.width = INTERNAL_WIDTH; canvas.height = INTERNAL_HEIGHT;
        let animationFrameId: number;

        const loop = () => {
            animationFrameId = requestAnimationFrame(loop);
            if (isPaused) return;

            const now = Date.now();
            const delta = now - lastTimeRef.current;
            lastTimeRef.current = now;
            const timeScale = Math.min(delta / 16.667, 4.0);
            
            // Get current zoom level
            const zoom = zoomRef.current;

            if (shakeRef.current > 0) shakeRef.current *= 0.9;
            const shakeX = (Math.random() - 0.5) * shakeRef.current;
            const shakeY = (Math.random() - 0.5) * shakeRef.current;

            if (!questState.isDialogueOpen && !interactionMenu.isOpen) {
                timeRef.current += timeScale;
                saveTimerRef.current += delta;
                if (saveTimerRef.current > 60000) { performSave(questState.currentStepId); saveTimerRef.current = 0; }

                // --- CASINO ATMOSPHERE LOGIC (Fixed Coordinates) ---
                // Grand Dock Center (x=6000, y=3264). Casino is Bottom Right.
                // Calculated Center: 6150, 3770.
                const casinoCenterX = 6150; 
                const casinoCenterY = 3770;
                const player = playerRef.current;
                
                // If player near casino, spawn shouts
                if (Math.hypot(player.pos.x - casinoCenterX, player.pos.y - casinoCenterY) < 800) {
                    shoutTimerRef.current += timeScale;
                    if (shoutTimerRef.current > 40) { // Every ~0.7s
                        shoutTimerRef.current = 0;
                        if (Math.random() > 0.4) {
                            const shout = CASINO_SHOUTS[Math.floor(Math.random() * CASINO_SHOUTS.length)];
                            const isWin = shout === '赢了！' || shout === '通吃！' || shout === '大！' || shout === '财神爷保佑！';
                            // Randomize position near center
                            const rx = casinoCenterX + (Math.random()-0.5) * 600;
                            const ry = casinoCenterY + (Math.random()-0.5) * 400;
                            
                            addFloatingText(
                                shout, 
                                rx, 
                                ry, 
                                isWin ? '#facc15' : '#e2e8f0', // Gold vs Slate
                                isWin ? 1.5 : 0.8
                            );
                        }
                    }
                }

                const combatCtx = {
                    player: playerRef.current,
                    enemies: [...enemiesRef.current, ...npcsRef.current.filter(n => n.attitude === 'HOSTILE')], 
                    projectiles: projectilesRef.current,
                    particles: particlesRef.current,
                    props: [],
                    stats: statsRef.current,
                    mouse: mouseRef.current,
                    camera: cameraRef.current,
                    audioManager,
                    addFloatingText,
                    triggerShake,
                    lastShotTime: lastAttackTimeRef.current,
                    setLastShotTime: (t: number) => lastAttackTimeRef.current = t,
                    zoom: zoom // Pass zoom to combat context
                };

                if (keysRef.current.has('MOUSE_LEFT')) {
                    CombatSystem.fireWeapon(combatCtx, now, characterClass);
                }

                // Pass zoom to physics system
                PhysicsSystem.updatePlayerMovement(playerRef.current, keysRef, mouseRef, cameraRef, mapRef.current, MapType.GRASSLAND, decorationsRef.current, null, puddlesRef.current, [], timeRef.current, timeScale, projectilesRef.current, audioManager, CLASS_STATS[characterClass], true, zoom);
                
                updateNPCBehavior(npcsRef.current, playerRef.current, worldTime.getTime(), timeScale);
                npcsRef.current.forEach(npc => { npc.pos.x += npc.velocity.x; npc.pos.y += npc.velocity.y; });

                for (let i = projectilesRef.current.length - 1; i >= 0; i--) {
                    const p = projectilesRef.current[i];
                    p.pos.x += p.velocity.x * timeScale;
                    p.pos.y += p.velocity.y * timeScale;
                    p.duration = (p.duration || 0) - timeScale;

                    if (p.damage) {
                        const potentialTargets = [...enemiesRef.current, ...npcsRef.current.filter(n => n.attitude === 'HOSTILE')];
                        for (const target of potentialTargets) {
                            if (target.deathTimer) continue;
                            if (Math.hypot(target.pos.x - p.pos.x, target.pos.y - p.pos.y) < target.radius + p.radius) {
                                let finalDamage = 0;
                                if (target.id.includes('TRAINING_DUMMY')) {
                                    finalDamage = STORY_STATS.DUMMY_DAMAGE_CAP; 
                                } else {
                                    finalDamage = STORY_STATS.PLAYER_DAMAGE; 
                                }
                                
                                target.hp -= finalDamage;
                                target.hitFlash = 10;
                                addFloatingText(Math.floor(finalDamage).toString(), target.pos.x, target.pos.y - 30, '#fff');
                                spawnParticle(target.pos, '#fff', 5, 5);
                                audioManager.playImpact();
                                
                                if (target.hp <= 0) {
                                    target.deathTimer = 1;
                                    audioManager.playExplosion();
                                    checkKillObjective(target.id);
                                    
                                    if(target.type === 'enemy') {
                                        const idx = enemiesRef.current.indexOf(target);
                                        if(idx !== -1) enemiesRef.current.splice(idx, 1);
                                    }
                                }
                                if (!p.piercing) { p.duration = 0; break; }
                            }
                        }
                    }
                    if(p.duration <= 0) projectilesRef.current.splice(i, 1);
                }

                particlesRef.current.forEach((p, i) => {
                    p.pos.x += p.velocity.x * timeScale; p.pos.y += p.velocity.y * timeScale;
                    p.duration = (p.duration || 0) - timeScale;
                    if(p.duration <= 0) particlesRef.current.splice(i, 1);
                });
                
                textsRef.current.forEach((t, i) => {
                    t.x += t.velocity.x * timeScale; t.y += t.velocity.y * timeScale; t.life -= timeScale;
                    if(t.life <= 0) textsRef.current.splice(i, 1);
                });

                const hourChanged = worldTime.update(delta / 1000); 
                if (Math.floor(timeRef.current) % 60 === 0) {
                    setCurrentTimeString(worldTime.getTimeString());
                    setCurrentChineseTime(worldTime.getChineseTime());
                    const phase = worldTime.getDayPhase();
                    if (phase === 'NIGHT' && statsRef.current.weather === WeatherType.SUNNY) { statsRef.current.weather = WeatherType.NEON_NIGHT; } 
                    else if (phase === 'MORNING' && statsRef.current.weather === WeatherType.NEON_NIGHT) { statsRef.current.weather = WeatherType.SUNNY; }
                }
            }

            const player = playerRef.current;
            const currentQuest = questState.currentStepId ? CAMPAIGN_STEPS[questState.currentStepId] : null;

            if (currentQuest && currentQuest.objective.type === 'GOTO' && currentQuest.objective.location) {
                const dist = Math.hypot(player.pos.x - currentQuest.objective.location.x, player.pos.y - currentQuest.objective.location.y);
                if (dist < 80) advanceQuest();
            }

            // --- RENDER START ---
            // Camera Logic with Zoom: Keep player centered relative to zoomed viewport
            const targetCamX = player.pos.x - (INTERNAL_WIDTH / 2) / zoom;
            const targetCamY = player.pos.y - (INTERNAL_HEIGHT / 2) / zoom;
            
            cameraRef.current.x += (targetCamX - cameraRef.current.x) * 0.1; 
            cameraRef.current.y += (targetCamY - cameraRef.current.y) * 0.1;

            const palette = MAP_PALETTES[MapType.GRASSLAND][statsRef.current.weather];
            ctx.fillStyle = palette.BG; ctx.fillRect(0, 0, INTERNAL_WIDTH, INTERNAL_HEIGHT);

            ctx.save();
            // Apply Zoom Scaling from Center
            // 1. Scale
            ctx.scale(zoom, zoom);
            // 2. Translate Camera and Shake (Scaled world coordinates)
            ctx.translate(-Math.floor(cameraRef.current.x) + shakeX, -Math.floor(cameraRef.current.y) + shakeY);

            // --- RENDER EAST SEA (Underlay) ---
            // Removed for brevity (assume in RenderSystem)
            // ...

            if (bgImageRef.current) {
                RenderSystem.drawBackgroundImage(ctx, bgImageRef.current, MAP_WIDTH * TILE_SIZE, MAP_HEIGHT * TILE_SIZE);
            }

            const startCol = Math.floor(cameraRef.current.x / TILE_SIZE); const endCol = startCol + (INTERNAL_WIDTH / TILE_SIZE / zoom) + 1;
            const startRow = Math.floor(cameraRef.current.y / TILE_SIZE); const endRow = startRow + (INTERNAL_HEIGHT / TILE_SIZE / zoom) + 1;

            for (let y = Math.max(0, startRow); y <= Math.min(MAP_HEIGHT - 1, endRow); y++) {
                for (let x = Math.max(0, startCol); x <= Math.min(MAP_WIDTH - 1, endCol); x++) {
                    RenderSystem.drawTileDetail(ctx, x, y, mapRef.current[y][x], 0.5, groundDetailsRef.current[y][x], palette, timeRef.current, [], statsRef.current.weather, !bgImageRef.current);
                }
            }

            // --- RENDER LAYERS ---
            const floorLayer: Entity[] = [];
            const objectsLayer: Entity[] = [];
            const roofLayer: Entity[] = [];
            const mainLayer: Entity[] = [];

            decorationsRef.current.forEach(e => {
                if (e.subtype === DecorationType.BUILDING) {
                    floorLayer.push({ ...e, renderPass: 'FLOOR' });
                    let sortY = e.pos.y + 20;
                    if (e.buildingType === BuildingType.GRAND_PLAZA) {
                        sortY = e.pos.y - (e.height! * TILE_SIZE) / 2;
                    }
                    objectsLayer.push({ ...e, renderPass: 'OBJECTS', sortY: sortY });
                    
                    const halfW = (e.width! * TILE_SIZE) / 2;
                    const halfH = (e.height! * TILE_SIZE) / 2;
                    const dx = Math.abs(player.pos.x - e.pos.x);
                    const dy = Math.abs(player.pos.y - e.pos.y);
                    const margin = 60; 
                    const isInside = dx < (halfW + margin) && dy < (halfH + margin);

                    roofLayer.push({ ...e, renderPass: 'ROOF', alpha: isInside ? 0.3 : 1.0 });
                } else if (e.subtype === DecorationType.SPIRIT_CONSOLE) {
                    mainLayer.push(e);
                } else {
                    mainLayer.push(e);
                }
            });

            floorLayer.forEach(e => RenderSystem.drawDetailedTree(ctx, e, palette, timeRef.current, MapType.GRASSLAND));

            const renderList = [player, ...npcsRef.current, ...enemiesRef.current, ...mainLayer, ...objectsLayer];
            renderList.sort((a, b) => (a.sortY ?? a.pos.y) - (b.sortY ?? b.pos.y));

            renderList.forEach(e => {
                if (e.type === 'tree') {
                    RenderSystem.drawDetailedTree(ctx, e, palette, timeRef.current, MapType.GRASSLAND);
                }
                else if (e.type === 'npc') {
                    if (e.visualType === 'TANK') RenderSystem.drawPixelSprite(ctx, { ...e, enemyType: 'TANK' } as Entity, SPRITE_PALETTES.ENEMY_TANK, timeRef.current, CharacterClass.MAGE); 
                    else if (e.visualType === 'SHOOTER') RenderSystem.drawPixelSprite(ctx, { ...e, enemyType: 'SHOOTER' } as Entity, SPRITE_PALETTES.ENEMY_SHOOTER, timeRef.current, CharacterClass.MAGE);
                    else RenderSystem.drawPixelSprite(ctx, e, SPRITE_PALETTES.MAGE, timeRef.current, CharacterClass.MAGE); 

                    ctx.save();
                    ctx.translate(e.pos.x, e.pos.y - 60);
                    // Counter-scale text is tricky with sorting, just draw normally
                    
                    ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(-40, -12, 80, 16);
                    ctx.fillStyle = (e.color === '#ef4444' || e.attitude === 'HOSTILE') ? '#ef4444' : '#fff'; 
                    ctx.font = '10px monospace'; ctx.textAlign = 'center'; ctx.fillText(e.npcName || '', 0, 0);
                    if (e.currentActivity && e.currentActivity !== 'IDLE' && e.currentActivity !== 'WANDER') {
                        ctx.fillStyle = '#facc15'; ctx.font = '9px monospace'; ctx.fillText(`[${e.currentActivity}]`, 0, -12);
                    }
                    ctx.restore();
                    if (currentQuest && currentQuest.objective.targetId === e.id) {
                        ctx.save(); ctx.translate(e.pos.x, e.pos.y - 75);
                        const bounce = Math.sin(timeRef.current * 0.1) * 5;
                        ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.moveTo(0, bounce); ctx.lineTo(-6, bounce - 10); ctx.lineTo(6, bounce - 10); ctx.fill(); ctx.restore();
                    }
                }
                else RenderSystem.drawPixelSprite(ctx, e, palette, timeRef.current, characterClass);
            });
            
            roofLayer.forEach(e => RenderSystem.drawDetailedTree(ctx, e, palette, timeRef.current, MapType.GRASSLAND));
            
            RenderSystem.batchRenderProjectiles(ctx, projectilesRef.current, timeRef.current, cameraRef.current);
            RenderSystem.batchRenderParticles(ctx, particlesRef.current, timeRef.current);
            
            ctx.font = '900 24px "Arial Black", sans-serif'; ctx.textAlign = 'center'; 
            textsRef.current.forEach(t => { 
                ctx.globalAlpha = Math.min(1.0, t.life / 20); ctx.fillStyle = 'black'; ctx.fillText(t.text, t.x + 2, t.y + 2); 
                ctx.fillStyle = t.color; ctx.fillText(t.text, t.x, t.y); ctx.globalAlpha = 1.0; 
            });

            if (currentQuest && currentQuest.objective.type === 'GOTO' && currentQuest.objective.location) {
                const loc = currentQuest.objective.location;
                ctx.save(); ctx.translate(loc.x, loc.y);
                ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 3; ctx.setLineDash([10, 10]);
                ctx.beginPath(); ctx.arc(0, 0, 40 + Math.sin(timeRef.current * 0.1) * 5, 0, Math.PI * 2); ctx.stroke();
                ctx.restore();
            }
            
            // --- SPIRITUAL SENSE OVERLAY ---
            if (isSpiritualSenseActive) {
                // In world space overlay
                // Darken everything
                ctx.save();
                ctx.globalCompositeOperation = 'multiply';
                ctx.fillStyle = 'rgba(0, 10, 30, 0.7)';
                // Draw rect covering current view
                ctx.fillRect(Math.floor(cameraRef.current.x) - shakeX, Math.floor(cameraRef.current.y) - shakeY, INTERNAL_WIDTH/zoom, INTERNAL_HEIGHT/zoom);
                
                // Highlight valuable things (Golden Dice Bowls in Casino)
                // Just simulate by clearing rects around random spots in casino for effect
                ctx.globalCompositeOperation = 'destination-out';
                const casinoCenterX = 6350; 
                const casinoCenterY = 3600;
                for(let i=0; i<5; i++) {
                    const hx = casinoCenterX + Math.sin(timeRef.current * 0.01 + i) * 200;
                    const hy = casinoCenterY + Math.cos(timeRef.current * 0.013 + i) * 150;
                    ctx.beginPath(); ctx.arc(hx, hy, 40, 0, Math.PI*2); ctx.fill();
                }
                ctx.restore();
            }

            if (interactionMenu.isOpen && interactionMenu.targetId) {
                const target = npcsRef.current.find(n => n.id === interactionMenu.targetId);
                if (target) {
                    ctx.save(); ctx.translate(target.pos.x + 40, target.pos.y - 80);
                    ctx.scale(1/zoom, 1/zoom);
                    
                    ctx.fillStyle = 'rgba(15, 23, 42, 0.95)'; ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 1;
                    const w = 100; const h = interactionMenu.options.length * 25 + 10;
                    ctx.fillRect(0, 0, w, h); ctx.strokeRect(0, 0, w, h);
                    ctx.font = '12px monospace'; ctx.textAlign = 'left';
                    interactionMenu.options.forEach((opt, idx) => {
                        const isSelected = idx === interactionMenu.selectedIndex;
                        if (isSelected) { ctx.fillStyle = '#f59e0b'; ctx.fillRect(2, 5 + idx * 25, w - 4, 20); ctx.fillStyle = '#000'; } else { ctx.fillStyle = '#fff'; }
                        ctx.fillText(opt.label, 10, 20 + idx * 25);
                        if (opt.risk === 'HIGH') {
                            ctx.fillStyle = isSelected ? '#000' : '#ef4444'; ctx.font = '10px monospace'; ctx.fillText('⚠', 80, 20 + idx * 25); ctx.font = '12px monospace';
                        }
                    });
                    ctx.restore();
                }
            }

            if (statsRef.current.weather === WeatherType.NEON_NIGHT) {
                ctx.save();
                ctx.scale(1/zoom, 1/zoom); 
                ctx.translate(Math.floor(cameraRef.current.x) - shakeX, Math.floor(cameraRef.current.y) - shakeY); 
                ctx.fillStyle = 'rgba(10, 15, 30, 0.3)'; 
                ctx.fillRect(0, 0, INTERNAL_WIDTH, INTERNAL_HEIGHT); 
                ctx.restore();
            }
            ctx.restore();
        };

        animationFrameId = requestAnimationFrame(loop);
        return () => cancelAnimationFrame(animationFrameId);
    }, [questState.isDialogueOpen, interactionMenu, isPaused, isSpiritualSenseActive]);

    const { keysRef, mouseRef } = useGameInput(
        canvasRef, interactionMenu.isOpen || isPaused, null, null, 
        () => setIsPaused(!isPaused), characterClass, playerRef, 
        addFloatingText, 
        audioManager, 
        (slot) => { if (!questState.isDialogueOpen && slot === 0) { } }, // Skill handling
        () => {}, 
        () => {
            const player = playerRef.current;

            // --- 1. SPIRIT CONSOLE INTERACTION ---
            const consoleEntity = decorationsRef.current.find(d => 
                d.subtype === DecorationType.SPIRIT_CONSOLE && 
                Math.hypot(player.pos.x - d.pos.x, player.pos.y - d.pos.y) < 60
            );

            if (consoleEntity) {
                const newState = !consoleEntity.swordArrayActive;
                consoleEntity.swordArrayActive = newState;
                const plaza = decorationsRef.current.find(d => d.buildingType === BuildingType.GRAND_PLAZA);
                if (plaza) { plaza.swordArrayActive = newState; }
                if (newState) {
                    audioManager.playChargeReady();
                    addFloatingText("⚡ 剑阵 [激活] ⚡", consoleEntity.pos.x, consoleEntity.pos.y - 60, '#facc15', 2.0);
                    triggerShake(3, 10);
                    spawnParticle(consoleEntity.pos, '#facc15', 10, 3);
                } else {
                    audioManager.playUiSelect();
                    addFloatingText("⚪ 剑阵 [休眠]", consoleEntity.pos.x, consoleEntity.pos.y - 60, '#94a3b8', 1.2);
                }
                return;
            }

            // --- 2. NPC / QUEST INTERACTION ---
            const currentQuest = questState.currentStepId ? CAMPAIGN_STEPS[questState.currentStepId] : null;
            const interactionDist = 60;
            const nearbyNPC = npcsRef.current.find(n => Math.hypot(player.pos.x - n.pos.x, player.pos.y - n.pos.y) < interactionDist);
            if (nearbyNPC) {
                if (currentQuest && currentQuest.objective.type === 'TALK' && currentQuest.objective.targetId === nearbyNPC.id) { advanceQuest(); } 
                else { if (!interactionMenu.isOpen) openInteractionMenu(nearbyNPC); else closeInteractionMenu(); }
            }
        },
        cameraRef
    );

    const currentStep = questState.currentStepId ? CAMPAIGN_STEPS[questState.currentStepId] : null;

    return (
        <div className="relative w-full h-full bg-slate-900 overflow-hidden">
            <canvas ref={canvasRef} className="block w-full h-full" />
            
            {/* UI Layer - Not affected by Canvas Zoom */}
            <div className="absolute top-4 left-4 bg-black/60 p-3 rounded-lg border border-slate-600 text-white flex flex-col gap-1 min-w-[120px] pointer-events-none">
                <div className="flex items-center gap-2 text-lg font-mono font-bold text-amber-400"><Clock size={18} /> {currentTimeString}</div>
                <div className="flex items-center justify-between text-xs text-slate-400"><span>{currentChineseTime}</span>{statsRef.current.weather === WeatherType.SUNNY ? <Sun size={12} /> : <Moon size={12} />}</div>
                <div className="text-[10px] text-slate-500 mt-1 flex justify-between items-center border-t border-slate-700 pt-1">
                    <span>ZOOM: {(zoomRef.current * 100).toFixed(0)}%</span>
                    <span className="text-slate-600">[Y] Reset</span>
                </div>
            </div>
            
            <div className="absolute top-4 left-36 flex gap-2 pointer-events-auto">
                <button onClick={handleManualSave} className="bg-black/60 p-2 rounded-lg border border-slate-600 text-slate-300 hover:text-green-400 hover:border-green-500 transition-colors" title="手动保存"><Save size={18} /></button>
                <button onClick={handleClearSave} className="bg-black/60 p-2 rounded-lg border border-slate-600 text-slate-300 hover:text-red-400 hover:border-red-500 transition-colors" title="删除存档 (重置)"><Trash2 size={18} /></button>
                <div className={`p-2 rounded-lg border flex items-center gap-1 transition-colors ${isSpiritualSenseActive ? 'bg-indigo-900 border-indigo-500 text-indigo-300' : 'bg-black/60 border-slate-600 text-slate-500'}`} title="神识 (按住 Space)">
                    <Eye size={18} /> <span className="text-xs font-bold">神识</span>
                </div>
            </div>

            <div className="absolute top-4 right-80 pointer-events-auto">
                <button onClick={() => setIsPaused(true)} className="bg-black/60 p-2 rounded-lg border border-slate-600 text-slate-300 hover:text-amber-400 hover:border-amber-500 transition-colors" title="暂停"><Pause size={18} /></button>
            </div>

            {aiGenerating && (
                <div className="absolute top-20 left-1/2 -translate-x-1/2 bg-black/80 px-4 py-2 rounded-full flex items-center gap-2 text-amber-400 text-sm border border-amber-500/30 animate-pulse"><Loader2 size={14} className="animate-spin" /><span>天机演算中...</span></div>
            )}

            {currentStep && (
                <div className="absolute top-4 right-4 bg-black/60 p-4 rounded-lg border border-amber-500/50 text-white min-w-[250px] pointer-events-none">
                    <h3 className="text-amber-400 font-bold mb-1 flex items-center gap-2"><Scroll size={16} /> {currentStep.title}</h3>
                    <p className="text-xs text-slate-300 mb-2">{currentStep.description}</p>
                    <div className="text-xs font-mono bg-black/40 p-2 rounded text-green-400">
                        目标: {currentStep.objective.type === 'TALK' ? '交谈' : currentStep.objective.type === 'KILL' ? '击败' : '前往'} [{currentStep.objective.targetName}]
                        {currentStep.objective.count && ` (${currentStep.objective.current || 0}/${currentStep.objective.count})`}
                    </div>
                </div>
            )}

            {isPaused && (
                <div className="absolute inset-0 z-[100] bg-black/70 backdrop-blur-md flex items-center justify-center">
                    <div className="bg-slate-900 border-2 border-slate-600 p-8 rounded-2xl w-80 shadow-2xl flex flex-col gap-6 animate-in zoom-in-95 duration-200">
                        <div className="text-center"><h2 className="text-3xl font-black text-white tracking-[0.2em] mb-2">暂停</h2><div className="text-xs text-slate-400 uppercase tracking-widest">System Halted</div></div>
                        <div className="flex flex-col gap-3">
                            <button onClick={() => setIsPaused(false)} className="flex items-center justify-center gap-3 bg-amber-600 hover:bg-amber-500 text-black font-bold py-3 rounded-lg transition-colors"><Play size={20} className="fill-current" /> 继续旅程</button>
                            <button onClick={handleManualSave} className="flex items-center justify-center gap-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold py-3 rounded-lg border border-slate-700 transition-colors"><Save size={20} /> 保存进度</button>
                            <button onClick={() => { handleManualSave(); onExit(); }} className="flex items-center justify-center gap-3 bg-slate-800 hover:bg-red-900/50 text-slate-400 hover:text-red-200 font-bold py-3 rounded-lg border border-slate-700 hover:border-red-800 transition-colors mt-2"><LogOut size={20} /> 保存并退出</button>
                        </div>
                    </div>
                </div>
            )}

            {questState.isDialogueOpen && questState.dialogueQueue.length > 0 && !isPaused && (
                <div className="absolute inset-0 z-50 flex flex-col justify-end pointer-events-none">
                    <div className="w-full px-4 md:px-20 pb-8 pointer-events-auto outline-none" onClick={handleDialogueContinue}>
                        <div className="bg-slate-900/90 border-t-2 border-amber-600 shadow-[0_-10px_40px_rgba(0,0,0,0.5)] backdrop-blur-md p-6 md:p-8 animate-in slide-in-from-bottom-4 duration-300 rounded-t-xl max-w-5xl mx-auto flex gap-6 items-start">
                            <div className="hidden md:flex flex-col items-center gap-2">
                                <div className="w-20 h-20 bg-slate-800 rounded-full border border-slate-600 flex items-center justify-center text-3xl overflow-hidden shadow-inner">
                                    {questState.dialogueQueue[0].speaker === 'Player' ? '🧑‍🚀' : questState.dialogueQueue[0].speaker === 'Narrator' ? '📜' : '👤'}
                                </div>
                            </div>
                            <div className="flex-1 flex flex-col gap-2">
                                <div className="flex items-baseline gap-3">
                                    <span className="text-amber-500 font-bold text-lg tracking-wider uppercase">{questState.dialogueQueue[0].speaker === 'Player' ? '我' : questState.dialogueQueue[0].speaker === 'Narrator' ? '' : questState.dialogueQueue[0].speaker}</span>
                                    {questState.dialogueQueue[0].speaker === 'Narrator' && (<span className="text-slate-500 text-xs tracking-widest uppercase">System Notification</span>)}
                                </div>
                                <p className={`text-xl leading-relaxed font-serif ${questState.dialogueQueue[0].speaker === 'Narrator' ? 'text-slate-300 italic' : 'text-slate-100'}`}>{questState.dialogueQueue[0].text}</p>
                            </div>
                            <div className="self-end text-amber-500/50 animate-bounce"><ChevronRight size={32} /></div>
                        </div>
                    </div>
                </div>
            )}

            {!questState.isDialogueOpen && !interactionMenu.isOpen && !isPaused && currentStep && currentStep.objective.type === 'TALK' && (
                <div className="absolute bottom-20 left-1/2 -translate-x-1/2 text-white font-bold animate-bounce drop-shadow-md pointer-events-none">靠近目标按 [F] 交互</div>
            )}
        </div>
    );
};

export default StoryMode;
