# 标准项目结构

## 概览

本文档定义 `qa-live-healthcare` 工作区推荐的文件与目录组织规范，用于保持代码一致性、降低 newcomer 与 AI 模型的导航成本。

结构基于实际技术栈（Vue 3 + TypeScript + Vite）定制：通用模板中的 `src/main/`、`src/test/`、`config/`、`docs/`、`docker/` 等分层不适用于本项目的规模与形态，已按前端 SPA 原型的特点简化。新增文件时优先遵循本文约定；若需偏离，应在 `README.md` 中说明原因。

- 关联索引：[`index.md`](./index.md)
- 数据模型：[`data-models.md`](./data-models.md)

## 当前实际结构

```text
qa-live-healthcare/
├── .asdm/
│   ├── contexts/                       # AI 上下文文件（本目录）
│   └── toolsets/context-builder/       # 上下文构建工具集
├── .codebuddy/commands/                # CodeBuddy 快捷命令
├── public/
│   └── vite.svg                        # 原样拷贝的静态图标
├── src/
│   ├── main.ts                         # 应用入口
│   ├── App.vue                         # 布局壳（Header / RouterView / Footer）
│   ├── style.css                       # 全局样式
│   ├── vite-env.d.ts                   # Vite 类型声明
│   ├── assets/vue.svg                  # 需构建处理的资源
│   ├── components/                     # AppHeader / AppFooter / HelloWorld
│   ├── data/                           # 四份 JSON 种子数据（医生/患者/问题/预约）
│   │   ├── doctor-user-list.json
│   │   ├── patient-user.json
│   │   ├── question-list.json
│   │   └── appointment-list.json
│   ├── router/index.ts                 # 路由表（10 条路由）
│   ├── store/index.ts                  # 全局状态、领域类型与业务方法
│   └── views/                          # 八个页面组件（含预约提交与我的预约）
├── index.html                          # HTML 入口
├── vite.config.ts                      # Vite 配置
├── tsconfig.json                       # TS 项目引用
├── tsconfig.app.json                   # 应用 TS 配置
├── tsconfig.node.json                  # 构建脚本 TS 配置
├── tsconfig.*.tsbuildinfo              # 增量构建缓存
├── package.json / package-lock.json    # 依赖与脚本
├── README.md                           # 模板默认内容
└── .gitignore                          # 忽略 node_modules / dist / *.local 等
```

## 推荐标准结构

以下为面向 Vue 3 + Vite + TypeScript 的目标结构。标注「建议新增」的目录不是当前必须项，仅在复杂度上升时引入，避免过度分层。

```text
qa-live-healthcare/
├── .asdm/                          # 已存在：上下文与工具集
├── .codebuddy/commands/            # 已存在：AI 快捷命令
├── public/                         # 已存在：无需构建的静态资源（favicon 等）
├── src/
│   ├── assets/                     # 已存在：需构建处理的图片/字体
│   ├── components/                 # 已存在：可复用组件
│   │   ├── layout/                 # 建议新增：AppHeader / AppFooter 等布局件
│   │   └── common/                 # 建议新增：纯展示型通用组件
│   ├── composables/                # 建议新增：useXxx 组合式函数
│   ├── data/                       # 已存在：静态种子数据（JSON）
│   ├── router/                     # 已存在：路由定义与守卫
│   ├── store/                      # 已存在：全局状态与领域类型
│   ├── types/                      # 建议新增：跨模块共享类型
│   ├── utils/                      # 建议新增：无状态纯函数
│   ├── views/                      # 已存在：路由级页面组件
│   ├── App.vue                     # 应用外壳
│   ├── main.ts                     # 入口：插件注册与挂载
│   └── style.css                   # 全局样式
├── tests/                          # 建议新增：测试（或同目录 *.spec.ts）
├── index.html                      # HTML 入口与页面元信息
├── vite.config.ts                  # Vite / 插件 / 代理配置
├── tsconfig*.json                  # TypeScript 配置
├── .env.development / .env.production  # 建议新增：环境变量（VITE_ 前缀）
├── package.json / package-lock.json
├── README.md
└── .gitignore
```

## 目录职责与约定

| 路径 | 职责 | 约定 |
|---|---|---|
| `src/views/` | 路由级页面，承接路由参数与页面状态 | 一个路由对应一个组件；命名与路由 `name` 对应 |
| `src/components/` | 跨页面复用的 UI 组件 | 只接收 props / emit 事件，不直接写 store；布局件与通用件可分目录 |
| `src/composables/` | 复用响应式逻辑 | 文件以 `use` 开头，如 `usePatientQuestion.ts` |
| `src/router/` | 路由表与导航守卫 | 集中定义路由，禁止在页面里硬编码复杂跳转逻辑 |
| `src/store/` | 全局状态、领域类型与业务方法 | 状态变更统一经 store 方法；当前为单文件，规模增长后可按领域拆分 |
| `src/data/` | 启动时的静态种子数据 | 保持 JSON 结构与 TypeScript 接口同步；运行时不回写 |
| `src/types/` | 跨模块共享类型 | 仅放类型定义；领域类型目前仍在 `src/store/index.ts` |
| `src/utils/` | 纯函数工具 | 无副作用、不依赖组件实例 |
| `src/assets/` | 需要构建处理的资源 | 通过相对路径 import；与 `public/` 区分 |
| `public/` | 原样拷贝的静态文件 | 通过根路径 `/` 引用，如 `/vite.svg` |
| `tests/` | 单元测试 / 组件测试 | 目录镜像源码；项目当前尚未引入测试框架 |

## 命名规范

- **目录**：`kebab-case`，如 `src/components/app-header/`（当前项目目录多为单词，天然符合）。
- **Vue 组件文件**：`PascalCase.vue`，如 `DoctorRoom.vue`、`AppHeader.vue`；与当前代码一致。
- **TypeScript 模块**：`camelCase.ts`，如 `router/index.ts` 中的入口文件；组合式函数用 `useXxx.ts`。
- **类型 / 接口 / 类**：`PascalCase`，如 `Doctor`、`Patient`、`Question`。
- **JSON 数据文件**：`kebab-case.json`，如 `doctor-user-list.json`、`question-list.json`。
- **路由**：`path` 使用 `kebab-case`（`/doctor/login`），`name` 使用 `PascalCase`（`DoctorLogin`）。
- **测试文件**：`*.spec.ts` 或 `*.test.ts`，与被测试模块同目录或置于 `tests/` 镜像结构。

## 分层与依赖规则

```mermaid
flowchart TD
    V[views 页面] --> C[components 组件]
    V --> S[store 状态与业务]
    V --> R[router 路由]
    C --> S
    S --> D[data 种子数据]
    V --> U[utils 工具]
```

- 依赖方向自上而下：`views` → `components` / `store` / `router` / `utils` → `data`。
- 业务状态变更只允许通过 `src/store/index.ts` 的方法，页面不直接修改 `state` 或 JSON 导入对象。
- 组件优先保持无状态；需要共享状态时用 props / emit 或 store，避免组件间隐式耦合。
- 避免循环依赖；如出现互相 import，应抽出共享类型或工具到 `types/` / `utils/`。
- 目录层级控制在 3–4 层以内；规模增长优先按业务功能分文件夹，而非继续加深层级。

## 配置、文档与构建约定

- `vite.config.ts` 集中管理插件、开发服务器代理与构建选项；当前仅注册 `@vitejs/plugin-vue`。
- `tsconfig.json` 使用项目引用，分别由 `tsconfig.app.json`（应用代码）与 `tsconfig.node.json`（配置文件）承接。
- 环境变量若引入，使用 `.env.development` / `.env.production`，仅暴露 `VITE_` 前缀变量。
- `README.md` 当前仍为 Vite 模板内容，应补充启动方式、业务背景与目录说明。
- `.gitignore` 已忽略 `node_modules`、`dist`、`*.local`；但 `tsconfig.*.tsbuildinfo` 当前未被忽略且已存在于仓库中，建议加入忽略列表以避免提交构建缓存。
- 构建脚本统一通过 `package.json` 的 `npm run dev` / `build` / `preview` 暴露，不额外维护 shell 脚本。

## 与通用模板的差异说明

| 通用模板项 | 本工作区现状 | 处理建议 |
|---|---|---|
| `src/main/` + `src/test/` 分层 | 扁平的 `src/`，无测试目录 | 保持扁平；引入测试时新增 `tests/` 或同目录 `*.spec.ts` |
| `config/development|staging|production` | 无环境配置目录 | 规模增长后用 `.env.*` 文件，不建多层目录 |
| `docs/` | 文档位于 `.asdm/contexts/` | 继续以上下文文件作为 AI 与团队文档入口 |
| `scripts/` | 仅 npm scripts | 无需 shell 脚本 |
| `docker/`、`.github/workflows/` | 未配置 | 需要容器化/CI 时再按标准模板补充 |
| `HelloWorld.vue` | Vite 模板残留组件，未被路由使用 | 可在清理阶段删除 |
| 领域类型与状态同文件 | `src/store/index.ts` 同时放接口、状态与方法 | 当前规模可接受；拆分时迁移到 `types/` 与 `store/` 多文件 |
| `tsbuildinfo` 已提交 | 构建缓存出现在项目根目录 | 加入 `.gitignore` 并移除版本控制中的缓存文件 |

## 新增内容的落点建议（AI 指引）

1. 新增页面：`src/views/` 新建 `PascalCase.vue`，并在 `src/router/index.ts` 注册路由。
2. 新增可复用组件：`src/components/`（复杂项目放入 `layout/` 或 `common/`）。
3. 新增业务方法或领域字段：`src/store/index.ts`；字段变更同步 `src/data/*.json` 与 `data-models.md`。
4. 新增静态数据：`src/data/` 下的 `kebab-case.json`，并补充对应 TypeScript 类型。
5. 新增复用响应式逻辑：`src/composables/useXxx.ts`。
6. 新增纯工具函数：`src/utils/`。
7. 新增测试：优先同目录 `*.spec.ts`，配置测试框架后再决定是否集中到 `tests/`。

---

*本文档由 context-builder 工具集维护；当目录约定或技术栈变更时，请使用 `/asdm-context-update` 保持同步。*
