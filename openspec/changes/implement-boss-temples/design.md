# Design: Boss Temples

## Architecture

We will extend the `Decoration` and `Entity` systems to support three new distinct "Boss Trigger" prop types. These will share a common interface usage (`propType: PropType.BOSS_TRIGGER`) but will have distinct `subtype`s for rendering and specific `interactionType`s.

### 1. Data Structures

**Update `types.ts`:**

```typescript
enum DecorationType {
    // ...
    TOXIC_REACTOR = 'TOXIC_REACTOR',
    SHOGUN_SHRINE = 'SHOGUN_SHRINE',
    HELLFIRE_TOTEM = 'HELLFIRE_TOTEM'
}

enum InteractionType {
    PRESS = 'PRESS',       // Standard (E)
    HOLD = 'HOLD',         // Channeling (Hold E)
    ATTACK = 'ATTACK',     // Breakable prop
    SACRIFICE = 'SACRIFICE' // Instant cost
}

interface Entity {
    // ...
    interactionType?: InteractionType;
    interactionCost?: number; // e.g., HP cost
    interactionDuration?: number; // For HOLD
    interactionProgress?: number; // Runtime state
}
```

### 2. Rendering Strategy (`renderSystem.ts`)

Each building will use the pseudo-3D stack technique used for the current Altar and Chests, but with higher complexity.

* **Toxic Reactor**:
  * Base: Cylindrical metal tank (gray).
  * Fill: Semi-transparent green rect height modulated by `sin(time)` for liquid level.
  * Details: Pipes sticking out (lines with width), warning signs (yellow/black rects).
  * VFX: Bubbles rising (particles).

* **Shogun Shrine**:
  * Structure: Two vertical pillars (red wood), one horizontal lintel (black/gold). 2.5D projection for depth.
  * Details: Hanging `Ofuda` (white paper strips) swaying with `sin(time)`.
  * VFX: Blue "Will-o'-the-wisp" flames at the base.

* **Hellfire Totem**:
  * Shape: Rough, jagged obsidian obelisk (dark gray/black).
  * Texture: Cracks drawn with glowing orange/red gradients.
  * Details: Skulls embedded at the corners.
  * VFX: Heat distortion (simple particle drift) and ember sparks.

### 3. Logic Flow

1. **Spawn**: At Level Start (or fixed location), `bossManager` spawns the prop corresponding to the map's boss.
    * Status: `dormant` (Grayed out / "Locked" text).
2. **Unlock**: In `GameCanvas` loop, check `stats.enemiesKilled >= 50`.
    * If met, change state to `active` (Visual glow, "Ready" text).
3. **Trigger**:
    * **Reactor**: Player attacks collide with hitbox -> lower `triggerHealth`. When 0 -> Spawn Toxic Titan.
    * **Shrine**: Player holds 'E'. Show progress bar. When full -> Spawn Shogun.
    * **Totem**: Player presses 'E'. Check HP > 20%. Deduct HP -> Trigger shake -> Spawn Devil Boy.

### 4. Audio

* Reactor: `playSludgeBubble()` (loop), `playMetalCrash()` (trigger).
* Shrine: `playGhostWhisper()` (loop), `playBellTolling()` (trigger).
* Totem: `playLavaHiss()` (loop), `playDemonRoar()` (trigger).

## Open Questions

* Should the props be destructible before the kill count is reached? -> **No**, they should be invulnerable/inert until 50 kills.
* What happens if the player doesn't interact? -> The boss never spawns (Optional Boss).
