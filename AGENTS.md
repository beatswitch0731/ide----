# 项目架构说明 - AI Agent 开发指南

> ⚠️ **重要**: 在创建新文件前，请先阅读 **[docs/STRUCTURE_RULES.md](docs/STRUCTURE_RULES.md)**，了解正确的文件存放位置。

## 项目概述

这是一个 2.5D 像素风格的 Rogue-like 游戏项目，采用 TypeScript + React + Vite 技术栈。

---

## 核心目录结构

```
e:\6e\ide开发版本/
├── entities/                    # 🎯 实体领域（推荐使用）
│   └── bosses/
│       ├── devil-boy/           # 每个 Boss 独立目录
│       │   ├── config.ts        # 配置（血量、掉落、视觉）
│       │   ├── logic.ts         # AI 逻辑（技能执行）
│       │   ├── render.ts        # 渲染（外观、动画）
│       │   └── attacks.ts       # 技能定义
│       ├── rotting-shogun/
│       ├── registry.ts          # Boss 注册表
│       └── index.ts             # 统一导出
│
├── maps/                        # 🗺️ 地图配置（推荐使用）
│   ├── grassland/
│   │   └── config.ts            # 建筑坐标、区域定义
│   └── index.ts
│
├── types/                       # 📝 新类型定义（实体配置用）
│   ├── base.ts                  # 基础类型
│   ├── entities.ts              # 实体类型
│   ├── maps.ts                  # 地图类型
│   └── index.ts
│
├── types.ts                     # 📝 旧类型定义（游戏核心用，保留）
│
├── systems/                     # ⚙️ 系统层
│   ├── render/                  # 🎨 渲染模块（新！推荐使用）
│   │   ├── helpers.ts           # 通用辅助 (r, isoArc)
│   │   ├── environment/         # 环境渲染
│   │   │   ├── sea.ts           # 海洋效果
│   │   │   ├── atmosphere.ts    # 大气效果
│   │   │   └── index.ts
│   │   ├── effects/             # 屏幕特效
│   │   │   ├── screen.ts        # 墨流/破碎效果
│   │   │   └── index.ts
│   │   └── index.ts             # 统一导出 + 兼容层
│   ├── boss/                    # Boss 管理器（使用 entities/ 配置）
│   │   ├── bossManager.ts       # Boss 战斗管理
│   │   └── bossAttacks.ts       # 攻击调度
│   ├── bosses/                  # 兼容层（重导出 entities/）
│   │   └── index.ts
│   ├── renderSystem.ts          # 主渲染入口（8300行，逐步迁移中）
│   └── combatSystem.ts          # 战斗系统
│
├── data/bosses/bossData.ts      # Boss 数据层（使用 entities/ 配置）
│
├── components/                  # 🖥️ React 组件
│   ├── GameCanvas.tsx           # 主游戏画布
│   └── UIOverlay.tsx            # UI 覆盖层
│
├── configs/                     # ⚙️ 配置系统（新！推荐使用）
│   ├── skills/
│   │   ├── samurai.ts           # 居合技能
│   │   ├── mage.ts              # 玄门技能
│   │   └── gunner.ts            # 枪手技能
│   ├── upgrades/
│   │   ├── shared.ts            # 通用升级
│   │   ├── samurai.ts           # 居合升级+进化
│   │   ├── mage.ts              # 玄门升级+进化
│   │   └── gunner.ts            # 枪手升级+进化
│   └── index.ts
│
├── services/                    # 🔧 服务层
│   ├── AudioManager.ts          # 音频管理
│   └── audioSystem.ts           # 音频系统
│
└── constants.ts                 # 常量定义
```

---

## 添加新实体指南

### 添加新 Boss

1. **创建目录**: `entities/bosses/new-boss-name/`

2. **创建配置文件** `config.ts`:

```typescript
import { BossConfig } from '../../../types/entities';

export const newBossConfig: BossConfig = {
  id: 'new-boss-name',
  displayName: '新 Boss 名称',
  health: 5000,
  damage: 50,
  speed: 2.5,
  size: { width: 60, height: 80 },
  loot: {
    xp: 500,
    drops: [{ item: 'item-id', chance: 0.1 }]
  }
};
```

1. **创建攻击定义** `attacks.ts`:

```typescript
export const newBossAttacks = {
  skill1: {
    id: 'SKILL_1',
    name: '技能名称',
    damage: 30,
    cooldown: 3000
  }
};
```

1. **创建渲染逻辑** `render.ts`:

```typescript
import { Entity } from '../../../types';

export const drawNewBoss = (ctx: CanvasRenderingContext2D, entity: Entity, time: number) => {
  // 渲染代码
};
```

1. **创建 AI 逻辑** `logic.ts`:

```typescript
import { Entity } from '../../../types';

export const updateNewBoss = (boss: Entity, player: Entity, ...) => {
  // AI 代码
};
```

1. **注册到 registry.ts**:

```typescript
import { newBossConfig } from './new-boss-name/config';

export const bossRegistry = {
  // ... 已有 Boss
  'new-boss-name': {
    config: newBossConfig,
    logic: () => import('./new-boss-name/logic'),
    render: () => import('./new-boss-name/render'),
    attacks: () => import('./new-boss-name/attacks')
  }
};
```

---

## 地图配置格式

```typescript
// maps/map-name/config.ts
import { MapConfig } from '../../types/maps';
import { TILE_SIZE } from '../../constants';

export const mapConfig: MapConfig = {
  id: 'map-id',
  displayName: '地图名称',
  size: { width: 100, height: 100 },
  
  spawnPoints: {
    player: { x: 10 * TILE_SIZE, y: 10 * TILE_SIZE },
    bossAltar: { x: 50 * TILE_SIZE, y: 50 * TILE_SIZE }
  },
  
  buildings: [
    {
      type: 'boss-altar',
      position: { x: 50 * TILE_SIZE, y: 50 * TILE_SIZE },
      props: { bossId: 'devil-boy' }
    }
  ],
  
  zones: [
    {
      name: '安全区',
      type: 'safe',
      bounds: { x: 0, y: 0, width: 20, height: 20 }
    }
  ],
  
  palette: {
    GRASS_BASE: '#166534'
  }
};
```

---

## 关键文件说明

| 文件 | 行数 | 职责 |
|------|------|------|
| `renderSystem.ts` | ~8300 | 主渲染入口（逐步拆分中） |
| `GameCanvas.tsx` | ~3800 | 游戏主循环和状态管理 |
| `combatSystem.ts` | ~1500 | 战斗逻辑 |
| `constants.ts` | ~900 | 游戏常量 |

---

## 开发规范

### 文件命名

- 配置: `config.ts`
- 逻辑: `logic.ts`
- 渲染: `render.ts`
- 技能: `attacks.ts`

### 类型使用

```typescript
import { Entity, Vector2 } from '../types';
import { BossConfig } from '../types/entities';
import { MapConfig } from '../types/maps';
```

### 注册表模式

所有实体都应注册到相应的 registry：

- `entities/bosses/registry.ts`
- `maps/registry.ts`（待创建）

---

## 常见任务

### 修改 Boss 技能

1. 找到 `entities/bosses/boss-name/attacks.ts`
2. 修改技能配置
3. 在 `logic.ts` 中使用配置值

### 调整地图建筑

1. 找到 `maps/map-name/config.ts`
2. 修改 `buildings` 数组

### 添加新渲染效果

1. 在 `systems/render/` 中添加新模块
2. 更新 `systems/render/index.ts` 导出
