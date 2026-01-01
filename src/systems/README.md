# Systems Directory (LEGACY / DISPATCHER)

> **⚠️ AGENT WARNING**: This directory contains legacy systems or monolithic dispatchers.

## Guidelines

1. **Do not create new systems here** unless absolutely necessary for global wiring.
2. **Prefer `src/features/`** for new logic, rendering, or entity definitions.
3. Files like `renderSystem.ts` are effectively **read-only dispatchers**. Do not add inline implementation logic there; import it from a feature module.
