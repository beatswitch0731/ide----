# Active Context: Bug Fix - Entity Adsorption

## 🎯 Current Focus

- Investigating and fixing the "Adsorption" bug where enemies stick to the player in Training Mode.
- **Completed**: S1 Visual Refactor (Ink & Jade theme).

## 🧱 Architecture Decisions

- **Training Mode Map**:
  - Implemented `TrainingGrid` map generator (`systems/map/rogue/TrainingGrid.ts`) to provide a guaranteed flat, obstacle-free surface.
  - Replaces the previous behavior where Training Mode fell back to `ForgottenValley` (rogue map), causing invisible mountain collisions that triggered enemy anti-stuck logic.
  - **Physics**: Player has infinite movement (noclip) on Training Grid, but enemies still respect terrain. The flat map ensures no conflict.

- **S1 Visuals** (Previous):
  - Phase 1 (Gathering): Rendered *behind* character to prevent occlusion. Uses `S1_GATHERING` projectile.
  - Phase 2 (Slash): Offset by 50px forward.

## 📝 Key Constants

- **S1_SLASH_V2 Speed**: 25 (Fast)
- **Training Grid**: 200x200 tiles, Grass only.

## 🚧 Next Steps

- **Verify**: User to manually test Training Mode to confirm enemies no longer stick to player.
- **Monitor**: Check if any other maps have similar invisible collision issues.
