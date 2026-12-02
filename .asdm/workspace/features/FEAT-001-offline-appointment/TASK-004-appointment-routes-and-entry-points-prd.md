# 任务 PRD：预约路由与导航入口

**功能 ID**：FEAT-001-offline-appointment
**功能名称**：offline-appointment
**任务 ID**：TASK-004
**创建日期**：2026-12-02
**状态**：TODO
**语言**：zh

## 1. 任务概述

### 1.1 任务摘要

在 `src/router/index.ts` 注册预约提交页与我的预约页路由，并在顶部导航、首页开放诊室卡片和医生列表卡片中添加预约入口，使患者能从现有页面进入预约流程。

### 1.2 任务目标

- 注册 `/appointment`、`/appointment/:doctorUsername`、`/appointments` 三条路由，命名风格与现有 7 条路由一致。
- 顶部导航增加「预约挂号」「我的预约」入口，`selectedKeys` 随路由变化正确高亮。
- 首页与医生列表的在线医生卡片提供「预约挂号」按钮，离线医生不显示或禁用入口。

### 1.3 关联功能需求

- 功能需求：REQ-004（新增患者预约页与我的预约页）、REQ-006（首页/医生列表/导航栏预约入口）。
- 相关用户故事：故事 1（选择医生并预约线下门诊）。
- 技术要求：5.1 架构考虑（页面放入 `src/views/`，路由注册到 `src/router/index.ts`）。

## 2. 详细需求

### 2.1 功能需求

- 在 `src/router/index.ts` 顶部静态导入（与现有风格一致，不使用懒加载）：
  - `AppointmentBooking` → `src/views/AppointmentBooking.vue`
  - `MyAppointments` → `src/views/MyAppointments.vue`
- 新增三条路由：
  - `path: '/appointment'`，`name: 'Appointment'`，组件 `AppointmentBooking`。
  - `path: '/appointment/:doctorUsername'`，`name: 'AppointmentRoom'`，组件 `AppointmentBooking`。
  - `path: '/appointments'`，`name: 'MyAppointments'`，组件 `MyAppointments`。
- 在 `src/components/AppHeader.vue` 的 `a-menu` 中新增两项，路径分别为 `/appointment`、`/appointments`，文案为「预约挂号」「我的预约」。
- 保持 `AppHeader.vue` 现有 `watch(route.path)` 高亮逻辑正常工作，新增路径能被匹配。
- 在 `src/views/Home.vue` 的开放诊室卡片中增加「预约挂号」按钮，跳转到 `/appointment/${doctor.username}`，仅对 `isActive: true` 医生可用。
- 在 `src/views/Doctors.vue` 的医生卡片中增加「预约挂号」按钮，跳转到 `/appointment/${doctor.username}`，离线医生按钮禁用或不渲染。
- 不改 `DoctorRoom.vue` 的登录守卫逻辑；`/appointment/:doctorUsername` 的医生有效性校验放在页面 `onMounted` 中（由 TASK-005 实现）。

### 2.2 技术需求

- 路由 `name` 使用 PascalCase，路径参数使用 camelCase `doctorUsername`，与 `/consultation/:doctorUsername` 保持一致。
- 使用 `createWebHistory()` 现有模式，不新增 history 配置或路由守卫。
- 所有跳转统一使用 `router.push()`，不在模板中硬编码完整 URL。
- `AppHeader.vue` 的菜单项新增后保持响应式布局可用，窄屏适配由 TASK-008 统一处理。

### 2.3 约束与限制

- 本任务只负责路由与入口，不实现页面内部逻辑（由 TASK-005、TASK-006 负责）；因此在页面文件尚未存在时，`npm run build` 会因找不到组件而失败，需与页面任务协同完成。
- 不引入路由懒加载、动态导入或鉴权中间件。
- 不新增第三方依赖。
- 页面未实现前，点击入口可能得到空页面；最终验收需在 TASK-005/006 完成后进行完整走查。

## 3. 实现方案

### 3.1 推荐方法

- 先修改 `src/router/index.ts`，按现有路由顺序把预约路由放在 `/consultation` 系列之后。
- 再修改 `AppHeader.vue` 的 `menuItems` / 模板中的 `a-menu-item`，复用现有 `navigateTo` 或 `router.push` 方式。
- 最后在 `Home.vue`、`Doctors.vue` 的医生卡片操作区追加按钮，绑定 `doctor.isActive` 条件。

### 3.2 实施步骤

1. 新增两个页面文件占位（由 TASK-005/006 填充内容），或直接与 TASK-005/006 同步提交。
2. 在 `src/router/index.ts` 导入组件并注册三条路由。
3. 在 `src/components/AppHeader.vue` 增加两个菜单项并验证高亮。
4. 在 `src/views/Home.vue`、`src/views/Doctors.vue` 增加预约入口按钮。
5. 运行 `npm run build` 后用 `npm run dev` 逐一点击入口验证。

**验证步骤**：执行 `npm run build` 要求退出码 0；启动 `npm run dev`，分别访问三条路由、点击导航与医生卡片按钮，确认跳转到正确路径且无控制台报错。

### 3.3 技术考量

- `/appointment/:doctorUsername` 与 `/appointment` 复用同一组件，页面通过 `route.params.doctorUsername` 预选医生；参数缺失时回退为医生下拉全选。
- 首页与医生列表的入口必须排除 `isActive: false` 的医生（种子数据中为 `doc004`），否则会与 REQ-007 冲突。
- `a-menu` 的 `selectedKeys` 逻辑需覆盖 `/appointment/:doctorUsername` 前缀，避免进入指定医生预约页时高亮消失；可在 `watch` 中按前缀匹配。

### 3.4 项目上下文引用

- `.asdm/contexts/index.md`：路由表与页面职责索引。
- `.asdm/contexts/api.md`：页面路由接口（非 HTTP）与访问约束。
- `.asdm/contexts/standard-coding-style.md`：`router.push()` 与命名规范。
- `src/router/index.ts`、`src/components/AppHeader.vue`、`src/views/Home.vue`、`src/views/Doctors.vue`：直接修改目标。

## 4. 验收标准

### 4.1 主要标准

- **标准 1**：三条路由注册成功，路径与名称符合第 2.1 节。
  - 验证方法：检查 `src/router/index.ts`，并在浏览器地址栏逐一访问。
  - **验证工具**：`npm run build` 退出码 0 + `npm run dev` 手动访问。
- **标准 2**：导航栏两个入口可点击且高亮正确。
  - 验证方法：点击菜单项并观察 `selectedKeys` 对应的菜单高亮。
  - **验证工具**：`npm run dev` 手动走查 + `npm run build` 退出码 0。
- **标准 3**：首页与医生列表中在线医生有预约入口，离线医生无有效入口。
  - 验证方法：检查 `doc004`（`isActive: false`）卡片不显示或禁用按钮。
  - **验证工具**：`npm run dev` 手动走查 + `npm run build` 退出码 0。
- **标准 4**：点击医生卡片按钮跳转到 `/appointment/{username}`。
  - 验证方法：点击 `doc001` 的预约按钮并检查地址栏。
  - **验证工具**：`npm run dev` 手动走查。

### 4.2 边界情况

- 直接访问 `/appointment/not-exist` 时页面不崩溃，由 TASK-005 给出提示。
- 刷新 `/appointments` 后页面仍可正常加载（SPA history 模式，静态托管需 fallback；原型本地开发由 Vite 处理）。
- 窄屏下导航菜单不溢出（TASK-008 统一验证）。

### 4.3 反向测试

- 对 `isActive: false` 医生点击预约按钮不得跳转。
- 路由 `name` 写成小写或与现有路由重名时，`npm run build` 或运行时应暴露问题，需修正。
- 未登录医生账号不应影响患者预约入口的可见性。

## 5. 依赖关系

### 5.1 任务依赖

- **依赖于**：无（但页面组件由 TASK-005、TASK-006 提供，需协同完成才能通过构建）。
- **阻塞**：TASK-005、TASK-006（依赖路由路径与参数名）。

### 5.2 外部依赖

- 库：`vue-router ^4.6.3`（现有依赖）。
- 组件：Ant Design Vue `a-menu`、`a-menu-item`、`a-button`、`a-badge`（现有 UI 库）。

### 5.3 前置条件

- 已确认 `src/router/index.ts` 中现有 7 条路由与参数命名。
- 已确认首页与医生列表的医生卡片渲染位置。

## 6. 预估工时

### 6.1 工时预估

- **预估工时**：0.5 小时
- **复杂度**：Low
- **风险**：Low

### 6.2 影响因素

- 改动点分散在 4 个文件，但每处改动量小。
- 菜单高亮前缀匹配需要稍加注意。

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

- 集成测试要求：路由跳转与导航高亮的端到端手动走查。
- 测试场景：三条直达路由、导航点击、医生卡片入口、离线医生禁用。
- **验证命令**：`npm run dev` 后手动操作。
- **成功标准**：地址栏路径与预期一致，页面无运行时错误。

### 7.4 手动测试

- 手动测试步骤：按 4.1 节逐项点击验证。
- 用户验收标准：所有入口可达且路径正确。
- **说明**：手动测试不能替代构建验证。

## 8. 实施说明

- 建议把预约菜单项放在「在线问诊」之后、「医生团队」之前，符合业务流程顺序。
- 首页与医生列表的预约按钮文案统一为「预约挂号」，与功能 PRD 文案一致。
- 本任务完成后需与 TASK-005/006 一起验收，单独提交会导致构建失败。

## 9. 风险与缓解

### 风险 1

- **描述**：菜单项过多导致窄屏溢出。
- **影响**：Low
- **缓解措施**：由 TASK-008 在 `@media (max-width: 768px)` 中调整导航布局。

### 风险 2

- **描述**：`selectedKeys` 未覆盖动态路径，导致进入指定医生预约页时高亮丢失。
- **影响**：Low
- **缓解措施**：在 `watch(route.path)` 中使用 `path.startsWith('/appointment')` 匹配。

## 10. 交付物

- 交付物 1：`src/router/index.ts` 中新增的三条路由。
- 交付物 2：`src/components/AppHeader.vue`、`src/views/Home.vue`、`src/views/Doctors.vue` 中的预约入口改动。
- 交付物 3：验证结果——`npm run build` 退出码 0 与路由走查记录。
