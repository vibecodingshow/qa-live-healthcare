# 标准编码风格

## 概览

本文档定义 `qa-live-healthcare` 工作区的编码规范，供开发者与 AI 模型在新增或修改代码时遵循，以保持 Vue 3 + TypeScript + Vite 代码库的一致性。

规范来自对现有源码的归纳：统一使用 `<script setup lang="ts">`、2 空格缩进、单引号字符串、分号结尾、Ant Design Vue 组件与 `scoped` 样式。模板中适用于 Java/Python/后端分层的内容已按需裁剪；测试与 lint 部分作为**目标规范**列出，当前项目尚未配置。

- 结构约定：[`standard-project-structure.md`](./standard-project-structure.md)
- 索引：[`index.md`](./index.md)

## 通用原则

1. **可读性优先**：变量、函数、组件名表达业务含义；避免缩写歧义。
2. **一致性**：遵循现有 Vue 单文件组件（SFC）写法，不混用 Options API 与 `<script setup>`。
3. **单一职责**：页面负责编排，store 负责状态与业务方法，组件负责展示与事件。
4. **类型安全**：利用 TypeScript 严格模式，避免 `any` 与不做检查的类型断言。

## Vue 单文件组件规范

### 块顺序

推荐顺序为 `<template>` → `<script setup lang="ts">` → `<style scoped>`：

```vue
<template>
  <!-- 页面结构 -->
</template>

<script setup lang="ts">
// 组合式逻辑
</script>

<style scoped>
/* 组件私有样式 */
</style>
```

- 所有业务组件使用 `<script setup lang="ts">`，不使用 `defineComponent` + `setup()`。
- 样式默认加 `scoped`；仅全局重置样式可放在 [`src/style.css`](../../src/style.css) 或 [`src/App.vue`](../../src/App.vue) 的非 scoped `<style>` 中。
- 当前偏差：[`src/App.vue`](../../src/App.vue) 的 `<script setup>` 位于 `<template>` 之前；新增组件统一按上述顺序。

### 模板写法

- 使用 Ant Design Vue 组件（`a-form`、`a-button`、`a-modal`、`a-select`、`a-table` 等）而非原生表单控件拼装。
- 图标统一从 `@ant-design/icons-vue` 引入，以组件形式写在模板中（如 `<UserOutlined />`）。
- 双向绑定使用 `v-model:value`（Ant Design Vue 约定），事件使用 `@click`、`@finish`、`@ok`。
- 条件渲染用 `v-if` / `v-else`，列表渲染必须提供 `:key`。
- 模板中的路径跳转统一通过 `router.push()`，不在模板中硬编码完整 URL。

```vue
<a-button type="primary" @click="submitQuestion">
  <PlusOutlined />
  提交问题
</a-button>
```

### 脚本写法

```typescript
import { computed, ref, reactive, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { message } from 'ant-design-vue';
import dayjs, { Dayjs } from 'dayjs';
import { store, Question } from '../store';

const route = useRoute();
const currentQuestions = computed(() => store.getQuestionsByPatient(id));
const submitting = ref(false);
const form = reactive({ question: '' });
```

- 导入顺序建议：Vue 核心 → vue-router → Ant Design Vue / 图标 → 第三方工具（dayjs） → 本地模块（store / router / utils）。
- 当前偏差：部分页面（如 [`Home.vue`](../../src/views/Home.vue)）把本地 store 放在图标之前；新增代码按上述顺序分组。
- 响应式变量：`ref` 用于标量，`reactive` 用于表单/对象；类型通过泛型或 `as` 断言显式给出，如 `ref<string[]>(['home'])`、`null as Dayjs | null`。
- 派生数据一律用 `computed`，不在模板中重复调用过滤函数。
- 生命周期仅使用需要的钩子（当前主要是 `onMounted`），逻辑写在 `script setup` 顶层。

## TypeScript 规范

### 命名

| 对象 | 约定 | 示例 |
|---|---|---|
| 变量 / 函数 | `camelCase` | `submitQuestion`、`currentPatient`、`getActiveDoctors` |
| 接口 / 类型 / 类 | `PascalCase` | `Doctor`、`Patient`、`Question`、`State` |
| 组件文件 | `PascalCase.vue` | `DoctorRoom.vue`、`AppHeader.vue` |
| 组合式函数 | `useXxx` | `usePatientQuestion.ts`（建议新增） |
| 常量 | `UPPER_SNAKE_CASE` | `MAX_RETRY_COUNT`（当前项目暂无此类常量） |

### 格式

- 2 空格缩进，行尾分号，字符串用单引号；需要插值时用模板字符串。
- 花括号与 `if` / `function` 同行；一行只写一个语句。
- 建议行宽不超过 100 字符；过长的模板属性和导入列表换行书写。
- 使用 `interface` 描述对象形状，类型别名用于联合/工具类型，如 `status: 'pending' | 'answered'` 与 `Omit<Question, ...>`。

### 类型使用

- TypeScript 配置已开启 `strict`、`noUnusedLocals`、`noUnusedParameters`（见 [`tsconfig.app.json`](../../tsconfig.app.json)），必须保证类型检查通过：`npm run build` 会先执行 `vue-tsc -b`。
- 避免使用 `any`；当前代码通过 `as Doctor[]`、`as string` 等断言处理 JSON 导入与路由参数，新增代码应尽量减少断言范围。
- 建议为 store 方法显式标注返回类型，当前大部分方法已标注（如 `getQuestionsByDoctor(): Question[]`），但 `getStatistics()` 等少数方法未标注。
- 可空值使用 `| null`，不要依赖 `undefined` 与 `null` 混用；`Question.answer` 采用 `string | null`。

## 状态与业务代码规范

- 所有状态读写集中在 [`src/store/index.ts`](../../src/store/index.ts)：页面通过 `store.state` 读取，通过 `store.xxx()` 修改，禁止直接改写 `state` 数组或导入的 JSON 对象。
- 新增领域实体时同时定义 TypeScript 接口、`State` 字段与操作方法，并同步 [`src/data/*.json`](../../src/data/) 与 [`data-models.md`](./data-models.md)。
- 模拟异步操作保持现有模式：`submitting` / `loading` 标志 + `setTimeout(..., 500)` + `message.success/error` 反馈；不要在 UI 层直接 `catch` 不存在的后端异常。
- 表单校验复用 Ant Design Vue 的 `:rules` 与 `@finish`；store 方法中的兜底校验（`doctorId` 非空、文本 `trim()` 非空）保留。
- 页面级权限检查（如医生诊室登录校验）放在 `onMounted` 中，失败时 `router.push('/doctor/login')` 并给出 `message.error` 提示。

## CSS 规范

- 组件样式写在 `<style scoped>` 中，类名使用 `kebab-case`，如 `.question-card`、`.header-content`。
- 全局重置和基础排版集中在 [`src/style.css`](../../src/style.css)；避免在组件中重复定义全局 `body` / `a` 样式。
- 当前配色为硬编码色值（`#1890ff` 主色、`#667eea → #764ba2` 渐变、`#f0f2f5` 背景、`#52c41a` 成功色）；新增样式沿用现有色值，不要引入新的相近色。
- 布局优先 flex / grid；响应式断点统一使用 `@media (max-width: 768px)`。
- 避免使用深层选择器（`>>>` / `:deep()`）覆盖 Ant Design Vue 组件内部样式，优先使用组件提供的 `class` 与属性。

## 注释与文档

- 注释解释「为什么」而非「是什么」；复杂业务规则、临时方案、非直觉的类型断言需要注释。
- 公共类型与 store 方法建议添加 JSDoc，说明参数、返回值与副作用。
- 当前源码注释极少（仅配置模板注释）；新增注释应克制且准确，避免无意义的行内说明。
- 目录与结构变更同步更新 [`standard-project-structure.md`](./standard-project-structure.md)，数据变更同步 [`data-models.md`](./data-models.md)。

## 测试规范（目标）

当前项目未安装测试框架、无测试脚本、无测试用例。若引入测试，建议：

- 框架：Vitest + `@vue/test-utils`，在 `package.json` 中新增 `test` 脚本。
- 文件命名：`*.spec.ts` / `*.test.ts`，与源码同目录或置于 `tests/` 镜像结构。
- 结构：使用 `describe` / `it`，用例名采用 `should [预期行为] when [条件]`。
- 重点覆盖：store 业务方法（`verifyPatient`、`addQuestion`、`answerQuestion`、`getStatistics`）与页面关键交互（登录、提问、回复）。
- 当前不具备执行测试的条件，AI 不应声称已运行测试。

## 工具配置（目标）

当前未配置 ESLint、Prettier、EditorConfig，也没有 lint/format 脚本；类型检查是唯一自动校验手段。

建议补充：

```ini
# .editorconfig
root = true

[*]
charset = utf-8
indent_style = space
indent_size = 2
end_of_line = lf
insert_final_newline = true
trim_trailing_whitespace = true
```

- ESLint：使用 `@typescript-eslint` 推荐规则，开启 `no-unused-vars`、`no-explicit-any` 警告。
- Prettier：与上述格式一致（单引号、分号、2 空格）。
- 提交前检查：在工具就绪前，手动执行 `npm run build` 确认类型检查与构建通过。

## 代码评审清单

1. 是否遵循 SFC 块顺序与 `<script setup lang="ts">` 写法？
2. 命名是否符合 camelCase / PascalCase / kebab-case 约定？
3. 状态修改是否集中在 store，类型是否通过严格模式检查？
4. 是否复用 Ant Design Vue 组件与现有配色/响应式断点？
5. 是否同步更新相关数据模型与上下文文档？
6. 是否避免引入模板残留（`HelloWorld.vue`）、硬编码密钥或生产环境不安全的明文密码用法？

---

*本文档由 context-builder 工具集维护；当编码约定或工具链变更时，请使用 `/asdm-context-update` 保持同步。*
