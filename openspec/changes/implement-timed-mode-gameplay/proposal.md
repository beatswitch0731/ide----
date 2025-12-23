# Implement Timed Mode Gameplay

**Change ID:** `implement-timed-mode-gameplay`
**Status:** `Draft`

## Problem

The current game only offers a single "Endless" rogue-like mode (formerly just `ROGUE`). Players lack a structured, time-limited challenge with a defined victory condition. The user specifically requested a "Timed Mode" with increasing difficulty, distinct waves, and a climactic double-boss battle.

## Solution

Introduce a distinct **Timed Mode** (`GameMode.TIMED`) alongside the existing **Endless Mode** (`GameMode.ENDLESS`).

### Key Features

1. **Fixed Duration**: 20 minutes total runtime.
2. **Structured Waves**:
    * **Waves 1-5 (0-15m)**: Progressive difficulty (enemy stats + density) every 3 minutes.
    * **Wave 6 (15-18m)**: Spawns 1 **Toxic Titan** boss.
    * **Wave 7 (18-20m)**: Spawns 2 **Toxic Titan** bosses.
3. **Performance Optimization**: Implementation will focus on efficient entity management and loop optimization to maintain high FPS despite increased enemy density.
4. **Oppressive Atmosphere**: Difficulty curve designed to provide "manageable pressure" - high enemy counts but fair scalability.

## Impact

* **New Game Mode**: Accessible via Main Menu.

* **UI Updates**: Top HUD displays "Time Remaining" and "Current Wave".
* **Refactoring**: Introduction of a `WaveSystem` to decouple spawning logic from the main game loop, improving code maintainability.
