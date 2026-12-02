# 数据模型

## 概览

本文档描述 `qa-live-healthcare` 工作区的数据结构、实体关系与数据流，供 AI 模型理解并在修改数据相关代码时参考。

本项目是**纯前端原型**：没有数据库、没有后端 API、没有持久化层。数据以 `src/data/*.json` 作为种子数据，在应用启动时载入 Vue `reactive` 的全局 store；所有新增与修改仅发生在浏览器内存中，刷新页面即恢复种子状态。

- 数据源：[`src/data/`](../../src/data/)
- 类型定义与数据操作：[`src/store/index.ts`](../../src/store/index.ts)
- 关联上下文：[`index.md`](./index.md)

## 数据存储形态

```mermaid
flowchart LR
    J["src/data/*.json<br/>种子数据"] -->|"import 静态载入"| S["reactive state<br/>(src/store/index.ts)"]
    V["页面组件 views/*"] -->|"调用 store 方法"| S
    S -->|"计算属性读取"| V
    S -.->|"无持久化 / 无后端"| X["刷新即重置"]
```

要点：

- 状态对象由 `reactive<State>()` 创建，未使用 Pinia 或 Vuex。
- JSON 文件在模块加载时被 import，类型上直接 `as Doctor[]` / `as Patient[]` / `as Question[]` 断言，**运行时无校验**。
- `currentDoctor` 与 `currentPatient` 是会话态引用，指向 `doctors` / `patients` 数组中的同一对象。

## 实体关系图

```mermaid
erDiagram
    DOCTOR ||--o{ QUESTION : "接收"
    PATIENT ||--o{ QUESTION : "提交"
    DOCTOR ||--o{ APPOINTMENT : "接诊"
    PATIENT ||--o{ APPOINTMENT : "预约"

    DOCTOR {
        string id PK
        string username
        string password
        string name
        string title
        string department
        string avatar
        string experience
        string specialties
        boolean isActive
    }

    PATIENT {
        string id PK
        string name
        string birthday
        string phone
        string gender
    }

    QUESTION {
        string id PK
        string patientId FK
        string patientName
        string doctorId FK
        string doctorName
        string question
        string submitTime
        string status
        string answer
        string answerTime
    }

    APPOINTMENT {
        string id PK
        string patientId FK
        string patientName
        string doctorId FK
        string doctorName
        string date
        string timeSlot
        string reason
        string status
        string createTime
        string cancelTime
    }
```

说明：

- 关系仅通过字符串 ID 约定表达，**没有数据库外键约束、级联操作或引用完整性检查**。
- `Question` 中的 `patientName`、`doctorName` 是冗余快照字段，与 `Patient.name`、`Doctor.name` 不自动同步；新增问题时由页面从当前上下文写入。
- `answer` / `answerTime` 允许为 `null`，表示尚未回复。
- `Appointment` 同样只保存 ID 与姓名快照；科室由页面通过 `doctorId` 从 `Doctor` 记录读取。
- `cancelTime` 允许为 `null`，表示未取消；取消后写入 ISO 字符串。

## 实体定义

以下接口定义来自 [`src/store/index.ts`](../../src/store/index.ts)。

### Doctor（医生）

**用途**：表示平台医生账号与展示信息，同时承担登录凭证和接诊主体。

```typescript
export interface Doctor {
  id: string;
  username: string;
  password: string;
  name: string;
  title: string;
  department: string;
  avatar: string;
  experience: string;
  specialties: string[];
  isActive: boolean;
}
```

- `username` 用于路由 `/doctor/room/{username}` 和登录；初始数据中唯一，但类型与 store 未强制唯一。
- `password` 为明文字符串，登录时与输入直接比对。
- `isActive` 控制是否可被患者选择、是否在首页「开放诊室」中出现。
- 种子数据：[`src/data/doctor-user-list.json`](../../src/data/doctor-user-list.json)（5 条，4 条 `isActive: true`）。

### Patient（患者）

**用途**：表示患者身份，通过「姓名 + 生日」识别；同名同生日视为同一人。

```typescript
export interface Patient {
  id: string;
  name: string;
  birthday: string;
  phone: string;
  gender: string;
}
```

- `birthday` 格式 `YYYY-MM-DD`（由 `dayjs` 格式化后传入）。
- `verifyPatient()` 查不到匹配记录时自动创建：`id = patient${Date.now()}`，`phone` 与 `gender` 为空字符串。
- 种子数据：[`src/data/patient-user.json`](../../src/data/patient-user.json)（5 条）。

### Question（咨询问题）

**用途**：表示患者向医生提交的问题及其回复生命周期。

```typescript
export interface Question {
  id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  question: string;
  submitTime: string;
  status: 'pending' | 'answered';
  answer: string | null;
  answerTime: string | null;
}
```

- `status` 仅两个取值：`pending`（待解答）、`answered`（已解答）。
- `submitTime` / `answerTime` 为 ISO 字符串（存储用 `new Date().toISOString()`，种子数据为无时区的 ISO 文本；页面用 `dayjs` 格式化展示）。
- 新增问题由 `addQuestion()` 生成 `id = q${Date.now()}` 并填充默认状态。
- 种子数据：[`src/data/question-list.json`](../../src/data/question-list.json)（7 条：3 条已解答、4 条待解答）。

### Appointment（预约）

**用途**：表示患者为线下门诊预约医生、日期与时段的记录，覆盖提交、确认、完成、取消生命周期。

```typescript
export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  date: string;
  timeSlot: string;
  reason: string;
  status: AppointmentStatus;
  createTime: string;
  cancelTime: string | null;
}
```

- `date` 格式 `YYYY-MM-DD`；`timeSlot` 取 `APPOINTMENT_TIME_SLOTS` 中的固定值。
- `status` 为四态状态机：`pending` → `confirmed` → `completed`，或 `pending` / `confirmed` → `cancelled`。
- 时段占用以「非 `cancelled` 预约」为准；`completed` 仍占用历史时段。
- 新增预约由 `addAppointment()` 校验后生成 `id = apt${Date.now()}`、`status = 'pending'`、ISO `createTime` 与 `cancelTime = null`。
- 常量：`APPOINTMENT_TIME_SLOTS`（`['09:00', '09:30', '10:00', '10:30', '14:00', '14:30', '15:00', '15:30'] as const`）、`MAX_APPOINTMENT_DAYS = 14`。
- 种子数据：[`src/data/appointment-list.json`](../../src/data/appointment-list.json)（5 条，覆盖四种状态）。

### State（全局状态容器）

```typescript
interface State {
  doctors: Doctor[];
  patients: Patient[];
  questions: Question[];
  appointments: Appointment[];
  currentDoctor: Doctor | null;
  currentPatient: Patient | null;
}

const state = reactive<State>({
  doctors: doctorData as Doctor[],
  patients: patientData as Patient[],
  questions: questionData as Question[],
  appointments: appointmentData as Appointment[],
  currentDoctor: null,
  currentPatient: null,
});
```

## 数据关系

### 一对多

1. `Doctor` → `Question`：一名医生可接收多个问题，通过 `Question.doctorId` 关联（`getQuestionsByDoctor`）。
2. `Patient` → `Question`：一名患者可提交多个问题，通过 `Question.patientId` 关联（`getQuestionsByPatient`）。
3. `Doctor` → `Appointment`：一名医生可对应多个预约，通过 `Appointment.doctorId` 关联（`getAppointmentsByDoctor`）。
4. `Patient` → `Appointment`：一名患者可拥有多个预约，通过 `Appointment.patientId` 关联（`getAppointmentsByPatient`）。

### 会话引用

- `currentDoctor` → `Doctor`：登录后指向具体医生对象；`DoctorRoom.vue` 挂载时校验 `currentDoctor.username === 路由 username`。
- `currentPatient` → `Patient`：身份验证后指向当前患者对象；`Consultation.vue` 用它过滤「我的问题」。

### 不存在的复杂关系

- 无多对多关系、无自引用关系、无继承/多态模型。
- 无实体间导航属性：`Question` 不保存 `Doctor` / `Patient` 对象引用，只保存 ID 与名称快照。

## 数据流图

### 患者提问流程

```mermaid
sequenceDiagram
    participant P as 患者
    participant V as Consultation.vue
    participant S as store（内存）

    P->>V: 输入姓名 + 生日
    V->>S: verifyPatient(name, birthday)
    alt 记录已存在
        S-->>V: 返回已有 Patient
    else 记录不存在
        S->>S: push 新 Patient（patient+时间戳）
        S-->>V: 返回新 Patient
    end
    P->>V: 选择医生并填写问题
    V->>S: addQuestion({patientId, doctorId, question, ...})
    S->>S: push Question（pending，q+时间戳）
    S-->>V: 返回新 Question
    V-->>P: “我的问题”列表显示待解答状态
```

### 医生回复流程

```mermaid
sequenceDiagram
    participant D as 医生
    participant L as DoctorLogin.vue
    participant R as DoctorRoom.vue
    participant S as store（内存）

    D->>L: 输入用户名 / 密码
    L->>S: loginDoctor(username, password)
    S-->>L: currentDoctor（明文比对成功）
    L->>R: 跳转 /doctor/room/{username}
    R->>S: getQuestionsByDoctor(currentDoctor.id)
    S-->>R: 待响应 / 已解答问题列表
    D->>R: 文字回复 或 标记已解答
    R->>S: answerQuestion(id, text) / markQuestionAsAnswered(id)
    S->>S: status=answered，写入 answer 与 answerTime
    R-->>D: 列表更新（问题移入“已解答”）
```

### Question 状态流转

```mermaid
stateDiagram-v2
    [*] --> pending : addQuestion()
    pending --> answered : answerQuestion()
    pending --> answered : markQuestionAsAnswered()
    answered --> [*]
```

说明：状态只能从 `pending` 单向流转到 `answered`；`markQuestionAsAnswered()` 没有前置状态检查，对已解答问题再次调用会覆盖 `answer` 为「已口述解答」。

### 预约提交与取消流程

```mermaid
sequenceDiagram
    participant P as 患者页面
    participant D as 医生页面
    participant S as store（内存）

    P->>S: verifyPatient(name, birthday)
    P->>S: getAvailableTimeSlots(doctorId, date)
    S-->>P: 排除 cancelled 的空闲时段
    P->>S: isSlotAvailable(doctorId, date, slot)
    P->>S: addAppointment(payload)
    S->>S: 校验医生/日期/时段/事由后 push(pending)
    D->>S: getAppointmentsByDoctor(doctorId)
    D->>S: confirmAppointment / completeAppointment / cancelAppointment
    S->>S: 按状态机更新 status 与 cancelTime
    S-->>P: computed 重新计算，患者看到同步状态
```

### Appointment 状态流转

```mermaid
stateDiagram-v2
    [*] --> pending : addAppointment()
    pending --> confirmed : confirmAppointment()
    confirmed --> completed : completeAppointment()
    pending --> cancelled : cancelAppointment()
    confirmed --> cancelled : cancelAppointment()
    completed --> [*]
    cancelled --> [*]
```

说明：`completed` 与 `cancelled` 为终态；`cancelled` 记录不再占用时段，`completed` 仍占用历史时段。取消仅允许未过期日期，页面通过 `isBookableDate()` 与 store 双重校验。

## 数据校验规则

校验分散在页面表单与 store 方法中，无统一 schema。

| 场景 | 位置 | 规则 |
|---|---|---|
| 患者姓名 | [`Consultation.vue`](../../src/views/Consultation.vue) | `authRules.name` 必填 |
| 患者生日 | [`Consultation.vue`](../../src/views/Consultation.vue) | `authRules.birthday` 必填；`Dayjs.format('YYYY-MM-DD')` |
| 选择医生 | [`Consultation.vue`](../../src/views/Consultation.vue) | `questionForm.doctorId` 非空，否则提示「请选择医生」 |
| 问题内容 | [`Consultation.vue`](../../src/views/Consultation.vue) | `questionForm.question.trim()` 非空 |
| 医生用户名/密码 | [`DoctorLogin.vue`](../../src/views/DoctorLogin.vue) | `rules.username` / `rules.password` 必填；store 明文精确匹配 |
| 回复内容 | [`DoctorRoom.vue`](../../src/views/DoctorRoom.vue) | `answerText.trim()` 非空 |
| 预约医生 | [`AppointmentBooking.vue`](../../src/views/AppointmentBooking.vue) | 仅 `isActive: true` 医生可选；路由参数预选离线医生时提示并清空 |
| 预约日期 | [`AppointmentBooking.vue`](../../src/views/AppointmentBooking.vue) | `disabledDate` 调用 `store.isBookableDate()`，限今天起 14 天 |
| 预约时段 | `store` + 提交页 | `timeSlot` 属于固定常量且 `isSlotAvailable()` 为 `true`，提交前二次校验 |
| 就诊事由 | [`AppointmentBooking.vue`](../../src/views/AppointmentBooking.vue) | `reason.trim()` 非空 |
| 取消预约 | [`MyAppointments.vue`](../../src/views/MyAppointments.vue)、[`DoctorRoom.vue`](../../src/views/DoctorRoom.vue) | 仅 `pending` / `confirmed` 且未过期可取消；确认弹窗 + 500ms 模拟异步 |

未实施的校验：无字段长度/格式限制、无 ID 唯一性检查、无 `doctorId` / `patientId` 存在性检查、无生日合法性校验（除日期选择器外）、无后端校验。

## 数据演进（迁移策略）

本项目没有数据库与 schema 版本管理，因此没有 SQL 迁移脚本。字段变更需同步修改以下位置：

1. [`src/store/index.ts`](../../src/store/index.ts) 中的 TypeScript 接口与 `State` 初始值。
2. [`src/data/*.json`](../../src/data/) 中的种子数据，补齐新字段或提供默认值。
3. 使用相关字段的页面组件（如 [`Home.vue`](../../src/views/Home.vue)、[`Consultation.vue`](../../src/views/Consultation.vue)、[`DoctorRoom.vue`](../../src/views/DoctorRoom.vue)）。

注意：运行时通过 store 新增的数据不会写回 JSON 文件；重新构建或刷新页面后，结构以种子数据为准。若引入持久化（localStorage/后端），需要额外设计版本兼容与旧数据迁移逻辑。

## 示例数据

以下为仓库中的真实种子数据片段。

### Doctor 示例

```json
{
  "id": "doc001",
  "username": "dr-zhang-wei",
  "password": "123456",
  "name": "张伟医生",
  "title": "主任医师",
  "department": "心内科",
  "avatar": "https://images.pexels.com/photos/5215024/pexels-photo-5215024.jpeg?auto=compress&cs=tinysrgb&w=400",
  "experience": "15年临床经验",
  "specialties": ["高血压", "冠心病", "心律失常"],
  "isActive": true
}
```

### Patient 示例

```json
{
  "id": "patient001",
  "name": "赵明",
  "birthday": "1985-03-15",
  "phone": "138****1234",
  "gender": "男"
}
```

### Question 示例（已解答）

```json
{
  "id": "q001",
  "patientId": "patient001",
  "patientName": "赵明",
  "doctorId": "doc001",
  "doctorName": "张伟医生",
  "question": "最近总是感觉胸闷气短,特别是爬楼梯的时候,这是什么原因?",
  "submitTime": "2025-11-02T09:30:00",
  "status": "answered",
  "answer": "根据您的描述,可能是心脏功能问题。建议您做个心电图和心脏彩超检查,同时注意休息,避免剧烈运动。",
  "answerTime": "2025-11-02T09:45:00"
}
```

### Question 示例（待解答）

```json
{
  "id": "q002",
  "patientId": "patient002",
  "patientName": "孙丽",
  "doctorId": "doc002",
  "doctorName": "李娜医生",
  "question": "孩子5岁,最近总是咳嗽,晚上更严重,需要吃什么药?",
  "submitTime": "2025-11-02T10:15:00",
  "status": "pending",
  "answer": null,
  "answerTime": null
}
```

### Appointment 示例（待确认）

```json
{
  "id": "apt001",
  "patientId": "patient001",
  "patientName": "赵明",
  "doctorId": "doc001",
  "doctorName": "张伟医生",
  "date": "2026-12-05",
  "timeSlot": "09:00",
  "reason": "胸闷复查",
  "status": "pending",
  "createTime": "2026-12-02T08:30:00",
  "cancelTime": null
}
```

### Appointment 示例（已取消）

```json
{
  "id": "apt004",
  "patientId": "patient004",
  "patientName": "吴芳",
  "doctorId": "doc005",
  "doctorName": "陈杰医生",
  "date": "2026-12-06",
  "timeSlot": "10:00",
  "reason": "胃痛咨询",
  "status": "cancelled",
  "createTime": "2026-12-01T11:00:00",
  "cancelTime": "2026-12-01T12:00:00"
}
```

## 数据访问模式

### store 方法清单

所有方法为**同步**方法，直接操作 `reactive` 数组，不返回 Promise。

| 方法 | 输入 | 输出 | 说明 |
|---|---|---|---|
| `loginDoctor` | `username, password` | `Doctor \| null` | 明文精确匹配；成功时设置 `currentDoctor` |
| `logoutDoctor` | 无 | `void` | 清空 `currentDoctor` |
| `verifyPatient` | `name, birthday` | `Patient` | 查不到则创建新患者；设置 `currentPatient` |
| `logoutPatient` | 无 | `void` | 清空 `currentPatient` |
| `getQuestionsByDoctor` | `doctorId` | `Question[]` | `filter` 按医生 ID 查询 |
| `getQuestionsByPatient` | `patientId` | `Question[]` | `filter` 按患者 ID 查询 |
| `getAppointmentsByPatient` | `patientId` | `Appointment[]` | 按患者 ID 过滤预约 |
| `getAppointmentsByDoctor` | `doctorId` | `Appointment[]` | 按医生 ID 过滤预约 |
| `getAppointmentById` | `id` | `Appointment \| undefined` | 按 ID 查找预约 |
| `getAppointmentsBySlot` | `doctorId, date, timeSlot` | `Appointment[]` | 查询该时段非取消预约 |
| `isSlotAvailable` | `doctorId, date, timeSlot` | `boolean` | 时段是否未被非取消预约占用 |
| `getAvailableTimeSlots` | `doctorId, date` | `string[]` | 按固定顺序返回空闲时段 |
| `isBookableDate` | `date` | `boolean` | 判断日期是否在今天起 14 天内 |
| `addAppointment` | 预约字段（不含系统字段） | `Appointment \| null` | 校验医生/日期/时段/事由后新增 `pending` 记录 |
| `confirmAppointment` | `id` | `boolean` | `pending → confirmed` |
| `completeAppointment` | `id` | `boolean` | `confirmed → completed` |
| `cancelAppointment` | `id` | `boolean` | `pending/confirmed` 且未过期时取消并写入 `cancelTime` |
| `addQuestion` | 问题字段（不含系统字段） | `Question` | 生成 ID/时间，状态置 `pending` 后 push |
| `answerQuestion` | `questionId, answer` | `void` | 置 `answered`，写入回复与时间 |
| `markQuestionAsAnswered` | `questionId` | `void` | 置 `answered`，回复固定为「已口述解答」 |
| `getDoctorByUsername` | `username` | `Doctor \| undefined` | 用于诊室链接解析 |
| `getActiveDoctors` | 无 | `Doctor[]` | 过滤 `isActive: true` |
| `getStatistics` | 无 | 统计对象 | 医生数、问题数、待响应数、在线诊室数 |

完整实现见 [`src/store/index.ts`](../../src/store/index.ts)。

### 查询与性能特征

- 所有查询均为数组 `filter` / `find` 线性扫描，无索引、无缓存、无分页。
- 当前数据量很小（个位数到几十条），线性扫描足够；若数据规模增长，应引入索引 Map（`Map<doctorId, Question[]>` 等）或后端查询。
- 页面通过 Vue `computed` 包装 store 查询（如 `pendingQuestions`、`myQuestions`），依赖 `reactive` 自动追踪更新。
- 提交问题与回复在页面中通过 `setTimeout(..., 500)` 模拟异步；store 本身不处理异步与失败分支。

## 数据安全与约束

- **密码**：以明文存储于 [`doctor-user-list.json`](../../src/data/doctor-user-list.json)，登录时明文比对；仅适用于原型演示，不可用于生产。
- **加密/脱敏**：无加密、无哈希、无敏感字段脱敏；`patient.phone` 种子数据中的 `*` 仅为演示文本。
- **访问控制**：仅前端路由挂载检查（医生后台未登录跳转登录页），无服务端鉴权、无角色权限模型、无审计日志。
- **隐私**：患者姓名、生日等问题内容均留在浏览器内存中，不上传服务器；但同样没有持久化保障。
- **生命周期**：刷新页面即丢失所有运行时新增/修改的数据；种子数据随代码重新载入。

---

*本文档由 context-builder 工具集维护；当数据结构或 store 方法变更时，请使用 `/asdm-context-update` 保持同步。*
