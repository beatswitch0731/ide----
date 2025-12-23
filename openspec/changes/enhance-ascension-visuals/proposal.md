# Enhance Ascension Visuals

## Goal

Implement a vivid, high-impact visual sequence for the Dragon Platform Ascension (Teleportation) event.

## Motivation

The current ascension effect is visibly static. The user requested:

1. The Taiji platform should rotate continuously and dynamically during the process.
2. The effect should be "shocking, vivid, and innovative" with particle atmosphere.
3. It should match the "Xuanmen/Daoist" aesthetic.

## Scope

- `systems/dragonRenderSystem.ts`: Update `drawDragonPlatform`.
- `components/GameCanvas.tsx`: Pass ascension state/progress to render system.
