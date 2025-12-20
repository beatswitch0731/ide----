# Proposal: Implement Xuanmen (Taoist) Class

**Change ID:** `implement_xuanmen_class`
**Status:** `Draft`

## Summary

Replace the generic "Tech Mage" with the "Xuanmen" (Taoist Mystic) class. This class focuses on high-impact cosmic spells, gravity manipulation, and Taoist talismans. The flagship feature is the "Chibaku Tensei" (Earthburst Heavenly Star) ultimate skill, which provides a visually stunning mass-control and burst damage effect.

## Motivation

The current `MAGE` class in `constants.ts` is a placeholder with generic skills (`m1`-`m4`) and no dedicated upgrade tree. The user requested a high-impact character with a "Chibaku Tensei" style ultimate and a comprehensive upgrade system comparable to the Samurai and Gunner classes.

## Scope

1. **Refactor `MAGE` Stats:** Update descriptions, sprites (palettes), and base stats in `constants.ts`.
2. **Redesign Skills (`combatSystem.ts`):**
    * **Skill 1:** *Spirit Talisman* (Tracking projectiles).
    * **Skill 2:** *Void Step* (Teleport/Dash with after-effect) or *Gravity Push*.
    * **Skill 3:** *Five Elements Array* (Orbiting defense/offense).
    * **Skill 4 (Ult):** *Chibaku Tensei* (Gravity Singularity -> Seal -> Explode).
3. **Implement VFX (`renderSystem.ts`):** High-fidelity canvas rendering for all 4 skills, especially the Ultimate.
4. **Add Upgrades (`constants.ts`):** Create `MAGE_UPGRADES` and `MAGE_EVOLUTIONS` lists with unique mechanics (Talisman splitting, Gravity crushing, etc.).
5. **UI Updates:** Ensure skill icons and descriptions match the new theme.

## Verification

* **Gameplay:** Player can select Mage (Xuanmen) and use all 4 skills.
* **Visuals:** Chibaku Tensei creates a sealed sphere of enemies and debris before exploding.
* **Progression:** Upgrade options appear correctly in the level-up menu.
