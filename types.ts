// EnemyType - 敌人类型定义
export type EnemyType =
    | 'CHASER'
    | 'SHOOTER'
    | 'TANK'
    | 'ICE_SLIME'
    | 'YETI'
    | 'BOSS_GRASS'
    | 'BOSS_ICE'
    | 'ELITE_KNIGHT'
    | 'MIST_STALKER'
    | 'THUNDER_DRUMMER'
    | 'DUMMY';

// BuffType - Buff 类型定义
export enum BuffType {
    POISON = 'POISON',
    MIRE = 'MIRE',
    VITALITY = 'VITALITY',
    VIOLENCE = 'VIOLENCE',
    POLYMORPH = 'POLYMORPH',
    GOLD_RUSH = 'GOLD_RUSH'
}

export interface Vector2 {
    x: number;
    y: number;
}

/** Runtime-only soul body used by the Xuanshi harvest pull simulation. */
export interface MageSoulCollectBody {
    id: string;
    pos: Vector2;
    velocity: Vector2;
    age: number;
    duration: number;
}

export enum GameMode {
    ROGUE = 'ROGUE',      // Legacy/Default (maps to ENDLESS for backwards compatibility)
    STORY = 'STORY',
    ENDLESS = 'ENDLESS',  // [NEW] Endless survival mode
    TIMED = 'TIMED',       // [NEW] 20-minute timed challenge
    TRAINING = 'TRAINING'  // [NEW] Debug Model Viewer
}

export enum CharacterClass {
    SAMURAI = 'SAMURAI',
    GUNNER = 'GUNNER',
    MAGE = 'MAGE'
}

export enum WeatherType {
    SUNNY = 'SUNNY',
    RAIN = 'RAIN',
    NEON_NIGHT = 'NEON_NIGHT',
    BLOOD_MOON = 'BLOOD_MOON',
    FOG = 'FOG'
}

export enum MapType {
    GRASSLAND = 'GRASSLAND',
    ICE_WORLD = 'ICE_WORLD',
    DRAGON_PLATFORM = 'DRAGON_PLATFORM',
    TRAINING_GRID = 'TRAINING_GRID' // [NEW] Infinite movement for Training
}

export enum TileType {
    GRASS = 'GRASS',
    WATER = 'WATER',
    MOUNTAIN = 'MOUNTAIN',
    SNOW = 'SNOW',
    ICE = 'ICE',
    SAND = 'SAND',
    // New Tiles for Structure
    DIRT_PATH = 'DIRT_PATH',
    STONE_FLOOR = 'STONE_FLOOR',
    WOOD_FLOOR = 'WOOD_FLOOR',
    DIRT = 'DIRT',
    SWAMP = 'SWAMP' // [NEW] Murky swamp around boss
}

export enum ItemType {
    HEALTH_POTION = 'HEALTH_POTION',
    XP_CRYSTAL = 'XP_CRYSTAL',
    COOLDOWN_ORB = 'COOLDOWN_ORB'
}

export enum DecorationType {
    FLOWER_RED = 'FLOWER_RED',
    FLOWER_YELLOW = 'FLOWER_YELLOW',
    PEBBLE = 'PEBBLE',
    ROCK = 'ROCK',
    GRASS_TUFT = 'GRASS_TUFT',
    BERRY_BUSH = 'BERRY_BUSH', // [NEW] 浆果丛
    ROSE_BUSH = 'ROSE_BUSH',   // [NEW] 玫瑰丛
    GREEN_BUSH = 'GREEN_BUSH', // [NEW] 绿树丛
    BOSS_ALTAR = 'BOSS_ALTAR',
    LEVEL_ALTAR = 'LEVEL_ALTAR', // [NEW] Experience Level Up Altar
    RECEPTION_ALTAR = 'RECEPTION_ALTAR', // [NEW] Spawn Point Altar
    ASCENSION_ALTAR = 'ASCENSION_ALTAR', // [NEW] Win Condition Altar
    ASCENSION_PLAZA_TILE = 'ASCENSION_PLAZA_TILE',
    ASCENSION_DOCK = 'ASCENSION_DOCK',
    DOCK = 'DOCK',
    ICE_CRYSTAL = 'ICE_CRYSTAL',
    RUIN_PILLAR = 'RUIN_PILLAR',
    DEAD_TREE = 'DEAD_TREE',
    // New Building Decorations
    BUILDING = 'BUILDING',
    LANTERN_POLE = 'LANTERN_POLE',
    FENCE = 'FENCE',
    // Special Interactive Props
    SPIRIT_CONSOLE = 'SPIRIT_CONSOLE',
    CORRUPTED_HEART = 'CORRUPTED_HEART', // New Boss Trigger
    WATER_PORTAL = 'WATER_PORTAL',     // [NEW] Boss Defeat Portal

    // Boss Temples [NEW]
    TOXIC_REACTOR = 'TOXIC_REACTOR', // Toxic Titan
    SHOGUN_SHRINE = 'SHOGUN_SHRINE', // Rotting Shogun
    HELLFIRE_TOTEM = 'HELLFIRE_TOTEM', // Devil Boy
    GLACIAL_CORE = 'GLACIAL_CORE',  // Glacial Construct
    CAMPFIRE_SAFE = 'CAMPFIRE_SAFE', // [NEW] Interactive Rogue Campfire
    SHADOW_CLONE = 'SHADOW_CLONE'   // [NEW] Samurai Shadow Clone
}

// [NEW] Interaction Types
export enum InteractionType {
    PRESS = 'PRESS',       // Standard interaction
    HOLD = 'HOLD',         // Channeling required
    ATTACK = 'ATTACK',     // Must be destroyed
    SACRIFICE = 'SACRIFICE' // Costs HP
}

export enum TreeType {
    OAK = 'OAK',     // Standard round tree
    PINE = 'PINE',   // Pointy, darker
    WILLOW = 'WILLOW', // Drooping, near water
    GINKGO = 'GINKGO', // [NEW] Golden fan-shaped leaves
    HOLLOW_TREE = 'HOLLOW_TREE', // [NEW] Hollow tree asset
    CHERRY_BLOSSOM_1 = 'CHERRY_BLOSSOM_1', // [NEW] Cherry blossom type 1
    CHERRY_BLOSSOM_2 = 'CHERRY_BLOSSOM_2', // [NEW] Cherry blossom type 2
    DEAD = 'DEAD' // [NEW] Dead tree
}

export enum BuildingType {
    TAVERN = 'TAVERN',
    SMITHY = 'SMITHY',
    ELDER_HALL = 'ELDER_HALL',
    MARKET_STALL = 'MARKET_STALL',
    GATE = 'GATE',
    GRAND_DOCK = 'GRAND_DOCK',
    GRAND_PLAZA = 'GRAND_PLAZA',
    LIBRARY = 'LIBRARY',
    FISHERMAN_HUT = 'FISHERMAN_HUT',
    GUARDIAN_STATUE = 'GUARDIAN_STATUE',
    ANCIENT_RUINS = 'ANCIENT_RUINS',
    WINDMILL = 'WINDMILL'
}

export enum ShrineType {
    BLOOD = 'BLOOD',
    HEAL = 'HEAL',
    GAMBLE = 'GAMBLE',
    COOLDOWN = 'COOLDOWN',
    LEGENDARY = 'LEGENDARY'
}

export enum PropType {
    BARREL = 'BARREL',
    CHEST = 'CHEST',
    ALTAR = 'ALTAR'
}

export enum BossState {
    INTRO = 'INTRO',
    PHASE_1 = 'PHASE_1',
    PHASE_2 = 'PHASE_2',
    DYING = 'DYING'
}

export enum BossType {
    SHOGUN = 'SHOGUN',
    CONSTRUCT = 'CONSTRUCT',
    TOXIC_TITAN = 'TOXIC_TITAN',
    DEVIL_BOY = 'DEVIL_BOY', // [NEW] Elite Boss
    FROST_HETEROMORPH = 'FROST_HETEROMORPH', // [NEW] Ice Boss
    NONE = 'NONE'
}

// --- BOSS TRIGGER & NARRATIVE TYPES ---

export enum BossTriggerState {
    IDLE = 'IDLE',       // Dormant, waiting for player discovery
    ACTIVE = 'ACTIVE',   // Player is nearby, heartbeat sound plays
    DISTURBED = 'DISTURBED', // Player has attacked/interacted, spawning mobs/effects
    CRITICAL = 'CRITICAL', // About to pop, slow motion
    TRIGGERED = 'TRIGGERED' // Boss spawned
}

export interface NarrativeEvent {
    id: string;
    text: string;
    speakerName: string; // e.g., "Unknown", "Samurai"
    speakerType: 'PLAYER' | 'BOSS' | 'SYSTEM';
    duration: number;
    color?: string;
    priority: number; // Higher overrides lower
}

export enum GameEventType {
    BLOOD_MOON_RISING = 'BLOOD_MOON_RISING',
    MONSTER_AMBUSH = 'MONSTER_AMBUSH',
    GOLDEN_RAIN = 'GOLDEN_RAIN'
}

export interface ActiveGameEvent {
    type: GameEventType;
    name: string;
    description: string;
    timeLeft: number;
    totalDuration: number;
    color: string;
}

export type ElementalType = 'METAL' | 'WOOD' | 'WATER' | 'FIRE' | 'EARTH';

// --- NEW INTERACTION & SIMULATION TYPES ---

export type EntityTag = 'FLAMMABLE' | 'CONDUCTIVE' | 'HEAVY' | 'OWNED' | 'KEY_ITEM';

export interface WorldTime {
    day: number;
    hour: number; // 0-23
    minute: number; // 0-59
}

export enum NPCActivity {
    IDLE = 'IDLE',
    WORK = 'WORK',
    SLEEP = 'SLEEP',
    WANDER = 'WANDER',
    TALK = 'TALK',
    COMBAT = 'COMBAT'
}

export interface ScheduleItem {
    startHour: number;
    activity: NPCActivity;
    targetPos?: Vector2; // If null, stay where they are or wander
    dialogueKey?: string; // Optional: specific dialogue for this time
}

export interface InteractionOption {
    label: string;
    action: string; // 'TALK', 'STEAL', 'PICKUP', 'EXAMINE'
    risk?: 'NONE' | 'LOW' | 'HIGH';
    condition?: (player: Entity) => boolean;
}

export interface InteractionMenuState {
    isOpen: boolean;
    targetId: string | null;
    options: InteractionOption[];
    selectedIndex: number;
}

// ------------------------------------------

export interface Decoration {
    type: DecorationType;
    x: number;
    y: number;
    scale: number;
    active?: boolean;
    // For Buildings
    buildingType?: BuildingType;
    width?: number; // In tiles
    height?: number; // In tiles
    rotation?: number;
}

export interface Skill {
    id: string;
    name: string;
    description: string;
    cooldown: number;
    unlockLevel: number;
    icon: string;
}

export interface PlayerStats {
    maxHp: number;
    speed: number;
    damage: number;
    fireRate: number;
    range: number;
    cooldown: number;
    skillName: string;
    description: string;
    color: string;
    skills: Skill[];
}

export interface PlayerModifiers {
    damageMult: number;
    fireRateMult: number;
    speedMult: number;
    rangeMult: number;
    maxHpMult: number;
    extraProjectiles: number;
    // Skill Modifiers

    blockChance?: number;
    executionThreshold?: number;
    funnelCount?: number;
    funnelFireRateMult?: number;
    funnelElectricChance?: number;
    funnelBurnChance?: number;
    knockbackMult?: number;
    ricochetCount?: number;
    iaidoMultiplier?: number;
    explosiveShots?: boolean;
    fanFire?: boolean;
    lassoShock?: boolean;
    hasSweetSpot?: boolean;
    hasBladeWave?: boolean;
    iaidoCyclone?: boolean;
    // S1 Branches
    bladeDance?: boolean;
    windEndures?: boolean;
    // S2 Branches
    starArray?: boolean;
    mindBlade?: boolean;
    bladeAnchor?: boolean;
    bladeStorm?: boolean;
    inkTrail?: boolean;
    dragonFury?: boolean;
    unlockIaido?: boolean; // [V5] Level 5 Auto-unlock
    rollingInk?: boolean;  // [V5] S1 Rolling Ink (Deprecated/Refactored to Shadow Echo)
    shadowEcho?: boolean;  // [V5] S1 Shadow Echo
    inkRider?: boolean;    // [V5] S1 Ink Rider

    // S2 (Spirit Blades) Branches
    swordArray?: boolean;   // S2 A (Fixed Array)
    homingBlades?: boolean; // S2 B (Split Homing)
    bladeBarrier?: boolean; // V5 S2-A Alias
    seekingTruth?: boolean; // V5 S2-B Alias

    // S3 (Dragon Ascent) Branches
    windGod?: boolean;      // S3 A
    thunderGod?: boolean;   // S3 B

    // S4 (Ultimate) Branches
    inkLandscape?: boolean; // S4 A
    swordTomb?: boolean;    // S4 B
    heavenlySword?: boolean; // S4 C [NEW] 天剑分支
    interceptorMode?: boolean; // [V5] S2-B Interceptor Mode
    // Xuanmen (Mage) Modifiers
    // REWORKED UPGRADES
    hasSealingArray?: boolean;    // S1 Evo: Nine-Character Seal
    hasVoidReflection?: boolean;  // S2 Evo: Celestial Repel
    hasVoidGate?: boolean;        // S3 Evo: Void Gate
    hasTaijiDomain?: boolean;     // S4 Evo: Taiji Domain Array
    hasMantraChanting?: boolean;  // Passive: Stationary Buff
    hasFiveElements?: boolean;    // Passive: Elemental Cycle
    hasDualCultivation?: boolean; // Passive: Yin Yang Balance (Renamed/Reworked)
    hasVoidArmor?: boolean;       // Physical orbiting block plate
    voidArmorStacks?: number;     // One plate per stack, capped at two
    hasPaperClone?: boolean;      // Physical orbiting paper-clone block body

    // NEW Mage Evolutions
    hasTalismanStorm?: boolean;   // S1 Evo: Talisman auto-seek chain
    hasGravityCrush?: boolean;    // S2 Evo: Enemies crushed in center
    hasDimensionRift?: boolean;   // S3 Evo: Rift teleports player
    hasTiangangArray?: boolean;   // S4 Evo: Golden Rain Bombardment
    hasSpiritShield?: boolean;    // Passive: Auto-block damage
    hasYinYangHarmony?: boolean;  // Passive: Balance damage/healing
    voidWalker?: boolean;         // Epic: Teleport dash

    // Deprecated / Legacy (Keep for safety if needed, or remove)
    paperDoll?: boolean;
    crushingGravity?: boolean;
    starShatterer?: boolean;
    talismanStorm?: boolean;
    eventHorizon?: boolean;
    yinYangBalance?: boolean;
    essenceGrasp?: boolean;

    // New Passive Evolutions
    hasSoulHarvest?: boolean;     // Passive Evo: Soul collection for damage
    hasChaosBarrier?: boolean;    // Passive Evo: Death-save shield
    soulCount?: number;           // Soul counter for Soul Harvest
    soulKnotCount?: number;       // One visible knot per 10 souls, capped at five
    chaosBarrierCooldown?: number; // Cooldown timer for Chaos Barrier

    // [NEW] Camp Buffs (Roulette System)
    activeBuffs?: Partial<Record<BuffType, number>>; // BuffType -> Duration (ms)

    // [NEW] Camp Event Mechanics
    campState?: 'LOCKED' | 'ACTIVE' | 'UNLOCKED' | 'USED' | 'COOLDOWN';
    campRadius?: number;      // Trigger radius (e.g. 800)
    waveTotal?: number;       // Total enemies to kill (10)
    waveMaintained?: number;  // Current active enemies
    waveKilled?: number;      // Enemies killed so far
    resetTimer?: number;      // 60s reset if ignored/used
    noSpawnTimer?: number;    // 61s safety zone
    spawnQueue?: string[];    // Types of enemies to spawn
    spawnTimer?: number;      // Interval between spawn bursts

}

export interface Upgrade {
    id: string;
    name: string;
    description: string;
    rarity: 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY';
    icon: string;
    apply: (modifiers: any) => void;
    classSpecific?: CharacterClass;
    prerequisite?: string;
    maxStacks?: number;
    stat?: string;
    skillSlot?: number; // For skill-specific evolution branching (0=S1, 1=S2, 2=S3, 3=S4, 4=Passive)
}

export interface FloatingText {
    id: string;
    text: string;
    x: number;
    y: number;
    color: string;
    life: number;
    maxLife: number;
    velocity: Vector2;
    size?: number;
}

export interface GameState {
    isPlaying: boolean;
    isPaused: boolean;
    isGameOver: boolean;
    score: number;
    wave: number;
    enemiesKilled: number;
    timeElapsed: number;
    level: number;
    xp: number;
    xpToNextLevel: number;
    weather: WeatherType;
    playerHp: number;
    playerMaxHp: number;
    activeCooldowns: Record<number, number>;
    currentDamage: number;
    currentMapType: MapType;
    bossHp: number;
    bossMaxHp: number;
    bossName?: string;
    bossElement?: string;
    dashCooldownPct: number;
    activeEvent?: ActiveGameEvent | null;
    hitStopTimer?: number; // [NEW] Frames to freeze game for impact effect
    gameWon?: boolean; // [NEW] Set to true when player ascends — triggers VictoryScreen
}

export type SwordState = 'ORBIT' | 'FLYING' | 'ATTACKING' | 'RETURNING' | 'BARRIER' | 'INTERCEPTOR' | 'HOMING' | 'TURRET';

// Xuanmen Skill State Machine
export interface SkillState {
    skillId: string;
    state: 'IDLE' | 'CHARGING' | 'AIMING' | 'CASTING';
    chargeStartTime?: number;
    targetPos?: Vector2;
    s2TargetPos?: Vector2;
    s3TargetPos?: Vector2;
    hasImpacted?: boolean; // For Chibaku Tensei impact trigger
    lastFireTime?: number; // For S1 interval firing
}

export type MageCombatBodyAction =
    | 'x1-channel'
    | 'x1-release'
    | 'x2-aim'
    | 'x2-release'
    | 'x3-place'
    | 'basic-release';


export interface Entity {
    id: string;
    type: 'player' | 'enemy' | 'projectile' | 'particle' | 'item' | 'tree' | 'boat' | 'portal' | 'shrine' | 'prop' | 'npc';

    pos: Vector2;
    velocity: Vector2;
    visualElevation?: number; // Render-only height above the flat navigation plane
    radius: number;
    color: string;
    hp: number;
    maxHp: number;

    // Physics
    knockbackResistance?: number; // 0 to 1.0 (1.0 = Immune)

    // New Simulation Props
    tags?: EntityTag[];
    ownerId?: string; // ID of NPC who owns this item
    inventory?: string[]; // Item IDs
    currentActivity?: NPCActivity;
    schedule?: ScheduleItem[];
    path?: Vector2[]; // For navigation

    enemyType?: EnemyType;
    bossType?: BossType;
    bossState?: BossState;

    subtype?: DecorationType;
    // For building entities
    buildingType?: BuildingType;
    width?: number;
    height?: number;
    treeType?: TreeType; // NEW
    renderPass?: 'FLOOR' | 'OBJECTS' | 'ROOF'; // NEW: For multi-pass rendering
    sortY?: number; // NEW: For forced Y-sorting override

    // Interactive Props
    swordArrayActive?: boolean; // Control state for Grand Plaza and Spirit Console
    targetPos?: Vector2; // For projectiles that target a specific position
    sourcePos?: Vector2; // Explicit origin for code-laid paths such as Qimen traces

    owner?: 'player' | 'enemy';
    shrineType?: ShrineType;
    shrineUsed?: boolean;

    propType?: PropType;
    propActive?: boolean;

    npcName?: string;
    npcDialogueId?: string;
    isQuestObjective?: boolean;
    characterClass?: CharacterClass; // [NEW] For class-specific entity logic (e.g. Parry)
    visualType?: 'BASIC' | 'SHOOTER' | 'TANK' | 'BOSS';

    isElite?: boolean;
    eliteAffix?: 'SPEED' | 'TANK' | 'EXPLOSIVE';
    customState?: string;  // [NEW] For advanced AI states (e.g. Boar Charge)

    duration?: number;
    maxDuration?: number;
    rotation?: number;
    rotationSpeed?: number;
    alpha?: number;
    facing?: number;
    animFrame?: number;
    attackAnim?: number;
    castAnim?: number; // [NEW] For casting spells/skills
    castingTimer?: number;
    maxAttackAnim?: number;

    chargeTimer?: number;
    cooldowns?: Record<string, number>;
    modifiers?: PlayerModifiers;
    upgradeCounts?: Record<string, number>;
    ammo?: number;
    maxAmmo?: number;
    reloading?: boolean;
    reloadTimer?: number;
    isSkill2Charging?: boolean;
    isSkill2MaxChargeEffectPlayed?: boolean; // [V5] Limit charge effect to once per charge
    skill2HoldTime?: number;
    angleOffset?: number; // [V5] For smooth distribution lerp
    quickReloadBuffTimer?: number;
    quickDrawStacks?: number;
    comboStage?: number;
    comboHitCount?: number;
    buffs?: Record<string, number>;
    activeBuffs?: Partial<Record<BuffType, number>>; // [NEW] centralized buff tracking
    vampiricCharges?: number;
    funnelCooldowns?: number[];
    isIaidoCharged?: boolean;
    isThunderDashing?: boolean; // [NEW] Thunder God dash invisibility state
    windEnduresCounter?: number;
    dashTimer?: number;
    dashCooldownTimer?: number;
    maxDashTimer?: number;
    dashDir?: Vector2;
    footstepTimer?: number;
    stationaryTimer?: number;
    mantraStacks?: number;
    fiveElementsTimer?: number;
    fiveElementsPhase?: number; // 0=Metal, 1=Wood, 2=Water, 3=Fire, 4=Earth
    mageBlockVfxTimer?: number;
    mageBlockVfxSource?: 'void_armor' | 'paper_clone';
    mageCastAction?: MageCombatBodyAction;
    mageCastActionTimer?: number;
    mageCastActionDuration?: number;
    mageSoulCollectBodies?: MageSoulCollectBody[];
    chaosBarrierGuardTimer?: number;

    omnislash?: {
        active: boolean;
        count: number;
        timer: number;
        originalPos?: Vector2;
    };

    swordAttackTimer?: number;
    attackSpeedMult?: number;
    isCharging?: boolean;
    element?: ElementalType;
    projectileType?: string;
    particleType?: string;
    leafType?: string;
    trail?: Vector2[];
    orbitAngle?: number;
    orbitRadius?: number;
    orbitSpeed?: number;
    targetOrbitAngle?: number; // Target angle for sword orbit animation
    scale?: number;
    hitList?: string[] | Set<string>;
    bladeState?: string; // [V5] Spirit Blade specific state
    params?: any; // Generic runtime params

    ricochetsLeft?: number;
    piercing?: boolean;
    teslaDetonation?: boolean;
    isFunnelShot?: boolean;
    isInferno?: boolean;

    // Taoist Skill Props
    s4TargetPos?: Vector2; // Used for Wan Fu Chao Zong confirmation targeting
    mageS4PreviewMarks?: number;
    mageS4PreviewTargets?: number;
    s4State?: string;
    creationTime?: number;
    mageBasicVolleyStep?: number;
    mageEmpoweredTalisman?: boolean;
    mageAppliesMark?: boolean;
    mageVolleyIndex?: number;
    mageVolleyCount?: number;
    mageResonanceStacks?: number;
    mageResonanceTargets?: number;
    s4Timer?: number;
    mageS4ArrayId?: string;
    mageS4Casting?: boolean;
    mageS4CastElapsedMs?: number;
    mageS4CastPhase?: 'RISING' | 'ACTIVE' | 'BURNING' | 'ENDING';
    mageS4RitualAnchor?: Vector2;

    swordState?: SwordState;
    isDefensive?: boolean; // [V5] Buzzsaw mode: deflects enemy projectiles
    subState?: 'IDLE' | 'SEEKING' | 'RETURNING'; // [V5] Interceptor State
    homePos?: Vector2; // [V5] Anchor pos
    targetEntityId?: string;
    piercePhase?: number;
    swordAttackDuration?: number;

    z?: number;
    zVelocity?: number;
    itemType?: ItemType;

    onBoat?: boolean;
    isSpecial?: boolean;
    onRealmBoat?: boolean;
    hitFlash?: number;
    pullTimer?: number;
    stunTimer?: number;
    stunType?: string;
    mageVulnerableTimer?: number;
    mageVulnerableMultiplier?: number;
    mageVulnerabilitySourceId?: string;
    burnTimer?: number;
    burnTickTimer?: number;
    specialAttackTimer?: number;
    damage?: number;
    deathTimer?: number;
    deathProcessed?: boolean; // Guard to prevent duplicate boss death callbacks
    markedForDeath?: boolean;

    // Xuanmen Properties
    homing?: boolean; // For Spirit Talisman
    swayPhase?: number; // For weaving motion
    turnRate?: number; // For steering strength
    chibakuState?: 'PULL' | 'SEAL' | 'EXPLODE'; // For Chibaku Tensei State Machine

    // Audio State Flags
    hasPlayedGather?: boolean;
    hasPlayedBurst?: boolean;
    hasPlayedInit?: boolean;

    // Enhanced Xuanmen Properties
    skillState?: SkillState; // For Charge/Aim skills (S1, S2)
    markedByXuanmen?: boolean; // S1: Soul-Fixing Mark
    talismanStacks?: number; // S1: Stack count for damage scaling
    talismanPreviousStacks?: number; // S1: Previous count for newest-mark animation
    talismanStackChangedAt?: number; // S1: Wall-clock timestamp of the last applied mark
    mageRewritten?: boolean;
    mageRewriteState?: 'REWRITTEN_FRIENDLY';
    mageRewriteTime?: number;
    mageRewriteSourceId?: string;
    mageRewriteSourceType?: 'CELESTIAL_REPEL';
    mageRewriteOriginalProjectileType?: string;
    mageTalismanStormEcho?: boolean;
    mageLaunchDelayTicks?: number;
    mageHomingTicksRemaining?: number;
    s2TargetPos?: Vector2; // S2: Aiming reticle position
    s3TargetPos?: Vector2; // S3: Aiming reticle position

    // Boss Trigger Props
    bossTriggerState?: BossTriggerState;
    relatedBossType?: BossType;
    triggerHealth?: number; // For breakable trigger objects
    triggerMaxHealth?: number;
    bossSpawnScheduled?: boolean; // Prevent multiple boss spawns

    // [NEW] Camp System Properties
    campId?: string;       // Links Campfire <-> Enemies
    locked?: boolean;      // For Campfire: Is it locked by leader?
    campState?: 'LOCKED' | 'UNLOCKED' | 'USED'; // Visual state
    isCampLeader?: boolean; // For Enemy: Killing this unlocks the camp

    // NPC Interaction Props (Runtime)
    attitude?: 'FRIENDLY' | 'NEUTRAL' | 'HOSTILE';
    targetId?: string;
    attackAnimProgress?: number;
    isPhase2?: boolean;     // [NEW] For phase-specific visuals

    // [NEW] Generalized Interaction Props
    interactionType?: InteractionType;
    interactionCost?: number;     // e.g. HP cost
    interactionDuration?: number; // Total channeling time in frames
    interactionProgress?: number; // Current channel progress
    chargeProgress?: number; // [NEW] For Ascension Altar

    // [NEW] Active Parry System
    parryTimer?: number;    // Invincibility window countdown (frames)
    parryCooldown?: number; // Cooldown until next parry allowed (frames)
    parrySuccess?: boolean; // True if parry successfully blocked an attack this frame

    // Class Specific States
    swordsmanState?: SwordsmanState;

    // Legacy / Misc
    bladeDance?: boolean;
    rollingInk?: boolean;
    flyingMode?: boolean; // [NEW] For flying mount logic
    active?: boolean;    // [NEW] For Object Pooling (Particles/Props)
}

export interface SwordsmanState {
    bladeIntent: number;
    skill1: { active: boolean; chargeStart?: number; cloneId?: string; clonePos?: Vector2; duration?: number; chargePhase?: 'CROUCH' | 'LAUNCH' }; // S1: Shadow/Ink (chargePhase for Ink Rider transition)
    skill2: {
        active: boolean;
        orbitSpeed?: number;
        bladeCount?: number;
        chargeStart?: number;
        isCharging?: boolean;
        chargeProgress?: number; // [V5] Legacy charge ratio (0-1)
        // [V5] Spirit Blade: Return properties
        bladeAmmo?: number;
        regenTimer?: number;
        isBtnDown?: boolean;
        pressStartTime?: number;
        lastThrowTime?: number;
        recallTriggered?: boolean;
        isRecalling?: boolean;
        recallStartTime?: number;
    };
    skill3: {
        active: boolean;
        state?: 'RISING_SLASH'; // [NEW] Default S3 State
        duration?: number;
        tornadoId?: string; // Wind God: Resonance Tornado ID
        // Thunder God: Dash state
        isDashing?: boolean;
        dashStartPos?: Vector2;
        dashTargetPos?: Vector2;
        dashProgress?: number; // 0 to 1
        dashTrailPoints?: Vector2[]; // For lightning trail rendering
    }; // S3: Tornado/Dash + Resonance

    skill4: { active: boolean; mode?: 'INK' | 'TOMB'; targetPos?: Vector2 }; // S4: Ult
}

// --- STORY MODE TYPES ---

export interface StoryRegion {
    id: string;
    name: string;
    description: string;
    factionInfluence: string;
    environment: string;
    type?: MapType;
}

export interface StoryNPC extends Omit<Entity, 'id' | 'type' | 'pos' | 'velocity' | 'radius' | 'hp' | 'maxHp' | 'color'> {
    id: string; // Add explicit ID back
    name: string;
    title: string;
    description: string;
    faction: string;
    attitude: 'FRIENDLY' | 'NEUTRAL' | 'HOSTILE';
    factionQuests?: string[];
    visualType?: 'BASIC' | 'SHOOTER' | 'TANK' | 'BOSS';
    defaultPos?: Vector2;
    color?: string;
    schedule?: ScheduleItem[]; // Added Schedule
}

export interface DialogueLine {
    speaker: string;
    text: string;
    emotion?: 'neutral' | 'angry' | 'happy' | 'combat';
}

export interface StoryLogEntry {
    id: string;
    speaker: string;
    text: string;
    timestamp: number;
    type: 'NARRATIVE' | 'DIALOGUE' | 'ACTION';
}

export interface PlayerProfile {
    faction: string;
    rank: string;
    reputation: Record<string, number>;
    skills: string[];
}

export interface StoryState {
    currentRegion: StoryRegion;
    visibleNPCs: StoryNPC[];
    activeScript: DialogueLine[];
    scriptIndex: number;
    narrativeLog: StoryLogEntry[];
    playerStatus: string;
    playerProfile: PlayerProfile;
    turn: number;
    isGenerating: boolean;
    // New: World State for Story
    worldTime: WorldTime;
}

export interface QuestObjective {
    type: 'TALK' | 'KILL' | 'GOTO';
    targetId: string;
    targetName?: string;
    count?: number;
    current?: number;
    location?: Vector2;
}

export interface QuestStep {
    id: string;
    title: string;
    description: string;
    objective: QuestObjective;
    startDialogue?: DialogueLine[];
    endDialogue?: DialogueLine[];
    nextStepId?: string | null;
}

export interface CampaignState {
    currentStepId: string;
    isDialogueActive: boolean;
    completedSteps: string[];
}

export interface StorySaveData {
    currentStepId: string | null;
    npcStates: Record<string, {
        attitude: 'FRIENDLY' | 'NEUTRAL' | 'HOSTILE';
        hp: number;
        dead: boolean;
    }>;
    playerReputation: Record<string, number>;
    timestamp: number;
}


