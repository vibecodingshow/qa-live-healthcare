# 任务 PRD：预约路由与导航入口

**功能 ID**：FEAT-001-offline-appointment
**功能名称**：offline-appointment
**任务 ID**：TASK-004
**创建日期**：2026-12-02
**状态**：TODO
**语言**：zh

## 1. 任务概述

### 1.1 任务摘要

注册预约相关页面路由，并在导航栏、首页和医生列表页添加预约入口，让患者能从现有页面进入预约流程。

### 1.2 任务目标

- 注册 `/appointment`、`/appointment/:doctorUsername`、`/appointments` 三条路由。
- 在 `AppHeader.vue` 增加「预约」菜单并正确高亮。
- 在首页与医生卡片提供预约入口，离线医生不可预约。

### 1.3 相关功能需求

- 功能需求：REQ-006
- 相关用户故事：故事 1、故事 2

## 2. 详细需求

### 2.1 功能需求

- 在 `src/router/index.ts` 新增路由：
  - `/appointment` → `Appointment`
  - `/appointment/:doctorUsername` → `AppointmentWithDoctor`
  - `/appointments` → `MyAppointments`
- 在 `src/components/AppHeader.vue` 的横向菜单中新增「预约」项，图标使用 `CalendarOutlined`，并扩展 `watch` 使 `/appointment` 与 `/appointments` 高亮该项。
- 在 `src/views/Home.vue` 增加「预约挂号」入口，跳转到 `/appointment`。
- 在 `src/views/Doctors.vue` 医生卡片中增加「预约挂号」按钮；`isActive: false` 时禁用，在线时跳转到 `/appointment/${doctor.username}`。

### 2.2 技术要求

- 继续采用 `createWebHistory` 路由模式，路由组件使用懒加载或与普通路由一致的静态导入方式。
- 图标从 `@ant-design/icons-vue` 引入，命名与现有图标一致。
- 页面跳转通过 `router.push()`，不在模板中硬编码完整 URL。

### 2.3 约束与限制

- 本任务只添加路由和入口，不实现页面内部逻辑；对应组件可先创建最小占位组件以保证构建通过。
- 不修改现有问诊和医生登录入口行为。

## 3. 实现方案

### 3.1 推荐方法

先注册路由并创建最小占位页面，再接入导航与卡片按钮，确保任何阶段构建都可通过。

### 3.2 实现步骤

1. 在 `src/views/` 创建三个最小占位组件：`Appointment.vue`（同时用于 `AppointmentWithDoctor`）、`MyAppointments.vue`。
2. 在 `src/router/index.ts` 注册三条路由。
3. 修改 `AppHeader.vue` 菜单与路径高亮逻辑。
4. 修改 `Home.vue` 与 `Doctors.vue` 入口。
5. 执行确定性校验：
   - `grep -E "path: '/appointment'|path: '/appointment/:doctorUsername'|path: '/appointments'" src/router/index.ts` 退出码为 0。
   - `grep -q "CalendarOutlined" src/components/AppHeader.vue` 退出码为 0。
   - `npm run build` 退出码为 0。

### 3.3 技术考虑

- `/appointment/:doctorUsername` 与 `/appointment` 共用 `Appointment.vue`，后续由 TASK-005 读取路由参数预选医生。
- 保持 `AppHeader.vue` 现有 `selectedKeys` 机制，避免引入新的导航状态。

### 3.4 项目上下文参考

- `.asdm/contexts/index.md`：路由与页面表
- `.asdm/contexts/standard-coding-style.md`：Vue 组件与模板规范

## 4. 验收标准

### 4.1 主要标准

- **标准 1**：三条路由注册成功。
  - 验证方式：grep 路由路径。
  - **验证工具**：grep（退出码 0）
- **标准 2**：导航菜单新增预约入口并高亮。
  - 验证方式：启动 `npm run dev` 后访问 `/appointment`，观察菜单高亮；同时执行构建。
  - **验证工具**：浏览器 + `npm run build`（退出码 0）
- **标准 3**：医生列表在线医生可进入预约页，离线医生按钮禁用。
  - 验证方式：打开 `/doctors` 检查按钮 `disabled` 状态。
  - **验证工具**：浏览器 + `npm run build`

### 4.2 边界情况

- 直接访问 `/appointment/:doctorUsername` 且用户名不存在时，占位页不应崩溃（后续 TASK-005 补充提示）。
- 移动端导航菜单收缩时，入口仍可访问。

### 4.3 负面测试

- 离线医生卡片不应出现可点击的预约按钮。
- 原有 `/consultation`、`/doctor/room/:username` 路由不受影响。

## 5. 依赖

### 5.1 任务依赖

- **依赖于**：无
- **阻塞**：TASK-005、TASK-006

### 5.2 外部依赖

- 库：vue-router 4、`@ant-design/icons-vue`
- 服务：无

### 5.3 前置条件

- 现有路由表与布局组件可正常构建。

## 6. 预估工作量

- **预估工时**：0.5 小时
- **复杂度**：低
- **风险**：低

### 6.1 工作量影响因素

- 涉及文件较多但改动均为入口级，逻辑简单。

## 7. 测试策略

### 7.1 自动化验证（必需）

- **构建验证**：`npm run build`
- **测试执行**：当前项目未配置测试框架，N/A。
- **代码质量**：当前项目无 lint 脚本，N/A。
- **类型检查**：由 `npm run build` 承担。
- **退出标准**：所有可执行验证命令退出码为 0。

### 7.2 单元测试

- 未配置测试框架，N/A。

### 7.3 集成测试

- 未配置自动化测试环境，N/A；通过路由跳转手动走查。

### 7.4 手动测试

- 依次点击导航「预约」、首页入口、在线医生卡片「预约挂号」，确认跳转目标正确。

## 8. 实现说明

- 占位页面仅用于保证构建通过，TASK-005 / TASK-006 将替换为完整实现。
- 菜单 key 可使用 `appointment`，与路径前缀匹配。

## 9. 风险与缓解

### 风险 1

- **描述**：新增菜单项导致窄屏导航溢出。
- **影响**：低
- **缓解**：沿用 Ant Design Vue 菜单自适应行为，并在 TASK-008 做响应式检查。

## 10. 交付物

- `src/router/index.ts` 中的三条预约路由
- `AppHeader.vue`、`Home.vue`、`Doctors.vue` 的入口改动
- 占位页面组件
- 验证日志：路由 grep 退出码 0、`npm run build` 退出码 0
