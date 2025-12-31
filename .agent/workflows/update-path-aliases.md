---
description: 批量更新文件使用 @/ 路径别名
---

# 路径别名更新工作流

## 用途

将项目中使用深层相对路径 (`../../../`) 的文件批量更新为使用 `@/` 路径别名。

## 前置检查

// turbo

1. **确认路径别名配置**

   ```bash
   cat tsconfig.json | grep -A2 "paths"
   cat vite.config.ts | grep -A2 "alias"
   ```

   应看到 `@/*` 或 `@` 指向项目根目录。

## 工作步骤

// turbo-all

1. **查找使用深层相对路径的文件**

   ```bash
   grep -r "from '\.\./\.\./\.\." src/ --include="*.ts" --include="*.tsx" -l
   ```

2. **查看目标文件的导入语句**
   使用 `view_file` 查看文件头部的 import 语句

3. **批量替换导入路径**
   使用 `multi_replace_file_content` 或 `replace_file_content` 将：
   - `../../../types` → `@/types`
   - `../../../constants` → `@/constants`
   - `../../../services/xxx` → `@/services/xxx`
   - `../../../systems/xxx` → `@/systems/xxx`
   - `../../../hooks/xxx` → `@/hooks/xxx`

4. **验证更改**

   ```bash
   npx tsc --noEmit
   ```

## 路径映射参考

| 相对路径 | 别名路径 |
|----------|----------|
| `../../../types` | `@/types` |
| `../../../constants` | `@/constants` |
| `../../../services/*` | `@/services/*` |
| `../../../systems/*` | `@/systems/*` |
| `../../../hooks/*` | `@/hooks/*` |
| `../../../components/*` | `@/components/*` |
| `../../../configs/*` | `@/configs/*` |
| `../../../data/*` | `@/data/*` |

## 注意事项

- **不要更改相对导入同模块内的文件**（如 `./utils` 或 `../shared`）
- **优先更新 `src/features/` 目录下的文件**
- **每次更新后运行 TypeScript 验证**
