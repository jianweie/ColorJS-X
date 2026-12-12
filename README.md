# ColorJS-X

**uni-app x 业务起步框架**：把应用配置、网络请求、会话、路由守卫、发布前检查这些每个项目都要搭一遍的地基先做好，你只写业务页面和接后端。UI 组件库可选——默认用内置极简能力，需要时再接 [ColorUI-X](https://gitee.com/jianweie/ColorUI-X)。

> **内置 ColorUI-X 组件库**：本框架随包附带完整的 [ColorUI-X](https://www.colorui.cn) 组件库（`uni_modules/colorui-x/`，91 个组件 + 296 枚图标）。需要现成 UI 组件时直接启用即可，无需额外安装。组件库单独使用、单独维护，详见其官网 [www.colorui.cn](https://www.colorui.cn)。

- 官网：https://www.colorjs.cn
- 仓库：https://gitee.com/jianweie/ColorJS-X

## 能帮你省掉什么

- **配置即切换**：一套业务代码，改配置就换应用形态，不用改页面。
- **唯一网络出口**：全工程只有 `utils/request.uts` 一处发请求，模拟数据和远端请求走同一个回调契约，方便联调前后端。
- **登录态内置**：支持模拟登录、专业版演示、配置化账号密码登录，令牌存取、过期判断都封装好。
- **路由守卫**：受保护页未登录自动拦到登录页，登录后回到原目标。
- **发布前检查**：一条命令跑发布门禁，防止拿模拟配置发出去。

## 快速开始

1. 把本仓库根目录导入 HBuilderX（项目类型是 uni-app x）。
2. 在仓库根跑自检：

```bash
npm install
npm run check:config
npm run test:all
```

3. 在 `config/app.uts` 选择配置变体（见下），然后运行到 Android 真机或微信开发者工具。

## 配置变体

配置统一收在 `config/`，入口 `config/app.uts` 决定当前用哪个变体：

| 变体 | 数据 | 登录 | 适合 |
|---|---|---|---|
| `release.uts` | 远端 | 配置化账号密码 | 正式发布（默认装配） |
| `account.uts` | 模拟 | 模拟登录 | 搭业务时的起步演示 |
| `content.uts` | 模拟 | 匿名 | 公开内容应用 |
| `pro.uts` / `password-pro.uts` | 远端 | 专业版 / 通用账号密码 | 接演示后端联调 |

配置不按 `env` 自动挑选，App 启动只读 `config/app.uts` 实际装配的那份。默认装配是正式发布配置（prod + 远端 + 账号密码登录）。

## UI 组件库（可选）

ColorJS-X 不强制依赖 ColorUI-X。框架自带一套极简内置能力（存储、页面跳转、主题占位、基础样式），删掉 `uni_modules/colorui-x/` 目录也能正常编译运行。

### 用 ColorJS-X 内置能力（默认）

默认 `config/app.uts` 里的配置变体 `ui.provider` 都是 `builtin`，App 启动只加载内置极简主题和基础样式。业务页面自己写样式即可，不依赖任何组件库。

### 接入 ColorUI-X 组件库

1. 保留 `uni_modules/colorui-x/` 目录（默认已带）。
2. 把当前变体的 `ui.provider` 改成 `colorui-x`。
3. 按需在 `App.uvue` 的全局样式里加载 colorui-x 的主题样式（把内置的 `@import './theme/base.css'` 换成 colorui-x 的 `theme/*.css`），并把 `initTheme` / `initLocale` 换成 colorui-x 的 `store/theme.uts` / `store/locale.uts`。
4. 业务页面即可使用 `cu-` 前缀组件。

### 删除 ColorUI-X

直接删掉 `uni_modules/colorui-x/` 目录即可。框架代码不 import 该目录，删完照常编译、测试、运行，只是少了那一套组件与完整主题能力。想再接回来，把目录放回原位并按上面步骤改回 `colorui-x` 即可。

## 目录结构

```
pages/         业务页面
api/           业务接口（页面不直接调 uni.request）
config/        应用配置与配置变体
types/         应用配置、请求、会话等类型
utils/         网络请求、存储、页面跳转等内置工具
stores/        会话、主题、多语言等全局状态
router/        路由守卫与访问控制
services/      配置规则、认证策略等
theme/         内置极简全局样式
tests/         结构校验与行为测试
uni_modules/   colorui-x 组件库（可选，可整目录删除）
```

## 本地检查

在仓库根目录执行。`npm` 是 Node.js 的包管理工具。

```bash
npm install
npm run check:config
npm run test:all
```

发布前另跑 `npm run release:check`。注意 HBuilderX 的 App（原生应用）端发布菜单不会自动执行该检查。

## 代码边界

- 业务页面放 `pages/`，业务接口放 `api/`，页面不直接调用 `uni.request`。
- 全工程唯一网络出口是 `utils/request.uts`，模拟数据也走这个出口。
- 框架自身代码不 import `uni_modules/colorui-x/**`，该目录可整目录删除；若保留并接入，按「UI 组件库」一节操作。

## 验证状态

- 自动化测试 123 项全通过。
- 正式配置（prod + 远端 + 账号密码登录）已完成 Android 真机与微信手机真机登录验收。
- 六页蒸汽模式 Android 编译通过。
- iOS 未实测。

## 文档

详细文档 `ColorJS-X-开发者手册.md` 与 `ColorJS-X-配置参考.md` 在 ColorUI 合并工作区的 `docs/` 中提供，本仓库只放代码，不重复放置。
