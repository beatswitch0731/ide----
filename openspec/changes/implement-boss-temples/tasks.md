# Tasks: Implement Boss Temples

- [ ] **Define Types**: Add `TOXIC_REACTOR`, `SHOGUN_SHRINE`, `HELLFIRE_TOTEM` to `DecorationType` and `PropType` enums in `types.ts`.
- [ ] **Render System**: Implement 2.5D rendering functions for each new prop in `renderSystem.ts`.
  - [ ] `drawToxicReactor`: Bubbling green liquid, pipes, 2.5D tank.
  - [ ] `drawShogunShrine`: Torii gate, hanging papers, blue fire.
  - [ ] `drawHellfireTotem`: Obsidian rock, lava cracks, glowing skulls.
- [ ] **Spawn Logic**: Update `bossManager.ts` to spawn these specific props instead of the generic `BOSS_ALTAR` based on map context.
- [ ] **Interaction Logic**: Update `GameCanvas.tsx` to handle the unique trigger mechanics.
  - [ ] "Overload" (Attack detection for Reactor).
  - [ ] "Ritual" (Channeling timer for Shrine).
  - [ ] "Sacrifice" (HP deduction for Totem).
- [ ] **Activation State**: Add logic to check `enemiesKilled >= 50` before enabling interaction (visual cues for Dormant vs Active).
- [ ] **Clean Up**: Remove legacy `BOSS_ALTAR` spawn code if fully replaced.
