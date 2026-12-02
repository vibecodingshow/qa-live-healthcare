# 任务 PRD：患者预约管理页

**功能 ID**：FEAT-001-offline-appointment
**功能名称**：offline-appointment
**任务 ID**：TASK-006
**创建日期**：2026-12-02
**状态**：TODO
**语言**：zh

## 1. 任务概述

### 1.1 任务摘要

实现「我的预约」页面，患者可查看自己的预约列表、状态与就诊信息，并在规则允许时取消预约。

### 1.2 任务目标

- 按当前患者查询预约并按日期排序展示。
- 以中文状态标签展示四种预约状态。
- 仅允许取消未过期的 `pending` / `confirmed` 预约，并即时释放时段。

### 1.3 相关功能需求

- 功能需求：REQ-002、REQ-004、REQ-007、REQ-008
- 相关用户故事：故事 2

## 2. 详细需求

### 2.1 功能需求

- 页面路径 `/appointments`，组件 `src/views/MyAppointments.vue`。
- 未验证身份时显示提示与跳转 `/appointment` 的按钮，不展示他人预约。
- 已验证身份时通过 `store.getAppointmentsByPatient(currentPatient.id)` 获取列表，按 `date` + `timeSlot` 升序展示。
- 每条记录展示医生姓名、科室、日期、时段、事由、状态、提交时间；科室可通过医生 ID 查表获得。
- 状态标签映射：`pending` → 待确认（orange）、`confirmed` → 已确认（blue）、`completed` → 已完成（green）、`cancelled` → 已取消（default）。
- 取消按钮仅对 `pending` / `confirmed` 且就诊日期未过的预约显示；点击后使用 `a-popconfirm` 二次确认。
- 取消时显示 loading，调用 `store.cancelAppointment(id)`；成功 `message.success('预约已取消')`，失败 `message.error('该预约无法取消')`。
- 无预约时展示 `a-empty`「您还没有预约记录」。

### 2.2 技术要求

- 使用 Vue 3 `<script setup lang="ts">` 与 Ant Design Vue 组件。
- 派生数据使用 `computed`，排序不修改 store 数组本身（使用 `[...list].sort()`）。
- 日期比较使用 dayjs，格式与项目现有代码一致。

### 2.3 约束与限制

- 不提供编辑预约、改期或删除记录功能。
- 不实现持久化；刷新后回到种子数据。

## 3. 实现方案

### 3.1 推荐方法

参考 `Consultation.vue` 中「我的问题」列表结构，替换为预约卡片与状态标签。

### 3.2 实现步骤

1. 创建 `src/views/MyAppointments.vue` 并实现身份验证守卫。
2. 实现预约列表、状态映射与空状态。
3. 实现取消按钮、二次确认与 store 调用。
4. 执行确定性校验：
   - `grep -q "cancelAppointment" src/views/MyAppointments.vue` 退出码为 0。
   - `grep -q "getAppointmentsByPatient" src/views/MyAppointments.vue` 退出码为 0。
   - `npm run build` 退出码为 0。

### 3.3 技术考虑

- 科室信息通过 `store.state.doctors.find(...)` 获取，找不到时显示 `—`。
- 取消成功后列表即时更新，因为 store 修改的是 reactive 对象。

### 3.4 项目上下文参考

- `.asdm/contexts/standard-coding-style.md`：组件与状态规范
- `.asdm/contexts/data-models.md`：预约状态与查询方法
- `src/views/Consultation.vue`：列表展示参考

## 4. 验收标准

### 4.1 主要标准

- **标准 1**：患者登录后能看到自己的预约记录，不显示其他患者记录。
  - 验证方式：分别使用 `赵明` 与其他患者身份验证，对比列表；同时执行构建。
  - **验证工具**：浏览器 + `npm run build`（退出码 0）
- **标准 2**：取消成功后状态变为 `cancelled` 且取消按钮消失。
  - 验证方式：点击取消并确认后观察状态标签；刷新前再次进入预约页确认时段恢复可选。
  - **验证工具**：浏览器 + `npm run build`
- **标准 3**：构建通过。
  - 验证方式：`npm run build`
  - **验证工具**：vue-tsc + Vite（退出码 0）

### 4.2 边界情况

- 预约列表为空：显示空状态。
- 日期已过的 `pending` 预约：显示状态但不显示取消按钮。
- 医生记录被移除时科室显示占位符，不抛错。

### 4.3 负面测试

- `completed` / `cancelled` 预约不显示取消按钮。
- 未验证身份直接访问 `/appointments` 不展示任何预约数据。

## 5. 依赖

### 5.1 任务依赖

- **依赖于**：TASK-001、TASK-003、TASK-004
- **阻塞**：TASK-008

### 5.2 外部依赖

- 库：Vue 3、vue-router、Ant Design Vue、dayjs
- 服务：无

### 5.3 前置条件

- `/appointments` 路由已注册，`cancelAppointment` 已实现。

## 6. 预估工作量

- **预估工时**：1.5 小时
- **复杂度**：中
- **风险**：低

### 6.1 工作量影响因素

- 状态标签与取消条件较多；日期比较需与 dayjs 格式保持一致。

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

- 未配置自动化测试环境，N/A；通过浏览器手动验证取消闭环。

### 7.4 手动测试

- 验证种子数据中 `apt001`（pending）、`apt002`（confirmed）可取消，`apt003`（completed）、`apt004`（cancelled）不可取消。

## 8. 实现说明

- 状态标签颜色使用 Ant Design Vue 的 `a-tag`，不新增自定义色值。
- 取消按钮使用 `a-popconfirm`，文案简洁中文。

## 9. 风险与缓解

### 风险 1

- **描述**：日期比较因时区导致边界日判断错误。
- **影响**：低
- **缓解**：统一使用 `dayjs(date).isBefore(dayjs().startOf('day'))` 判断已过期。

## 10. 交付物

- `src/views/MyAppointments.vue` 完整实现
- 验证日志：`npm run build` 退出码 0、方法引用检查退出码 0
