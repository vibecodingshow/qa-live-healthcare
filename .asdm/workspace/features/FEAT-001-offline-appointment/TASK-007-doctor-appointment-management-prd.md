# 任务 PRD：医生端预约管理区

**功能 ID**：FEAT-001-offline-appointment
**功能名称**：offline-appointment
**任务 ID**：TASK-007
**创建日期**：2026-12-02
**状态**：TODO
**语言**：zh

## 1. 任务概述

### 1.1 任务摘要

在现有医生诊室 `src/views/DoctorRoom.vue` 中新增「预约管理」区域。医生登录后只能看到属于自己的预约，并可对 `pending` 预约确认、对 `confirmed` 预约完成、对 `pending` / `confirmed` 预约取消，同时保持原有「待响应 / 已解答」问题区不受影响。

### 1.2 任务目标

- 按 `currentDoctor.id` 过滤预约，复用现有登录校验与页面外壳。
- 根据状态显示可执行操作与中文状态标签。
- 状态变更通过 store 方法完成，即时反映到同一浏览器会话中的患者端。

### 1.3 关联功能需求

- 功能需求：REQ-005（医生诊室预约管理区）、REQ-007（状态流转校验）、REQ-008（模拟异步与反馈）。
- 相关用户故事：故事 3 的全部验收标准。
- 成功标准：医生端状态流转后患者端「我的预约」同步更新。

## 2. 详细需求

### 2.1 功能需求

- 在 `DoctorRoom.vue` 现有问题区之外新增 `a-card` 区域，标题为「预约管理」。
- 预约列表数据来自 `computed(() => store.getAppointmentsByDoctor(store.currentDoctor.id))`，按日期与时段排序。
- 每条记录展示患者姓名、就诊日期、时段、事由、状态标签。
- 状态标签与患者端一致：`pending` → 「待确认」（orange）、`confirmed` → 「已确认」（blue）、`completed` → 「已完成」（green）、`cancelled` → 「已取消」（default）。
- 操作按钮显示规则：
  - `pending`：显示「确认」「取消」。
  - `confirmed`：显示「完成」「取消」。
  - `completed` / `cancelled`：不显示操作按钮。
- 点击操作后使用 `a-modal.confirm` 或 `a-popconfirm` 二次确认，确认后：
  1. `processingId = id`、`submitting = true`。
  2. `setTimeout(..., 500)` 后调用 `store.confirmAppointment` / `store.completeAppointment` / `store.cancelAppointment`。
  3. 返回 `true` 时 `message.success('预约已确认' / '预约已完成' / '预约已取消')`，返回 `false` 时 `message.error('当前状态不允许该操作')`。
  4. `submitting = false`、`processingId = null`。
- 医生未登录或账号不匹配时，仍按现有 `onMounted` 逻辑跳转 `/doctor/login`，预约区不得渲染。

### 2.2 技术需求

- 不改动 `DoctorRoom.vue` 现有的 `roomUrl` 复制、问题列表与回复逻辑。
- 预约区新增状态用独立 `ref` / `computed`，命名避免与现有 `submitting` 冲突（如 `appointmentSubmitting`）。
- 模板最外层已有 `v-if="currentDoctor"`，预约区放在其内部即可复用鉴权约束。
- 使用 Ant Design Vue 的 `a-card`、`a-list` / `a-tag`、`a-button`、`a-modal`、`message`，不引入新 UI 库。

### 2.3 约束与限制

- 只操作与自己 `doctorId` 匹配的预约，不提供跨医生操作入口。
- 不实现患者端页面或 store 方法实现（分别属于 TASK-005/006 与 TASK-003 范围）。
- 窄屏布局细节由 TASK-008 统一完善。
- 无自动化测试框架，以 `npm run build` 做确定性验证。

## 3. 实现方案

### 3.1 推荐方法

- 在 `DoctorRoom.vue` 模板中，把预约区放在现有问题区之后、页脚之前，保持页面结构清晰。
- 用 `canConfirm` / `canComplete` / `canCancel` 三个小函数集中封装按钮显示条件，与 TASK-003 的状态机一致。
- 异步操作复用现有 `setTimeout(500)` + `message` 模式，避免引入新的交互范式。

### 3.2 实施步骤

1. 在 `DoctorRoom.vue` 脚本中新增 `myAppointments` computed 与操作状态变量。
2. 新增三个状态判断函数与 `handleAppointmentAction(id, action)`。
3. 在模板中追加预约区与操作按钮、确认弹窗。
4. 运行 `npm run build`，并在 `npm run dev` 中用医生账号登录走查状态流转。

**验证步骤**：执行 `npm run build` 要求退出码 0；启动 `npm run dev`，用 `dr-zhang-wei / 123456` 登录，对 `doc001` 的 `pending` 预约点击确认、再点击完成，切换浏览器标签到患者端确认状态同步。

### 3.3 技术考量

- 使用 `computed` 而非在模板中直接调用过滤方法，保证 `reactive` 更新时列表自动刷新。
- 操作失败时不得更新本地状态；依赖 store 返回值决定是否提示成功。
- `completed` 预约仍占用历史时段，医生端不提供释放操作。
- 医生端取消与患者端取消共用同一 store 方法，行为保持一致。

### 3.4 项目上下文引用

- `.asdm/contexts/api.md`：`getAppointmentsByDoctor` 与状态变更接口。
- `.asdm/contexts/data-models.md`：医生会话引用与状态流转规则。
- `.asdm/contexts/standard-coding-style.md`：异步反馈与页面权限检查规范。
- `src/views/DoctorRoom.vue`：现有问题区与登录守卫的直接参考。

## 4. 验收标准

### 4.1 主要标准

- **标准 1**：医生登录后只看到 `doctorId === currentDoctor.id` 的预约。
  - 验证方法：分别用 `dr-zhang-wei` 与其他医生账号登录，对比列表内容。
  - **验证工具**：`npm run dev` 手动走查 + `npm run build` 退出码 0。
- **标准 2**：按钮按状态显示：`pending` 有确认/取消，`confirmed` 有完成/取消，`completed`/`cancelled` 无按钮。
  - 验证方法：检查种子数据中四种状态对应的按钮。
  - **验证工具**：`npm run dev` 手动走查 + `npm run build` 退出码 0。
- **标准 3**：确认、完成、取消操作成功后状态即时更新，非法操作提示错误且不改状态。
  - 验证方法：对同一记录连续点击不同操作，观察状态与提示。
  - **验证工具**：`npm run dev` 手动走查 + `npm run build` 退出码 0。
- **标准 4**：患者端「我的预约」在同一浏览器会话内看到同步后的状态。
  - 验证方法：医生端确认后，新开标签用对应患者身份验证并查看列表。
  - **验证工具**：`npm run dev` 手动走查。

### 4.2 边界情况

- 医生没有任何预约时，预约区显示空状态提示。
- 未登录直接访问 `/doctor/room/dr-zhang-wei` 时跳转登录页，预约区不渲染。
- 同一医生有多条预约时按日期与时段排序展示。
- 对已取消预约重复点击取消时按钮不存在，控制台调用应返回 `false`。

### 4.3 反向测试

- 用 `dr-li-si`（非 doc001 对应账号）登录时不得看到 doc001 的预约。
- 对 `completed` 预约调用确认/完成应返回 `false`。
- 两位医生同时登录不同标签页时，各自列表互不影响。

## 5. 依赖关系

### 5.1 任务依赖

- **依赖于**：TASK-001（类型与数据）、TASK-003（状态变更方法）。
- **阻塞**：TASK-008（交互反馈与样式统一）。

### 5.2 外部依赖

- 库：Vue 3.5、vue-router 4.6、Ant Design Vue 4.2（现有依赖）。
- 接口：`store.currentDoctor`、`getAppointmentsByDoctor`、`confirmAppointment`、`completeAppointment`、`cancelAppointment`。

### 5.3 前置条件

- TASK-001、TASK-003 已完成并构建通过。
- `DoctorRoom.vue` 现有登录守卫与问题区可正常工作。

## 6. 预估工时

### 6.1 工时预估

- **预估工时**：1.5 小时
- **复杂度**：Medium
- **风险**：Medium

### 6.2 影响因素

- 在已有较长页面中加入新区域，需避免与现有变量名和样式冲突。
- 状态机按钮规则需要与 store 严格一致，否则会出现可点但失败的情况。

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

- 集成测试要求：医生状态流转与患者端同步的跨页面走查。
- 测试场景：确认、完成、取消、非法操作、未登录访问。
- **验证命令**：`npm run dev` 后手动操作。
- **成功标准**：符合 4.1 节预期。

### 7.4 手动测试

- 手动测试步骤：按 4.2、4.3 节走查，并确认问题区原有功能未回归。
- 用户验收标准：原有回复/标记解答流程仍可用。
- **说明**：手动测试不能替代构建验证。

## 8. 实施说明

- 预约区与问题区使用独立数据与状态变量，避免 `submitting` 标志相互干扰。
- 按钮文案统一为「确认」「完成」「取消」，与功能 PRD 一致。
- 页面只通过 store 方法修改预约，不直接改写 `state.appointments`。

## 9. 风险与缓解

### 风险 1

- **描述**：新增区域破坏现有医生诊室布局或问题区交互。
- **影响**：Medium
- **缓解措施**：预约区独立成块，完成后走查登录、回复、标记解答全流程并执行构建。

### 风险 2

- **描述**：按钮显示规则与 store 状态机不一致，出现无效操作。
- **影响**：Medium
- **缓解措施**：按钮条件直接复用 TASK-003 的状态规则，并在 4.1 标准 2 中逐状态验证。

## 10. 交付物

- 交付物 1：`src/views/DoctorRoom.vue` 中的预约管理区改动。
- 交付物 2：验证结果——`npm run build` 退出码 0 与医生/患者端同步走查记录。
