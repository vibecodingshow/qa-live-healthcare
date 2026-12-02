# 任务 PRD：预约新增与状态流转方法

**功能 ID**：FEAT-001-offline-appointment
**功能名称**：offline-appointment
**任务 ID**：TASK-003
**创建日期**：2026-12-02
**状态**：TODO
**语言**：zh

## 1. 任务概述

### 1.1 任务摘要

实现预约新增与受控状态流转的 store 方法，包括时段冲突校验、确认、完成和取消，确保非法状态与重复预约无法写入内存。

### 1.2 任务目标

- 提供 `addAppointment` 并在冲突时拒绝写入。
- 提供 `confirmAppointment` / `completeAppointment` / `cancelAppointment`，按状态机执行流转。
- 取消预约时写入 `cancelTime` 并释放时段。

### 1.3 相关功能需求

- 功能需求：REQ-002、REQ-007、REQ-008
- 相关用户故事：故事 1、故事 2、故事 3

## 2. 详细需求

### 2.1 功能需求

- `addAppointment(payload: Omit<Appointment, 'id' | 'createTime' | 'cancelTime' | 'status'>): Appointment | null`：
  - 校验医生存在且 `isActive: true`；校验患者 ID 非空。
  - 校验 `date` 与 `timeSlot` 非空，且该时段无占用。
  - 成功后生成 `id = apt${Date.now()}`、`createTime = new Date().toISOString()`、`status = 'pending'`、`cancelTime = null`。
  - 冲突或非法参数返回 `null`，不修改 state。
- `confirmAppointment(id: string): boolean`：仅 `pending → confirmed`。
- `completeAppointment(id: string): boolean`：仅 `confirmed → completed`。
- `cancelAppointment(id: string): boolean`：仅 `pending / confirmed → cancelled`，同时写入 `cancelTime`。
- 内部统一状态流转校验函数，避免每个方法重复判断。

### 2.2 技术要求

- 所有方法添加到 `src/store/index.ts`，复用 TASK-002 的 `getAppointmentById` 与 `getAppointmentsBySlot`。
- 返回布尔值或实体，不抛异常；页面根据返回值显示 `message.success` / `message.error`。
- 使用 `Omit` 与显式返回类型，不使用 `any`。

### 2.3 约束与限制

- 无后端事务与并发控制；冲突校验仅在前端同步执行。
- 不实现状态回退（如 `completed → confirmed`）。
- 不实现删除预约，取消只改状态。

## 3. 实现方案

### 3.1 推荐方法

先实现内部 `canTransition(from, to)` 状态机，再实现三个流转方法；新增预约在写入前调用时段占用查询。

### 3.2 实现步骤

1. 在 store 中实现状态机辅助函数与 `ALLOWED_APPOINTMENT_TRANSITIONS`。
2. 实现 `addAppointment` 的医生状态、时段冲突与 ID 生成逻辑。
3. 实现 `confirmAppointment`、`completeAppointment`、`cancelAppointment`。
4. 执行确定性校验：
   - `grep -E "addAppointment|confirmAppointment|completeAppointment|cancelAppointment" src/store/index.ts` 退出码为 0。
   - `npm run build` 退出码为 0。

### 3.3 技术考虑

- `Date.now()` 在同一毫秒内连续新增可能重复；原型规模下可接受，不做额外唯一性循环。
- 取消后时段立即可用，因为占用查询排除 `cancelled`。

### 3.4 项目上下文参考

- `.asdm/contexts/data-models.md`：store 变更方法风格
- `.asdm/contexts/api.md`：程序接口与失败响应约定

## 4. 验收标准

### 4.1 主要标准

- **标准 1**：新增预约成功返回实体且状态为 `pending`。
  - 验证方式：在浏览器控制台调用 `store.addAppointment({...})` 并观察返回对象；结合 `npm run build` 确认类型正确。
  - **验证工具**：浏览器控制台 + `npm run build`（退出码 0）
- **标准 2**：同一医生同一日期同一时段重复新增返回 `null`。
  - 验证方式：连续两次调用 `store.addAppointment` 并确认第二次返回 `null`。
  - **验证工具**：浏览器控制台 + `npm run build`
- **标准 3**：非法状态流转返回 `false` 且不修改记录。
  - 验证方式：对 `completed` 预约调用 `confirmAppointment`，确认返回 `false` 且状态未变。
  - **验证工具**：浏览器控制台 + `npm run build`

### 4.2 边界情况

- 目标预约 ID 不存在时，三个流转方法均返回 `false`。
- 取消已取消或已完成预约返回 `false`。
- 医生为 `isActive: false` 时新增返回 `null`。

### 4.3 负面测试

- 空 `date` / `timeSlot` 的新增请求必须返回 `null`。
- 不存在的患者 ID 不应导致应用崩溃；本原型不强制存在性校验，但不得写入 `patientName` 为空的快照（由页面保证传入）。

## 5. 依赖

### 5.1 任务依赖

- **依赖于**：TASK-001、TASK-002
- **阻塞**：TASK-006、TASK-007

### 5.2 外部依赖

- 库：Vue 3 `reactive`
- 服务：无

### 5.3 前置条件

- `Appointment` 类型、种子数据与查询方法已实现。

## 6. 预估工作量

- **预估工时**：1.5 小时
- **复杂度**：中
- **风险**：中

### 6.1 工作量影响因素

- 状态机规则需要覆盖所有非法流转；时段冲突校验依赖 TASK-002 的正确性。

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

- 未配置自动化测试环境，N/A；状态流转通过浏览器控制台与页面走查验证。

### 7.4 手动测试

- 依次验证：新增 → 确认 → 完成；新增 → 取消；对已完成预约再次取消应失败。

## 8. 实现说明

- 状态机建议：`pending → confirmed`、`confirmed → completed`、`pending → cancelled`、`confirmed → cancelled`。
- `cancelTime` 只在取消成功时写入，其他流转保持原值。

## 9. 风险与缓解

### 风险 1

- **描述**：页面绕过 store 直接修改 `appointment.status`，破坏状态机。
- **影响**：中
- **缓解**：代码评审确认页面只调用本任务提供的变更方法。

## 10. 交付物

- `src/store/index.ts` 中的 4 个变更方法与状态机规则
- 验证日志：`npm run build` 退出码 0、方法存在性检查退出码 0
