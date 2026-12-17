# ColorJS-X

[简体中文](README.md) · [English](README.en.md)

**uni-app x 业务起步框架**：把应用配置、网络请求、会话、路由守卫、发布前检查这些每个项目都要搭一遍的地基先做好，你只写业务页面和接后端。默认使用内置基础样式，需要时可启用随包附带的 [ColorUI-X 组件库](uni_modules/colorui-x/)。

> **内置 ColorUI-X 组件库**：本框架随包附带 ColorUI-X 0.2.3（`uni_modules/colorui-x/`，91 个组件 + 296 枚图标）。需要现成 UI 组件时直接启用即可，无需额外安装。组件库单独使用、单独维护，详见其官网 [www.colorui.cn](https://www.colorui.cn)。

接口约定见[接口目录说明](api/README.md)，配置入口见[应用配置入口](config/app.uts)。详细的 ColorJS-X 开发手册与配置参考仅在 ColorUI 合并工作区的 `docs/` 中提供；单独克隆本仓库或安装 npm 包时不包含这两份文件。

- 官网：https://www.colorjs.cn
- 源码仓库：[GitHub 主仓库](https://github.com/jianweie/ColorJS-X) · [Gitee 备用入口](https://gitee.com/jianweie/ColorJS-X)
- 版本：`0.1.1` · [npm 官方仓库](https://registry.npmjs.org/colorjs-x/0.1.1)

## 能帮你省掉什么

- **配置即切换**：一套业务代码，改配置就换应用形态，不用改页面。
- **唯一网络出口**：全工程只有 `utils/request.uts` 一处发请求，模拟数据和远端请求走同一个回调契约，方便联调前后端。
- **登录态内置**：支持模拟登录、专业版演示、配置化账号密码登录，令牌存取、过期判断都封装好。
- **路由守卫**：受保护页未登录自动拦到登录页，登录后回到原目标。
- **发布前检查**：一条命令跑发布门禁，防止拿模拟配置发出去。

## 安装与运行

### 通过 npm 安装

在一个空的下载目录中运行以下命令。需要 Node.js 和 npm（包管理工具）。

```bash
npm install colorjs-x@0.1.1 --registry=https://registry.npmjs.org/
node -e "const fs = require('node:fs'); const target = '../my-colorjs-app'; if (fs.existsSync(target)) throw new Error('my-colorjs-app already exists'); fs.cpSync('node_modules/colorjs-x', target, { recursive: true })"
```

1. 用 HBuilderX 导入下载目录旁边的 `my-colorjs-app/`。该目录下直接包含 `App.uvue`、`manifest.json` 和 `pages.json`。若同名目录已存在，命令会停止，请先选一个新的项目目录名。
2. 首次试跑前，在 `config/app.uts` 选择 `account.uts` 或 `content.uts` 模拟配置；默认装配的 `release.uts` 使用远端数据，需要配置可用的后端。
3. 运行到 Android 真机或微信开发者工具。项目已经附带可选的 ColorUI-X 组件。

### 从源码安装

从 GitHub 下载并解压 [v0.1.1 源码 ZIP](https://github.com/jianweie/ColorJS-X/archive/refs/tags/v0.1.1.zip)，把包含 `manifest.json` 的当前仓库根目录导入 HBuilderX。配置与运行步骤同上。源码仓另提供测试和发布检查，见「本地检查」。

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

以下命令在**源码仓库根目录**执行。测试用例与发布检查脚本只随源码提供。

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

- 自动化测试 125 项全通过。
- 正式配置（prod + 远端 + 账号密码登录）已完成 Android 真机与微信手机真机登录验收。
- 六页蒸汽模式 Android 编译通过。
- iOS 未实测。

## 文档

从[应用配置入口](config/app.uts)查看当前配置，从[接口目录说明](api/README.md)了解业务接口的组织方式。
