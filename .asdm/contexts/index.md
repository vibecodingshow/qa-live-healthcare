# 工作区上下文索引

## 概览

本文件是 AI 模型理解 `qa-live-healthcare` 工作区的入口，提供技术栈、业务域、目录结构、开发命令与上下文文件导航。AI 处理本工作区任务时应先阅读本文件，再按需要访问具体源码或上下文文件。

- **工作区名称**：`qa-live-healthcare`
- **项目描述**：在线医疗问诊平台前端原型（患者提交问题、医生登录并解答，并支持线下门诊预约挂号）
- **上下文语言**：中文（依据当前环境响应语言与项目界面语言确定）
- **最后更新**：2026-12-02

## 技术栈

| 类别 | 选型 | 说明 |
|---|---|---|
| 主语言 | TypeScript 5.5 | 使用 `tsconfig.app.json` / `tsconfig.node.json` 分别配置应用与构建脚本 |
| 框架 | Vue 3.5 | 统一采用 `<script setup lang="ts">` 单文件组件 |
| UI | Ant Design Vue 4.2 + `@ant-design/icons-vue` | 图标库由 `ant-design-vue` 传递依赖提供，源码直接 import |
| 路由 | vue-router 4.6 | `createWebHistory` 模式，路由表在 `src/router/index.ts` |
| 状态 | Vue `reactive` 自建 store | 无 Pinia；全局状态与业务方法集中在 `src/store/index.ts` |
| 构建 | Vite 5.4 + `@vitejs/plugin-vue` | `vite.config.ts` 仅启用 Vue 插件 |
| 工具库 | dayjs 1.11 | 用于日期格式化与日期选择器取值 |
| 数据库 | 无 | 初始数据来自 `src/data/*.json`，运行时状态仅保存在内存 |
| 测试 | 未配置 | 无测试框架、无测试脚本、无测试用例 |
| 部署 | 未配置 | `npm run build` 产物为静态站点，可部署到任意静态托管服务 |

## 业务上下文

- **业务域**：医疗健康 / 在线问诊
- **主要角色**：患者、医生
- **核心流程**：
  1. 患者以「姓名 + 生日」验证身份；不存在则自动创建患者记录。
  2. 患者从在线医生列表或指定诊室链接进入，选择医生并提交咨询问题。
  3. 医生以用户名/密码登录，进入个人诊室（`/doctor/room/{username}`）。
  4. 医生查看待响应问题，文字回复或标记为「已口述解答」。
  5. 患者在「我的问题」中查看回复状态与内容。
  6. 患者通过导航或医生卡片进入 `/appointment`，验证身份后选择在线医生、14 天内日期与空闲时段提交预约。
  7. 患者在 `/appointments` 查看预约状态；允许时对未过期的 `pending` / `confirmed` 预约执行取消。
  8. 医生在诊室的「预约管理」区查看归属自己的预约，执行确认、完成或取消。
  9. 同一浏览器会话内，患者端与医生端共享同一份 `reactive` 状态，状态变更即时互见。
- **关键业务规则**：
  - 仅 `isActive: true` 的医生可接诊、可被选择；医生列表页允许查看离线医生，但不能进入诊室。
  - 问题状态只有 `pending` / `answered` 两种，回复时间为 ISO 字符串。
  - 患者诊室链接格式：`/consultation/{doctorUsername}`；医生后台：`/doctor/room/{username}`。
  - 医生后台在挂载时校验登录状态，未登录或账号不匹配则跳转 `/doctor/login`。
  - 预约仅可选择 `isActive: true` 的医生；日期范围为今天起 14 天；候选时段固定为 8 个。
  - 同一医生 + 日期 + 时段的非 `cancelled` 预约视为占用；取消后时段自动恢复可用。
  - 预约状态为 `pending` → `confirmed` → `completed`，或 `pending` / `confirmed` → `cancelled`。
  - 所有数据为前端内存态，刷新页面即重置；医生密码明文存于 JSON（仅原型用途）。
  - 登录/提交/回复使用 `setTimeout(..., 500)` 模拟异步请求，无真实后端调用。

## 工作区结构

```text
qa-live-healthcare/
├── .asdm/                              # ASDM 配置与工具集
│   ├── contexts/                       # AI 上下文文件（本目录）
│   │   └── index.md                    # 当前文件：工作区索引
│   └── toolsets/context-builder/       # context-builder 工具集
│       ├── actions/                    # build / update 指令
│       ├── specs/                      # 上下文文件模板
│       ├── INSTALL.md
│       └── README.md
├── .codebuddy/commands/                # CodeBuddy 快捷命令（build / update）
├── public/
│   └── vite.svg                        # 站点图标
├── src/
│   ├── main.ts                         # 应用入口：Antd + Router + mount
│   ├── App.vue                         # 布局壳：Header / RouterView / Footer
│   ├── style.css                       # 全局样式
│   ├── vite-env.d.ts                   # Vite 类型声明
│   ├── router/index.ts                 # 路由表
│   ├── store/index.ts                  # 全局状态、业务方法与领域类型
│   ├── data/                           # 初始 JSON 数据
│   │   ├── doctor-user-list.json
│   │   ├── patient-user.json
│   │   ├── question-list.json
│   │   └── appointment-list.json       # 预约种子数据
│   ├── components/                     # AppHeader / AppFooter / HelloWorld
│   └── views/                          # 页面组件
│       ├── Home.vue                    # 首页、统计、开放诊室与预约入口
│       ├── Consultation.vue            # 患者身份验证与提问
│       ├── AppointmentBooking.vue      # 患者预约提交
│       ├── MyAppointments.vue          # 我的预约与取消
│       ├── Doctors.vue                 # 医生列表与预约入口
│       ├── DoctorLogin.vue             # 医生登录
│       ├── DoctorRoom.vue              # 医生诊室、问题回复与预约管理
│       └── About.vue                   # 关于页
├── index.html                          # HTML 入口（挂载 #app）
├── vite.config.ts                      # Vite 配置（仅 vue 插件）
├── tsconfig*.json                      # TypeScript 配置
├── package.json                        # 依赖与脚本
└── package-lock.json                   # 依赖锁定文件
```

### 关键目录与文件说明

- `.asdm/contexts/`：供 AI 模型注入使用的上下文文件，本索引是唯一入口。
- `src/store/index.ts`：领域模型（`Doctor` / `Patient` / `Question` / `Appointment`）与全部业务操作，新增业务能力优先扩展此处。
- `src/views/`：页面级组件，配合 `src/router/index.ts` 使用。
- `src/data/`：应用启动时的种子数据，无后端数据源。

## 路由与页面

| 路径 | 路由名 | 组件 | 职责 |
|---|---|---|---|
| `/` | `Home` | [`Home.vue`](../../src/views/Home.vue) | 首页、平台统计、开放诊室入口 |
| `/consultation` | `Consultation` | [`Consultation.vue`](../../src/views/Consultation.vue) | 患者身份验证、提问、查看我的问题 |
| `/consultation/:doctorUsername` | `ConsultationRoom` | [`Consultation.vue`](../../src/views/Consultation.vue) | 带指定医生的问诊入口 |
| `/appointment` | `Appointment` | [`AppointmentBooking.vue`](../../src/views/AppointmentBooking.vue) | 患者预约提交 |
| `/appointment/:doctorUsername` | `AppointmentRoom` | [`AppointmentBooking.vue`](../../src/views/AppointmentBooking.vue) | 带指定医生的预约入口 |
| `/appointments` | `MyAppointments` | [`MyAppointments.vue`](../../src/views/MyAppointments.vue) | 我的预约与取消 |
| `/doctors` | `Doctors` | [`Doctors.vue`](../../src/views/Doctors.vue) | 医生团队列表与在线状态 |
| `/doctor/login` | `DoctorLogin` | [`DoctorLogin.vue`](../../src/views/DoctorLogin.vue) | 医生登录 |
| `/doctor/room/:username` | `DoctorRoom` | [`DoctorRoom.vue`](../../src/views/DoctorRoom.vue) | 医生诊室、待响应/已解答问题 |
| `/about` | `About` | [`About.vue`](../../src/views/About.vue) | 平台介绍 |

### 关键源码入口

- 应用启动：[`src/main.ts`](../../src/main.ts)
- 布局与路由出口：[`src/App.vue`](../../src/App.vue)
- 路由定义：[`src/router/index.ts`](../../src/router/index.ts)
- 状态与领域模型：[`src/store/index.ts`](../../src/store/index.ts)
- 初始数据：[`src/data/`](../../src/data/)
- 患者端主流程：[`src/views/Consultation.vue`](../../src/views/Consultation.vue)
- 医生端主流程：[`src/views/DoctorRoom.vue`](../../src/views/DoctorRoom.vue)

## 领域数据与初始快照

类型定义见 [`src/store/index.ts`](../../src/store/index.ts)：

- `Doctor`：`id`、`username`、`password`、`name`、`title`、`department`、`avatar`、`experience`、`specialties`、`isActive`。
- `Patient`：`id`、`name`、`birthday`、`phone`、`gender`。
- `Question`：`id`、`patientId`、`patientName`、`doctorId`、`doctorName`、`question`、`submitTime`、`status`（`pending` / `answered`）、`answer`、`answerTime`。
- `Appointment`：`id`、`patientId`、`patientName`、`doctorId`、`doctorName`、`date`、`timeSlot`、`reason`、`status`（`pending` / `confirmed` / `completed` / `cancelled`）、`createTime`、`cancelTime`。

初始 JSON 快照：医生 5 名（4 名在线，1 名离线）、患者 5 名、问题 7 条（3 条已解答、4 条待解答）、预约 5 条（覆盖四种状态）。运行时新增患者 ID 为 `patient${Date.now()}`，新增问题 ID 为 `q${Date.now()}`，新增预约 ID 为 `apt${Date.now()}`。

## 开发指南

### 构建与运行

```bash
npm install       # 安装依赖
npm run dev       # 启动开发服务器
npm run build     # vue-tsc 类型检查 + vite build
npm run preview   # 预览构建产物
```

### 测试与代码质量

- 测试：未配置测试框架、测试脚本与用例，无法通过命令执行自动化测试。
- 代码质量：无 lint / format 脚本与配置；类型检查通过 `npm run build` 中的 `vue-tsc -b` 完成。

## 架构速览

```mermaid
flowchart LR
    U[用户] --> H[首页 / 医生列表]
    H -->|进入诊室| C[患者问诊页]
    C -->|姓名+生日验证| S[(内存 Store)]
    C -->|提交问题| S
    D[医生登录页] -->|登录| R[医生诊室]
    R -->|回复 / 标记解答| S
    S -->|问题与状态| C
    B[预约挂号 / 我的预约] -->|身份验证、查询可用时段、提交/取消| S
    R -->|确认 / 完成 / 取消预约| S
    S -->|预约状态| B
    S -->|预约状态| R
```

## AI 模型使用指引

### 如何使用本上下文

1. 从本索引了解工作区结构与技术栈。
2. 根据任务跳转到对应源码文件；后续上下文文件按需逐个生成。
3. 修改代码时遵循现有 Vue 3 `<script setup lang="ts">` + Ant Design Vue 风格。

### 常见任务建议

- 新增页面：在 `src/views/` 添加组件，并在 `src/router/index.ts` 注册路由。
- 新增业务能力：优先扩展 `src/store/index.ts` 中的类型与方法，保持状态集中。
- 新增字段：同步更新 TypeScript 接口与 `src/data/*.json` 初始数据。
- 修改验证/权限逻辑：检查 `src/views/Consultation.vue` 与 `src/views/DoctorRoom.vue` 中的挂载校验。

### 已知约束与注意事项

- 无后端 API、无数据库、无持久化；刷新页面后所有变更丢失。
- 医生密码明文存储于 `src/data/doctor-user-list.json`，登录校验为前端明文比对（仅用于原型演示）。
- `@ant-design/icons-vue` 在多个视图中直接 import，但未在 `package.json` 中显式声明为依赖（当前由 `ant-design-vue` 传递依赖提供）。
- `index.html` 的 `<title>` 仍为模板默认值 `Vite + Vue + TS`，语言属性为 `en`，与中文界面不一致。
- 医生诊室的「刷新」按钮仅弹出提示，不实际重新拉取数据。

## 上下文文件引用

以下文件位于 `.asdm/contexts/`，当前已全部生成：

1. [`standard-project-structure.md`](./standard-project-structure.md) — 标准项目结构（已生成）
2. [`standard-coding-style.md`](./standard-coding-style.md) — 编码规范（已生成）
3. [`data-models.md`](./data-models.md) — 数据模型与关系（已生成）
4. [`deployment.md`](./deployment.md) — 部署配置（已生成；当前为静态站点，无 CI/CD 配置）
5. [`api.md`](./api.md) — API 定义（已生成；本项目无后端 API，记录 store 程序接口与路由接口）
6. [`architecture.md`](./architecture.md) — 系统架构（已生成）

工作区变更后可使用 `/asdm-context-update` 更新上下文。

## 版本记录

| 版本 | 日期 | 变更 | 作者 |
|---|---|---|---|
| 1.0.0 | 2026-12-02 | 初始上下文索引生成 | WorkBuddy |
| 1.1.0 | 2026-12-02 | 按 context-builder 规范重建索引，补充路由/数据快照/约束说明并修正源码相对链接 | CodeBuddy |
| 1.1.1 | 2026-12-02 | 补全 data-models、standard-project-structure、standard-coding-style、api、deployment、architecture 六份上下文并同步导航 | CodeBuddy |
| 1.2.0 | 2026-12-02 | 同步预约挂号功能：新增 Appointment 实体、11 个 store 方法、3 条路由与 2 个页面，补充状态机与原型限制 | CodeBuddy |
