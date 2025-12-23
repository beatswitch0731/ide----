# Design: Ascension Visuals

## Rendering Strategy

- **Rotation**: The Taiji is already procedural in `dragonRenderSystem.ts`. We will update `drawDragonPlatform(ctx, time)` to `drawDragonPlatform(ctx, time, ascensionProgress)`.
- **Dynamic Speed**:
  - `rotationSpeed = baseSpeed + (progress * progress) * 0.05`.
  - This provides a "wind-up" feel.
- **Particles & Atmosphere**:
  - **Beams**: Draw vertical gradients (`rect`) with additive blending.
  - **Swirl**:
    - Procedural arcs/spirals in `drawDragonPlatform`.
    - Accumulation effect scaling with `progress`.
  - **Screen**:
    - At `progress > 0.9`, increase screen shake intensity.
    - At `progress >= 1.0`, trigger full whiteout.

## State Management

- `GameCanvas.tsx`'s `ascensionTimer` controls the flow.
- Pass `timer / maxTime` to the render function.
