# Contributing Guide

## 🏗️ Architecture & Code Organization

This project follows a **Feature-First Architecture** to avoid monolithic "God Classes".

### 🚫 Restricted Files (Legacy Systems)

Do NOT add new logic to these files. They are being "strangled" or used only as high-level dispatchers:

- `systems/renderSystem.ts` (Use `src/features/.../Renderer.ts`)
- `systems/enemySystem.ts` (Use `src/features/enemies/...` + `EnemyRegistry`)
- `systems/waveSystem.ts` (Logic moving to `SpawnDirector` in future)

### ✅ Feature-First Directory Rules

All new code must reside in `src/features/`:

| Type | Path Pattern | Example |
|------|--------------|---------|
| **Enemies/Bosses** | `src/features/enemies/[name]/` | `src/features/enemies/boar/` |
| **Logic/AI** | `src/features/enemies/[name]/[Name]Logic.ts` | `BoarLogic.ts` |
| **Rendering** | `src/features/enemies/[name]/[Name]Renderer.ts` | `BoarRenderer.ts` |
| **UI Components** | `src/features/ui/` | `ScoreBoard.tsx` |
| **Global Systems** | `src/features/core/` | `RenderPipeline.ts` |

### 🛠️ Workflow Recommendations

1. **Create Feature Module**: `src/features/[feature]/`
2. **Implement Logic & Renderers**: Keep them separate.
3. **Register**: Import in the central dispatcher/registry only.

### ⚠️ Big File Warning

If a file exceeds **800 lines**, you must refactor and split it.
