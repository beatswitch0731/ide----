---
description: 添加新实体（Boss/敌人/NPC）到项目
---

# 添加新实体工作流

## 用途

规范化添加新的 Boss、敌人或 NPC 实体到项目中。

## 目录结构

新实体应放置在 `src/features/` 下的对应目录：

```
src/features/
├── bosses/
│   └── {boss-name}/           ← 新 Boss
│       ├── config.ts          ← 配置（血量、伤害等）
│       ├── logic.ts           ← AI 逻辑
│       ├── render.ts          ← 渲染函数
│       └── index.ts           ← 导出
├── enemies/
│   └── visuals/               ← 敌人视觉
└── npcs/
    └── NpcRenderer.ts         ← NPC 渲染
```

## 工作步骤

// turbo-all

1. **创建实体目录结构**

   ```bash
   mkdir -p src/features/bosses/{boss-name}
   ```

2. **创建配置文件** (`config.ts`)

   ```typescript
   import { BossConfig } from '@/types/entities';
   
   export const {bossName}Config: BossConfig = {
       id: '{boss-name}',
       displayName: '中文名称',
       health: 5000,
       damage: 50,
       speed: 2.5,
       // ...
   };
   ```

3. **创建逻辑文件** (`logic.ts`)

   ```typescript
   import { Entity } from '@/types';
   import { AudioSystem } from '@/services/audioSystem';
   
   export function update{BossName}(
       boss: Entity,
       player: Entity,
       dt: number,
       audioManager: AudioSystem
   ) {
       // AI 逻辑
   }
   ```

4. **创建渲染文件** (`render.ts`)

   ```typescript
   import { Entity } from '@/types';
   
   export function draw{BossName}(
       ctx: CanvasRenderingContext2D,
       entity: Entity,
       time: number
   ) {
       // 绘制逻辑
   }
   ```

5. **创建索引文件** (`index.ts`)

   ```typescript
   export * from './config';
   export * from './logic';
   export * from './render';
   ```

6. **注册到 Boss 注册表**
   更新 `src/features/bosses/registry.ts`：

   ```typescript
   import { {bossName}Config } from './{boss-name}';
   
   export const BOSS_REGISTRY = {
       // ...existing
       '{boss-name}': {bossName}Config,
   };
   ```

7. **更新 renderSystem.ts 导入**

   ```typescript
   import { draw{BossName} } from '../src/features/bosses/{boss-name}/render';
   ```

8. **验证**

   ```bash
   npx tsc --noEmit
   ```

## 命名规范

- **目录名**: 使用 kebab-case（如 `devil-boy`）
- **配置变量**: 使用 camelCase（如 `devilBoyConfig`）
- **函数名**: 使用 PascalCase 前缀（如 `drawDevilBoy`）
