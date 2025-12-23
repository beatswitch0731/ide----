# Implement Boss Temples

## Problem

Currently, all bosses are summoned via a generic "Boss Altar" or simply spawn automatically. This lacks thematic depth and fails to showcase the unique personality of each boss. The user requests unique, 2.5D stereoscopic temple buildings for each of the three bosses (Toxic Titan, Shogun, Devil Boy) that can be triggered after killing 50 enemies.

## Solution

We will implement three distinct 2.5D temple structures, each with a unique visual style and interaction mechanic matching the boss's theme.

### 1. Toxic Bio-Reactor (Toxic Titan)

- **Theme**: Industrial/Toxic/Mutated Nature.
- **Visual**: A bubbling vat of green goo connected to rusted pipes and pulsating organic vines.
- **Interaction**: "Overload" (Smash/Attack interaction). The player must attack the reactor to breach it.

### 2. Cursed Shogun Shrine (Rotting Shogun)

- **Theme**: Feudal Japan/Undead/Shadow.
- **Visual**: A dilapidated Torii gate draped in tattered spirit seals (Ofuda) and surrounded by ghostly blue fire.
- **Interaction**: "Ritual" (Channel/Hold Key). The player must stand still and hold 'E' to channel spirit energy, risking vulnerability.

### 3. Hellfire Totem (Devil Boy)

- **Theme**: Hell/Fire/Metal.
- **Visual**: An obsidian pillar erupting with lava, adorned with skulls and chains.
- **Interaction**: "Blood Sacrifice" (Instant Pay HP). Interaction is instant but costs 20% of max HP to summon.

## Logic Changes

1. **Spawn Logic**: Replace the current `BOSS_ALTAR` spawn logic in `GameCanvas.tsx` / `bossManager.ts` to dynamically choose one of these three props based on the map type (which determines the boss pool) or purely random if the map supports all.
2. **Trigger Condition**: The props spawn in a "Dormant" state. They only become "Active/Interactable" when `stats.enemiesKilled >= 50`.
3. **Interaction Handling**: specialized logic for each interaction type (Attack-to-trigger vs Hold-to-trigger vs Pay-HP).
