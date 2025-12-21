# Design: Xuanmen Audio Synthesis

## Aesthetic Goals

- **Ethereal**: Use predominantly Sine and Triangle waves with heavy reverb/delay tails.
- **Non-Noisy**: Apply Low-Pass Filters (LPF) with cutoffs < 3000Hz for most sound effects to prevent ear fatigue.
- **Harmonic**: All tonal sound effects should snap to the D Minor / F Major Pentatonic scale to harmonize with `startTianYaBGM`.

## Technical Architecture

### 1. `playSynthesizedSound(params)`

A flexible helper in `AudioManager` that accepts:

- **Oscillators**: Type (sine, triangle, saw), frequency, detune.
- **Envelope**: Attack, Decay, Sustain, Release (ADSR).
- **Filter**: Type (LPF, HPF, BP), frequency, Q, envelope.
- **Modulation**: FM or AM synthesis options (optional).

### 2. Skill Sound Palette

#### S1: Soul-Fixing Curse (Paper/Talisman)

- **Charge**: High-speed, low-volume "flapping" sound. AM synthesis (Tremolo) on filtered white noise.
- **Release**: Quick "Snap". Short decay burst of high-passed noise + a single high sine tone (e.g., A6).
- **Impact**: Soft glass/bell chime. Sine wave with long release, slightly detuned for shimmer.

#### S2: Gravity Vortex (Space/Gravity)

- **Cast**: Reverse cymbal effect (volume swell).
- **Suction**: Shepard Tone illusion or simple LPF sweep (200Hz -> 800Hz -> 200Hz) on sawtooth wave.
- **Burst**: "Sub-drop". Sine wave sweeping from 150Hz down to 40Hz rapidly. No high-end crunch.

#### S3: Void Rift (Cosmic/Dimensional)

- **Open**: Tearing sound. Band-pass filtered Sawtooth sweeping up.
- **Grasp**: Deep drone. Triangle wave at ~60Hz + 120Hz.
- **Collapse**: Massive Gong. Multiple sine waves (fundamental + non-integer harmonics) with long decay.

#### S4: Chibaku Tensei (Earth/Apocalypse)

- **Descent**: wind shear. High-pass noise filter sweeping down.
- **Impact**: Multi-layer explosion.
  - Layer 1: Sub Kick (40Hz).
  - Layer 2: Body (150Hz Triangle).
  - Layer 3: Debris (Filtered Noise crunches).
  - **Crucial**: Omit high-frequency "white noise" splash often found in stock explosions.

## Safety Limits

- Global SFX Limiter: Ensure no generated sound exceeds 0.8 gain to prevent clipping.
- Mute/Cleanup: All oscillators must call `stop()` and disconnect to prevent memory leaks.
