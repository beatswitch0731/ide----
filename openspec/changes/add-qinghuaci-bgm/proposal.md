# Change: Add Comfortable BGM

## Why

The user requested a "Comfortable & Lively" BGM that is energetic but relaxed, with a "Royal Road" chord progression and layered arrangement. This replaces the previous "Tian Ya Guo Ke" and "Qing Hua Ci" experiments.

## What Changes

- Implement procedural audio generation `startComfortableBGM` in `AudioManager.ts`.
- **Features**:
  - **Style**: Comfortable, lively, atmospheric (88 BPM).
  - **Key/Chords**: C Major, focusing on F-G-Em-Am ("Royal Road").
  - **Structure**: Extended 32-bar loop with distinct phases (Intro, Warmth, Lively, Reflection).
  - **Instrumentation**: Kalimba/EP (Melody), Warm Pad (Harmony), Cello/Low Strings (Atmosphere), Sub Bass, Percussion.
- Update `GameCanvas.tsx` and `RogueCanvas.tsx` to use this new BGM.

## Impact

- Affected specs: `audio`
- Affected code: `services/AudioManager.ts`
