---
description: 审计项目结构并识别需要清理的区域
---

# 项目结构审计工作流

## 用途

定期审计项目结构，识别冗余目录、重复代码和需要迁移的文件。

## 审计步骤

// turbo-all

1. **检查冗余目录**

   ```bash
   # 列出 systems/ 下的所有子目录
   ls -la systems/
   
   # 检查是否有与 src/features/ 重叠的目录
   ls -la src/features/
   ```

2. **查找兼容层文件**
   兼容层文件通常只包含 re-export：

   ```bash
   grep -r "export \* from" systems/ --include="*.ts"
   grep -r "export { .* } from" systems/ --include="*.ts"
   ```

3. **识别大文件**

   ```bash
   # 查找超过 1000 行的文件（可能需要拆分）
   wc -l systems/*.ts | sort -rn | head -10
   ```

4. **检查深层相对路径**

   ```bash
   grep -r "from '\.\./\.\./\.\." src/ --include="*.ts" --include="*.tsx" | wc -l
   ```

5. **验证导入一致性**

   ```bash
   # 检查是否有混用 @/ 和相对路径导入同一模块
   grep -r "from '@/types'" src/ --include="*.ts" | wc -l
   grep -r "from '\.\./.*types'" src/ --include="*.ts" | wc -l
   ```

## 审计报告模板

创建 `structure_audit.md` 记录发现：

```markdown
# 结构审计报告 - {日期}

## 冗余目录
- [ ] `systems/xxx/` - 原因: ...

## 大文件 (>1000行)
- [ ] `systems/renderSystem.ts` - 6400 行
- [ ] `systems/combatSystem.ts` - ... 行

## 深层相对路径文件
- 使用 `@/` 别名: X 个
- 使用深层相对路径: Y 个

## 建议操作
1. ...
```

## 清理原则

参考 `docs/STRUCTURE_RULES.md` 中的规则：

1. **新代码必须放在 `src/features/`**
2. **禁止创建新的 `systems/xxx/` 子目录**
3. **使用 `@/` 路径别名替代深层相对路径**
4. **兼容层在迁移完成后应删除**

## 执行频率

- **每周一次**：快速检查大文件和新增冗余
- **每月一次**：完整审计和清理
