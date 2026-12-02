# 任务 PRD：患者预约管理页

**功能 ID**：FEAT-001-offline-appointment
**功能名称**：offline-appointment
**任务 ID**：TASK-006
**创建日期**：2026-12-02
**状态**：TODO
**语言**：zh

## 1. 任务概述

### 1.1 任务摘要

新增 `src/views/MyAppointments.vue`（「我的预约」）。患者可查看属于自己的预约列表，按日期排序展示医生、科室、日期、时段、事由与状态，并在规则允许时取消预约，取消后时段即时恢复可选。

### 1.2 任务目标

- 按当前患者查询预约并排序展示，四种状态使用中文标签与语义色。
- 仅 `pending` / `confirmed` 且就诊日期未过的预约可取消，其他状态不提供取消入口。
- 取消使用确认弹窗、`setTimeout(..., 500)` 模拟异步与 `message` 反馈。

### 1.3 关联功能需求

- 功能需求：REQ-004（我的预约页）、REQ-007（不可取消已完成/已取消/过期预约）、REQ-008（模拟异步与反馈）。
- 相关用户故事：故事 2 的全部验收标准。
- 成功标准：取消后状态同步变为 `cancelled`、取消入口消失、时段恢复可选。

## 2. 详细需求

### 2.1 功能需求

- 页面若 `!store.currentPatient`，展示与「我的预约」一致的身份验证表单（姓名 + 生日），验证成功后显示列表；也可提供跳转 `/appointment` 的引导按钮。
- 列表数据来自 `computed(() => store.getAppointmentsByPatient(store.currentPatient.id))`，按 `date` 再按 `timeSlot` 升序排序。
- 每条记录展示：
  - 医生姓名与科室：科室由 `doctorId` 从 `store.doctors` 读取，不依赖新增字段。
  - 就诊日期（`YYYY-MM-DD`）、时段、事由、创建时间（用 `dayjs` 格式化）。
  - 状态标签：`pending` → 「待确认」（orange）、`confirmed` → 「已确认」（blue）、`completed` → 「已完成」（green）、`cancelled` → 「已取消」（default）。
- 取消按钮显示条件：`status` 为 `pending` 或 `confirmed`，且就诊日期未过（`store.isBookableDate(date)` 为 `true`）。
- 点击取消后弹出 `a-modal.confirm` 确认框；确认后：
  1. `cancellingId = id`、`submitting = true`。
  2. `setTimeout(..., 500)` 后调用 `store.cancelAppointment(id)`。
  3. 成功 `message.success('预约已取消，该时段已重新开放')`，失败 `message.error('该预约当前无法取消')`。
  4. `submitting = false`、`cancellingId = null`。
- 无预约时展示 `a-empty` 与提示「暂无预约记录」。

### 2.2 技术需求

- 使用 Vue 3 `<script setup lang="ts">`，模板 → 脚本 → 样式顺序。
- 身份校验表单复用 `Consultation.vue` 的 `a-form`、`a-input`、`a-date-picker` 与规则写法。
- 状态标签使用 `a-tag` 与 `:color` 映射，不引入新组件库。
- 排序使用 `slice()` 复制后 `sort()`，避免直接修改 store 返回数组的顺序假设。

### 2.3 约束与限制

- 不修改 store 方法；取消逻辑全部通过 `store.cancelAppointment` 完成。
- 不实现医生端操作（由 TASK-007 负责）。
- 空状态与窄屏样式细节由 TASK-008 统一完善。
- 无自动化测试框架，以 `npm run build` 做确定性验证。

## 3. 实现方案

### 3.1 推荐方法

- 将身份验证区抽成与 `AppointmentBooking.vue` 相同的结构，保持用户认知一致。
- 预约卡片使用 `a-card` 列表，状态标签放在标题行右侧，操作按钮放在底部。
- `canCancel(appointment)` 作为集中判断函数，供模板与提交逻辑复用。

### 3.2 实施步骤

1. 创建 `src/views/MyAppointments.vue`，实现身份验证区。
2. 实现预约列表、排序、科室解析与状态标签。
3. 实现取消条件判断与 `a-modal.confirm` 流程。
4. 实现空状态提示。
5. 运行 `npm run build`，并在 `npm run dev` 中验证取消后时段释放。

**验证步骤**：执行 `npm run build` 要求退出码 0；启动 `npm run dev`，用 `patient001` 身份验证查看种子预约，取消一条 `pending` 预约，确认状态变为「已取消」且再次进入预约页时该时段可选。

### 3.3 技术考量

- 科室解析使用 `store.doctors.find(d => d.id === appointment.doctorId)?.department ?? '未知科室'`，避免种子数据不一致时渲染空白。
- 日期未过判断统一使用 `store.isBookableDate(appointment.date)`，与提交页规则一致。
- 列表排序不应修改 store 数组本身，使用 `slice()` 后再 `sort()`。
- 状态标签颜色使用 Ant Design Vue 语义色，不引入自定义色值。

### 3.4 项目上下文引用

- `.asdm/contexts/api.md`：`getAppointmentsByPatient`、`cancelAppointment` 接口说明。
- `.asdm/contexts/data-models.md`：快照字段与状态流转规则。
- `.asdm/contexts/standard-coding-style.md`：`computed`、`setTimeout(500)`、中文文案规范。
- `src/views/Consultation.vue`、`src/views/DoctorRoom.vue`：列表与异步反馈参考。

## 4. 验收标准

### 4.1 主要标准

- **标准 1**：当前患者只看到自己的预约，按日期与时段升序排列。
  - 验证方法：用 `patient001` 与 `patient002` 分别验证身份，对比列表内容。
  - **验证工具**：`npm run dev` 手动走查 + `npm run build` 退出码 0。
- **标准 2**：四种状态显示正确中文标签与颜色。
  - 验证方法：检查种子数据中四种状态对应标签。
  - **验证工具**：`npm run dev` 手动走查 + `npm run build` 退出码 0。
- **标准 3**：`pending` / `confirmed` 且日期未过的预约显示取消按钮；`completed` / `cancelled` / 过期预约不显示。
  - 验证方法：逐条检查种子数据对应的按钮可见性。
  - **验证工具**：`npm run dev` 手动走查 + `npm run build` 退出码 0。
- **标准 4**：取消成功后状态变为 `cancelled`、按钮消失，且预约页中该时段恢复可选。
  - 验证方法：取消一条 `pending` 预约后跳转 `/appointment` 查看同一医生/日期的时段列表。
  - **验证工具**：`npm run dev` 手动走查 + `npm run build` 退出码 0。

### 4.2 边界情况

- 无预约记录时显示空状态而非空白页面。
- 新验证的患者没有任何预约时同样显示空状态。
- 医生 ID 在列表中找不到对应医生时显示「未知科室」而不是报错。
- 就诊日期为今天时允许取消（未过期）。

### 4.3 反向测试

- 尝试对 `completed` / `cancelled` 预约调用取消（通过控制台）应返回 `false`。
- 快速连续点击确认取消按钮时，`submitting` 应阻止重复请求。
- 未验证身份时不得展示任何预约数据。

## 5. 依赖关系

### 5.1 任务依赖

- **依赖于**：TASK-001（类型与数据）、TASK-003（取消方法）、TASK-004（路由 `/appointments`）。
- **阻塞**：TASK-008（交互反馈与样式统一）。

### 5.2 外部依赖

- 库：Vue 3.5、vue-router 4.6、Ant Design Vue 4.2、dayjs 1.11（现有依赖）。
- 接口：`store.verifyPatient`、`getAppointmentsByPatient`、`isBookableDate`、`cancelAppointment`。

### 5.3 前置条件

- TASK-001、TASK-003、TASK-004 已完成并构建通过。
- 种子数据包含至少一条可取消的 `pending` 预约。

## 6. 预估工时

### 6.1 工时预估

- **预估工时**：1.5 小时
- **复杂度**：Medium
- **风险**：Low

### 6.2 影响因素

- 身份验证与列表组合使页面略长，但逻辑清晰。
- 取消后跨页面时段释放需要手动联调确认。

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

- 集成测试要求：身份验证 → 列表展示 → 取消 → 时段释放的链路走查。
- 测试场景：不同患者、四种状态、过期预约、空列表。
- **验证命令**：`npm run dev` 后手动操作。
- **成功标准**：符合 4.1 节预期。

### 7.4 手动测试

- 手动测试步骤：按 4.2、4.3 节走查。
- 用户验收标准：取消后患者端与医生端状态一致（医生端由 TASK-007 提供）。
- **说明**：手动测试不能替代构建验证。

## 8. 实施说明

- 身份验证区与预约提交页保持一致，避免重复开发两套提示文案。
- 取消确认文案使用「确定取消该预约吗？取消后时段将重新开放。」
- 页面不直接修改预约状态，所有变更通过 store 方法完成。

## 9. 风险与缓解

### 风险 1

- **描述**：过期预约仍显示取消按钮，造成状态被错误释放。
- **影响**：Medium
- **缓解措施**：统一用 `store.isBookableDate` 作为取消条件，并纳入必测项。

### 风险 2

- **描述**：科室信息缺失导致列表空白。
- **影响**：Low
- **缓解措施**：使用 `?? '未知科室'` 兜底。

## 10. 交付物

- 交付物 1：`src/views/MyAppointments.vue` 完整页面。
- 交付物 2：验证结果——`npm run build` 退出码 0 与取消链路走查记录。
