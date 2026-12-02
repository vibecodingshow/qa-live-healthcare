# API 接口文档

## 概览

本文档描述 `qa-live-healthcare` 工作区可对外观察的接口。**重要前提：本项目是纯前端原型，没有后端服务、没有 HTTP API、没有数据库。**

源码中不存在 `fetch`、`axios`、`XMLHttpRequest` 调用（已核对 `src/` 全部文件），也没有 `/api` 前缀端点。因此本文档采用两层接口视角：

1. **程序接口**：[`src/store/index.ts`](../../src/store/index.ts) 暴露的同步方法，是实际承担「业务 API」角色的调用面。
2. **页面路由接口**：[`src/router/index.ts`](../../src/router/index.ts) 定义的 URL，用于页面导航（不是 HTTP 资源接口）。

所有调用在浏览器进程内完成：无网络请求、无请求头、无 HTTP 状态码、无 token、无限流。数据仅存在于 Vue `reactive` 内存中，刷新页面即恢复到 JSON 种子状态。

## API 元数据

| 项目 | 说明 |
|---|---|
| Base URL | 不适用（无服务端接口） |
| 本地访问 | Vite 开发服务器默认 `http://localhost:5173`（未显式配置端口） |
| 预览访问 | `npm run preview` 启动，默认 `http://localhost:4173` |
| 接口版本 | 无版本控制；`package.json` 中应用版本为 `0.0.0` |
| 传输方式 | 同一 JS 运行时内的同步方法调用，非 Promise |
| 认证方式 | `loginDoctor()` 前端明文比对；无 token / session / Cookie |
| 请求头 | 不适用 |
| 错误格式 | 无统一错误体；失败返回 `null` / `undefined` 或静默无操作，并通过 `message.error` 提示用户 |
| 数据来源 | [`src/data/*.json`](../../src/data/) 种子数据 + 运行时内存修改 |

### 接口总览

| 分组 | 方法 | 签名 | 返回值 | 副作用 |
|---|---|---|---|---|
| 医生 | `loginDoctor` | `(username, password)` | `Doctor \| null` | 设置 `currentDoctor` |
| 医生 | `logoutDoctor` | `()` | `void` | 清空 `currentDoctor` |
| 医生 | `getDoctorByUsername` | `(username)` | `Doctor \| undefined` | 无 |
| 医生 | `getActiveDoctors` | `()` | `Doctor[]` | 无 |
| 患者 | `verifyPatient` | `(name, birthday)` | `Patient` | 必要时创建患者；设置 `currentPatient` |
| 患者 | `logoutPatient` | `()` | `void` | 清空 `currentPatient` |
| 问题 | `getQuestionsByDoctor` | `(doctorId)` | `Question[]` | 无 |
| 问题 | `getQuestionsByPatient` | `(patientId)` | `Question[]` | 无 |
| 问题 | `addQuestion` | `(问题字段)` | `Question` | 向 `questions` 追加 `pending` 问题 |
| 问题 | `answerQuestion` | `(questionId, answer)` | `void` | 更新 `status` / `answer` / `answerTime` |
| 问题 | `markQuestionAsAnswered` | `(questionId)` | `void` | 标记为已解答，回复固定文本 |
| 预约 | `getAppointmentsByPatient` | `(patientId)` | `Appointment[]` | 无 |
| 预约 | `getAppointmentsByDoctor` | `(doctorId)` | `Appointment[]` | 无 |
| 预约 | `getAppointmentById` | `(id)` | `Appointment \| undefined` | 无 |
| 预约 | `getAppointmentsBySlot` | `(doctorId, date, timeSlot)` | `Appointment[]` | 无；排除 `cancelled` |
| 预约 | `isSlotAvailable` | `(doctorId, date, timeSlot)` | `boolean` | 无 |
| 预约 | `getAvailableTimeSlots` | `(doctorId, date)` | `string[]` | 无 |
| 预约 | `isBookableDate` | `(date)` | `boolean` | 无 |
| 预约 | `addAppointment` | `(预约字段)` | `Appointment \| null` | 校验通过后 push `pending` 记录 |
| 预约 | `confirmAppointment` | `(id)` | `boolean` | `pending → confirmed` |
| 预约 | `completeAppointment` | `(id)` | `boolean` | `confirmed → completed` |
| 预约 | `cancelAppointment` | `(id)` | `boolean` | 取消并写 `cancelTime`，释放时段 |
| 统计 | `getStatistics` | `()` | 统计对象 | 无 |

完整实现见 [`src/store/index.ts`](../../src/store/index.ts)，类型定义见 [`data-models.md`](./data-models.md)。

## 接口定义

### 医生域

**源码**：[`src/store/index.ts`](../../src/store/index.ts) · **调用方**：[`DoctorLogin.vue`](../../src/views/DoctorLogin.vue)、[`DoctorRoom.vue`](../../src/views/DoctorRoom.vue)、[`Home.vue`](../../src/views/Home.vue)、[`Consultation.vue`](../../src/views/Consultation.vue)

#### loginDoctor(username, password)

医生登录校验。成功时把匹配对象写入 `currentDoctor`；失败不做状态变更。

| 参数 | 类型 | 必填 | 说明 | 示例 |
|---|---|---|---|---|
| `username` | string | 是 | 医生用户名 | `"dr-zhang-wei"` |
| `password` | string | 是 | 明文密码 | `"123456"` |

**请求示例**

```json
{ "username": "dr-zhang-wei", "password": "123456" }
```

**成功响应示例**（`Doctor` 对象，按当前实现包含明文密码）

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

**失败响应**：`null`。页面表现为 `message.error('用户名或密码错误')`。

> 安全提示：该实现仅用于原型演示。生产环境应改为服务端哈希校验与 token 认证。

#### logoutDoctor()

清空 `currentDoctor`，无参数、无返回值。调用方：[`DoctorRoom.vue`](../../src/views/DoctorRoom.vue) 的退出按钮。

**响应示例**：`void`（页面随后 `router.push('/')`）。

#### getDoctorByUsername(username)

| 参数 | 类型 | 必填 | 示例 |
|---|---|---|---|
| `username` | string | 是 | `"dr-zhang-wei"` |

**成功响应**：`Doctor` 对象（同上）。**失败响应**：`undefined`（无此用户名）。

调用方：[`Consultation.vue`](../../src/views/Consultation.vue) 的 `onMounted`，用于解析 `/consultation/:doctorUsername` 并预选医生； doctors 页面中 `isActive: false` 的医生不会进入问诊页。

#### getActiveDoctors()

无参数。返回 `isActive: true` 的医生数组。

**响应示例**（节选）

```json
[
  { "id": "doc001", "name": "张伟医生", "department": "心内科", "isActive": true },
  { "id": "doc002", "name": "李娜医生", "department": "儿科", "isActive": true }
]
```

### 患者域

**源码**：[`src/store/index.ts`](../../src/store/index.ts) · **调用方**：[`Consultation.vue`](../../src/views/Consultation.vue)

#### verifyPatient(name, birthday)

以「姓名 + 生日」识别患者；查不到时自动创建并追加到 `patients`，然后设置 `currentPatient`。

| 参数 | 类型 | 必填 | 说明 | 示例 |
|---|---|---|---|---|
| `name` | string | 是 | 患者姓名 | `"赵明"` |
| `birthday` | string | 是 | `YYYY-MM-DD` | `"1985-03-15"` |

**请求示例（已存在患者）**

```json
{ "name": "赵明", "birthday": "1985-03-15" }
```

**响应示例**

```json
{
  "id": "patient001",
  "name": "赵明",
  "birthday": "1985-03-15",
  "phone": "138****1234",
  "gender": "男"
}
```

**请求示例（新患者）**

```json
{ "name": "测试患者", "birthday": "2000-01-01" }
```

**响应示例**

```json
{
  "id": "patient<Date.now()>",
  "name": "测试患者",
  "birthday": "2000-01-01",
  "phone": "",
  "gender": ""
}
```

**失败响应**：无。页面表单规则要求姓名与生日必填；store 本身不做格式校验。同名同生日始终复用同一患者，ID 不会重复创建。

#### logoutPatient()

清空 `currentPatient`，无参数、无返回值。页面表现为 `message.success('已切换用户')`。

### 问题域

**源码**：[`src/store/index.ts`](../../src/store/index.ts) · **调用方**：[`Consultation.vue`](../../src/views/Consultation.vue)、[`DoctorRoom.vue`](../../src/views/DoctorRoom.vue)

#### getQuestionsByDoctor(doctorId)

| 参数 | 类型 | 必填 | 示例 |
|---|---|---|---|
| `doctorId` | string | 是 | `"doc001"` |

**响应示例**（节选）

```json
[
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
]
```

无匹配时返回 `[]`。医生诊室用 `filter` 进一步拆成「待响应」与「已解答」列表。

#### getQuestionsByPatient(patientId)

| 参数 | 类型 | 必填 | 示例 |
|---|---|---|---|
| `patientId` | string | 是 | `"patient002"` |

**响应示例**（节选）

```json
[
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
]
```

无匹配时返回 `[]`。

#### addQuestion(payload)

新增咨询问题，状态固定为 `pending`。

| 参数 | 类型 | 必填 | 说明 | 示例 |
|---|---|---|---|---|
| `patientId` | string | 是 | 当前患者 ID | `"patient001"` |
| `patientName` | string | 是 | 患者姓名快照 | `"赵明"` |
| `doctorId` | string | 是 | 目标医生 ID | `"doc001"` |
| `doctorName` | string | 是 | 医生姓名快照 | `"张伟医生"` |
| `question` | string | 是 | 问题内容 | `"血压最近有点高..."` |

`id`、`submitTime`、`status`、`answer`、`answerTime` 由 store 自动生成，调用方不传（类型上使用 `Omit<Question, ...>`）。

**请求示例**

```json
{
  "patientId": "patient001",
  "patientName": "赵明",
  "doctorId": "doc001",
  "doctorName": "张伟医生",
  "question": "血压最近有点高,早上测量是145/95,需要吃降压药吗?"
}
```

**响应示例**

```json
{
  "id": "q<Date.now()>",
  "patientId": "patient001",
  "patientName": "赵明",
  "doctorId": "doc001",
  "doctorName": "张伟医生",
  "question": "血压最近有点高,早上测量是145/95,需要吃降压药吗?",
  "submitTime": "<new Date().toISOString()>",
  "status": "pending",
  "answer": null,
  "answerTime": null
}
```

**失败响应**：无。store 不校验 `doctorId` / `patientId` 是否存在；页面的 `submitQuestion()` 会先检查 `doctorId` 非空与问题文本非空，否则 `message.error`。

#### answerQuestion(questionId, answer)

| 参数 | 类型 | 必填 | 示例 |
|---|---|---|---|
| `questionId` | string | 是 | `"q002"` |
| `answer` | string | 是 | `"建议先观察并记录症状..."` |

**请求示例**

```json
{ "questionId": "q002", "answer": "建议先观察并记录症状,必要时线下就诊。" }
```

**响应示例**：`void`。对应问题被更新为：

```json
{
  "id": "q002",
  "status": "answered",
  "answer": "建议先观察并记录症状,必要时线下就诊。",
  "answerTime": "<new Date().toISOString()>"
}
```

**失败行为**：`questionId` 不存在时静默无操作；页面 `submitAnswer()` 会校验回复文本非空，否则提示错误。

#### markQuestionAsAnswered(questionId)

| 参数 | 类型 | 必填 | 示例 |
|---|---|---|---|
| `questionId` | string | 是 | `"q004"` |

**请求示例**

```json
{ "questionId": "q004" }
```

**响应示例**：`void`。对应问题被更新为：

```json
{
  "id": "q004",
  "status": "answered",
  "answer": "已口述解答",
  "answerTime": "<new Date().toISOString()>"
}
```

**注意**：该方法不检查当前状态，对已解答问题再次调用会覆盖原回复内容。

### 预约域

**源码**：[`src/store/index.ts`](../../src/store/index.ts) · **调用方**：[`AppointmentBooking.vue`](../../src/views/AppointmentBooking.vue)、[`MyAppointments.vue`](../../src/views/MyAppointments.vue)、[`DoctorRoom.vue`](../../src/views/DoctorRoom.vue)

#### 查询方法

| 方法 | 输入 | 成功返回 | 说明 |
|---|---|---|---|
| `getAppointmentsByPatient` | `patientId` | `Appointment[]` | 按患者 ID 过滤，无匹配返回 `[]` |
| `getAppointmentsByDoctor` | `doctorId` | `Appointment[]` | 按医生 ID 过滤，无匹配返回 `[]` |
| `getAppointmentById` | `id` | `Appointment \| undefined` | 按 ID 查找 |
| `getAppointmentsBySlot` | `doctorId, date, timeSlot` | `Appointment[]` | 仅返回非 `cancelled` 记录 |
| `isSlotAvailable` | `doctorId, date, timeSlot` | `boolean` | 时段未被非取消预约占用时为 `true` |
| `getAvailableTimeSlots` | `doctorId, date` | `string[]` | 按 `APPOINTMENT_TIME_SLOTS` 顺序返回空闲时段 |
| `isBookableDate` | `date`（`YYYY-MM-DD`） | `boolean` | 今天至今天 +14 天（闭区间）内为 `true`；非法日期为 `false` |

#### addAppointment(payload)

新增预约。入参为 `Omit<Appointment, 'id' | 'createTime' | 'status' | 'cancelTime'>`。校验顺序：医生存在且 active → 日期可预约 → 时段属于常量 → 时段空闲 → 事由 `trim()` 非空。成功返回 `pending` 预约（`id = apt${Date.now()}`、ISO `createTime`、`cancelTime = null`）；任一校验失败返回 `null` 且不修改数组。

```json
{
  "patientId": "patient001",
  "patientName": "赵明",
  "doctorId": "doc001",
  "doctorName": "张伟医生",
  "date": "2026-12-03",
  "timeSlot": "09:00",
  "reason": "胸闷复查"
}
```

#### 状态变更方法

| 方法 | 成功条件 | 返回 | 失败行为 |
|---|---|---|---|
| `confirmAppointment(id)` | 当前 `pending` | `true` | 其他状态或 ID 不存在返回 `false` |
| `completeAppointment(id)` | 当前 `confirmed` | `true` | 其他状态或 ID 不存在返回 `false` |
| `cancelAppointment(id)` | `pending` / `confirmed` 且日期未过期 | `true` | 其他状态、过期或 ID 不存在返回 `false`；不覆盖 `cancelTime` |

`cancelAppointment` 成功后写入 ISO `cancelTime`，该时段由 `isSlotAvailable()` 自动恢复可用。所有方法同步执行，无 Promise、无网络请求。`addAppointment` 的 `apt${Date.now()}` ID 在原型内不处理同一毫秒连续新增的冲突。

### 统计域

#### getStatistics()

无参数。基于当前内存数组计算。

**响应示例**（种子数据状态）

```json
{
  "totalDoctors": 5,
  "totalQuestions": 7,
  "activeSessions": 4,
  "totalSessions": 4
}
```

- `totalDoctors`：医生总数；`totalQuestions`：问题总数。
- `activeSessions`：`status === 'pending'` 的问题数（种子数据为 4）。
- `totalSessions`：`isActive === true` 的医生数（种子数据为 4）。

调用方：[`Home.vue`](../../src/views/Home.vue) 通过 `computed` 展示首页统计卡。

## 页面路由接口（非 HTTP）

| 路径 | 路由名 | 路径参数 | 页面 | 访问约束 |
|---|---|---|---|---|
| `/` | `Home` | 无 | 首页 | 公开 |
| `/consultation` | `Consultation` | 无 | 患者问诊 | 公开；进入后需身份验证 |
| `/consultation/:doctorUsername` | `ConsultationRoom` | `doctorUsername` | 指定医生问诊 | 医生须存在且 `isActive` |
| `/appointment` | `Appointment` | 无 | 患者预约提交 | 公开；进入后需身份验证 |
| `/appointment/:doctorUsername` | `AppointmentRoom` | `doctorUsername` | 指定医生预约 | 医生须存在且 `isActive`，否则页面提示 |
| `/appointments` | `MyAppointments` | 无 | 我的预约 | 公开；进入后需身份验证 |
| `/doctors` | `Doctors` | 无 | 医生列表 | 公开；离线医生不可进入诊室、不可预约 |
| `/doctor/login` | `DoctorLogin` | 无 | 医生登录 | 公开 |
| `/doctor/room/:username` | `DoctorRoom` | `username` | 医生诊室 | 未登录或账号不匹配跳转登录页 |
| `/about` | `About` | 无 | 关于页 | 公开 |

路由定义见 [`src/router/index.ts`](../../src/router/index.ts)。

## 调用链路

```mermaid
sequenceDiagram
    participant V as 页面组件 (views)
    participant S as store (程序接口)
    participant D as reactive state + JSON 种子

    V->>S: loginDoctor / verifyPatient / addQuestion ...
    S->>D: 读取或更新内存数组
    D-->>S: 返回实体或数组
    S-->>V: 返回值 / 设置 currentDoctor、currentPatient
    V-->>V: computed 重新计算并刷新视图
```

## API 测试

当前项目**没有自动化测试框架、没有测试脚本、没有可调用的 HTTP 端点**，因此无法使用 cURL 或 Postman 测试接口。接口验证通过开发服务器手动完成：

```bash
npm install
npm run dev        # 打开 http://localhost:5173
npm run build      # 类型检查 + 构建验证
```

手动验收清单（接口级）：

| 场景 | 操作 | 预期结果 |
|---|---|---|
| 医生登录 | `/doctor/login` 输入 `dr-zhang-wei` / `123456` | `loginDoctor` 返回 `Doctor`，跳转 `/doctor/room/dr-zhang-wei` |
| 登录失败 | 输入错误密码 | 返回 `null`，提示「用户名或密码错误」 |
| 患者已存在 | `/consultation` 输入 `赵明` / `1985-03-15` | 返回 `patient001`，提示欢迎回来 |
| 患者新建 | 输入任意新姓名与生日 | 返回 `patient<时间戳>`，提示已创建账户 |
| 提交问题 | 选择张伟医生并填写问题 | `addQuestion` 返回 `pending` 问题，「我的问题」新增一条 |
| 文字回复 | 医生诊室点击「文字回复」并提交 | `answerQuestion` 将状态改为 `answered`，患者端可见回复 |
| 标记解答 | 点击「标记已解答」 | `markQuestionAsAnswered` 写入「已口述解答」 |
| 统计核对 | 打开首页 | 初始显示 5 医生 / 7 问题 / 4 待响应 / 4 在线诊室 |
| 预约提交 | `/appointment` 验证身份后选 online 医生、日期与空闲时段提交 | `addAppointment` 返回 `pending`，跳转 `/appointments` 并可见新记录 |
| 时段冲突 | 对同一医生/日期/时段再次提交 | 页面提示「该时段已被预约，请选择其他时段」，无新记录 |
| 患者取消 | `/appointments` 取消一条 `pending` 预约 | 状态变为「已取消」，`cancelTime` 非空，时段恢复可选 |
| 医生流转 | 医生诊室对预约依次点击确认、完成 | `pending → confirmed → completed`，患者端同步可见 |
| 离线医生 | 通过 `/appointment/dr-liu-min` 进入 | 不预选医生并提示「该医生暂不可预约」 |

> 若后续引入真实后端，应为上述程序接口建立对应的 HTTP 契约（端点、状态码、错误体、鉴权），并补充自动化测试；届时本文档需整体改写。

## 失败模式参考

| 场景 | 表现 | 处理方式 |
|---|---|---|
| 用户名或密码错误 | `loginDoctor` 返回 `null` | 页面 `message.error` 提示 |
| 医生用户名不存在 | `getDoctorByUsername` 返回 `undefined` | 问诊页不预选医生 |
| 问题 ID 不存在 | `answerQuestion` / `markQuestionAsAnswered` 静默无操作 | 无需处理；可补充提示 |
| 医生 ID 不存在 | `addQuestion` 仍会追加问题 | 依赖页面提前校验；store 无约束 |
| 回复内容为空 | 页面拦截 | `message.error('请输入回复内容')` |
| 未登录访问医生诊室 | 挂载时被重定向 | 跳转 `/doctor/login` |
| 刷新页面 | 内存中新增/修改全部丢失 | 原型限制；无持久化方案 |

## API 变更记录

| 版本 | 日期 | 变更 |
|---|---|---|
| 1.0.0 | 2026-12-02 | 基于实际前端原型建立接口文档：无 HTTP API，记录 store 程序接口、路由接口与手动验收方式 |
| 1.1.0 | 2026-12-02 | 新增预约域接口：7 个查询/判断方法、4 个变更方法、3 条预约路由与对应手动验收场景 |

---

*本文档由 context-builder 工具集维护；当 store 方法、路由或后端接入方式变化时，请使用 `/asdm-context-update` 保持同步。*
