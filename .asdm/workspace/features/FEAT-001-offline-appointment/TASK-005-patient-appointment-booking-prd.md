# 任务 PRD：患者预约提交页

**功能 ID**：FEAT-001-offline-appointment
**功能名称**：offline-appointment
**任务 ID**：TASK-005
**创建日期**：2026-12-02
**状态**：TODO
**语言**：zh

## 1. 任务概述

### 1.1 任务摘要

新增 `src/views/AppointmentBooking.vue`。患者先复用「姓名 + 生日」身份验证，再从在线医生中选择医生、选择未来 14 天内的日期与可用时段、填写就诊事由并提交预约；提交成功后创建 `pending` 预约并引导至「我的预约」。

### 1.2 任务目标

- 与 `Consultation.vue` 保持一致的患者身份验证体验与文案。
- 仅允许预约 `isActive: true` 的医生，并支持从路由参数预选医生。
- 日期与时段受业务规则限制，冲突时给出明确中文提示。
- 提交过程使用 `setTimeout(..., 500)` 模拟异步，带 `submitting` 防重复与 `message` 反馈。

### 1.3 关联功能需求

- 功能需求：REQ-003（固定时段与可用时段）、REQ-004（患者预约页、Ant Design Vue 表单）、REQ-007（active 医生、不可重复占用）、REQ-008（模拟异步与反馈）。
- 相关用户故事：故事 1 的全部验收标准。
- 非功能需求：4.1 性能、4.2 安全（原型限制提示）、4.4 可靠性（提交前二次校验）。

## 2. 详细需求

### 2.1 功能需求

- 页面顶部使用 `v-if="!store.currentPatient"` 展示身份验证区：
  - `a-form` + 姓名 `a-input` + 生日 `a-date-picker`（`format="YYYY-MM-DD"`），校验规则与 `Consultation.vue` 一致（必填）。
  - 提交时调用 `store.verifyPatient(name, birthday.format('YYYY-MM-DD'))`，按是否已有记录提示「验证成功,欢迎回来!」或「首次登录,已为您创建账户!」；生日为空时 `message.error`。
- 身份验证后展示预约表单区：
  - 医生 `a-select`：`store.getActiveDoctors()` 作为选项；若 `route.params.doctorUsername` 有效且医生在线则预选，否则不预选并提示。
  - 日期 `a-date-picker`：`disabledDate` 调用 `store.isBookableDate(date.format('YYYY-MM-DD'))`，只能选今天起 14 天内。
  - 时段 `a-select`：选项来自 `store.getAvailableTimeSlots(selectedDoctorId, selectedDate)`，医生或日期变化时自动刷新。
  - 事由 `a-textarea`：`trim()` 非空校验。
  - 提交按钮：`:loading="submitting"`，`confirmLoading` 视弹窗情况设置。
- 提交流程：
  1. 校验医生、日期、时段、事由非空。
  2. 二次调用 `store.isSlotAvailable(...)`，不可用时 `message.error('该时段已被预约，请选择其他时段')` 并终止。
  3. `submitting = true`，`setTimeout(..., 500)` 后调用 `store.addAppointment(...)`。
  4. 返回 `null` 时 `message.error('预约失败，请检查医生、日期与时段')`；成功时 `message.success('预约提交成功，请等待医生确认（原型演示，刷新后数据重置）')`，重置表单并 `router.push('/appointments')`。
  5. `finally` 中设置 `submitting = false`。
- 页面显著位置展示原型限制提示：「原型演示，刷新后数据重置」。

### 2.2 技术需求

- 使用 Vue 3 `<script setup lang="ts">`，块顺序为 `<template>` → `<script setup lang="ts">` → `<style scoped>`。
- 导入顺序：Vue 核心 → vue-router → Ant Design Vue / 图标 → dayjs → 本地 store。
- 表单对象用 `reactive`，标量状态用 `ref<...>`，派生数据用 `computed`。
- `dayjs` 用于生日格式化、日期选择与展示格式化，沿用 `Consultation.vue` 的写法。
- 所有用户可见文案使用中文；主色 `#1890ff`、渐变 `#667eea → #764ba2`、背景 `#f0f2f5`。

### 2.3 约束与限制

- 不修改 store 方法实现，只调用 TASK-002/TASK-003 提供的接口。
- 不接入支付、短信、真实号源或后端服务。
- 不新增第三方依赖；`@ant-design/icons-vue` 沿用现有传递依赖方式。
- 不实现空状态与移动端细节（由 TASK-008 统一完善）。
- 无自动化测试框架，以 `npm run build` 做确定性验证。

## 3. 实现方案

### 3.1 推荐方法

- 直接复制 `Consultation.vue` 的身份验证模板与规则，减少风格偏差。
- 预约表单使用单个 `a-form` + `@finish="submitAppointment"`，把时段冲突校验放在 `submitAppointment` 内。
- `availableSlots` 使用 `computed`，依赖 `selectedDoctorId` 与 `selectedDate`。

### 3.2 实施步骤

1. 创建 `src/views/AppointmentBooking.vue` 并搭好三个区域：身份验证、预约表单、原型提示。
2. 实现身份验证逻辑与提示文案。
3. 实现医生/日期/时段/事由表单与可用性联动。
4. 实现提交流程与二次冲突校验。
5. 运行 `npm run build`，并在 `npm run dev` 中走查完整提交链路。

**验证步骤**：执行 `npm run build` 要求退出码 0；启动 `npm run dev`，访问 `/appointment`，验证身份后为 `doc001` 选择一个未来空闲时段提交，确认跳转到 `/appointments` 且出现 `pending` 记录。

### 3.3 技术考量

- `route.params.doctorUsername` 可能是数组或字符串，用 `String(route.params.doctorUsername)` 转换后再查医生。
- 若预选医生为离线医生，应 `message.error('该医生暂不可预约')` 并清空选择，避免提交时才发现。
- 时段选项为空时显示 `a-empty` 或提示文字，避免用户误以为页面失效。
- 提交成功后重置 `selectedDate` / `selectedTimeSlot` / `reason`，避免重复提交旧数据。

### 3.4 项目上下文引用

- `.asdm/contexts/api.md`：store 程序接口签名与失败返回值。
- `.asdm/contexts/standard-coding-style.md`：SFC 块顺序、表单校验与模拟异步规范。
- `.asdm/contexts/index.md`：页面路由与身份验证流程。
- `src/views/Consultation.vue`：身份验证与提交反馈的直接参考。

## 4. 验收标准

### 4.1 主要标准

- **标准 1**：未验证身份时只显示身份验证表单；验证后显示预约表单。
  - 验证方法：访问 `/appointment`，先看到姓名+生日表单，验证后出现医生/日期/时段表单。
  - **验证工具**：`npm run dev` 手动走查 + `npm run build` 退出码 0。
- **标准 2**：医生下拉只包含 `isActive: true` 的医生；通过 `/appointment/:doctorUsername` 进入时预选对应在线医生。
  - 验证方法：检查选项无 `doc004`；访问 `/appointment/dr-zhang-wei` 确认预选张伟医生。
  - **验证工具**：`npm run dev` 手动走查 + `npm run build` 退出码 0。
- **标准 3**：日期选择器禁止昨天与今天 +15 天；时段列表只显示可用时段。
  - 验证方法：在日期面板尝试选择越界日期；对已占用时段检查不在选项中。
  - **验证工具**：`npm run dev` 手动走查 + `npm run build` 退出码 0。
- **标准 4**：合法提交后生成 `pending` 预约并跳转到 `/appointments`；冲突提交被拦截且无新记录。
  - 验证方法：提交一个空闲时段；再用同一医生/日期/时段尝试第二次提交（可通过新患者身份或控制台复核）。
  - **验证工具**：`npm run dev` 手动走查 + `npm run build` 退出码 0。

### 4.2 边界情况

- 患者不存在时用新姓名+生日验证，应自动创建患者并继续预约。
- 所选医生在验证身份前已被页面预选，验证后仍保持预选。
- 时段列表为空时页面给出提示，不应抛出运行时错误。
- 同一浏览器会话中切换患者后，预约表单应基于新患者提交。

### 4.3 反向测试

- 事由为空白字符串时不得提交成功。
- 通过 `/appointment/dr-liu-min`（离线医生）进入时不得预选该医生，且不得成功提交。
- 选择已过期日期（如手动改 DOM 值）时提交应被 `isBookableDate` 拦截。
- 快速连续点击提交按钮时 `submitting` 应阻止重复写入。

## 5. 依赖关系

### 5.1 任务依赖

- **依赖于**：TASK-001（类型与数据）、TASK-002（查询与可用时段）、TASK-004（路由与参数名）。
- **阻塞**：TASK-008（交互反馈与样式统一）。

### 5.2 外部依赖

- 库：Vue 3.5、vue-router 4.6、Ant Design Vue 4.2、dayjs 1.11（均为现有依赖）。
- 接口：`store.verifyPatient`、`getActiveDoctors`、`getDoctorByUsername`、`isBookableDate`、`getAvailableTimeSlots`、`isSlotAvailable`、`addAppointment`。

### 5.3 前置条件

- TASK-001~004 已完成并构建通过。
- 已阅读 `Consultation.vue` 的身份验证实现。

## 6. 预估工时

### 6.1 工时预估

- **预估工时**：2 小时
- **复杂度**：High
- **风险**：Medium

### 6.2 影响因素

- 表单状态较多（医生/日期/时段联动、身份验证、提交状态），需要仔细组织响应式变量。
- 二次冲突校验与文案提示需要与 store 返回值准确对应。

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

- 集成测试要求：身份验证 → 选医生/日期/时段 → 提交 → 跳转我的预约的端到端走查。
- 测试场景：新/老患者验证、预选医生、时段冲突、离线医生拦截。
- **验证命令**：`npm run dev` 后手动操作。
- **成功标准**：所有场景符合 4.1 节预期且无控制台错误。

### 7.4 手动测试

- 手动测试步骤：按 4.2、4.3 节走查。
- 用户验收标准：提交成功后「我的预约」立即出现 `pending` 记录（由 TASK-006 提供页面）。
- **说明**：手动测试不能替代构建验证。

## 8. 实施说明

- 身份验证区块的提示文案与 `Consultation.vue` 保持一致，避免用户感到流程割裂。
- 成功提示中必须包含「原型演示，刷新后数据重置」，降低用户对持久化的误解。
- 页面不直接写入 `state.appointments`，所有写入通过 `store.addAppointment`。

## 9. 风险与缓解

### 风险 1

- **描述**：身份验证表单与预约表单状态耦合，切换用户后残留旧选择。
- **影响**：Medium
- **缓解措施**：在 `verifyPatient` 成功后重置医生/日期/时段/事由状态。

### 风险 2

- **描述**：时段选项在医生/日期变化后未及时刷新，导致提交旧时段冲突。
- **影响**：High
- **缓解措施**：用 `computed` 派生 `availableSlots`，并在提交前再次调用 `isSlotAvailable`。

## 10. 交付物

- 交付物 1：`src/views/AppointmentBooking.vue` 完整页面。
- 交付物 2：验证结果——`npm run build` 退出码 0 与提交链路走查记录。
