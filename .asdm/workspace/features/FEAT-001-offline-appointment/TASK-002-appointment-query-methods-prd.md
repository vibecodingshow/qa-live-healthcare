# 任务 PRD：预约查询与可用时段方法

**功能 ID**：FEAT-001-offline-appointment
**功能名称**：offline-appointment
**任务 ID**：TASK-002
**创建日期**：2026-12-02
**状态**：TODO
**语言**：zh

## 1. 任务概述

### 1.1 任务摘要

在 `src/store/index.ts` 中新增预约查询方法、固定时段常量与可用时段计算逻辑，为预约提交页、我的预约页和医生诊室提供统一、只读的预约数据入口。

### 1.2 任务目标

- 提供按患者、按医生、按预约 ID、按医生/日期/时段的查询方法。
- 提供某医生某日期的可用时段列表，自动排除已被非取消预约占用的时段。
- 提供可预约日期判断（今天起 14 天内），集中管理时段与天数常量。

### 1.3 关联功能需求

- 功能需求：REQ-002（查询方法，按时段查询）、REQ-003（固定候选时段与可用时段计算）、REQ-007（仅 active 医生可预约的查询前提）。
- 相关用户故事：故事 1（日期与时段选择、已占用时段不可提交）、故事 2（按患者查询预约）。
- 非功能需求：4.3 可扩展性（时段常量与可预约天数集中定义）。

## 2. 详细需求

### 2.1 功能需求

- 在 store 中导出常量 `APPOINTMENT_TIME_SLOTS`，值为 `['09:00', '09:30', '10:00', '10:30', '14:00', '14:30', '15:00', '15:30'] as const`。
- 在 store 中导出常量 `MAX_APPOINTMENT_DAYS = 14`。
- 新增以下只读方法，均返回新数组，不修改 `state.appointments`：
  - `getAppointmentsByPatient(patientId: string): Appointment[]`：按 `patientId` 过滤。
  - `getAppointmentsByDoctor(doctorId: string): Appointment[]`：按 `doctorId` 过滤。
  - `getAppointmentById(id: string): Appointment | undefined`：按 ID 查找。
  - `getAppointmentsBySlot(doctorId: string, date: string, timeSlot: string): Appointment[]`：按医生 + 日期 + 时段过滤，且只包含 `status !== 'cancelled'` 的记录。
  - `isSlotAvailable(doctorId: string, date: string, timeSlot: string): boolean`：`getAppointmentsBySlot(...).length === 0`。
  - `getAvailableTimeSlots(doctorId: string, date: string): string[]`：返回 `APPOINTMENT_TIME_SLOTS` 中 `isSlotAvailable` 为 `true` 的时段。
  - `isBookableDate(date: string): boolean`：使用 `dayjs` 判断日期在「今天」到「今天 + 14 天」闭区间内。
- 查询结果为数组 `filter` 的新引用，页面用 `computed` 包装即可自动响应 `reactive` 更新。

### 2.2 技术需求

- 在 `src/store/index.ts` 中新增 `import dayjs from 'dayjs'`（现有依赖，无新增包）。
- 使用 `dayjs(date).isBetween(dayjs().startOf('day'), dayjs().add(MAX_APPOINTMENT_DAYS, 'day').endOf('day'))` 或等价实现做日期区间判断。
- 对非法日期字符串，`dayjs(date).isValid()` 为 `false` 时直接返回 `false`，避免无效日期被误判为可预约。
- 所有方法显式标注返回类型，符合 `.asdm/contexts/standard-coding-style.md` 的类型规范。
- 不引入索引 Map、缓存或分页；当前数据量极小，线性扫描即可。

### 2.3 约束与限制

- 本任务只实现查询，不实现新增、状态变更与冲突写入拦截（由 TASK-003 负责）。
- 不修改 `Appointment` 类型与种子数据（由 TASK-001 负责）。
- 不新增测试框架；以 `npm run build` 做确定性验证。
- 时段占用判定以「非 `cancelled` 预约」为准，`completed` 仍占用历史时段。

## 3. 实现方案

### 3.1 推荐方法

- 将常量放在 `Appointment` 类型定义之后、store 方法之前，方便页面直接导入。
- 查询方法集中在 `getQuestionsByDoctor` 等既有查询方法附近，保持 store 方法分组清晰。
- `getAvailableTimeSlots` 复用 `isSlotAvailable`，避免重复实现冲突判断。

### 3.2 实施步骤

1. 在 `src/store/index.ts` 导入 `dayjs` 与 `APPOINTMENT_TIME_SLOTS` 所需的类型。
2. 定义并导出时段常量与天数常量。
3. 依次实现按患者、按医生、按 ID、按时段的查询方法。
4. 实现 `isSlotAvailable`、`getAvailableTimeSlots` 与 `isBookableDate`。
5. 运行 `npm run build` 验证类型与构建。

**验证步骤**：执行 `npm run build`，必须以退出码 0 结束；启动 `npm run dev` 后在浏览器控制台调用 `store.getAvailableTimeSlots('doc001', '2026-12-03')`，确认返回数组且不含已占用时段。

### 3.3 技术考量

- `getAppointmentsBySlot` 必须排除 `cancelled`，否则取消后时段无法释放。
- `isBookableDate` 的边界应包含今天与第 14 天；使用 `startOf('day')` / `endOf('day')` 避免时分秒导致的边界错误。
- 返回 `string[]` 的时段顺序应与 `APPOINTMENT_TIME_SLOTS` 一致，便于页面直接渲染 `a-select-option`。

### 3.4 项目上下文引用

- `.asdm/contexts/api.md`：store 程序接口清单与「无 HTTP API」前提。
- `.asdm/contexts/data-models.md`：数据访问模式与线性查询约定。
- `.asdm/contexts/standard-coding-style.md`：显式返回类型与命名规范。
- `src/store/index.ts`、`src/views/Consultation.vue`：现有 `dayjs` 与 `computed` 用法参考。

## 4. 验收标准

### 4.1 主要标准

- **标准 1**：7 个查询/判断方法均已导出且返回类型正确。
  - 验证方法：检查方法签名与返回类型，构建过程执行类型检查。
  - **验证工具**：`npm run build`，退出码 0。
- **标准 2**：`isSlotAvailable` 对已有非取消预约的时段返回 `false`，对 `cancelled` 预约占用的时段返回 `true`。
  - 验证方法：在浏览器控制台对种子数据中已占用时段与已取消时段分别调用。
  - **验证工具**：`npm run dev` 手动调用 + `npm run build` 退出码 0。
- **标准 3**：`getAvailableTimeSlots` 返回 8 个候选时段的子集，且不包含已占用时段。
  - 验证方法：控制台调用并对比 `APPOINTMENT_TIME_SLOTS`。
  - **验证工具**：`npm run dev` 手动调用 + `npm run build` 退出码 0。
- **标准 4**：`isBookableDate` 对今天、今天 +14 天返回 `true`，对昨天、今天 +15 天及非法字符串返回 `false`。
  - 验证方法：控制台分别传入对应日期字符串。
  - **验证工具**：`npm run dev` 手动调用 + `npm run build` 退出码 0。

### 4.2 边界情况

- 医生 ID 不存在时，查询方法返回空数组或 `undefined`，不抛异常。
- 日期格式不是 `YYYY-MM-DD` 时，`isBookableDate` 返回 `false`。
- 同一医生同一日期存在多条 `cancelled` 记录时，该时段仍视为可用。
- `completed` 预约仍视为占用时段。

### 4.3 反向测试

- 删除 `getAppointmentsBySlot` 中的 `status !== 'cancelled'` 条件后，取消时段应无法恢复可选（用于验证逻辑正确性，验证后恢复）。
- 传入非法日期 `2026-13-40` 时不得返回 `true`。
- 查询方法不得直接修改 `state.appointments`；调用前后数组长度与状态不变。

## 5. 依赖关系

### 5.1 任务依赖

- **依赖于**：TASK-001（依赖 `Appointment` 类型与 `state.appointments`）。
- **阻塞**：TASK-003（变更方法需复用时段查询）、TASK-005（提交页需要可用时段）。

### 5.2 外部依赖

- 库：`dayjs ^1.11.19`（现有依赖）。
- 数据：`src/data/appointment-list.json`（来自 TASK-001）。

### 5.3 前置条件

- TASK-001 已完成，`Appointment` 与 `appointments` 可用。
- 已阅读 `.asdm/contexts/api.md` 中 store 方法风格。

## 6. 预估工时

### 6.1 工时预估

- **预估工时**：1.5 小时
- **复杂度**：Medium
- **风险**：Low

### 6.2 影响因素

- 日期区间边界与取消状态排除容易遗漏，需要逐项验证。
- 方法数量较多但逻辑简单，主要在类型标注与命名一致性上耗时。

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

- 集成测试要求：通过浏览器控制台直接调用 store 方法验证数据链路。
- 测试场景：已占用/已取消时段、日期边界、未知医生 ID。
- **验证命令**：`npm run dev` 后手动调用。
- **成功标准**：返回值符合第 4.1 节预期。

### 7.4 手动测试

- 手动测试步骤：按 4.2、4.3 节在控制台逐一调用。
- 用户验收标准：查询结果稳定、不修改状态、时段顺序正确。
- **说明**：手动测试不能替代构建验证。

## 8. 实施说明

- 常量使用 `as const`，避免在页面中被意外修改。
- 所有方法保持同步，不返回 Promise，与现有 store 风格一致。
- `getAppointmentsByPatient` / `getAppointmentsByDoctor` 不排序，排序由页面 `computed` 处理。

## 9. 风险与缓解

### 风险 1

- **描述**：日期边界判断使用当前时间，跨天运行可能导致手动验证结果变化。
- **影响**：Low
- **缓解措施**：验证时同时测试今天、+14 天、+15 天三点，不依赖固定日期字符串。

### 风险 2

- **描述**：时段冲突判定遗漏 `cancelled` 排除，导致取消后时段仍被占用。
- **影响**：High
- **缓解措施**：在 `getAppointmentsBySlot` 中统一过滤 `cancelled`，并作为 4.1 标准 2 的必测项。

## 10. 交付物

- 交付物 1：`src/store/index.ts` 中的时段常量、天数常量与 7 个查询/判断方法。
- 交付物 2：验证结果——`npm run build` 退出码 0 的构建记录与控制台调用记录。
