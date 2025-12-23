# Timed Mode Technical Design

## Architecture Overview

### 1. Game Mode & Wave Management

Instead of complicating `GameCanvas.tsx` with massive `if/else` blocks for each mode, we will introduce a lightweight **WaveSystem** (or `SpawnDirector`) to handle enemy spawning rules.

* **`WaveSystem`**: A controller that takes the current `GameTime`, `GameMode`, and `PlayerStats` to determine *what* and *how many* enemies to spawn.
* **`GameMode` Enum**: Expanded to include `TIMED` and `ENDLESS`.

### 2. Wave Progression Logic (Timed Mode)

Total Duration: **20 Minutes** (1200 seconds).
Wave Duration: ~3 Minutes (180s) per wave for the first 5 waves.

| Wave | Time Interval | Description | Enemy Multipliers |
| :--- | :--- | :--- | :--- |
| **1** | 00:00 - 03:00 | Intro scaling | HP: 1.0x, Dmg: 1.0x, Density: Low |
| **2** | 03:00 - 06:00 | Ramp up | HP: 1.2x, Dmg: 1.1x, Density: Med |
| **3** | 06:00 - 09:00 | Pressure | HP: 1.5x, Dmg: 1.2x, Density: High |
| **4** | 09:00 - 12:00 | Heavy | HP: 2.0x, Dmg: 1.4x, Density: Very High |
| **5** | 12:00 - 15:00 | Swarm | HP: 3.0x, Dmg: 1.5x, Density: Swarm |
| **6** | 15:00 - 18:00 | **Mini-Boss** | Spawn 1x **Toxic Titan**. Mobs reduce slightly. |
| **7** | 18:00 - 20:00 | **Final Boss** | Spawn 2x **Toxic Titans**. Final stand. |

### 3. Performance & Optimization Strategy

To achieve "oppressive density" without lag:

1. **Spatial Hashing Optimizations**: Ensure the existing `SpatialHash` is tuned for the increased entity count.
2. **Object Pooling pattern** (Soft Implementation): Instead of `new Entity()`, reuse dead entity objects if possible, or at least minimize deep cloning of properties during spawn.
    * *Note*: A full Object Pool might be too large a refactor. A "Soft Pool" where we keep a `deadEnemies` array and pop from it is a quick win.
3. **Render Culling**: Strictly cull off-screen processing.
    * Enemies far off-screen should have reduced update frequency (e.g., update physics only every 2nd or 4th frame).
4. **Batch Processing**: separating collision checks into "static" (walls) and "dynamic" (projectiles) phases to minimize `O(N^2)` checks.

### 4. Enemy Scaling Formula

Dynamic scaling based on Wave Index `W` and Time `T`:

```typescript
HpMultiplier = 1 + (WaveIndex * 0.25) + (TimeElapsed / 600) * 0.5;
DamageMultiplier = 1 + (WaveIndex * 0.1);
SpawnRateDesc = BaseRate / (1 + WaveIndex * 0.2); // Smaller interval = faster spawns
```

### 5. UI Updates

* **Top Bar**:
  * **Timed**: Shows `MM:SS` counting down (or up to 20:00).
  * **Endless**: Shows `MM:SS` counting up.
* **Wave Indicator**: Shows "WAVE X / 7" (Timed) or just "WAVE X" (Endless).

## Data Structures

```typescript
// types.ts
export enum GameMode {
    ROGUE = 'ROGUE',      // Legacy/Default
    ENDLESS = 'ENDLESS',  // Explicit Endless
    TIMED = 'TIMED',      // New 20min Challenge
    STORY = 'STORY'
}

// Wave Config
interface WaveConfig {
    startTime: number;
    endTime: number;
    hpMult: number;
    dmgMult: number;
    spawnInterval: number;
    maxEnemies: number;
    bossSpawns?: BossType[];
}
```
