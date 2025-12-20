# Tasks: Mountain Overhaul (Green/Brown Pixel Art)

- [x] **1. Preparation**
  - [x] Update `MOUNTAIN_PALETTE` in `renderSystem.ts` with new Green/Brown colors.
  - [x] Verify `drawTileDetail` context delivery (neighbors).

- [x] **2. Implementation (`drawMountain`)**
  - [x] **Step 1: Grass Plateau:** Implement seamless Green grass texture with `Math.sin` noise for blades/variations.
  - [x] **Step 2: Cliff Faces (South):**
    - [x] Draw base Brown block extending `40px` down.
    - [x] Implement "Columnar" logic: Vertical strips with randomized Y-offsets.
    - [x] Draw vertical dark cracks (`#3E2D24`).
  - [x] **Step 3: Grass Overhang:** Draw small jagged green pixels hanging over the cliff edge.
  - [x] **Step 4: Side Walls:** Implement darker vertical strips for East/West boundaries.
  - [x] **Step 5: Cast Shadows:** Draw semi-transparent shadow at the bottom of cliffs.

- [x] **3. Polish**
  - [x] Add random "Tufts" of brighter grass on the plateau using noise.
  - [x] Tune color constants to match the reference image exactly.
