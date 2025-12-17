# Architecture: Neon Rogue (FSD)

This project follows **Feature-Sliced Design (FSD)** to maintain context boundaries and reduce cognitive load.

## 1. Layers & Slices

| Layer | Path | Responsibility | Access Rule |
| :--- | :--- | :--- | :--- |
| **App** | `app/` | Entry point, providers, styles. | Can import all layers. |
| **Pages** | `pages/` | Compositional views (Game, Menu). | Can import Widgets, Features, Entities, Shared. |
| **Widgets** | `widgets/` | Standalone UI blocks (HUD, Modals). | Can import Features, Entities, Shared. |
| **Features** | `features/` | Business use-cases (Combat, Map Gen). | Can import Entities, Shared. **Cannot import other Features.** |
| **Entities** | `entities/` | Domain models (Boss, Player Data). | Can import Shared. |
| **Shared** | `shared/` | Reusable primitives (Math, API, Config). | **No internal dependencies.** |

## 2. Directory Map (Context Map)

```text
src/
├── app/
│   └── App.tsx                 # Root Component
├── pages/
│   ├── game/                   # The Game Loop Canvas
│   └── main-menu/              # Entry Screen
├── widgets/
│   ├── game-hud/               # Health, Ammo, Event Banners
│   └── upgrade-modal/          # Level Up Selection
├── features/
│   ├── boss/                   # Boss AI & State Machine
│   ├── combat/                 # Damage calculations, Projectiles
│   ├── enemy/                  # Enemy Spawning & Boids AI
│   ├── map/                    # Procedural Generation (Grass/Snow)
│   ├── physics/                # Movement & Collision
│   ├── renderer/               # Canvas Drawing Functions
│   └── world/                  # Weather & Global Events
├── entities/
│   └── boss/                   # Boss Config Data (Stats, Assets)
└── shared/
    ├── api/                    # Gemini AI Service
    ├── config/                 # Types, Constants (SSOT)
    └── lib/                    # SpatialHash, Audio, Input Hooks
```

## 3. Glossary & Terms

To prevent AI Hallucinations, map the legacy Chinese terms to English code concepts.

| Chinese / Legacy Term | Code Concept | Location |
| :--- | :--- | :--- |
| **老板 (Boss)** | `BossType` / `BossSystem` | `features/boss` |
| **服务业 (Services)** | `Shared Libs` | `shared/lib` |
| **系统 (Systems)** | `Features` | `features/*` |
| **组件 (Components)** | `Widgets` / `Pages` | `widgets/*`, `pages/*` |
| **Realm Ferry** | `onRealmBoat` (Flag) | `features/physics` |
| **Five Elements** | `ElementalType` | `shared/config/types.ts` |

## 4. Implicit Dependencies
*   **SpatialHash**: Critical dependency for `Combat` and `Physics`. Located in `shared/lib/physics`.
*   **Audio**: Singleton patterns `audioManager`. Located in `shared/lib/audio`.
