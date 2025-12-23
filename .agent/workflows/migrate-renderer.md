---
description: 迁移渲染函数到模块化架构
---

# 渲染函数迁移工作流

## 前置步骤 (必须)

1. **阅读架构规范**  
   首先查看 `.agent/ARCHITECTURE.md` 了解目录结构和归属规则

2. **通过代码查找技能归属** ⚠️ 关键步骤  
   **不要凭名字猜测！** 必须通过代码逻辑确认技能归属：

   ```bash
   # 方法1: 查看技能定义文件
   cat systems/render/skills/gunner.ts    # 枪手技能列表
   cat systems/render/skills/mage.ts      # 玄士技能列表
   cat systems/render/skills/swordsman.ts # 剑客技能列表
   
   # 方法2: 搜索技能名在哪个角色升级配置中
   grep -r "技能名" configs/upgrades/
   
   # 方法3: 搜索 projectileType 的使用
   grep -r "PROJECTILE_TYPE" systems/combatSystem.ts
   ```

3. **确定函数归属**  
   根据代码证据判断函数属于哪个实体：
   - 角色技能 → `characters/{角色名}/`
   - Boss 技能 → `bosses/{Boss名}/`
   - 场景效果 → `shared/weather/`
   - 固定机制 → `props/`

## 迁移步骤

// turbo-all

1. **在 renderSystem.ts 中定位目标函数**

   ```bash
   grep -n "const drawXXX\|export const drawXXX" systems/renderSystem.ts
   ```

2. **查看函数完整代码**  
   使用 `view_file` 工具查看函数起止行

3. **在目标位置创建/更新文件**
   - 若目标文件不存在，创建新文件
   - 若目标文件已存在，追加函数到文件末尾
   - 更新文件注释头说明

4. **更新导入路径**
   新位置的导入路径需要额外增加一层：

   ```typescript
   // 旧: import { Entity } from '../../../types';
   // 新: import { Entity } from '../../../../types';
   ```

5. **更新 renderSystem.ts**
   - 添加从新模块的导入 (使用别名)
   - 替换原函数为重导出语句
   - 更新内部调用点使用别名

6. **编译验证**

   ```bash
   npx tsc --noEmit
   ```

7. **记录进度**
   更新 task.md 标记已迁移的函数

## 迁移检查清单

在迁移每个函数前，回答以下问题：

- [ ] 这个函数属于哪个实体？(角色/Boss/共享)
- [ ] 目标文件是否已存在？
- [ ] 导入路径是否需要更新？
- [ ] 是否有其他函数调用此函数？

## 向后兼容模式

```typescript
// 新模块中
export const renderXxx = (...) => { ... };
export const drawXxx = renderXxx; // 向后兼容

// renderSystem.ts 中
import { drawXxx as _drawXxx } from '...';
export { drawXxx } from '...'; // 重导出

// 内部调用使用别名
_drawXxx(ctx, entity, time);
```
