# Change: Implement Water Portal and Realm Ferry Interaction

## Why

The user wants a more immersive transition to the Snow Map after defeating the boss. Specifically, a "Water Portal" (2.5D, vivid) should appear, accessible only by the "Ghost Ship" (Realm Ferry).

## What Changes

- **GameCanvas**:
  - Modify `handleBossDefeated` to spawn a `WATER_PORTAL` entity on water near the Ghost Ship.
  - Update `handleInteract` to support `WATER_PORTAL` interaction.
  - Enforce restriction: Portal can only be triggered if `player.onRealmBoat` is true.
  - Add transition visual effects ("traversing worlds").
- **Types**:
  - Add `WATER_PORTAL` to `DecorationType` or `Entity` types if needed.
- **Assets/Visuals**:
  - Use particle effects to create a vivid 2.5D portal appearance.

## Impact

- **Affected Specs**: `map-interaction`
- **Affected Code**: `components/GameCanvas.tsx`, `types.ts`
