# 项目架构规范 (Agent Reference)

## 核心原则

1. **职责分离** - 每个文件只负责一个明确功能
2. **按实体分组** - 代码按游戏实体(角色/Boss/场景)组织，非按技术类型
3. **模式隔离** - Rogue模式与剧情模式代码分离
4. **共享最小化** - 只有地图场景和固定机制组件共享
5. **混合模式** ⚠️ 重要
   - **旧压缩代码** (`renderSystem.ts`) → 保留原样，正常调用即可
   - **新模块目录** (`src/features/characters/` 等) → 用于**新功能开发和修改**
   - **开发优先级**: 可维护性 > 文件大小

---

## 目录结构速查

```
src/features/
├── characters/          # 可玩角色 (3个)
│   ├── swordsman/       # 剑客 [寒离]
│   ├── mage/            # 玄士 [修仙者]
│   └── gunner/          # 枪手
│
├── bosses/              # Boss (每个独立)
│   ├── titan/           # 泰坦
│   ├── devil-boy/       # DevilBoy
│   ├── corrupted-general/  # 腐朽将军
│   └── frozen-cube/     # 极寒方块
│
├── enemies/             # 普通敌人
│
├── shared/              # 跨实体共享
│   └── weather/         # 天气效果 (地图级)
│
├── props/               # 固定游戏机制
│   ├── AltarRenderer    # 祭坛
│   ├── CampfireRenderer # 火堆
│   ├── ShrineRenderer   # 神龛
│   └── VehicleRenderer  # 载具
│
├── environment/         # 环境渲染
│
├── rogue/               # Rogue模式专属
│   └── RogueCanvas.tsx
│
└── story/               # 剧情模式专属
    └── StoryCanvas.tsx
```

---

## 文件归属规则

### ✅ 放入 `characters/{角色名}/`

| 条件 | 示例 |
|------|------|
| 角色模型渲染 | `SwordsmanRenderer.ts` |
| 角色技能特效 | `MageSkillRenderer.ts` |
| 角色专属光环 | `MageAuraRenderer.ts` |
| 角色升级模块 | `MageSpiritRenderer.ts` (五行守护灵) |

### ✅ 放入 `bosses/{Boss名}/`

| 条件 | 示例 |
|------|------|
| Boss 模型渲染 | `TitanRenderer.ts` |
| Boss 技能特效 | `TitanSkillRenderer.ts` |
| Boss 专属行为 | `TitanAI.ts` |

### ✅ 放入 `shared/`

| 条件 | 示例 |
|------|------|
| 多地图复用的环境效果 | `WeatherEffectRenderer.ts` |
| 全局 UI 组件 | -- |

### ✅ 放入 `props/`

| 条件 | 示例 |
|------|------|
| 固定游戏机制组件 | `AltarRenderer.ts`, `CampfireRenderer.ts` |
| 可交互场景物件 | `ShrineRenderer.ts` |

### ❌ 不共享的内容

- 角色技能特效 → 放入对应角色文件夹
- Boss 技能特效 → 放入对应 Boss 文件夹
- NPC 特效 → 放入 `enemies/` 或独立 NPC 文件夹

---

## 文件命名规范

```
{实体名}{功能}Renderer.ts    # 渲染器
{实体名}SkillRenderer.ts     # 技能特效
{实体名}AI.ts                # AI 行为
{实体名}Config.ts            # 配置常量
```

**示例**:

- `MageRenderer.ts` - 玄士角色模型
- `MageSkillRenderer.ts` - 玄士技能特效
- `TitanSkillRenderer.ts` - 泰坦技能特效

---

## 角色特效归属表

| 特效 | 归属 | 路径 |
|------|------|------|
| 链闪 (Chain Lightning) | 玄士 | `characters/mage/MageSkillRenderer.ts` |
| 流星 (Falling Meteor) | 玄士 | `characters/mage/MageSkillRenderer.ts` |
| 星云力场 (Nebula Field) | 玄士 | `characters/mage/MageSkillRenderer.ts` |
| 五行守护灵 | 玄士 | `characters/mage/MageSpiritRenderer.ts` |
| 虚空斩 (Void Slash) | 剑客 | `characters/swordsman/SwordsmanSkillRenderer.ts` |
| 生化导弹 (Bio Missile) | 泰坦 | `bosses/titan/TitanSkillRenderer.ts` |
| 毒液炸弹 (Venom Bomb) | 泰坦 | `bosses/titan/TitanSkillRenderer.ts` |
| 暴风雪/龙卷风/磁场 | 共享 | `shared/weather/WeatherEffectRenderer.ts` |

---

## 迁移检查清单

迁移函数前，问自己：

1. **这是哪个实体的特效？** → 放入对应实体文件夹
2. **多个实体复用吗？** → 只有场景级效果可放 `shared/`
3. **是固定游戏机制吗？** → 放入 `props/`
4. **是 Rogue 专属还是剧情专属？** → 分别放入 `rouge/` 或 `story/`

---

## 导入路径约定

新目录层级深度增加，注意更新相对路径：

```typescript
// 从 characters/mage/ 导入 types
import { Entity } from '../../../../types';

// 从 bosses/titan/ 导入 types
import { Entity } from '../../../../types';

// 从 shared/weather/ 导入 types
import { Entity } from '../../../../types';
```

---

## 快速参考

| 问题 | 答案 |
|------|------|
| 新角色技能放哪？ | `characters/{角色名}/{角色名}SkillRenderer.ts` |
| 新 Boss 放哪？ | `bosses/{boss名}/` (创建新文件夹) |
| 天气效果放哪？ | `shared/weather/` |
| 祭坛/火堆放哪？ | `props/` |
| Rogue 专属 UI 放哪？ | `rogue/` |
