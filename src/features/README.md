# Features Directory (PREFERRED / MODULAR)

> **✅ AGENT NOTICE**: This is the designated location for all new gameplay features.

## Structure

Each sub-directory (e.g., `bosses/devil-boy/`, `camp/`) should ideally contain:

- `index.ts`: Public API export.
- `config.ts`: Static data and tuning.
- `logic.ts`: Update loops and state management.
- `render.ts`: Drawing functions.
- `types.ts`: Local type definitions (exported to global types only if widespread).

## Best Practices

- Keep features **self-contained**.
- Use absolute imports `@/features/...` where possible.
- Register your feature in the appropriate system registry (e.g., `BossManager`).
