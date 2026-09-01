# SkelForm compatibility notice

- Offline editor/format: SkelForm `0.7.2`, GPL-3.0.
- Runtime algorithm reference: `Retropaint/skelform-js` commit
  `9bf4b6c14df5e3e59370606434161c4914d82e25`, MIT.
- The upstream global JavaScript runtime is not bundled. This directory keeps
  a strict TypeScript, rigid-region Canvas subset because the game must retain
  its existing Canvas2D renderer and deterministic entity isolation.
- The unlicensed `skelform-web-player` repository is not copied or bundled.
- Supported at runtime: schema-v2 imported rigid atlas regions, style skins,
  pivots/z-order, baked linear position/rotation/scale keys, step visibility,
  and parent transforms. Rejected: meshes, runtime IK, physics, non-white
  source tint, and unbaked curves.
