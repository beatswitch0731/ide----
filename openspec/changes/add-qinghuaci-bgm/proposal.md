# Change: Add Qing Hua Ci BGM

## Why

The user requested to optimize the built-in BGM by implementing a Chinese-style BGM with "Xianxia" characteristics, specifically inspired by Jay Chou's "Blue and White Porcelain" (Qing Hua Ci). The current procedural BGM ("Tian Ya Guo Ke" style) is good but the user specifically requested this new melody.

## What Changes

- Implement a new procedural audio generation method `startQingHuaCiBGM` in `AudioManager.ts`.
- The BGM will feature:
  - Melody: Based on the chorus of "Qing Hua Ci" (Blue and White Porcelain), corrected for timing and notes.
  - Instruments: Piano (for main melody) and Guzheng (for harmony/arpeggios).
  - Key: D Major (pentatonic scale).
- Replace the default startup BGM call from `startTianYaBGM` to `startQingHuaCiBGM`.

## Impact

- Affected specs: `audio`
- Affected code: `services/AudioManager.ts`
