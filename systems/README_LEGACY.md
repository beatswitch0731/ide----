# ⚠️ LEGACY SYSTEMS (维护模式)

## 警告 / WARNING

此目录 (`/systems`) 包含旧架构的核心系统代码。
虽然项目正在向模块化架构 (`src/features/*`) 迁移，但这里的代码仍被 `GameCanvas.tsx` 等核心组件深度依赖。

**致 AI Agent 和开发者：**

1. **⛔ 禁止在此处添加新功能**：新功能必须在 `src/features/` 下创建。
2. **🛡️ 仅限维护**：只允许修复现有的 Bug。
3. **⚠️ 保持兼容**：不要随意删除或重命名导出，除非你确定已经迁移了所有引用。
4. **🔗 引用别名**：在引用新架构代码时，请使用 `@src/` 前缀（例如 `@src/features/bosses/registry`），以避免路径混淆。

## 迁移状态

- `renderSystem.ts` -> 已大部分迁移至 `src/features/*/Renderer.ts`，目前仅作为 Dispatcher。
- `combatSystem.ts` -> 仍为核心战斗逻辑。
- `waveSystem.ts` -> 仍为波次管理逻辑。
