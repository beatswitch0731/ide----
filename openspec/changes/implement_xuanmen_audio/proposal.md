# Implement Xuanmen Class Phased Audio Effects

## Goal

Implement a dedicated procedural audio system for the Xuanmen (Mage) class skills. The audio should be:

- **Reasonable & Satisfying**: Provide clear feedback for gameplay actions (charge, cast, impact).
- **Non-Noisy**: Avoid harsh frequencies or overwhelming volume; maintain a clean mix.
- **Ethereal**: Use synthesis techniques (sine/triangle waves, bells, chimes, soft pads) to fit the "Taoist/Mystic" theme.
- **Phased & Detailed**: distinct sounds for Charge, Release, Flight, and Impact phases.

## Context

Currently, the Xuanmen class uses generic or placeholder sounds (e.g., standard "MAGIC" shoot sound). The user wants a polish pass to make the audio match the high-quality visual overhaul recently implemented.

## Key Changes

1. **Extend `AudioManager.ts`**: Add a dedicated `XuanmenAudio` module or methods.
2. **Procedural Synthesis**: Use Web Audio API (Oscillators, Filters, GainNodes) to generate sounds dynamically, avoiding the need for external assets.
3. **Skill-Specific Audio**:
    - **S1 (Soul-Fixing Curse)**: Ethereal charging hum (talisman flutter), crisp release (paper snap), subtle impact (bell/chime).
    - **S2 (Gravity Vortex)**: Deep, low-frequency suction hum (filtered noise), sharp singularity "ping", clean boom for burst.
    - **S3 (Void Rift)**: Space/Vacuum ambiance, tearing sound for rift open, heavy low-end for hand grasp, massive but smooth impact (gong/bass drone).
    - **S4 (Chibaku Tensei)**: Ominous low rumble (descent), wind shear (high filter sweep), massive terrestrial impact (multi-layered explosion without ear-piercing treble).

## Implementation Strategy

- Implement a `playSynthesizedSound` helper in `AudioManager` for flexible sound generation.
- Create distinct functions for each skill phase (e.g., `playS1Charge`, `playS1Release`).
- Tune frequencies to be harmonic (e.g., Pentatonic scale) to match the BGM.
