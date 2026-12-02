# 任务 PRD：预约数据模型与种子数据

**功能 ID**：FEAT-001-offline-appointment
**功能名称**：offline-appointment
**任务 ID**：TASK-001
**创建日期**：2026-12-02
**状态**：TODO
**语言**：zh

## 1. 任务概述

### 1.1 任务摘要

定义 `Appointment` 领域类型、扩展全局 `State`，并新增种子数据文件 `src/data/appointment-list.json`。这是所有预约查询、页面与状态流转任务的数据基础。

### 1.2 任务目标

- 建立包含医生/患者快照、日期、时段、事由、状态与时间戳的预约类型。
- 让 `store.state.appointments` 在应用启动时拥有可演示的种子数据。
- 种子数据覆盖四种预约状态，便于后续页面直接验证展示效果。

### 1.3 相关功能需求

- 功能需求：REQ-001
- 相关用户故事：故事 1、故事 2、故事 3

## 2. 详细需求

### 2.1 功能需求

- 在 `src/store/index.ts` 新增并导出 `Appointment` 接口，字段：`id`、`patientId`、`patientName`、`doctorId`、`doctorName`、`date`、`timeSlot`、`reason`、`status`、`createTime`、`cancelTime`。
- `status` 类型为 `'pending' | 'confirmed' | 'completed' | 'cancelled'`。
- 在 `State` 中新增 `appointments: Appointment[]`，并从 `../data/appointment-list.json` 导入。
- 新建 `src/data/appointment-list.json`，至少 4 条记录，覆盖 `pending`、`confirmed`、`completed`、`cancelled` 四种状态。
- 种子数据中的医生/患者 ID 必须能对应现有 `doctor-user-list.json` / `patient-user-list.json` 中的记录。

### 2.2 技术要求

- 仅修改 `src/store/index.ts` 与新增 `src/data/appointment-list.json`。
- `date` 使用 `YYYY-MM-DD`，`createTime` / `cancelTime` 使用 ISO 字符串；`cancelTime` 非取消状态为 `null`。
- 遵循 TypeScript 严格模式，不使用 `any`。

### 2.3 约束与限制

- 本任务只定义数据与类型，不实现任何 store 方法。
- 无后端、无数据库、无持久化；刷新页面回到种子状态。
- 种子日期以项目演示日期 2026-12-02 为基准，使用 2026-12-03 至 2026-12-05 的未来日期。

## 3. 实现方案

### 3.1 推荐方法

按「类型 → 种子 JSON → State 接入 → 确定性校验」顺序实施，避免后续页面引用到未定义类型。

### 3.2 实现步骤

1. 在 `src/store/index.ts` 中定义并导出 `Appointment` 接口。
2. 新建 `src/data/appointment-list.json`，写入覆盖四种状态的种子记录。
3. 在 `State` 中引入 `appointments`，并在 `reactive<State>` 初始化中载入种子数据。
4. 执行确定性校验：
   - `node -e "JSON.parse(require('fs').readFileSync('src/data/appointment-list.json','utf8')); console.log('ok')"` 退出码为 0。
   - `grep -q "interface Appointment" src/store/index.ts` 退出码为 0。
   - `npm run build` 退出码为 0。

### 3.3 技术考虑

- 与现有 `Question` 一样保存 `doctorName` / `patientName` 快照，避免页面重复 join。
- `cancelTime` 采用 `string | null`，不要与 `undefined` 混用。

### 3.4 项目上下文参考

- `.asdm/contexts/data-models.md`：现有实体与状态容器定义
- `.asdm/contexts/standard-coding-style.md`：TypeScript 命名与格式规范

## 4. 验收标准

### 4.1 主要标准

- **标准 1**：`Appointment` 接口存在且字段完整。
  - 验证方式：`grep -q "interface Appointment" src/store/index.ts`
  - **验证工具**：grep（退出码 0）
- **标准 2**：种子 JSON 语法合法且四条状态均存在。
  - 验证方式：`node -e "const a=require('./src/data/appointment-list.json'); const s=new Set(a.map(x=>x.status)); ['pending','confirmed','completed','cancelled'].forEach(x=>{if(!s.has(x))process.exit(1)})"`
  - **验证工具**：Node.js（退出码 0）
- **标准 3**：类型检查与构建通过。
  - 验证方式：`npm run build`
  - **验证工具**：vue-tsc + Vite（退出码 0）

### 4.2 边界情况

- 种子数组为空时，页面后续应能显示空状态，不应抛错。
- 非取消预约的 `cancelTime` 为 `null`。

### 4.3 负面测试

- JSON 格式错误时，Node.js 校验必须退出码非 0。
- 缺少必需字段的记录不应被加入种子数据；Node.js 字段检查应退出码非 0。

## 5. 依赖

### 5.1 任务依赖

- **依赖于**：无
- **阻塞**：TASK-002、TASK-003、TASK-005、TASK-006、TASK-007

### 5.2 外部依赖

- 库：Vue 3 `reactive`、现有 JSON 导入机制
- 服务：无

### 5.3 前置条件

- 功能 PRD 已确认，现有 `src/store/index.ts` 可正常构建。

## 6. 预估工作量

- **预估工时**：1 小时
- **复杂度**：低
- **风险**：低

### 6.1 工作量影响因素

- 字段数量较多但结构直接；种子数据需人工保证 ID 与现有数据一致。

## 7. 测试策略

### 7.1 自动化验证（必需）

- **构建验证**：`npm run build`
- **测试执行**：当前项目未配置测试框架与测试脚本，N/A；不得虚构测试结果。
- **代码质量**：当前项目无 lint/format 脚本，N/A。
- **类型检查**：由 `npm run build` 中的 `vue-tsc -b` 承担。
- **退出标准**：所有可执行验证命令退出码为 0。

### 7.2 单元测试

- 当前项目未配置 Vitest 等测试框架，无单元测试命令与覆盖率目标。

### 7.3 集成测试

- 当前项目无自动化测试环境，N/A；通过后续任务中的手动走查补充。

### 7.4 手动测试

- 打开 `src/data/appointment-list.json`，确认四种状态记录存在且字段完整。

## 8. 实现说明

- 种子记录建议：`apt001`（pending）、`apt002`（confirmed）、`apt003`（completed）、`apt004`（cancelled）。
- 不要在种子数据中放置密码或其他敏感信息。

## 9. 风险与缓解

### 风险 1

- **描述**：种子日期随时间推移变成过去日期，影响日期选择验证。
- **影响**：低
- **缓解**：在后续演示或执行阶段按当前日期微调种子日期。

## 10. 交付物

- `src/store/index.ts` 中的 `Appointment` 接口与 `State.appointments`
- `src/data/appointment-list.json`
- 验证日志：`npm run build` 退出码 0、JSON 校验退出码 0
