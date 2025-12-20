# Technical Design: Continuous Procedural Mountains

## 1. Core Architecture

The system abandons sprite-based rendering in favor of a **Procedural Shader-like Approach** running on the CPU canvas API. By computing color and geometry based on **World Coordinates** (`x`, `y`) rather than Tile Indices, adjacent tiles seamlessly merge into a single visual landmass.

## 2. Rendering Layers (Order of Operations)

The `drawMountain` function (renderSystem.ts) executes the following layers:

### Layer A: The Plateau (Top Surface)

- **Concept:** Every mountain tile is part of a continuous high-altitude surface.
- **Base Color:** `#4a6572` (Midtone Blue-Grey)
- **Texture Noise:**

  ```typescript
  noise = Math.sin(x * 0.05 + seed) * Math.cos(y * 0.05 + seed * 2)
  ```

  - `noise > 0`: Draw Highlight (`#8da6b3`)
  - `noise <= 0`: Draw Shadow (`#344955`)
- **Result:** A seamless, organic rock texture spanning the entire mountain range.

### Layer B: The Snow Cap (Altitude Simulation)

- **Concept:** Snow only accumulates on "high peaks" defined by low-frequency noise.
- **Logic:**

  ```typescript
  snowNoise = Math.sin(x * 0.02) + Math.cos(y * 0.02)
  if (snowNoise > threshold) drawSnow()
  ```

- **Edge Handling:** The snow line is jagged (sine wave perturbation) to look natural, not a straight line.

### Layer C: The Cliff Face (Context-Aware)

- **Trigger:** `if (!neighbors.south)`
- **Logic:** This signifies the visual "edge" of the mountain range facing the camera.
- **Rendering:**
  1. Draw a vertical block extending `35px` downwards.
  2. Apply a vertical gradient (Dark -> Deep Dark) for Ambient Occlusion.
  3. Draw vertical striations (cracks) to simulate sheer rock faces.
  4. Cast a shadow on the tile *below* the mountain.

### Layer D: Side Walls

- **Trigger:** `if (!neighbors.east)` or `if (!neighbors.west)`
- **Rendering:** Draw subtle shadow strips on the edges to give volumetric depth to the mountain block.

## 3. Auto-Tiling Logic

The system relies on `neighbors: { n, s, e, w ... }` passed from `drawTileDetail`.

- **Inner Tiles:** (All neighbors present) -> Draw only Top Surface + Snow.
- **Edge Tiles:** (Missing neighbor) -> Draw corresponding Cliffs/Walls.

## 4. Palette (Blue-Grey Theme)

Hardcoded for consistency with reference art:

- **Base:** `#4a6572`
- **Shadow:** `#344955`
- **Cliff:** `#232f34`
- **Snow:** `#e0eaf2`
- **Highlight:** `#8da6b3`

## 5. Performance Considerations

- Uses `Math.sin`/`Math.cos` instead of Perlin Noise to avoid overhead.
- No new object allocation per frame (uses primitives and existing context).
- Efficient continuous drawing (no complex pathfinding).
