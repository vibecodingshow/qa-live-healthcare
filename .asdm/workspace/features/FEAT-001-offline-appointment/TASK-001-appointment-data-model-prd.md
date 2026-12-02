# 任务 PRD：预约数据模型与种子数据

**功能 ID**：FEAT-001-offline-appointment
**功能名称**：offline-appointment
**任务 ID**：TASK-001
**创建日期**：2026-12-02
**状态**：TODO
**语言**：zh

## 1. 任务概述

### 1.1 任务摘要

新增 `Appointment` 领域类型与 `AppointmentStatus` 状态联合类型，扩展 `src/store/index.ts` 中的 `State`，并新增种子数据文件 `src/data/appointment-list.json`。该任务是所有预约查询、提交、状态流转与页面展示的数据基础。

### 1.2 任务目标

- 建立包含患者/医生 ID 与姓名快照、就诊日期、时段、事由、状态、创建时间与取消时间的预约结构。
- 让 `store.state.appointments` 在应用启动时载入种子数据，覆盖 `pending`、`confirmed`、`completed`、`cancelled` 四种状态。
- 保持与现有 `Question` 一致的「快照字段 + ID 关联」风格，不引入数据库或持久化机制。

### 1.3 关联功能需求

- 功能需求：REQ-001（新增 `Appointment` 领域类型与种子数据，扩展 `State`）。
- 相关用户故事：故事 1（预约提交后生成 `pending` 记录）、故事 2（我的预约展示状态）、故事 3（医生查看预约列表）。
- 实现说明：功能 PRD 第 8.1 节字段建议与第 8.2 节状态取值。

## 2. 详细需求

### 2.1 功能需求

- 在 `src/store/index.ts` 导出 `AppointmentStatus` 类型别名，取值为 `'pending' | 'confirmed' | 'completed' | 'cancelled'`。
- 在 `src/store/index.ts` 导出 `Appointment` 接口，字段如下：
  - `id: string`：预约 ID，运行时由 `apt${Date.now()}` 生成（本任务只定义类型与种子）。
  - `patientId: string`、`patientName: string`：患者 ID 与姓名快照。
  - `doctorId: string`、`doctorName: string`：医生 ID 与姓名快照。
  - `date: string`：就诊日期，格式 `YYYY-MM-DD`。
  - `timeSlot: string`：就诊时段，如 `09:00`（时段常量在 TASK-002 集中定义）。
  - `reason: string`：就诊事由。
  - `status: AppointmentStatus`：预约状态。
  - `createTime: string`：ISO 时间字符串。
  - `cancelTime: string | null`：取消时间，未取消为 `null`。
- 在 `State` 中新增 `appointments: Appointment[]`，通过 `reactive<State>()` 初始化为 `appointmentData as Appointment[]`。
- 新增 `src/data/appointment-list.json`，至少 4 条种子数据，每种状态各 1 条；字段值与类型定义严格一致。
- 不存储科室字段：科室由页面通过 `doctorId` 从 `Doctor` 记录读取，避免快照冗余。

### 2.2 技术需求

- 沿用现有 JSON 导入方式：`import appointmentData from '../data/appointment-list.json'`，类型断言方式与其他种子数据一致。
- 使用 `interface` 定义实体、`type` 定义状态联合类型，符合 `tsconfig.app.json` 的 `strict`、`noUnusedLocals`、`noUnusedParameters` 要求。
- 种子数据中的日期建议围绕 2026-12-02 设计：至少 1 条未来可预约日期、1 条过期日期，便于验证「不可取消过期预约」与空时段计算。
- 修改 `.asdm/contexts/data-models.md` 的实体定义与关系说明由 TASK-009 统一处理，本任务不负责上下文文档。

### 2.3 约束与限制

- 纯前端内存态：不接入后端、数据库、`localStorage` 或 `sessionStorage`，刷新后恢复种子数据。
- 不新增第三方依赖；不改动 `Question`、`Doctor`、`Patient` 的既有字段与流程。
- 时段合法性与状态机校验不在本任务实现，由 TASK-002、TASK-003 负责。
- 不创建自动化测试框架；本任务以 `npm run build` 为确定性验证手段。

## 3. 实现方案

### 3.1 推荐方法

- 先在 `src/store/index.ts` 顶部导入新的 JSON，并与现有 `doctorData`、`patientData`、`questionData` 保持相同导入顺序风格。
- 紧邻 `Question` 接口之后增加 `AppointmentStatus` 与 `Appointment`，再在 `State` 接口与 `reactive` 初始化对象中补充 `appointments`。
- 新建 `src/data/appointment-list.json`，参考 `question-list.json` 的字段顺序与 ISO 时间字符串写法。

### 3.2 实施步骤

1. 编写 `src/data/appointment-list.json`，放入覆盖四种状态的种子预约。
2. 在 `src/store/index.ts` 导入种子数据并声明类型。
3. 扩展 `State` 与 `reactive` 初始值。
4. 运行 `npm run build` 确认类型检查与打包通过。

**验证步骤**：执行 `npm run build`（`vue-tsc -b && vite build`），必须以退出码 0 结束；若出现类型错误或 JSON 解析错误，修复后重跑。

### 3.3 技术考量

- `Appointment` 只保存 ID 与姓名快照，与 `Question` 的设计保持一致；页面展示科室时通过 `store.doctors.find()` 获取，不在此处冗余字段。
- `cancelTime` 使用 `string | null` 而不是 `undefined`，与 `Question.answer` 的可空风格一致。
- 种子数据中的 `doctorId` / `patientId` 应使用真实存在的种子 ID（如 `doc001`、`patient001`），避免后续页面过滤出现空结果。

### 3.4 项目上下文引用

- `.asdm/contexts/index.md`：技术栈与工作区结构。
- `.asdm/contexts/data-models.md`：现有实体、`State` 结构与快照字段约定。
- `.asdm/contexts/standard-coding-style.md`：TypeScript 类型与命名规范。
- `src/store/index.ts`、`src/data/question-list.json`：直接参考的现有实现。

## 4. 验收标准

### 4.1 主要标准

- **标准 1**：`AppointmentStatus` 与 `Appointment` 已导出，字段与功能 PRD 第 8.1 节一致。
  - 验证方法：检查 `src/store/index.ts` 中类型声明，并由构建过程做类型检查。
  - **验证工具**：`npm run build`，退出码 0。
- **标准 2**：`State.appointments` 存在且由 `appointment-list.json` 初始化。
  - 验证方法：检查 `reactive<State>()` 初始化包含 `appointments: appointmentData as Appointment[]`。
  - **验证工具**：`npm run build`，退出码 0。
- **标准 3**：种子数据为合法 JSON，包含四种状态且 ID 引用现有医生/患者。
  - 验证方法：`node -e "JSON.parse(require('fs').readFileSync('src/data/appointment-list.json','utf8'))"` 无异常，并检查内容。
  - **验证工具**：`node -e ...` 退出码 0 + `npm run build` 退出码 0。
- **标准 4**：现有问诊与医生登录流程未被破坏。
  - 验证方法：构建通过，并在 `npm run dev` 中打开首页、问诊页、医生诊室确认无报错。
  - **验证工具**：`npm run build` 退出码 0 + `npm run dev` 手动走查。

### 4.2 边界情况

- 种子数据中存在已过期日期的预约：页面后续应能识别其不可取消，本任务只需保证数据存在。
- 种子数据中存在 `cancelled` 状态的预约：`cancelTime` 必须为非空 ISO 字符串。
- 同一医生同一日期同一时段已有非取消预约时，种子数据可刻意留出空闲时段供后续手动验证。

### 4.3 反向测试

- 若把 `status` 写成 `'schedule'` 等非法值，`npm run build` 必须报类型错误。
- 若 JSON 缺少 `cancelTime` 字段或格式错误，`npm run build` 与 `node -e` 解析必须失败。
- 若 `appointments` 未加入 `State`，依赖它的后续任务页面将无法通过类型检查。

## 5. 依赖关系

### 5.1 任务依赖

- **依赖于**：无。
- **阻塞**：TASK-002（查询方法依赖 `appointments` 数组）、TASK-005、TASK-006、TASK-007（页面依赖类型与数据）。

### 5.2 外部依赖

- 库：Vue 3.5 `reactive`、TypeScript 5.5、Vite 5.4（均为现有依赖）。
- 数据：`src/data/appointment-list.json`（本任务新增）。

### 5.3 前置条件

- 已阅读 `feature-prd.md` 第 8 章实现说明与 `.asdm/contexts/data-models.md`。
- 工作区依赖已安装（`npm install`）。

## 6. 预估工时

### 6.1 工时预估

- **预估工时**：1 小时
- **复杂度**：Low
- **风险**：Low

### 6.2 影响因素

- 字段数量适中，但需要仔细核对与功能 PRD 的建议字段一致。
- 种子数据需要兼顾四种状态与后续手动验证场景，设计时间略高于单纯加接口。

## 7. 测试策略

### 7.1 自动化验证（必需）

- **构建验证**：`npm run build`（内部执行 `vue-tsc -b && vite build`）。
- **类型检查**：由 `vue-tsc -b` 覆盖，无单独 `tsc --noEmit` 脚本。
- **代码质量**：项目未配置 ESLint/Prettier，无可执行的 lint 命令，不得声称已运行 lint。
- **通过条件**：`npm run build` 退出码为 0。

### 7.2 单元测试

- 单元测试要求：当前项目未安装测试框架、无 `test` 脚本。
- 测试覆盖率目标：不适用。
- **验证命令**：无。
- **成功标准**：不得声称已运行自动化测试。

### 7.3 集成测试

- 集成测试要求：无自动化测试框架。
- 测试场景：后续页面通过 store 读取 `appointments` 的链路，由 TASK-005~007 手动走查。
- **验证命令**：无。
- **成功标准**：不适用。

### 7.4 手动测试

- 手动测试步骤：`npm run dev` 启动后确认首页与现有页面正常渲染，浏览器控制台无报错。
- 用户验收标准：种子数据存在且不影响既有问诊流程。
- **说明**：手动测试仅作补充，不能替代 `npm run build`。

## 8. 实施说明

- 建议 `Appointment` 与 `AppointmentStatus` 放在 `Question` 接口之后，便于后续 store 方法就近引用。
- 种子数据 ID 建议使用 `apt001` 等可读值，与现有 `q001` / `doc001` 风格一致。
- 本任务完成后，`state.appointments` 立即可被 `computed` 读取；不应在页面中直接修改该数组。

## 9. 风险与缓解

### 风险 1

- **描述**：种子日期写死后，随时间推移会全部过期，影响后续手动验证。
- **影响**：Low
- **缓解措施**：使用 2026-12-02 附近的日期，并在 TASK-005/006 中允许手动选择未来日期；明确为原型种子数据。

### 风险 2

- **描述**：字段与功能 PRD 建议不一致，导致后续任务需要返工。
- **影响**：Medium
- **缓解措施**：严格按第 2.1 节字段清单实现，评审时逐项对照功能 PRD 第 8.1 节。

## 10. 交付物

- 交付物 1：`src/data/appointment-list.json`（含四种状态的种子预约）。
- 交付物 2：`src/store/index.ts` 中新增的 `AppointmentStatus`、`Appointment` 与 `State.appointments`。
- 交付物 3：验证结果——`npm run build` 退出码 0 的构建记录。
