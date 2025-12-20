# Proposal: Continuous Procedural Mountain Rendering (Pixel Art Overhaul)

## 1. Goal

Replace the current blue-grey mountain style with a **Green Grass + Brown Cliff** pixel-art aesthetic based on provided reference images. The system will use procedural canvas drawing to achieve seamless, "Columnar Basalt" style cliffs and grassy plateaus.

## 2. Motivation

The user provided a specific visual reference (Green top, stripy brown cliffs) and requested a reproduction of this style. The previous "Blue-Grey" design is now obsolete. The goal is to maximize visual fidelity to this new reference while maintaining procedural flexibility (infinite terrain).

## 3. Scope

**Feature:** Refactor `drawMountain` in `renderSystem.ts`.
**Tech:**

- **World-Space Noise:** Use global (x, y) coordinates for grassy texture consistency.
- **Auto-Tiling:** Use neighbor checks to render South-facing cliffs, East/West walls, and corners.
- **Layers:**
  - **Plateau:** Grassy Green with highlights and rim light.
  - **Cliff:** Brown vertical rock columns with jagged top edges ("Overhang").
  - **Shadow:** Cast shadows at the cliff base.

## 4. Risks

- **Aesthetic Match:** Capturing the specific "pixel art" feel using vector-like Canvas API commands requires precise integer coordinate rounding (`Math.floor`) to avoid anti-aliasing blur.
- **Performance:** Procedural "columnar" generation per-frame. *Mitigation:* Use deterministic hashing instead of random to prevent flickering.

## 5. Success Criteria

- Mountains match the "Green Top / Brown Cliff" provided image.
- Cliffs feature vertical "columnar" cracking strips.
- Grass "hangs over" the cliff edge (jagged transition).
- Seamless connections between mountain tiles.
