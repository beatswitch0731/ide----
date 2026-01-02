# Enhance Ascension Visuals (Reshape Plan)

## Goal

Implement a "Reshaped" visual experience for the Dragon Platform Ascension, focusing on the **Taiji Rotation Charge** mechanic.

## Design Concept: "The Awakening of the Ancient Array" (太极阵·更生)

Instead of a simple rotation, the platform behaves like an ancient mechanism waking up.

### Phase 1: Resonance (0-30% Charge)

- **Visual**: The Taiji plate rotates slowly (Idle speed).
- **Effect**: "Breathing" glow on the Yin/Yang eyes.
- **Particles**: Levitating dust/leaves (Nature energy) begin to gather gently.

### Phase 2: Acceleration (30-80% Charge)

- **Visual**: Rotation accelerates exponentially.
- **Effect - "Bagua Activation"**: The 8 Trigrams (runes) on the outer rim light up sequentially in gold.
- **Effect - "Spirit Trail"**: The rotating leaves stretch into **Spirit Streams** (long trails), visualizing the vortex force.
- **Color**: shift from Earthy (Green/Brown) to Celestial (Gold/Cyan).

### Phase 3: Breach (80-100% Charge)

- **Visual**: Maximum RPM. The Taiji becomes a blur of light.
- **Effect - "Void Tear"**: The center emits a blinding vertical column of light (The Path).
- **Effect - "Chromatic Aberration"**: The edge of the platform glimmers with 5-color Daoist light (RGB split effect simulated via offsets).
- **Impact**: Screen shake intensity peaks.

## Technical Implementation

- **Target File**: `src/features/environment/DragonRenderer.ts`
- **Modifications**:
  - Refine `drawDragonPlatform` to accept `ascensionProgress`.
  - Replace the simple particle loop with a **"Vortex Stream"** renderer.
  - Add `renderBaguaRunes` helper (Procedural geometry or font-based).
  - Add `renderVerticalBeam` for the final breach.
- **Constraints**: No new assets (images). Use procedural Canvas2D for maximum sharpness and performance.
