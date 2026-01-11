# Active Context: S1 Visual Refactor & Game Loop

## 🎯 Current Focus

- Refactoring Swordsman S1 (Uncharged) to use high-fidelity "Three-Stage" visuals (Gathering, Slash, Impact).
- Moving away from geometric drawing to Texture/Sprite based rendering for S1.
- Tuning Game Mode navigation (Retry Button).

## 🧱 Architecture Decisions

- **S1 Visuals**:
  - Phase 1 (Gathering): Separate `S1_GATHERING` projectile (Visual only), duration 15 frames. Uses `s1_aura.png` and `s1_glyph.png`.
  - Phase 2 (Slash): `S1_SLASH_V2` projectile. Uses `s1_slash_v2.png` with dynamic stretch/squash in `SwordsmanSkillRenderer`.
  - Phase 3 (Impact): `S1_IMPACT` projectile spawned on hit/expiry. Uses `s1_impact.png` (2x2 sprite sheet).
- **Asset Location**: All S1 VFX assets in `public/assets/vfx/`.
- **Rendering Dispatch**: `renderSystem.ts` dispatches to `SwordsmanSkillRenderer`.
- **Collision Logic**: `GameCanvas.tsx` handles `S1_SLASH_V2` specific hit detection to trigger `S1_IMPACT`.

## 📝 Key Constants

- **S1_SLASH_V2 Speed**: 25 (Fast)
- **S1 Duration**: 25 frames
- **Impact Duration**: 20 frames
- **Cooldown**: 500ms

## 🚧 Next Steps

- Verify S1 visuals in-game.
- If S1 Charged needs similar refactor, apply later (currently focused on Uncharged).
- Clean up any unused "VOID_FLASH" assets if deprecated.
