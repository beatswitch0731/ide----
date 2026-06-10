# 天涯过客独行 - 游戏2.0重构开发日志 (Development Log)

## 📌 项目元数据 (Project Metadata)
- **当前开发分支**：`feature/arch-decouple`
- **关联远程仓库**：`https://github.com/beatswitch0731/ide----.git`
- **说明书版本**：V2.0
- **重构阶段**：第一阶段（无头逻辑核心解耦与专属调控联动）

---

## ⏱️ 实时开发进度跟踪表 (Progress Track)

| 记录时间 | 重构模块 | 记录人 | 当前进度 / 记忆锚点 | 遇到的问题 & 解决方案 | 状态 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 2026-06-11 | 项目初始化与分支关联 | Antigravity AI | 成功切换至 `feature/arch-decouple` 分支并完成远程同步。完成了 2.0 版本项目说明书（SPECIFICATION.md）的设计归档。 | **无** | 🟢 已完成 |
| 2026-06-11 | 详细模块化执行方案设计 | Antigravity AI | 在实施计划中完成了 5 大目标的点对点详细解决执行方案。设计了 `GameCommand`、`SandboxConfig` 及 `SoundEventBus` 的具体代码层级方案。 | **无** | 🟢 已完成 |
| 2026-06-11 | 步骤一：核心数据层隔离 | Antigravity AI | ✅ 已完成核心数据层全部6个文件的创建。详见下方文件清单。 | **TypeScript编译通过，无core模块错误** | 🟢 已完成 |
| 2026-06-11 | 步骤二：物理系统解耦 | Antigravity AI | ✅ 创建纯逻辑 `physics.ts` + 兼容适配器 `physicsAdapter.ts`。完成4项解耦: keysRef→PhysicsInput, audioManager→EventQueue, globalThis→参数传入, ripples→emitParticle | **修正了2处相对路径错误 (spatialHash/dragonCollision) 后编译通过** | 🟢 已完成 |
| 2026-06-11 | 步骤三：战斗系统事件桥接 | Antigravity AI | ✅ 创建 `CombatEventBridge.ts` (Proxy注入模式, 零修改原1300行combatSystem) + `TickScheduler.ts` (替代setTimeout/setInterval)。AudioProxy拦截30+处音效调用→EventQueue。 | **无 (Proxy模式无需修改原文件)** | 🟢 已完成 |
| 2026-06-11 | 步骤四：GameWorld集成 | Antigravity AI | ✅ TickScheduler集成到GameWorld.tick()阶段5，受时间缩放影响。destroy()自动清理。 | **编译通过** | 🟢 已完成 |

---

## 📦 步骤一 文件创建清单 (Phase 1 - Core Data Layer)

| 文件路径 | 行数 | 功能描述 |
| :--- | :--- | :--- |
| `src/core/types.ts` | ~200 | V2.0 核心类型: `PureEntity` (序列化安全实体)、`GameStateSnapshot` (只读快照)、`IRenderer`、`IEntity` |
| `src/core/events.ts` | ~100 | 事件类型定义: `SoundEvent` (25种音效枚举)、`ParticleEvent`、`ScreenShakeEvent`、`FloatingTextEvent` |
| `src/core/EventQueue.ts` | ~95 | 事件队列实现: FIFO缓冲 + `emitSound/emitShake/emitFlash` 便捷方法 + `drain()` 消费API |
| `src/core/commands.ts` | ~170 | 命令管道: `EngineCommand` (14种命令类型) + `CommandQueue` + `InputSnapshot` (替代keysRef/mouseRef) |
| `src/core/GameWorld.ts` | ~300 | 引擎核心骨架: `init/tick/destroy` 生命周期 + 命令消费 + 快照生成 + 秘技系统 |
| `src/core/index.ts` | ~20 | 统一导出入口 |

### 架构关键设计决策

- **双向管道**: `CommandQueue` (UI→引擎) + `EventQueue` (引擎→UI) 实现完全解耦
- **InputSnapshot**: 替代原 `keysRef` + `mouseRef` 的 React Ref 依赖
- **PureEntity**: 去除 `Set<string>` 和函数类型，确保可序列化
- **SoundName 枚举**: 映射到 `audioManager` + `NewAudioManager` 共25种音效触发点
- **CheatFlags**: 调控台秘技状态独立管理 (GOD_MODE / NO_COOLDOWN / SHOW_HITBOXES 等)

---

## 📝 问题与技术备忘 (Issues & Technical Memorandums)

### 1. 物理运动 React Refs 依赖消除备忘
- **现象**：`physicsSystem.ts` 传入的 `keysRef`、`mouseRef` 是 React 包裹的 MutableRefObject。
- **解决方案**：重构后的 `src/core/physics.ts` 将不再接受任何 Ref 对象，而是直接接收普通的纯 JS 数据对象 `{ keys: Set<string>, mouse: { x: number, y: number } }`。输入数据的捕捉和 Ref 提取工作被完全收拢到前端 `GameCanvas.tsx` 的主 Tick 中，在调用逻辑 update 时实时解包提取。

### 2. 音效时序保障设计备忘
- **现象**：原代码在碰撞判定、攻击触发、敌人死亡时会同时播放音效。
- **解决方案**：引入 `GameWorld.eventQueue` 暂存音效事件。在 `GameCanvas.tsx` 中，在每个 Animation Frame 执行逻辑更新后，立即遍历并消费这一帧的音效队列，将 `PLAY_SOUND` 事件转换为对 `audioManager` 的直接调用，确保声音在最精准的渲染帧上响起。
