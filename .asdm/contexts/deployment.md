# 部署配置

## 概览

本文档描述 `qa-live-healthcare` 的部署方式。**当前项目没有任何容器化、CI/CD、环境配置或云端部署脚本**；`npm run build` 产出的 `dist/` 是可直接托管的静态站点。

文中明确区分两类内容：

- **当前状态**：仓库中实际存在的命令与配置。
- **建议方案（未实施）**：若要将原型部署为可访问站点，推荐的做法。

关联文档：[`index.md`](./index.md)、[`architecture.md`](./architecture.md)、[`standard-project-structure.md`](./standard-project-structure.md)。

## 部署架构

```mermaid
flowchart LR
    U[用户浏览器] --> H[静态托管服务 / CDN]
    H --> I[index.html]
    H --> A[dist/assets JS + CSS]
    A --> APP[Vue 应用]
    APP --> R[vue-router 客户端路由]
    APP --> S[内存 store + JSON 种子数据]
    APP -.-> E[外部图片 pexels.com]
```

| 组件 | 当前状态 | 说明 |
|---|---|---|
| 静态托管服务 | 未配置 | 任意静态站点托管均可（Nginx、对象存储 + CDN、Netlify/Vercel 等） |
| `dist/` 产物 | 由 `npm run build` 生成 | `index.html` + `assets/` + `public/vite.svg` |
| 浏览器运行时 | 必需 | Vue 3 应用完全在浏览器中运行 |
| 后端服务 | 不存在 | 无 API、无数据库、无缓存、无消息队列 |
| 外部资源 | 存在 | 医生头像与首页图片引用 `images.pexels.com`，依赖公网访问 |
| HTTPS / 域名 | 未配置 | 由所选托管平台提供 |

## 构建产物

```bash
npm install       # 安装依赖（依据 package-lock.json）
npm run build     # vue-tsc -b && vite build
npm run preview   # 本地预览构建产物
```

- 构建命令先执行 `vue-tsc -b` 类型检查，再执行 `vite build`；类型错误会导致构建失败。
- 产物目录：`dist/`（已被 [`.gitignore`](../../.gitignore) 忽略）。
- `public/` 下的文件原样复制到产物根目录，如 `/vite.svg`。
- [`vite.config.ts`](../../vite.config.ts) 目前只注册 `@vitejs/plugin-vue`，未配置 `base`、代理、别名或构建分块。
- Vite `base` 默认 `/`：应用应部署在域名根目录；部署到子路径必须先配置 `base`，否则资源 404。

## 环境配置

| 环境 | 启动方式 | 访问地址 | 配置文件 |
|---|---|---|---|
| 本地开发 | `npm run dev` | Vite 默认 `http://localhost:5173` | `vite.config.ts`（未配置端口） |
| 本地预览 | `npm run preview` | Vite 默认 `http://localhost:4173` | 构建产物 `dist/` |
| 静态托管 | 未配置 | 取决于托管平台 | 无环境配置文件 |

- 仓库中不存在 `.env`、`.env.development`、`.env.production` 或 `config/` 目录。
- 若引入环境变量，应使用 Vite 约定：变量名以 `VITE_` 开头，通过 `import.meta.env` 读取。
- 无密钥管理需求：当前没有后端密钥；但明文医生密码存在于 [`doctor-user-list.json`](../../src/data/doctor-user-list.json) 中，会被打包进产物。

## 部署流程

### 当前流程（手动）

```mermaid
flowchart LR
    A[本地修改代码] --> B[npm run build]
    B --> C{类型检查与构建通过?}
    C -->|否| A
    C -->|是| D[生成 dist/]
    D --> E[手动上传到静态托管]
    E --> F[浏览器验证页面与深层链接]
```

### 建议流程（未实施）

```mermaid
flowchart LR
    A[代码提交] --> B[CI: npm ci]
    B --> C[CI: npm run build]
    C --> D[上传 dist/ 为构建产物]
    D --> E[部署到静态托管 / CDN]
    E --> F[SPA fallback 校验]
    F --> G[冒烟测试: 首页 / 登录 / 问诊]
```

当前没有测试脚本、lint、安全扫描、自动化流水线或回滚策略；上述 CI 流程需要在引入测试框架与托管平台后建立。

## 静态托管配置建议（未实施）

路由使用 `createWebHistory()`（见 [`src/router/index.ts`](../../src/router/index.ts)），因此直接访问 `/doctor/room/dr-zhang-wei` 等深层链接时，托管服务必须把未知路径回退到 `index.html`，由前端路由接管。

Nginx 示例：

```nginx
server {
  listen 80;
  server_name example.com;
  root /usr/share/nginx/html;
  index index.html;

  location / {
    try_files $uri $uri/ /index.html;
  }
}
```

其他平台等价配置：

- Netlify：`/*  /index.html  200`（`_redirects`）
- Vercel： rewrite 到 `/index.html`
- 对象存储静态网站：配置「错误文档」为 `index.html`（注意部分平台仅对 404 生效，需实测深层链接）

## 安全与部署注意事项

- 医生密码明文写在 JSON 中并会随前端产物分发，**不可用于真实生产环境**；上线前必须改为服务端认证与哈希存储。
- 所有业务数据在浏览器内存中，刷新即丢失；没有数据库备份或恢复需求。
- 无服务端日志、监控指标、熔断限流配置；HTTPS 由托管平台提供，仓库内无证书配置。
- 页面标题仍为模板默认值 `Vite + Vue + TS`（见 [`index.html`](../../index.html)），上线前应修改。
- 远程图片来自 `images.pexels.com`，需确认目标网络可访问，或改为本地资源。

## 监控、日志与备份

当前均不适用：

| 领域 | 现状 | 说明 |
|---|---|---|
| 应用日志 | 无 | 仅浏览器控制台输出；未接入前端错误上报 |
| 指标监控 | 无 | 无服务端、无 `/metrics` 端点 |
| 告警 | 无 | 未配置 |
| 备份 / 恢复 | 无 | 无持久化数据；源码与种子数据即「备份」 |
| 审计 | 无 | 无操作记录 |

若后续接入后端与持久化存储，需重新制定日志、监控、备份与恢复方案，并同步更新本文档。

## 部署检查清单

部署前：

- [ ] `npm install` 成功，`npm run build` 通过类型检查与构建
- [ ] 检查 `dist/` 中存在 `index.html` 与 `assets/`
- [ ] 确认部署路径与 Vite `base` 一致（根路径或已配置子路径）
- [ ] 确认托管服务已配置 SPA fallback
- [ ] 移除或替换演示用明文密码数据
- [ ] 更新 [`index.html`](../../index.html) 的标题与 `lang` 属性

部署后：

- [ ] 访问 `/` 首页正常显示
- [ ] 访问 `/doctors`、`/doctor/login` 正常
- [ ] 直接访问并刷新 `/consultation/dr-zhang-wei` 不出现 404
- [ ] 医生登录 `dr-zhang-wei` / `123456` 可进入诊室（原型验收）
- [ ] 图片资源可加载、控制台无资源 404

## 故障排查

| 现象 | 可能原因 | 处理 |
|---|---|---|
| 深层链接刷新后 404 | 未配置 SPA fallback | 按上文配置回退到 `index.html` |
| 页面空白且资源 404 | `base` 与部署路径不匹配 | 在 `vite.config.ts` 中设置正确 `base` |
| `npm run build` 失败 | TypeScript 类型错误 | 根据 `vue-tsc` 报错修复类型 |
| 医生/患者数据刷新后重置 | 内存态设计 | 原型预期行为；接入持久化后再改变 |
| 头像图片不显示 | 外部图片域名不可达 | 换成本地 `src/assets/` 资源 |
| 页面标题仍是 `Vite + Vue + TS` | 未修改 HTML 模板 | 更新 `index.html` |

---

*本文档由 context-builder 工具集维护；当构建脚本、托管方式或环境配置变化时，请使用 `/asdm-context-update` 保持同步。*
