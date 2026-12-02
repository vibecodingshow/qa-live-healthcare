# 任务清单：FEAT-001-offline-appointment

**功能 ID**：FEAT-001-offline-appointment
**功能名称**：offline-appointment
**创建日期**：2026-12-02
**最后更新**：2026-12-02
**语言**：zh

## 汇总

| 任务总数 | TODO | 进行中 | 已完成 | 阻塞 | 已取消 |
|---|---|---|---|---|---|
| 9 | 9 | 0 | 0 | 0 | 0 |

## 任务登记表

| 任务 ID | 任务名称 | 状态 | 任务 PRD | 依赖 | 预估工时 | 创建日期 | 更新日期 |
|---|---|---|---|---|---|---|---|
| TASK-001 | 预约数据模型与种子数据 | TODO | [TASK-001-appointment-data-model-prd.md](./TASK-001-appointment-data-model-prd.md) | 无 | 1 小时 | 2026-12-02 | 2026-12-02 |
| TASK-002 | 预约查询与可用时段方法 | TODO | [TASK-002-appointment-query-methods-prd.md](./TASK-002-appointment-query-methods-prd.md) | TASK-001 | 1.5 小时 | 2026-12-02 | 2026-12-02 |
| TASK-003 | 预约新增与状态流转方法 | TODO | [TASK-003-appointment-mutation-methods-prd.md](./TASK-003-appointment-mutation-methods-prd.md) | TASK-001, TASK-002 | 1.5 小时 | 2026-12-02 | 2026-12-02 |
| TASK-004 | 预约路由与导航入口 | TODO | [TASK-004-appointment-routes-and-entry-points-prd.md](./TASK-004-appointment-routes-and-entry-points-prd.md) | 无 | 0.5 小时 | 2026-12-02 | 2026-12-02 |
| TASK-005 | 患者预约提交页 | TODO | [TASK-005-patient-appointment-booking-prd.md](./TASK-005-patient-appointment-booking-prd.md) | TASK-001, TASK-002, TASK-004 | 2 小时 | 2026-12-02 | 2026-12-02 |
| TASK-006 | 患者预约管理页 | TODO | [TASK-006-patient-appointment-management-prd.md](./TASK-006-patient-appointment-management-prd.md) | TASK-001, TASK-003, TASK-004 | 1.5 小时 | 2026-12-02 | 2026-12-02 |
| TASK-007 | 医生端预约管理区 | TODO | [TASK-007-doctor-appointment-management-prd.md](./TASK-007-doctor-appointment-management-prd.md) | TASK-001, TASK-003 | 1.5 小时 | 2026-12-02 | 2026-12-02 |
| TASK-008 | 交互反馈与响应式样式 | TODO | [TASK-008-appointment-ux-and-responsive-styles-prd.md](./TASK-008-appointment-ux-and-responsive-styles-prd.md) | TASK-005, TASK-006, TASK-007 | 1 小时 | 2026-12-02 | 2026-12-02 |
| TASK-009 | 上下文同步与构建验证 | TODO | [TASK-009-context-sync-and-build-validation-prd.md](./TASK-009-context-sync-and-build-validation-prd.md) | TASK-008 | 1 小时 | 2026-12-02 | 2026-12-02 |

**任务数量校验**：共 9 个任务，不超过 10 个，符合功能 PRD 第 7.5 节的任务数量约束。

**状态说明**：TODO → IN PROGRESS → DONE；遇到阻塞时使用 BLOCKED，取消时使用 CANCELLED。任务 PRD 已基于当前 `feature-prd.md` 重新生成，任务尚未开始执行。

**拆解依据**：功能 PRD 第 7 章「任务拆解原则」与第 7.6 节建议任务清单；所有任务均可通过 `npm run build`（`vue-tsc -b && vite build`）做确定性验证，当前项目未配置测试框架与 lint 脚本。
