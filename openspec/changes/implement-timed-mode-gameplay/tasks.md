# Implementation Tasks

- [x] **Core Types & Config**
  - [x] Update `GameMode` enum in `types.ts` (Add `TIMED`, `ENDLESS`).
  - [x] Create `data/waveConfig.ts` to define the 7-wave structure and scaling rules.

- [x] **Wave System Logic**
  - [x] Implement `systems/WaveSystem.ts` or `WaveManager` class.
  - [x] Logic for detecting wave transitions.
  - [x] Logic for triggering Boss Spawns (Wave 6 & 7).

- [x] **Game Loop Integration**
  - [x] Modify `GameCanvas.tsx` to initialize the correct mode (`TIMED` vs `ENDLESS`).
  - [x] Integrate `WaveSystem.update()` into the main game loop.
  - [x] Implement "Victory" condition at 20:00 (if player survives).

- [x] **UI Updates**
  - [x] Update `MainMenu.tsx` to support the sub-menu selection (Endless/Timed).
  - [x] Update `UIOverlay.tsx` to handle `GameMode`-specific displays (Timer/Wave Count).
  - [x] Update `App.tsx` to pass `gameMode` to `GameCanvas`.

- [ ] **Optimization (Future)**
  - [ ] Implement "Soft Object Pooling" for enemies in `GameCanvas` or `EnemySystem`.
  - [ ] Verify FPS stability with high enemy count (Wave 5).
