---
trigger: always
description: 项目结构强制规则，防止 Agent 写错位置
---

# 项目结构强制规则 (Structure Enforcement)

## 🚨 核心原则

**所有新代码必须写入 `src/` 目录**。`systems/` 目录仅用于调度和兼容层。

---

## 📁 新文件存放规则

| 文件类型 | 正确路径 | 示例 |
|---------|---------|------|
| Boss 战斗逻辑 | `src/features/bosses/{boss-name}/` | `src/features/bosses/devil-boy/` |
| Boss 渲染器 | `src/features/bosses/{boss-name}/{Name}Renderer.ts` | `src/features/bosses/titan/TitanRenderer.ts` |
| 角色渲染器 | `src/features/characters/{class}/{Class}Renderer.ts` | `src/features/characters/mage/MageRenderer.ts` |
| 角色技能渲染 | `src/features/characters/{class}/{Class}SkillRenderer.ts` | `src/features/characters/gunner/GunnerSkillRenderer.ts` |
| 特效渲染器 | `src/features/effects/{Effect}Renderer.ts` | `src/features/effects/AuraEffectRenderer.ts` |
| 环境渲染器 | `src/features/environment/{Element}Renderer.ts` | `src/features/environment/WaterRenderer.ts` |
| 道具渲染器 | `src/features/props/{Prop}Renderer.ts` | `src/features/props/AltarRenderer.ts` |
| 投射物渲染 | `src/features/projectiles/` | `src/features/projectiles/ProjectilesRenderer.ts` |
| 战斗逻辑 | `src/features/combat/` | `src/features/combat/CombatRenderer.ts` |
| 玩家逻辑 | `src/features/player/` | `src/features/player/PlayerRenderer.ts` |
| 敌人逻辑 | `src/features/enemies/` | `src/features/enemies/EnemyRenderer.ts` |
| NPC 逻辑 | `src/features/npcs/` | `src/features/npcs/NpcRenderer.ts` |
| UI 组件 | `src/features/ui/` | `src/features/ui/HudRenderer.ts` |
| 核心类型 | `types.ts` (根目录) | - |
| 游戏常量 | `constants.ts` (根目录) | - |

---

## 🚫 禁止规则

### 禁止创建文件的目录

| 目录 | 原因 |
|-----|------|
| `systems/boss/` | 已废弃，使用 `src/features/bosses/` |
| `systems/bosses/` | 已废弃，使用 `src/features/bosses/` |
| `systems/render/` | 仅保留调度代码，新 Renderer 放入 `src/features/` |
| `src/features/player/*Renderer.ts` (非 PlayerRenderer) | 角色 Renderer 应放入 `src/features/characters/{class}/` |

### 禁止操作

- ❌ **不得** 在 `systems/renderSystem.ts` 中添加新的渲染函数（超过 50 行）
- ❌ **不得** 在根目录创建新的 `.ts` 文件（除非是配置文件）
- ❌ **不得** 在 `components/` 目录创建渲染逻辑（仅放 React 组件）
- ❌ **不得** 在新代码中从 `systems/` 导入内容 (除了遗留维护)

---

## ✅ 正确示例

### 创建新 Boss

```
src/features/bosses/new-boss/
├── index.ts           # 导出
├── NewBossConfig.ts   # 配置
├── NewBossAI.ts       # AI 逻辑
├── NewBossRenderer.ts # 渲染
└── NewBossSkills.ts   # 技能
```

### 创建新角色技能

```
src/features/characters/mage/
├── MageRenderer.ts       # 角色渲染
├── MageSkillRenderer.ts  # 技能 VFX
├── MageAuraRenderer.ts   # 光环效果
└── MageSpiritRenderer.ts # 召唤物
```

---

## 📍 导入路径规则

1. **使用相对路径时**：最多 3 层深度
   - ✅ `import { Entity } from '../../../types'`
   - ❌ `import { Entity } from '../../../../types'` (超过 3 层)

2. **从 `systems/` 导入 `src/features/`**：
   - ✅ `import { drawXuanmenSprite } from '../src/features/characters/mage/MageRenderer'`

3. **模块内部导入**：使用相对路径
   - ✅ `import { PALETTE } from './constants'`

4. **禁止反向依赖**：
   - ❌ **禁止** `src/features/` 依赖 `systems/` (这会导致循环依赖和架构混乱)
   - ✅ 应直接引用其他 `src/features/` 模块

---

## 🔄 迁移指南

当需要将代码从 `systems/` 迁移到 `src/features/` 时：

1. 在 `src/features/{domain}/` 创建新文件
2. 复制代码到新文件
3. 在原位置添加兼容层：`export { function } from '../src/features/...'`
4. 更新所有导入引用
5. 验证编译通过后，删除原代码

---

## 📌 快速参考

```
项目根目录/
├── src/
│   ├── core/           # 核心引擎逻辑
│   ├── features/       # ⭐ 所有功能模块
│   │   ├── bosses/     # Boss 战斗
│   │   ├── characters/ # 可玩角色
│   │   ├── combat/     # 战斗系统
│   │   ├── effects/    # VFX 特效
│   │   ├── enemies/    # 普通敌人
│   │   ├── environment/# 环境元素
│   │   ├── player/     # 玩家核心
│   │   ├── projectiles/# 投射物
│   │   ├── props/      # 场景道具
│   │   └── ui/         # HUD/UI
│   └── game/           # 游戏循环
├── systems/            # ⚠️ 仅调度层
├── components/         # React 组件
└── types.ts            # 类型定义
```
