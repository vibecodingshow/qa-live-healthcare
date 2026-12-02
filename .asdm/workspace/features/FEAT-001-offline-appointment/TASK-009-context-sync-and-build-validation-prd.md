# 任务 PRD：上下文同步与构建验证

**功能 ID**：FEAT-001-offline-appointment
**功能名称**：offline-appointment
**任务 ID**：TASK-009
**创建日期**：2026-12-02
**状态**：TODO
**语言**：zh

## 1. 任务概述

### 1.1 任务摘要

在所有实现任务完成后，同步更新 `.asdm/contexts/` 中与预约功能相关的上下文文档与 `features-list.md` 进度，执行最终 `npm run build` 与功能成功标准走查，并留存完整验证记录。

### 1.2 任务目标

- 让上下文文档准确反映 `Appointment` 实体、store 方法、路由与页面结构。
- 更新功能登记表中的任务状态与进度，与 `task-list.md` 保持一致。
- 按功能 PRD 第 6 章成功标准逐项验证，记录构建与手动走查结果。

### 1.3 关联功能需求

- 功能需求：全部 REQ-001~REQ-008 的收尾验证。
- 成功标准：`npm run build` 通过、患者闭环、时段冲突与释放、医生状态流转、无回归问题。
- 非功能需求：4.4 可靠性（明确原型限制）、5.3 约束（不声称运行不存在的测试）。

## 2. 详细需求

### 2.1 功能需求

- 更新 `.asdm/contexts/index.md`：
  - 工作区结构中加入 `src/views/AppointmentBooking.vue`、`src/views/MyAppointments.vue`、`src/data/appointment-list.json`。
  - 路由表加入 `/appointment`、`/appointment/:doctorUsername`、`/appointments`。
  - 业务上下文与关键规则补充预约流程、状态机、时段冲突与原型限制。
  - 版本记录追加本次同步说明。
- 更新 `.asdm/contexts/data-models.md`：
  - 实体关系图加入 `Appointment`，补充与 `Doctor` / `Patient` 的一对多关系。
  - 实体定义加入 `Appointment` 接口、`AppointmentStatus` 与 `State.appointments`。
  - 数据访问模式加入 TASK-002/TASK-003 新增方法，状态流转图改为预约状态机。
- 更新 `.asdm/contexts/api.md`：
  - 接口总览与定义加入预约查询/变更方法，说明失败返回 `null` / `false` 的约定。
  - 页面路由接口加入三条预约路由与访问约束。
  - 手动验收清单加入预约提交、取消、医生状态流转场景。
- 更新 `.asdm/contexts/architecture.md` 与 `.asdm/contexts/standard-project-structure.md`，使页面/数据流与目录结构反映新增文件。
- 更新 `.asdm/workspace/features/features-list.md`：根据执行结果把 `FEAT-001-offline-appointment` 状态与进度调整到实际值（全部任务 DONE 时为 COMPLETED / 100%）。
- 核对 `task-list.md` 的汇总表与任务状态，确保与任务 PRD 一致。
- 在功能目录下生成 `validation-log.md`，记录验证命令、时间、退出码与手动走查结论。

### 2.2 技术需求

- 上下文文档统一使用中文，与现有 `.asdm/contexts/*.md` 风格一致。
- 最终验证命令必须包含 `npm run build`，并以退出码 0 为通过条件。
- 若项目始终未配置测试框架，文档中必须明确「无自动化测试、不得声称已运行 `npm test`」。
- 手动走查按功能 PRD 第 6 章逐条记录，包含成功与失败场景。

### 2.3 约束与限制

- 不在本任务中新增业务代码；若验证发现缺陷，应记录并回退给对应任务修复后重验。
- 不引入测试框架、lint 工具或 CI 配置。
- 不声称存在未执行的测试或质量检查。
- 上下文更新需与代码实际状态一致，不提前写入未实现的能力。

## 3. 实现方案

### 3.1 推荐方法

- 先对照代码逐份更新上下文文档，再运行构建，最后写验证日志。
- 使用功能 PRD 第 6 章的 6 条成功标准作为手动走查清单，逐条打勾并记录结果。
- 验证日志使用表格记录命令、退出码与备注，便于后续追溯。

### 3.2 实施步骤

1. 核对 `src/store/index.ts`、`src/router/index.ts`、`src/views/` 与 `src/data/` 的最终状态。
2. 更新 5 份上下文文档与 `features-list.md`、`task-list.md`。
3. 执行 `npm run build`，记录退出码与输出摘要。
4. 启动 `npm run dev`，按功能 PRD 第 6 章逐条手动走查。
5. 生成 `validation-log.md` 并归档结果。

**验证步骤**：执行 `npm run build` 要求退出码 0；按以下清单走查并全部通过：

1. 患者从 `/appointment` 完成身份验证后，为 active 医生预约未来 14 天内空闲时段，并在 `/appointments` 看到 `pending` 记录。
2. 同一医生/日期/时段被占用后无法重复预约；取消后时段恢复可选。
3. 医生登录后看到对应预约，并完成 `pending → confirmed → completed`。
4. 患者取消预约后，医生端状态同步变为 `cancelled`，取消入口消失。
5. 首页统计、在线问诊、医生登录与回复流程无回归问题。

### 3.3 技术考量

- `npm run build` 包含 `vue-tsc -b`，已覆盖 TypeScript 严格模式检查；无单独 lint 命令。
- 文档中的相对链接需指向真实文件，避免生成断链。
- 验证日志应注明执行日期（2026-12-02）与环境（本地开发机）。
- 若构建失败或走查未通过，本任务状态应设为 `BLOCKED`，待修复后重验。

### 3.4 项目上下文引用

- `.asdm/contexts/index.md`：上下文索引与版本记录格式。
- `.asdm/contexts/data-models.md`、`api.md`、`architecture.md`、`standard-project-structure.md`：待更新的文档。
- `.asdm/workspace/features/features-list.md`：功能登记表。
- `feature-prd.md` 第 6 章：成功标准清单。

## 4. 验收标准

### 4.1 主要标准

- **标准 1**：上下文文档覆盖新增实体、方法、路由与页面，无遗漏或过度承诺。
  - 验证方法：逐份检查更新内容与代码一致性。
  - **验证工具**：代码检查 + `npm run build` 退出码 0。
- **标准 2**：`npm run build` 退出码 0。
  - 验证方法：执行命令并记录输出。
  - **验证工具**：`npm run build`，退出码 0。
- **标准 3**：功能 PRD 第 6 章 6 条成功标准全部走查通过。
  - 验证方法：按 3.2 节清单逐条操作并记录。
  - **验证工具**：`npm run dev` 手动走查 + `npm run build` 退出码 0。
- **标准 4**：`features-list.md` 与 `task-list.md` 状态一致，验证日志已生成。
  - 验证方法：对比两个文件的状态与进度字段，检查 `validation-log.md` 内容。
  - **验证工具**：文件检查 + `npm run build` 退出码 0。

### 4.2 边界情况

- 构建成功但手动走查发现逻辑缺陷时，本任务不得标记 DONE。
- 文档中的相对链接在文件移动后可能失效，需重新核对。
- 全部任务完成后刷新页面，数据应恢复种子状态，需在日志中注明这是原型限制而非缺陷。

### 4.3 反向测试

- 文档中出现未实现的方法或路由时，评审应判为不通过。
- 若声称运行了 `npm test`，应判定为虚假陈述；项目无 `test` 脚本。
- 若 `features-list.md` 进度与 `task-list.md` 状态不一致，需修正后重新核对。

## 5. 依赖关系

### 5.1 任务依赖

- **依赖于**：TASK-008（所有实现与样式完成后才能做最终验证）。
- **阻塞**：无（本任务是拆解阶段最后一项，执行完成后进入用户审批）。

### 5.2 外部依赖

- 工具：Node.js / npm、`npm run build`、`npm run dev`。
- 文档：`.asdm/contexts/*.md`、`features-list.md`、`task-list.md`。

### 5.3 前置条件

- TASK-001~TASK-008 均已执行完成并通过各自验证。
- 工作区依赖已安装（`npm install`）。

## 6. 预估工时

### 6.1 工时预估

- **预估工时**：1 小时
- **复杂度**：Medium
- **风险**：Medium

### 6.2 影响因素

- 需要同步更新的文档数量较多，且必须与代码保持一致。
- 手动走查场景较多，发现问题会导致返工与重验。

## 7. 测试策略

### 7.1 自动化验证（必需）

- **构建验证**：`npm run build`。
- **类型检查**：由 `vue-tsc -b` 覆盖。
- **代码质量**：无 lint 脚本，不得声称已运行 lint。
- **通过条件**：`npm run build` 退出码为 0。

### 7.2 单元测试

- 单元测试要求：当前无测试框架与 `test` 脚本。
- 测试覆盖率目标：不适用。
- **验证命令**：无。
- **成功标准**：不得声称已运行自动化测试。

### 7.3 集成测试

- 集成测试要求：按功能 PRD 第 6 章进行端到端手动走查。
- 测试场景：患者预约闭环、冲突与释放、医生状态流转、患者取消同步、原有流程回归。
- **验证命令**：`npm run dev` 后逐条操作。
- **成功标准**：全部场景通过并记录在 `validation-log.md`。

### 7.4 手动测试

- 手动测试步骤：按 3.2 节清单逐条执行。
- 用户验收标准：全部成功标准满足且无控制台错误。
- **说明**：手动测试不能替代 `npm run build`。

## 8. 实施说明

- 上下文更新应逐文件小步修改，避免一次性重写导致信息丢失。
- 验证日志中的每条结论应对应一个可复现的操作路径。
- 本任务完成后应等待用户审批，不自行进入下一功能的拆解或执行。

## 9. 风险与缓解

### 风险 1

- **描述**：文档更新滞后于代码，出现方法名或路由不一致。
- **影响**：Medium
- **缓解措施**：以最终代码为准逐项核对，并在验证日志中记录核对结果。

### 风险 2

- **描述**：手动走查遗漏成功标准中的某一条。
- **影响**：Medium
- **缓解措施**：直接复制功能 PRD 第 6 章清单作为检查表，逐条签字确认。

## 10. 交付物

- 交付物 1：更新后的 `.asdm/contexts/*.md`、`features-list.md`、`task-list.md`。
- 交付物 2：`validation-log.md`（构建命令、退出码、手动走查结论）。
- 交付物 3：最终验证结果——`npm run build` 退出码 0 且 6 条成功标准全部通过。
