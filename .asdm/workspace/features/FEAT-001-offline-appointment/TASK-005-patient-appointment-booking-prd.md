# 任务 PRD：患者预约提交页

**功能 ID**：FEAT-001-offline-appointment
**功能名称**：offline-appointment
**任务 ID**：TASK-005
**创建日期**：2026-12-02
**状态**：TODO
**语言**：zh

## 1. 任务概述

### 1.1 任务摘要

实现患者预约提交页，患者经身份验证后可选择在线医生、未来 14 天内的日期、可用时段并填写就诊事由，提交后创建预约。

### 1.2 任务目标

- 复用「姓名 + 生日」身份验证流程，与现有问诊页保持一致。
- 根据路由参数预选医生，并拒绝为离线医生预约。
- 仅展示可用时段，提交冲突时给出明确提示。

### 1.3 相关功能需求

- 功能需求：REQ-002、REQ-003、REQ-004、REQ-007、REQ-008
- 相关用户故事：故事 1

## 2. 详细需求

### 2.1 功能需求

- 未验证身份时，展示 `a-form` 身份验证表单（姓名 + 生日，生日用 `a-date-picker` 且格式 `YYYY-MM-DD`），调用 `store.verifyPatient`。
- 已验证身份时展示预约表单：
  - 医生选择：`a-select`，选项来自 `store.getActiveDoctors()`。
  - 日期选择：`a-date-picker`，限制今天至未来 14 天。
  - 时段选择：`a-select`，选项来自 `store.getAvailableSlots(doctorId, date)`；未选医生或日期时禁用。
  - 就诊事由：`a-textarea`，必填且 `trim()` 非空。
- 若路由带 `doctorUsername`，通过 `getDoctorByUsername` 预选医生；医生不存在或 `isActive: false` 时提示并清空选择。
- 提交时显示 loading，使用 `setTimeout(..., 500)` 模拟异步，调用 `store.addAppointment`。
- 成功时 `message.success('预约提交成功')` 并提供前往「我的预约」的入口；返回 `null` 时 `message.error('该时段已被预约，请选择其他时段')`，刷新可用时段。
- 页面展示原型提示：「原型演示，刷新后数据重置」。

### 2.2 技术要求

- 使用 `src/views/Appointment.vue`，遵循 `<template>` → `<script setup lang="ts">` → `<style scoped>` 顺序。
- 表单校验使用 Ant Design Vue `:rules` 与 `@finish`。
- 派生数据使用 `computed`，不引入新依赖。

### 2.3 约束与限制

- 不实现支付、短信、真实排班与持久化。
- 时段与可预约天数沿用功能 PRD 固定规则，不提供医生自定义排班。

## 3. 实现方案

### 3.1 推荐方法

参考 `src/views/Consultation.vue` 的身份验证与表单写法，替换为预约字段，保持交互反馈一致。

### 3.2 实现步骤

1. 在 `Appointment.vue` 中实现身份验证区块与已登录区块的条件渲染。
2. 实现医生、日期、时段、事由表单及校验规则。
3. 在 `onMounted` 读取 `route.params.doctorUsername` 并预选医生。
4. 实现 `submitAppointment`：loading → 模拟异步 → 调用 store → 提示与重置。
5. 执行确定性校验：
   - `grep -q "addAppointment" src/views/Appointment.vue` 退出码为 0。
   - `grep -q "getAvailableSlots" src/views/Appointment.vue` 退出码为 0。
   - `npm run build` 退出码为 0。

### 3.3 技术考虑

- 日期变化后重新计算时段，避免选中已失效时段。
- 提交按钮在 `submitting` 为 true 时禁用，防止重复提交。

### 3.4 项目上下文参考

- `.asdm/contexts/standard-coding-style.md`：SFC 与组件规范
- `.asdm/contexts/api.md`：store 方法调用约定
- `src/views/Consultation.vue`：身份验证实现参考

## 4. 验收标准

### 4.1 主要标准

- **标准 1**：身份验证后可提交预约，并在 `state.appointments` 中新增 `pending` 记录。
  - 验证方式：浏览器完成提交后打开控制台检查 store 数据；同时 `npm run build`。
  - **验证工具**：浏览器 + `npm run build`（退出码 0）
- **标准 2**：仅展示 active 医生与可用时段。
  - 验证方式：检查医生下拉与时段下拉，确认离线医生不出现、已占用时段不出现。
  - **验证工具**：浏览器 + `npm run build`
- **标准 3**：构建通过。
  - 验证方式：`npm run build`
  - **验证工具**：vue-tsc + Vite（退出码 0）

### 4.2 边界情况

- 路由参数对应的医生离线：显示错误提示，不预选。
- 所有时段已占用：时段下拉为空并提示无可预约时段。
- 身份切换后重新进入页面：表单状态按当前患者重置。

### 4.3 负面测试

- 事由为空时提交被表单规则拦截。
- 日期超出 14 天范围时不可选。
- 时段冲突时返回 `null` 并显示错误提示，不新增记录。

## 5. 依赖

### 5.1 任务依赖

- **依赖于**：TASK-001、TASK-002、TASK-004
- **阻塞**：TASK-008

### 5.2 外部依赖

- 库：Vue 3、vue-router、Ant Design Vue、dayjs
- 服务：无

### 5.3 前置条件

- 预约路由 `/appointment` 与 `/appointment/:doctorUsername` 已注册。

## 6. 预估工作量

- **预估工时**：2 小时
- **复杂度**：中
- **风险**：中

### 6.1 工作量影响因素

- 表单字段与状态较多；身份验证与预约表单条件渲染需要仔细处理。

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

- 未配置自动化测试环境，N/A；通过浏览器手动完成提交闭环。

### 7.4 手动测试

- 使用种子患者 `赵明 / 1985-03-15` 验证身份，选择张伟医生与未来空闲时段提交，确认成功提示与记录生成。

## 8. 实现说明

- 成功提示文案使用中文；不显示任何后端错误码。
- 页面保留原型免责声明，避免用户误以为数据会持久化。

## 9. 风险与缓解

### 风险 1

- **描述**：表单状态与 store 当前患者不同步，导致提交时患者 ID 为空。
- **影响**：中
- **缓解**：提交前再次读取 `store.state.currentPatient`，为空时提示重新验证身份。

## 10. 交付物

- `src/views/Appointment.vue` 完整实现
- 验证日志：`npm run build` 退出码 0、方法引用检查退出码 0
