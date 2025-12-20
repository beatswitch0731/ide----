# Tasks: Redesign Xuanmen Skills (Visuals & Mechanics)

- [ ] **1. Skill Logic Redesign (`combatSystem.ts`)**
  - [ ] **S1 (Soul-Fixing Curse):** Implement Aim -> Mark -> Detonate state machine.
  - [ ] **S2 (Heavenly Subjugation):** Implement Aim -> Vortex + Knockback.
  - [ ] **S3 (Starfall Void Seal):** Implement Rift entity logic (Summon -> Pull -> Explode).
  - [ ] **S4 (Chibaku Tensei):** Refine Ultimate phases (Gravity Lines -> Planet Model -> Mushroom Cloud).

- [ ] **2. Visual Effects Implementation (`renderSystem.ts`)**
  - [ ] **S1:** Draw Crosshair, Talisman Counter, Talisman Projectile, Fix Mark ("定").
  - [ ] **S2:** Draw Purple Vortex & Ring Shockwave.
  - [ ] **S3:** Draw Void Rift & Astral Hands.
  - [ ] **S4:** Draw Gravity Lines, Rock Planet (Enhanced), Mushroom Cloud.

- [ ] **3. Data Updates (`constants.ts` & `types.ts`)**
  - [ ] Add new states (`isCharging`, `chargeStart`, `markedByXuanmen`) to `Entity`.
  - [ ] Update `MAGE_SKILLS` info.
  - [ ] Tune cooldowns and damage values for new mechanics.
