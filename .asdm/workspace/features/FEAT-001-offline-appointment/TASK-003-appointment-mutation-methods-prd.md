# 任务 PRD：预约新增与状态流转方法

**功能 ID**：FEAT-001-offline-appointment
**功能名称**：offline-appointment
**任务 ID**：TASK-003
**创建日期**：2026-12-02
**状态**：TODO
**语言**：zh

## 1. 任务概述

### 1.1 任务摘要

实现预约新增与受控状态流转的 store 方法：新增预约时校验医生在线、日期合法、时段空闲与事由非空；状态流转只允许 `pending → confirmed → completed` 与 `pending/confirmed → cancelled`，取消时释放时段并记录取消时间。

### 1.2 任务目标

- 提供 `addAppointment`，在非法或冲突情况下拒绝写入并返回失败结果。
- 提供 `confirmAppointment`、`completeAppointment`、`cancelAppointment`，按状态机执行流转。
- 所有变更集中在 store，页面只调用方法并依据返回值给出反馈。

### 1.3 关联功能需求

- 功能需求：REQ-002（新增预约、更新状态）、REQ-007（状态与业务规则校验）、REQ-008（异步反馈由页面实现，store 保持同步）。
- 相关用户故事：故事 1（提交生成 `pending`、冲突拦截）、故事 2（取消后状态变为 `cancelled` 且时段释放）、故事 3（医生确认/完成/取消）。
- 成功标准：时段占用后不可重复预约、取消后恢复可选、状态流转正确同步。

## 2. 详细需求

### 2.1 功能需求

- `addAppointment(payload: Omit<Appointment, 'id' | 'createTime' | 'status' | 'cancelTime'>): Appointment | null`：
  - 校验医生存在且 `isActive === true`。
  - 校验 `isBookableDate(payload.date) === true`。
  - 校验 `payload.timeSlot` 属于 `APPOINTMENT_TIME_SLOTS`。
  - 校验 `isSlotAvailable(payload.doctorId, payload.date, payload.timeSlot) === true`。
  - 校验 `payload.reason.trim()` 非空。
  - 通过后生成 `id = apt${Date.now()}`，`status = 'pending'`，`createTime = new Date().toISOString()`，`cancelTime = null`，push 到 `state.appointments` 并返回新对象；任一校验失败返回 `null` 且不修改状态。
- `confirmAppointment(id: string): boolean`：仅当当前状态为 `pending` 时改为 `confirmed`，返回 `true`；否则返回 `false`。
- `completeAppointment(id: string): boolean`：仅当当前状态为 `confirmed` 时改为 `completed`，返回 `true`；否则返回 `false`。
- `cancelAppointment(id: string): boolean`：
  - 仅当当前状态为 `pending` 或 `confirmed`，且就诊日期未过期（使用 `isBookableDate` 或 `dayjs(date).isBefore(dayjs().startOf('day')) === false` 判断）时允许取消。
  - 通过后将 `status` 改为 `cancelled`，`cancelTime` 写为 `new Date().toISOString()`，返回 `true`；否则返回 `false`。
  - 取消后该时段由 TASK-002 的 `isSlotAvailable` 自动恢复可用。
- 所有方法保持同步，不处理 `setTimeout` 与 UI 提示。

### 2.2 技术需求

- 复用 TASK-002 的 `isSlotAvailable`、`isBookableDate` 与 `APPOINTMENT_TIME_SLOTS`，不重复实现校验逻辑。
- 使用 `Omit<Appointment, ...>` 约束新增入参，与 `addQuestion` 的签名风格一致。
- 状态流转用显式 `if (appointment.status === ...)` 或常量映射表实现，禁止直接赋任意字符串。
- 若同一毫秒内连续新增两条预约导致 ID 冲突，本原型不处理；可加注释说明边界。
- 方法需显式标注返回类型，符合严格模式要求。

### 2.3 约束与限制

- 不引入后端原子校验、数据库事务或并发控制；仅做单浏览器内存态同步校验。
- 不修改 `Appointment` 类型与种子数据（TASK-001 范围）。
- 不实现页面 loading、message 或确认弹窗（TASK-005~008 范围）。
- 不新增测试框架；以 `npm run build` 与控制台调用做验证。

## 3. 实现方案

### 3.1 推荐方法

- 在 store 中紧邻查询方法之后新增变更方法，形成「查询 → 变更」的清晰分组。
- `addAppointment` 采用「先校验、后 push」的顺序，所有失败分支统一 `return null`。
- 状态流转方法通过 `getAppointmentById` 获取对象后修改其字段，依赖 `reactive` 自动触发页面更新。

### 3.2 实施步骤

1. 在 store 中导入/确认 TASK-002 提供的常量与方法可用。
2. 实现 `addAppointment` 的五项校验与对象生成。
3. 实现 `confirmAppointment`、`completeAppointment`、`cancelAppointment`。
4. 在 `cancelAppointment` 中加入日期未过期校验与 `cancelTime` 写入。
5. 运行 `npm run build` 验证；在控制台对种子数据执行正向与反向调用。

**验证步骤**：执行 `npm run build` 要求退出码 0；启动 `npm run dev`，在控制台依次调用新增（成功/冲突）、确认、完成、取消（合法/非法），核对返回值与 `store.state.appointments` 变化。

### 3.3 技术考量

- `addAppointment` 失败时绝不能 push 部分字段的对象，否则后续页面会渲染异常。
- `confirmAppointment` / `completeAppointment` 返回布尔值，便于页面决定 `message.success` 或 `message.error`。
- `completed` 状态不可再取消；`completed` 仍占用历史时段，与 TASK-002 的冲突规则保持一致。
- 过期判断应基于就诊日期的整天比较，避免当天预约被误判为过期。

### 3.4 项目上下文引用

- `.asdm/contexts/api.md`：store 同步方法的失败返回约定（返回 `null` / `undefined` 或静默无操作）。
- `.asdm/contexts/data-models.md`：Question 状态流转与校验分散模式的参考。
- `.asdm/contexts/standard-coding-style.md`：严格模式与类型标注要求。
- `src/store/index.ts`：现有 `addQuestion`、`answerQuestion` 的实现风格。

## 4. 验收标准

### 4.1 主要标准

- **标准 1**：合法新增返回 `Appointment` 对象，字段完整且 `status === 'pending'`。
  - 验证方法：控制台调用 `addAppointment({...})` 并打印返回值。
  - **验证工具**：`npm run dev` 手动调用 + `npm run build` 退出码 0。
- **标准 2**：医生离线、日期越界、时段冲突、事由为空时返回 `null` 且数组长度不变。
  - 验证方法：对每种非法输入分别调用并对比 `state.appointments.length`。
  - **验证工具**：`npm run dev` 手动调用 + `npm run build` 退出码 0。
- **标准 3**：`pending → confirmed → completed` 流转成功，非法跃迁（如 `pending → completed`）返回 `false`。
  - 验证方法：控制台按顺序调用三个方法并检查状态。
  - **验证工具**：`npm run dev` 手动调用 + `npm run build` 退出码 0。
- **标准 4**：取消合法预约后 `status === 'cancelled'`、`cancelTime` 非空，且该时段 `isSlotAvailable` 返回 `true`。
  - 验证方法：控制台调用 `cancelAppointment` 后再调用 `isSlotAvailable`。
  - **验证工具**：`npm run dev` 手动调用 + `npm run build` 退出码 0。

### 4.2 边界情况

- 对新患者（运行时创建）提交预约，`patientId` 为 `patient${Date.now()}`，应正常写入。
- 就诊日期为今天时允许取消（未过期）。
- 对已取消或已完成预约重复调用取消，返回 `false` 且不覆盖 `cancelTime`。
- 对不存在的预约 ID 调用任意变更方法，返回 `false` / `null`，不抛异常。

### 4.3 反向测试

- 传入离线医生 `doc004` 的新增请求必须返回 `null`。
- 传入已占用时段的新增请求必须返回 `null`。
- 传入空白事由（`'   '`）的新增请求必须返回 `null`。
- 直接把状态字符串改为非法值不得通过类型检查：`npm run build` 必须报错。

## 5. 依赖关系

### 5.1 任务依赖

- **依赖于**：TASK-001（类型与数据）、TASK-002（查询与校验方法）。
- **阻塞**：TASK-006（取消操作）、TASK-007（确认/完成/取消操作）。

### 5.2 外部依赖

- 库：Vue 3.5 `reactive`、TypeScript 5.5（现有依赖）。
- 数据：`src/data/appointment-list.json`（来自 TASK-001）。

### 5.3 前置条件

- TASK-001、TASK-002 已完成并构建通过。
- 已理解功能 PRD 中的状态机与冲突规则。

## 6. 预估工时

### 6.1 工时预估

- **预估工时**：1.5 小时
- **复杂度**：Medium
- **风险**：Medium

### 6.2 影响因素

- 校验分支较多，容易遗漏日期或状态边界。
- 取消后时段释放依赖 TASK-002 的过滤逻辑，需联调验证。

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

- 集成测试要求：通过浏览器控制台验证新增/流转/取消与时段释放的完整链路。
- 测试场景：合法新增、冲突拒绝、状态机流转、取消释放时段。
- **验证命令**：`npm run dev` 后手动调用。
- **成功标准**：所有调用返回值与状态变化符合 4.1 节。

### 7.4 手动测试

- 手动测试步骤：按 4.2、4.3 节逐一调用并记录结果。
- 用户验收标准：非法写入被拦截、合法流转即时反映在数组中。
- **说明**：手动测试不能替代构建验证。

## 8. 实施说明

- 建议为状态流转定义常量映射（如 `ALLOWED_TRANSITIONS`），减少散落的 `if` 判断。
- `addAppointment` 的校验顺序建议为：医生 → 日期 → 时段常量 → 时段空闲 → 事由，便于定位失败原因。
- 页面侧应依据返回的 `Appointment | null` 与 `boolean` 决定提示语，store 不直接调用 `message`。

## 9. 风险与缓解

### 风险 1

- **描述**：取消过期预约未拦截，导致历史时段被错误释放。
- **影响**：Medium
- **缓解措施**：在 `cancelAppointment` 中显式比较就诊日期与当天起始时间，并作为必测项。

### 风险 2

- **描述**：非法状态写入破坏后续页面标签渲染。
- **影响**：High
- **缓解措施**：所有流转方法只接受固定状态字面量，并通过 `npm run build` 做类型检查。

## 10. 交付物

- 交付物 1：`src/store/index.ts` 中的 4 个变更方法及其校验逻辑。
- 交付物 2：验证结果——`npm run build` 退出码 0 与控制台正向/反向调用记录。
