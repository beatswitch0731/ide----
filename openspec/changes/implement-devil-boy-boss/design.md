# Design: Elite Boss "Devil Boy"

## 1. Visual Representation: Composite Model

The "Devil Boy" will not be a simple sprite. To make it "Elite", we will use a **Composite Rendering Approach**:

- **Layer 1: Shadow**: A dynamic, semi-transparent oval shadow that scales with altitude (if we add flying frames).
- **Layer 2: Base Sprite**: The central character from the assets.
- **Layer 3: Dynamic Wings**: Two additional sprite instances for the wings.
  - They will follow the body but have a `Math.sin(time * speed)` vertical oscillation to simulate flapping.
- **Layer 4: Particle Glow**: A constant emission of subtle ember particles from the wings and eyes.

## 2. Advanced Composite Effects (3 Designs)

### Effect A: Inferno Surge (烈焰冲锋)

*A high-speed dash that looks "viscous" and hot.*

- **Logic**:
  - While dashing, create periodic "Flash clones" (alpha-faded sprites) along the path.
  - Emit `SHARD` particles with `additive` blending to create a "trailing light" look.
  - Apply a localized `hue-rotate` or `brightness` filter to the area behind the boss temporarily.

### Effect B: Hellfire Rain (地狱戟雨)

*Tridents summoned from above, impacting with weight.*

- **Logic**:
  - **Phase 1 (Warning)**: Draw a red circular progress ring on the target location.
  - **Phase 2 (Descent)**: Render a Trident sprite scaled $3 \to 1$ over time with a `motion-blur` shadow.
  - **Phase 3 (Impact)**: Create a `Composite Particle`:
    - Inner: High-density white circles.
    - Outer: Expanding red/orange rings (`lineWidth` decreasing over time).
    - Ground: A temporary "cracked" decal on the map coordinate.

### Effect C: Void Shriek (空之怒吼)

*A powerful repelling AOE shockwave.*

- **Logic**:
  - **Visual**: Draw 3 expanding concentric circles with staggered timing.
  - **Distortion**: If performance allows, use a small canvas displacement or just high-opacity air-warping particles.
  - **Feedback**: Immediate screen-wide `shake` with decreasing frequency.

## 3. Performance Considerations

- **Particle Batching**: Use a single shared array for all VFX particles to minimize allocations.
- **Culling**: Don't calculate or render the composite layers if the boss is more than 300px off-screen.
- **Pre-rendering**: If the wing animation is complex, consider pre-blitting the composite states to an off-screen buffer.
