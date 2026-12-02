# 任务 PRD：预约查询与可用时段方法

**功能 ID**：FEAT-001-offline-appointment
**功能名称**：offline-appointment
**任务 ID**：TASK-002
**创建日期**：2026-12-02
**状态**：TODO
**语言**：zh

## 1. 任务概述

### 1.1 任务摘要

在 store 中新增预约查询方法、固定时段常量与可用时段计算，为预约提交页和管理页提供统一的数据读取入口。

### 1.2 任务目标

- 提供按患者、按医生、按预约 ID、按时段的查询方法。
- 提供某医生某日期的可用时段列表，自动排除已占用的时段。
- 保持查询逻辑集中在 store，页面不直接过滤 `state.appointments`。

### 1.3 相关功能需求

- 功能需求：REQ-002、REQ-003
- 相关用户故事：故事 1、故事 2、故事 3

## 2. 详细需求

### 2.1 功能需求

- 导出常量 `APPOINTMENT_TIME_SLOTS`：`['09:00', '09:30', '10:00', '10:30', '14:00', '14:30', '15:00', '15:30']`。
- `getAppointmentsByPatient(patientId: string): Appointment[]`：按患者 ID 过滤。
- `getAppointmentsByDoctor(doctorId: string): Appointment[]`：按医生 ID 过滤。
- `getAppointmentById(id: string): Appointment | undefined`：按 ID 查找。
- `getAppointmentsBySlot(doctorId: string, date: string, timeSlot: string): Appointment[]`：返回该时段非 `cancelled` 的预约。
- `getAvailableSlots(doctorId: string, date: string): string[]`：返回未占用时段；医生 ID 为空或日期为空时返回全部候选时段。

### 2.2 技术要求

- 所有方法添加到 `src/store/index.ts` 的 `store` 对象中，使用数组 `filter` / `find` / `some`。
- 明确标注返回类型，不使用 `any`。
- 时段常量集中定义，页面通过 store 或导入常量使用。

### 2.3 约束与限制

- 本任务不实现新增或变更预约的方法。
- 占用判定排除 `cancelled`，`completed` 仍占用历史时段。
- 无后端校验、无并发控制，仍为纯内存查询。

## 3. 实现方案

### 3.1 推荐方法

先实现基础查询，再基于 `getAppointmentsBySlot` 实现 `getAvailableSlots`，避免重复过滤逻辑。

### 3.2 实现步骤

1. 在 `src/store/index.ts` 定义并导出 `APPOINTMENT_TIME_SLOTS`。
2. 依次实现四个查询方法。
3. 实现 `getAvailableSlots`，对每个候选时段调用占用判断。
4. 执行确定性校验：
   - `grep -q "getAvailableSlots" src/store/index.ts` 退出码为 0。
   - `grep -q "APPOINTMENT_TIME_SLOTS" src/store/index.ts` 退出码为 0。
   - `npm run build` 退出码为 0。

### 3.3 技术考虑

- 日期参数统一为 `YYYY-MM-DD` 字符串，不做时区转换。
- 查询结果为数组引用，页面应使用 `computed` 包装，不要在模板中直接调用过滤方法。

### 3.4 项目上下文参考

- `.asdm/contexts/api.md`：现有 store 程序接口风格
- `.asdm/contexts/data-models.md`：数据访问模式

## 4. 验收标准

### 4.1 主要标准

- **标准 1**：所有查询方法存在。
  - 验证方式：`grep -E "getAppointmentsByPatient|getAppointmentsByDoctor|getAppointmentById|getAppointmentsBySlot|getAvailableSlots" src/store/index.ts`
  - **验证工具**：grep（退出码 0）
- **标准 2**：构建与类型检查通过。
  - 验证方式：`npm run build`
  - **验证工具**：vue-tsc + Vite（退出码 0）
- **标准 3**：种子数据下可用时段数量小于候选时段数量。
  - 验证方式：启动应用后在预约页调用方法观察返回；本任务无页面，改用代码走查确认过滤条件包含 `status !== 'cancelled'`。
  - **验证工具**：grep + 构建（退出码 0）

### 4.2 边界情况

- 医生 ID 不存在：返回空预约列表或全部候选时段。
- 日期为空：返回全部候选时段。
- 所有时段已占用：返回空数组。

### 4.3 负面测试

- `cancelled` 预约不应占用时段，其时段必须出现在可用列表中。
- `completed` 预约仍占用时段，其时段不应出现在可用列表中。

## 5. 依赖

### 5.1 任务依赖

- **依赖于**：TASK-001
- **阻塞**：TASK-003、TASK-005

### 5.2 外部依赖

- 库：Vue 3 `reactive`
- 服务：无

### 5.3 前置条件

- `Appointment` 类型与 `state.appointments` 已存在。

## 6. 预估工作量

- **预估工时**：1.5 小时
- **复杂度**：中
- **风险**：低

### 6.1 工作量影响因素

- 方法数量较多但逻辑相似；可用时段计算需要正确处理取消状态。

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

- 在浏览器控制台或临时脚本中调用 `store.getAvailableSlots('doc001', '2026-12-03')`，确认返回数组不含已占用时段。

## 8. 实现说明

- 时段常量可放在 `src/store/index.ts` 顶部并 `export`，便于页面导入。
- 保持同步方法风格，不引入 Promise。

## 9. 风险与缓解

### 风险 1

- **描述**：页面直接读取 `state.appointments` 并自行过滤，导致规则重复。
- **影响**：中
- **缓解**：代码评审时确认页面只调用 store 查询方法。

## 10. 交付物

- `src/store/index.ts` 中的时段常量与 5 个查询方法
- 验证日志：`npm run build` 退出码 0、方法存在性检查退出码 0
