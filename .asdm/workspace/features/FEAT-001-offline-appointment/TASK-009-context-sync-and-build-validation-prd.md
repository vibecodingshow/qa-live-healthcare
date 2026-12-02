# 任务 PRD：上下文同步与构建验证

**功能 ID**：FEAT-001-offline-appointment
**功能名称**：offline-appointment
**任务 ID**：TASK-009
**创建日期**：2026-12-02
**状态**：TODO
**语言**：zh

## 1. 任务概述

### 1.1 任务摘要

同步更新 `.asdm/contexts/` 中与预约功能相关的上下文文档，并完成最终构建验证与功能列表状态更新。

### 1.2 任务目标

- 让上下文文档反映 `Appointment` 实体、store 方法、路由与页面结构。
- 更新功能登记表中的任务状态与进度。
- 执行最终 `npm run build` 并留存验证结果。

### 1.3 相关功能需求

- 功能需求：全部（REQ-001 至 REQ-008 的文档闭环）
- 相关用户故事：故事 1、故事 2、故事 3

## 2. 详细需求

### 2.1 功能需求

- 更新 `.asdm/contexts/data-models.md`：补充 `Appointment` 实体定义、状态机、种子数据说明与数据流。
- 更新 `.asdm/contexts/api.md`：补充预约查询/变更方法、三条新路由与手动验收场景。
- 更新 `.asdm/contexts/index.md`：补充预约页面、路由和数据快照变化。
- 更新 `.asdm/contexts/standard-project-structure.md`：补充新增文件与页面说明。
- 更新 `.asdm/workspace/features/features-list.md`：根据任务完成情况更新进度；执行前保持 `PLANNED` / 0%。
- 执行 `npm run build`，确认退出码 0。

### 2.2 技术要求

- 文档语言统一为中文，沿用现有表格、Mermaid 图与版本记录风格。
- 不修改业务代码，除非构建发现与本次功能直接相关的类型错误。
- 所有文档路径使用相对路径且可解析。

### 2.3 约束与限制

- 项目无测试框架、无 lint 脚本，不得声称运行了不存在的测试。
- 本任务不负责实现新功能，只负责同步与验证。

## 3. 实现方案

### 3.1 推荐方法

以实际代码为准逐份更新上下文文档，最后执行一次完整构建作为确定性验证。

### 3.2 实现步骤

1. 对照 `src/store/index.ts`、`src/router/index.ts`、`src/views/` 与 `src/data/` 更新四份上下文文档。
2. 更新 `.asdm/workspace/features/features-list.md` 的任务/进度字段。
3. 执行确定性校验：
   - `for f in .asdm/contexts/data-models.md .asdm/contexts/api.md .asdm/contexts/index.md .asdm/contexts/standard-project-structure.md; do test -f "$f" || exit 1; done` 退出码为 0。
   - `grep -q "Appointment" .asdm/contexts/data-models.md` 退出码为 0。
   - `grep -q "/appointment" .asdm/contexts/api.md` 退出码为 0。
   - `npm run build` 退出码为 0。

### 3.3 技术考虑

- 文档中的日期与状态以执行当日实际情况填写。
- 构建失败时先修复与预约功能相关的类型错误，再重新构建。

### 3.4 项目上下文参考

- `.asdm/contexts/index.md`：上下文导航与版本记录
- `.asdm/contexts/standard-coding-style.md`：文档同步要求

## 4. 验收标准

### 4.1 主要标准

- **标准 1**：四份上下文文档存在且包含预约相关内容。
  - 验证方式：文件存在性检查与 grep。
  - **验证工具**：shell `test` + grep（退出码 0）
- **标准 2**：最终构建通过。
  - 验证方式：`npm run build`
  - **验证工具**：vue-tsc + Vite（退出码 0）
- **标准 3**：功能列表任务数/进度与 `task-list.md` 一致。
  - 验证方式：对比两份文档中的任务数与状态。
  - **验证工具**：grep + 人工核对

### 4.2 边界情况

- 某份上下文文档无需大改时，至少补充版本记录或引用说明。
- 构建通过但文档遗漏时，不视为完成。

### 4.3 负面测试

- 不存在的文档路径必须校验失败。
- 构建退出码非 0 时不得标记任务为 DONE。

## 5. 依赖

### 5.1 任务依赖

- **依赖于**：TASK-008
- **阻塞**：无

### 5.2 外部依赖

- 工具：Node.js、npm
- 服务：无

### 5.3 前置条件

- 所有实现任务已完成并通过各自构建验证。

## 6. 预估工作量

- **预估工时**：1 小时
- **复杂度**：低
- **风险**：低

### 6.1 工作量影响因素

- 文档数量较多，但均已有清晰结构可沿用。

## 7. 测试策略

### 7.1 自动化验证（必需）

- **构建验证**：`npm run build`
- **测试执行**：当前项目未配置测试框架，N/A。
- **代码质量**：当前项目无 lint 脚本，N/A。
- **类型检查**：由 `npm run build` 承担。
- **退出标准**：所有可执行验证命令退出码为 0。

### 7.2 单元测试

- 未配置测试框架，N/A；不得声称已运行单元测试。

### 7.3 集成测试

- 未配置自动化测试环境，N/A。

### 7.4 手动测试

- 按功能 PRD 的成功标准完成一次端到端走查：患者预约 → 查看 → 取消；医生确认 → 完成。

## 8. 实现说明

- 上下文更新后保持 `.asdm/contexts/index.md` 的版本记录递增。
- 不在文档中写入未经执行的测试结果。

## 9. 风险与缓解

### 风险 1

- **描述**：文档与实际代码不同步，误导后续 AI 任务。
- **影响**：中
- **缓解**：以执行后的源码为唯一事实来源逐项核对。

## 10. 交付物

- 更新后的四份 `.asdm/contexts/` 文档
- 更新后的 `.asdm/workspace/features/features-list.md`
- 验证日志：`npm run build` 退出码 0、文档存在性与内容检查退出码 0
