# 系统架构

## 概览

本文档描述 `qa-live-healthcare` 的整体架构与设计决策。**这是一个纯前端单页应用（SPA）原型**：没有后端服务、没有微服务、没有消息队列、没有数据库，也没有 API 网关或 CDN 配置。

架构全部发生在浏览器内，可概括为：

> HTML 入口 → Vue 应用外壳 → 路由页面 → 复用组件 → 集中式内存状态 → JSON 种子数据

模板中的微服务、事件驱动、多级缓存、服务网格等模式不适用于本工作区，已在下文标注取舍。关联文档：[`index.md`](./index.md)、[`data-models.md`](./data-models.md)、[`api.md`](./api.md)、[`deployment.md`](./deployment.md)。

## 架构总览

```mermaid
flowchart TB
    subgraph Browser["浏览器"]
        HTML["index.html<br/>#app 容器"]
        ENTRY["src/main.ts<br/>创建应用 + 注册插件"]
        SHELL["src/App.vue<br/>Header / RouterView / Footer"]

        subgraph Presentation["表现层"]
            VIEWS["views/<br/>8 个页面组件<br/>共 10 条路由"]
            COMPS["components/<br/>布局与通用组件"]
        end

        subgraph State["状态层"]
            STORE["store/index.ts<br/>reactive state + 业务方法"]
        end

        subgraph Data["数据层"]
            JSON["data/*.json<br/>种子数据"]
        end

        ROUTER["router/index.ts<br/>createWebHistory 路由表"]
    end

    EXT["外部资源<br/>images.pexels.com"]

    HTML --> ENTRY
    ENTRY --> SHELL
    ENTRY --> ROUTER
    ROUTER --> VIEWS
    SHELL --> VIEWS
    VIEWS --> COMPS
    VIEWS --> STORE
    COMPS --> STORE
    STORE --> JSON
    VIEWS -.-> EXT
```

## 架构原则（实际体现）

1. **关注点分离**：页面（`views/`）负责编排与参数解析，组件（`components/`）负责展示与事件，store 负责状态与业务方法。
2. **单一状态源**：全局状态由 `reactive<State>()` 创建，页面不直接修改 JSON 导入对象。
3. **路由驱动导航**：`createWebHistory()` + 集中路由表；页面跳转统一 `router.push()`。
4. **响应式派生**：列表过滤与统计通过 `computed` 派生，导航高亮用 `watch` 监听 `route.path`。
5. **UI 一致性**：统一使用 Ant Design Vue 组件与图标库，避免混用原生控件。
6. **不适用于本项目**：微服务拆分、事件总线/消息队列、Redis 缓存、服务发现、熔断限流、分布式追踪——项目为单浏览器进程、单机内存态原型。

## 组件职责

| 组件 / 模块 | 职责 | 源码 |
|---|---|---|
| HTML 入口 | 提供 `#app` 挂载点，加载 `src/main.ts` | [`index.html`](../../index.html) |
| 应用入口 | 创建 Vue app，注册 Ant Design Vue 与路由，挂载到 `#app` | [`src/main.ts`](../../src/main.ts) |
| 布局外壳 | `a-layout` + Header / RouterView / Footer | [`src/App.vue`](../../src/App.vue) |
| 路由表 | 10 条路由，含三个动态参数路由 | [`src/router/index.ts`](../../src/router/index.ts) |
| 全局状态 | `Doctor` / `Patient` / `Question` / `Appointment` 类型、状态、23 个业务方法（含 11 个预约方法） | [`src/store/index.ts`](../../src/store/index.ts) |
| 种子数据 | 启动时导入的医生/患者/问题/预约 JSON | [`src/data/`](../../src/data/) |
| 页面组件 | 首页、医生列表、问诊、预约提交、我的预约、医生登录、医生诊室、关于页 | [`src/views/`](../../src/views/) |
| 复用组件 | 顶部导航、页脚、模板残留 `HelloWorld.vue` | [`src/components/`](../../src/components/) |
| 全局样式 | 基础重置与排版 | [`src/style.css`](../../src/style.css) |
| 构建配置 | Vite 插件（仅 Vue）；TS 项目引用与严格模式 | [`vite.config.ts`](../../vite.config.ts)、[`tsconfig.json`](../../tsconfig.json) |

## 关键链路

### 应用启动

```mermaid
sequenceDiagram
    participant B as 浏览器
    participant M as main.ts
    participant A as App.vue
    participant R as router
    participant S as store

    B->>M: 加载 index.html 并执行模块
    M->>M: createApp + app.use(Antd) + app.use(router)
    M->>S: 模块加载时 import JSON 并创建 reactive state
    M->>A: mount('#app')
    A->>R: RouterView 解析当前 URL
    R->>A: 渲染对应 view
    A-->>B: 页面可见
```

### 患者提问与医生回复

```mermaid
sequenceDiagram
    participant P as 患者页面
    participant D as 医生页面
    participant S as store
    participant ST as reactive state

    P->>S: verifyPatient(name, birthday)
    S->>ST: 查不到则 push 新 Patient
    S-->>P: currentPatient
    P->>S: addQuestion(payload)
    S->>ST: push Question(pending)
    D->>S: loginDoctor(username, password)
    S-->>D: currentDoctor
    D->>S: getQuestionsByDoctor(id)
    S-->>D: 待响应列表
    D->>S: answerQuestion / markQuestionAsAnswered
    S->>ST: 更新 status / answer / answerTime
    ST-->>P: computed 重新计算，患者看到回复
```

流程前提与业务规则见 [`data-models.md`](./data-models.md)，接口签名见 [`api.md`](./api.md)。

### 预约提交与状态流转

```mermaid
sequenceDiagram
    participant P as 患者预约页
    participant D as 医生诊室
    participant S as store
    participant ST as reactive state

    P->>S: verifyPatient(name, birthday)
    P->>S: getAvailableTimeSlots(doctorId, date)
    P->>S: isSlotAvailable(doctorId, date, slot)
    P->>S: addAppointment(payload)
    S->>ST: push Appointment(pending)
    D->>S: getAppointmentsByDoctor(doctorId)
    D->>S: confirmAppointment / completeAppointment / cancelAppointment
    S->>ST: 更新 status / cancelTime
    ST-->>P: computed 重新计算，患者看到同步状态
    ST-->>D: computed 重新计算，医生看到同步状态
```

预约只可选择 `isActive: true` 的医生，日期限今天起 14 天，时段取固定 8 个候选值；非 `cancelled` 预约占用时段，取消后自动释放。状态机为 `pending → confirmed → completed` 或 `pending/confirmed → cancelled`。

## 设计模式（实际使用）

| 模式 | 体现 | 说明 |
|---|---|---|
| 模块单例 | `export const store = {...}` | 全应用共享一个 store 对象，无实例化 |
| 组合式 API | 所有 SFC 使用 `<script setup lang="ts">` | 逻辑写在 setup 顶层，配合 `ref` / `reactive` |
| 观察者 | Vue `reactive` + `computed` + `watch` | `AppHeader` 监听路由变化更新菜单；列表随状态自动刷新 |
| 插件注入 | `app.use(Antd)` / `app.use(router)` | 全局组件与路由能力由插件提供 |
| 门面（Facade） | store 方法封装状态变更 | 页面调用 `addQuestion()` 等，不直接操作数组 |
| 模拟异步 | `setTimeout(..., 500)` + loading 标志 | 仅演示交互反馈，无真实网络请求 |

**未使用**的模式：Repository、Service 层、Factory、自定义 Observer 类、依赖注入容器、状态机库、消息队列。当前规模下无需引入。

## 集成方式

- **后端集成**：无。源码中没有 `fetch` / `axios` / `XMLHttpRequest` 调用。
- **第三方服务**：无 SDK、无 API Key。仅在模板中引用 `images.pexels.com` 的远程图片 URL。
- **实时通信**：无 WebSocket、无 SSE、无推送通知。
- **认证集成**：无 OAuth / JWT；登录为前端明文比对。
- **本地存储**：无 `localStorage` / `sessionStorage` / IndexedDB。

## 安全架构

| 方面 | 当前实现 | 风险 |
|---|---|---|
| 身份认证 | `loginDoctor()` 明文比对 JSON 中的密码 | 密码随前端产物分发；不可用于生产 |
| 授权 | `DoctorRoom.vue` 在 `onMounted` 校验 `currentDoctor.username` | 仅前端检查，可绕过；无 RBAC |
| 患者识别 | 姓名 + 生日匹配，不存在则创建 | 无真实身份校验 |
| 数据保护 | 数据仅存内存，不上传服务器 | 无加密、无脱敏、无审计日志 |
| 传输安全 | 仓库未配置 HTTPS | 由静态托管平台提供 |
| 生产化建议 | 服务端认证 + 密码哈希 + token + 路由守卫 | 需同步改造 `api.md` 与 `deployment.md` |

## 性能与可扩展性

- 数据量极小（种子：5 医生 / 5 患者 / 7 问题 / 5 预约），所有查询为数组 `filter` / `find` 线性扫描，无需索引或分页。
- `computed` 缓存派生结果，避免模板中重复过滤。
- 路由页面均为**静态 import**（见 [`src/router/index.ts`](../../src/router/index.ts)），未配置路由懒加载；规模增长后可改为动态 `import()` 分块。
- 远程图片未做懒加载或本地化，网络状况会影响首屏表现。
- Vite 构建默认对产物资源做哈希命名，可用于长期缓存。
- 若引入后端与大数据量，应增加服务层、缓存策略、分页与请求取消机制。

## 演进路线

| 阶段 | 变化 | 需同步更新的上下文 |
|---|---|---|
| 当前 | 纯前端内存态原型 | 全部文档已按此状态编写 |
| 持久化 | 引入 `localStorage` 或 Pinia 持久化插件 | [`data-models.md`](./data-models.md)、[`api.md`](./api.md) |
| 服务化 | 增加后端 API、token 认证、服务端校验 | [`api.md`](./api.md)、[`architecture.md`](./architecture.md) |
| 工程化 | 引入测试框架、ESLint/Prettier、CI | [`standard-coding-style.md`](./standard-coding-style.md)、[`deployment.md`](./deployment.md) |
| 上线 | 静态托管 + SPA fallback + HTTPS | [`deployment.md`](./deployment.md) |

## 关联上下文

- 工作区索引：[`index.md`](./index.md)
- 数据模型：[`data-models.md`](./data-models.md)
- 接口定义：[`api.md`](./api.md)
- 部署配置：[`deployment.md`](./deployment.md)
- 项目结构：[`standard-project-structure.md`](./standard-project-structure.md)
- 编码风格：[`standard-coding-style.md`](./standard-coding-style.md)

---

*本文档由 context-builder 工具集维护；当系统边界、技术栈或关键设计变更时，请使用 `/asdm-context-update` 保持同步。*
