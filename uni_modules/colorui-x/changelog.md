# 更新日志

版本号遵循 semver；本文件随包发布，格式对齐 DCloud 插件市场的 `changelog.md`。

## 0.2.3（2026-12-14，表单、主题、弹层与输入能力）

### 新增与改进

- `cu-form` 增加字段注册、同步必填/最小值/最大值校验，以及 `validate`、`validateField`、`clearValidate` 方法；表单项展示对应错误信息。
- 主题层增加深色语义变量和品牌主色映射，预览页补普通与禁用输入样例。
- `cu-popup` 接入层级、安全区与过渡动画；保留宿主负责背景滚动锁的边界。
- `cu-input` 将占位样式、焦点、确认键、选区和键盘位置参数接入原生输入框。

### 验收与验证

- 用户确认四项功能已在微信开发者工具模拟器完成验收；本条记录不扩展为安卓编译通过或其他平台全量通过。
- 四项功能静态契约测试与原 Token 契约测试合计 10 / 10 通过；HBuilderX 5.39 微信工程 291 页编译成功。
- 安卓全工程编译仍受既有 `pages/bingo/bingo-method.uvue:43` 类型缺失阻断，不归因于本版本改动。
- 本次只记录源码版本与验收，不代表已发布到 npm 或插件市场。

## 0.2.2（2026-12-12，Token 与状态契约推进）

### 变更

- 主题 Token（设计令牌）新增组件层 CSS 变量回退别名，覆盖文字、表面、边框、主色、控件和透明度；22 个组件接入颜色变量，8 个组件接入透明度变量。
- `cu-button`、`cu-popup`、`cu-swiper` 建立组件层 Token 和状态契约，保留现有公共属性、事件、插槽和默认回退外观。
- `cu-swiper` 默认轮播指示器内联到父组件，保留 `indicator` 插槽以及 `line` / `dot` 模式，降低微信小程序分包依赖分析产生额外拆包的风险。
- 商品示例的数值属性与布尔属性按组件契约传值，购物车条目兼容普通对象和平台对象读取。

### 验证边界

- 静态 Token 契约与状态契约测试通过 9 / 9。
- HBuilderX 5.39 对 291 个页面执行微信编译成功。
- 安卓真机、微信模拟器逐组件视觉复验和主题变量覆盖复验不随本次版本记录为已完成，详见工作区台账。

## 0.2.1（2026-11-27，公开发布准备）

### 新增

- **图标字体随包**：`static/fonts/cu-icon.ttf`（85,304 B，296 枚字形，`cuIcon` 为字体族名，码点 `U+E000–U+E127`），`theme/icon.css` 的 296 条 `.cuIcon-*` 由空占位变为真实字形。`cu-icon` 对外 props（组件对外参数）仍是 `name` / `size` / `color` 三条，未增未改。
- `utils/icon-codepoints.uts`：由构建脚本生成的「图标名 → 码点」映射（`cuIconNames` / `cuIconGlyph`），`cu-icon` 按它取字形，**勿手改**；UTS 是 uni-app x 的类型脚本格式。
- **图标贡献管线随包**：`icons/`（图标源文件与清单目录）包含 296 个 SVG（矢量图形）及 `manifest.tsv`（制表符分隔的图标清单）、`report.tsv`（检查报告）、`CONTRIBUTING.md`（加图规则）、`NOTICE.txt`（改动声明）、`LICENSE-APACHE-2.0.txt`（图标许可文本）；`scripts/`（归一化、构建与检查脚本目录）随包提供。加一枚图标 = 改选择表与 `icon.css` 末尾一行，再跑三条命令过闸。
- 图形来源：Volcengine IconPark（图标素材库，<https://iconpark.oceanengine.com/official>），Apache License 2.0（开源许可协议）；逐枚对应关系记在 `icons/manifest.tsv` 的 `note` 列。

### 修复

- `cu-upload`：`capture` / `sizeType` 逐项判类型；非字符串元素忽略并一次性 `console.warn`，全非法时回落默认数组；不再抛 Kotlin（安卓开发语言）类型转换异常。

### 文档

- 随包新增 `LIMITS.md`：37 条限制标题 + 证据级 + 仓库完整清单指针；`files` 白名单同步加入。
- `README.md` 增「七件高频组件的已知行为缺口」表；补 4 件镜像 props（组件对外参数）、`cu-toast` 不自动隐藏、`cu-swiper` 的 `aspectFill`（保持宽高比铺满）限制。
- `cu-custom` 的 `bgImage` 真机实测结论（内联 `background-image` 不渲染、标题反白成白底白字）写入 `LIMITS.md` 第 15 条与 README 缺口表。

### 变更

- `package.json` 的 `files` 白名单由 11 项增至 **14 项**：新增 `static/`、`icons/`、`scripts/`。**`static/` 是硬依赖**：`@font-face`（字体加载规则）在 App / H5（HTML5 网页端）侧的 src 指向包内那份 TTF（字体文件），不进白名单则装包后图标全空。
- `@font-face` 分端两条 src：小程序走 `data:font/ttf;base64,…`（把字体数据直接内嵌进样式表），App / H5 走包内路径（省掉 113 KB 重复）。
- 既有 `LIMITS.md` 与仓库 `docs/01-交付与接入/限制说明.md` 第 17 条由「图标系统当前不可用」改判为「已落地，分端可用性按下方证据分别声明」。
- `package.json` / `manifest.json` 版本统一到 `0.2.1`（`versionCode` 201）；`engines.HBuilderX` 由 `>=4.31` 改为 `>=5.26`（唯一实测版本）。

### 分端可用性（截至本版，如实记录）

- H5（HTML5 网页端）：296 格逐格有墨（前进宽 > 0）实测通过，连带 12 页组件回归 108 个图标格全绿。
- Android（安卓 App 端）：组件与演示页已通过真机验收；图标字体的 296 格逐格显形尚未完成全量取证，**不据此承诺 Android 图标全量可用**。
- 微信小程序：编译产物侧已证（`app.wxss` 内恰一条 base64 `@font-face`，解码 85,304 B 与包内 TTF 逐字节一致）；真机显形未取证。
- iOS（苹果移动端）：已证 62 / 296 格有墨，剩余 234 格未取证；鸿蒙端未取证（无设备与编译记录）。

### 未随本版本发布

- 父子通道实现（`provide/inject` 探针结论见仓库台账）。
- App 图标 / 启动图 / `dcloudext`（插件市场元数据）。
- 蒸汽（Vapor）渲染模式编译与真机验证。

## 0.2.0（2026-10-25，alpha 前内部验证版）

### 变更

- 新增随包文件 `PROPS.md`：机械生成的异常 props 清单（零引用 / 空写 / 待核实），回答「哪些 prop 传了也不会被读取」；`files` 白名单同步加入。
- 版本口径统一：`package.json` 的 `version` 与 `manifest.json` 的 `versionName` 均为 `0.2.0`，`versionCode` 为 `200`；`engines.HBuilderX` 由 `^4.31` 改为 `>=4.31`（`^4.31` 在语义上排除了本机实测的 5.26）。
- 包内 `README.md` 按现量重写：91 组件 / 93 demo / 43 探针 / 36 条限制 / 148 路由，并新增「本版的 7 条降级」与「从其他组件库迁移」。

### 修复

- `cu-no-network`：保存 `uni.onNetworkStatusChange` 的监听 ID，在 `onUnmounted` 里 `offNetworkStatusChange` 注销并置 `alive=false` 作第二层短路；两处 `uni.getNetworkType` 补 `fail` 日志，失败时不改变遮罩判定。
- `cu-input`：失焦延时定时器保存 ID，重设前与卸载时 `clearTimeout`，快速失焦不再叠加定时器。
- `cu-code`：续跑时间戳的读 / 写 / 删三处存储调用包上 `try/catch`；读失败按无历史处理，写 / 删失败只记日志，不再中断 `onMounted`。
- `cu-upload`：`chooseImage` / `previewImage` 补 `fail` 日志；`cu-album` 的 `previewImage` 同样补日志。按 PRD 异常表第 1/6 行保持静默 —— 不 toast、不发事件、不改 `fileList`。
- `App.uvue`：新增 `onError` 全局错误日志入口，未捕获异常至少进控制台。

### 文档

- `docs/01-交付与接入/限制说明.md` 新增第 35 条：表单与组类的父子联动整体未接通（`cu-form` / `cu-form-item` / `cu-checkbox-group` / `cu-radio-group` / `cu-collapse`），并给出页面侧持有状态的 workaround；新增第 36 条：全局 `onUnhandledRejection` 在本机只有 App 生命周期选项声明，写成全局函数编译失败，未处理拒绝需逐 Promise 兜底。
- 8 张 demo 页抬头补降级说明（form / form-item / checkbox-group / radio-group / collapse / notify / transition / parse）；`cu-tag` 与 `cu-tabbar-item` 补图标字形不显形的说明。
- 从其他组件库迁移时先查 `PROPS.md`；全量 API 仍在仓库 `docs/01-交付与接入/组件文档.md`。

### 未随本版本发布

- 图标字体（当时 B5 授权未裁，`cu-icon` 仍为空壳）—— **后于 2026-11-01 落地，已并入本文件 0.2.1 条目**。
- 表单校验器与组类父子联动的实现（先在 v0.3 做 `provide/inject` 真编译探针）。
- iOS / 鸿蒙 / 微信小程序 / Web 端未实测，`package.json` 对应平台位保持未测。
- 蒸汽（vapor）模式编译、App 图标 / 启动图 / `dcloudext` 元数据。

## 0.1.0（2026-10-19，alpha 前内部验证版）

### 新增

- 主题层：`theme/token.scss`（色板 / 间距 / 字号 / 圆角 / 阴影 token，浅色底类名按 `.bg-<色>-light` 口径）、`base.css`（原子类）、`layout.css`（方格 `col-1…col-5` 与间距类）。
- 组件 77 个：波次 1 首批样板 5 个（`cu-button` `cu-tag` `cu-icon` `cu-cell` `cu-cell-group`）+ 波次 2 全量 72 个（弹层、表单、列表、导航、反馈、布局、媒体、时间线、Steps、Swiper 等 17 个 colorui 类族）。
- 73 个 demo 变体矩阵页（`pages/demo/*`，逐条 props 对照）与 36 个真机探针页（`pages/probe/*`），调试台首页 `pages/index/index` 收录全部入口。
- 示例工程页 1 个：`pages/sample/order-detail`（设备巡检工单详情，真实业务场景拼装，非组件堆砌）。
- 波次 4 · T4-A 组件 `cu-number-box`（步进器；上游参考实现 u-number-box 21 条自声明 + mixin 4 条 = 25 条 props，emits 7 条，具名插槽 3 个 minus/input/plus；配套 demo 页 `pages/demo/cu-number-box`）。

### 实测与限制（不是缺陷，是使用前提）

- `position: sticky` 在 App-Android 被编译器静默丢弃 ⇒ `cu-sticky` 退为静态容器，`cu-index-anchor` 不能靠 sticky 吸顶。
- `cu-popup` 侧向档（`left`/`right`）无默认宽，须经 `customStyle` 传 `width`。
- 点击态：`hover-class` 经真机证明在 App-Android（VDOM）生效、`:active` 不消费，故 `cu-button` 与 `cu-cell` 已按上游语汇补上按下态；其余件保持不带点击态（逐件补齐属对外契约变更，不在本版范围）。
- **文字色必须写在自己的 `<text>` 上**：`color` 挂在 `<view>` 上既不生效（每处一条运行期告警）也不向下继承，`bg-red` 这类深色底里的裸文字会渲成黑字（H5 / 小程序端相反是白字，两端观感不同）。本库的 `bg-*` / `line-*` 类逐字照抄上游色彩层，未擅自删改。
- 折叠 / 步骤 / 时间轴的状态指示改由真实节点承担：`cu-collapse-item` 箭头、`cu-steps-item` 完成态、`cu-timeline-item` 节点圆点不依赖图标字体，真机可辨。**这三处保持真实节点**（2026-11-01 字体落地后也不回退成图标）。
- `cu-swiper` 新增 `full` 档（铺满视口宽）。
- 本版不含字体文件，`cu-icon` 只有「图标名 + 类名映射」外壳，字形显示依赖使用者自备字体——**该限制已于 2026-11-01 解除**（自建 `cu-icon.ttf` 随包，已并入本文件 0.2.1 条目）。
- 单位只有 `rpx`；数字类 prop 为「px 语义 ×2」。
- 完整清单见仓库 `docs/01-交付与接入/限制说明.md`（24 条）与 `docs/04-测试与验收/实测记录/波次2-集成记录.md`。

### 未随本版本发布

- iOS / 鸿蒙 / 微信小程序 / Web 端**未实测**，`package.json` 对应平台位保持未测。
- 许可已声明：MIT（包内 `LICENSE`）。包名与插件 id 定为 `colorui-x`。本版图标字体**不随包分发**，`theme/icon.css` 只是类名映射——**2026-11-01 起该说法失效**，字体已自建并随包（已并入本文件 0.2.1 条目）。
