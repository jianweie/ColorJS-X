# ColorUI-X

> 版本 **0.2.3**。已验证端：**App-Android**（真机）、**Web / H5**（Chrome 及安卓默认浏览器，2026-12-03 全量）与**微信小程序**（可编译，示例工程已完成手机实机主链路验证）；iOS、鸿蒙未实测。图标在手机实机上的全量显形未验，开发者工具模拟器已全量验过。`package.json` 平台位只勾已测项。
>
> 现量：**91 个组件 / 93 个 demo 变体矩阵页 / 55 个真机探针页 / 37 条限制**。

## 这是什么

融合经典配色视觉语汇（配色、方格、圆角、阴影、间距类）与主流组件库的组件语义（props / 事件 / slot 契约），用 uni-app x 的 `.uvue` / `.uts` 重写的一套 UI 组件库。

每一个组件都要求过三道闸才算交付：真编译器零非探针 ERROR、静态闸（禁非法单位 / `optionsAPI` / css 伪类 / style 内字面 hex）、真机逐屏截图对照。

## 安装

- **HBuilderX 插件市场**：导入后组件走 easycom 自动解析，页面里**不要写 import**。
- **npm**：`uni_modules/colorui-x/` 整目录即包体，安装后置于工程的 `uni_modules/` 下。

```
your-project/
└── uni_modules/
    └── colorui-x/
        ├── components/cu-*/
        ├── theme/            # token.scss + base.css + layout.css …
        └── LIMITS.md         # 随包限制摘要
```

主题层需要在 `App.uvue` 里 `@import` 全局样式（本包写法：`uni_modules/colorui-x/theme/base.css` 与 `layout.css`），组件内样式各自 `@import '…/theme/token.scss'`。

### `icons/` 与 `icons-vendor/` 的分工

包里你能看到的图标资产分两处，**运行时用到的只有 `icons/`，`icons-vendor/` 是开发期选源用的上游缓存，不随包、不进编译产物、项目跑起来也不加载它**：

| 目录 | 是什么 | 随不随包 | 运行时是否加载 |
|---|---|---|---|
| `icons/` | 296 枚已归一化的 SVG 字形 + 许可声明（`LICENSE-APACHE-2.0.txt` / `NOTICE.txt`）；`cu-icon.ttf` 字体、`theme/icon.css` 字体块都由它派生 | 随包（许可声明必须随包分发） | 是（字体经 `static/fonts/cu-icon.ttf` 加载） |
| `icons-vendor/` | 上游 IconPark 的原始数据 `iconpark/icons.json`（2,658 枚完整 SVG，约 3 MB），供「加图标」时 `icon-normalize.mjs --find` 选源与归一化时读上游用 | **不随包**（不在 `files` 白名单，只存于源码仓） | 否 |

一句话：`icons-vendor/` 是「上游原料仓库」，`icons/` 是「归一化成品」。使用方装包后只会见到 `icons/`；需要加图标时请直接从 [IconPark 官网](https://iconpark.oceanengine.com/official) 按同名图标取 SVG，无需也不应该依赖 `icons-vendor/`（它只在源码仓的开发环境里存在）。

### 业务页面源码（不在本包内）

电商、抽奖、促销页面的源码随 ColorUI-X 源码仓的演示工程提供，不随本包分发，也不单独发 npm 包。需要时从源码仓拷 `pages/shop/`、`pages/shop-order/`、`pages/bingo/`、`pages/promo/` 到自己工程，连带各目录下的 `components/`、`theme/`、`utils/`、`store/`、`locale/`、`examples/` 一起拷；业务页面用相对路径就近引用这些文件。

## 先用这三件打底

| 组件 | 为什么先写它 |
|---|---|
| `cu-button` | 5 档 `type` × 4 档 `size` × 2 档 `shape`，真机按色渲染，`plain`/`hairline`、默认插槽、`@click` 回传均已验证 |
| `cu-cell` / `cu-cell-group` | 列表页与表单页的骨架；`@click` 载荷（`UTSJSONObject`，取字段用 `getString`）、`disabled` 条目点击无反应、`url` 的 `navigateTo` / `redirectTo` 两条分支都过了真机 |
| `cu-popup` / `cu-modal` | 弹层族（含 `cu-overlay`、`cu-toast`、`cu-notify`、`cu-action-sheet`）的 `position: fixed` 与 `z-index` 分层已过真机 13 张本体页判定 |

## 使用前必读：本版的 7 条降级

这七条不是「用法没写对」，是当前版本的已知边界。写页面前先读：

1. **图标已随包（296 枚自建字体），但显形与端相关**：`static/fonts/cu-icon.ttf` + `theme/icon.css` + `utils/icon-codepoints.uts` 三件齐发，`cu-icon` 不再是空壳，`cu-cell` 右箭头、`cu-tabbar-item` 图标位、`cu-tag` 关闭叉都有字形。**前提是使用侧把 `theme/icon.css` 装进全局样式**（`App.uvue` 的 `<style>` 里 `@import './uni_modules/colorui-x/theme/icon.css';`，本库不自动注入），没装则全端空白。已实测：H5 逐格出形；小程序编译产物内是 base64 `@font-face`（真机显形未验证）。**Android 真机与 iOS / 鸿蒙未验证**（Android 被同仓另一模块的编译阻塞挡住，非图标本身），跨端页面请把图标位当「有尺寸的位置」排版，别把显形当验收前提。
2. **表单与组类的父子联动整体未接通**（限制 35）：`cu-form` / `cu-form-item` 校验器不执行、`errorMessage` 恒空；`cu-checkbox-group` / `cu-radio-group` 的组级 `value` / `change` 不生效；`cu-collapse` 的 `value` / `accordion` / `change` 不生效。状态请由页面持有，逐子件显式传 props / 收回调，把这 5 件当布局容器用；此外 `cu-dropdown` / `cu-tabbar` / `cu-steps` / `cu-toast` 的父级同名 props 同样只声明不消费，这四件也必须逐子件传值 + 页面自持状态。
3. **三件反馈/过渡类只有降级形态**：`cu-notify` 的 `duration` 未消费（无自动收起，显隐由 `show` 控制）；`cu-transition` 的 6 条生命周期事件不触发，只作 `v-if` 壳；`cu-parse` 只渲染 `rich-text` 认的节点，不解析任意 HTML；`cu-toast` 无自动隐藏、无全局调用，`duration` 不生效，显隐与定时关闭都由页面控制。
4. **函数型 props 是空写**：`formatter` / `filter` / `beforeRead` 在当前实现里不会被调用。列 / 格子文案定制改走 `customList`，上传前置校验改走 `@beforeRead` 事件（限制 29）。
5. **`customClass` 在 App 端读不到效果**：组件根上页面类名走 `class` 属性有效、样式走 `customStyle` 有效，唯独塞进 `customClass` 字符串无效（限制 25）。自定义类请直接写在组件标签的 `class` 上。
6. **5 件组件根自带 `flex: 1`**：`cu-input` / `cu-list` / `cu-popup` / `cu-tabbar-item` / `cu-textarea` 会吞掉使用侧显式 `height`；定高 / 定宽时在 `customStyle` 里把 flex 三分量同传回 `0 0 auto`，或由外层普通容器给尺寸（限制 26）。
7. **触摸与滚动有两条硬边界**：`cu-index-list` 的 `scroll-into-view` 在 App 端不产生滚动（只高亮不定位，限制 32）；`@touchmove.stop.prevent` 编译得过但阻断不了页面滚动，防穿透要在页面侧关滚动（限制 34）。

## 另五条平台限制

这五条同样是真机量出来的：

1. **`position: sticky` 在 App-Android 不生效** —— 编译器不报错，规则被静默丢弃。`cu-sticky` 因此退为静态容器，`cu-index-anchor` 不能靠 sticky 吸顶；要吸顶请自行用 `fixed` + 占位盒 + 滚动监听（本库不提供）。
2. **`cu-popup` 侧向档（`left`/`right`）没有默认宽** —— 抽屉宽 = 内容单行固有宽，**必须**经 `customStyle` 传 `width`（如 `customStyle="width: 480rpx"`，真机量得恰好 840px）。
3. **单位只有 `rpx`**，`px` 语义在本仓一律按 ×2 落 `rpx`；`upx` 不接受。组件的 `size` / `fontSize` / `height` 这类数字 prop 是「px 语义 ×2」，写文档时按这条换算。
4. **`color` 只能写在自己会显字的节点上** —— 挂在 `<view>` 上既不生效（每处一条运行期告警）也不向下继承，所以 `<view class="bg-red">` 里的裸 `<text>` 渲成**黑字**（H5 / 小程序端仍是白字，同一份写法两端观感不同）。文字色请写成 `bg-*` 配 `<text class="text-white">`（限制 24）。
5. **`cu-swiper` 的 `aspectFill` 档不能同时铺满与分页** —— 给显式宽后内置 `swiper` 不分页；要铺满用 `full` 档，代价是不保比例（限制 22）。

点击态用 `hover-class`（App-Android VDOM 真机实测生效），`:active` 在 App 端不消费 —— 本库的 `cu-button` / `cu-cell` 已按此补齐。

## 七件高频组件的已知行为缺口

| 组件 | 现状 | 替代写法 |
|---|---|---|
| `cu-link` | 只 `emit('click')`，不执行跳转（`url` / `linkType` 不消费） | 在 `@click` 里自行 `uni.navigateTo` / `redirectTo` |
| `cu-image` | `load` / `error` 事件声明但永不触发，无加载态 / 错误态 | 外层自绘骨架与兜底图，或换原生 `<image>` |
| `cu-scroll-list` | 指示条只保留宽度与激活色，不随滚动位移 | 需要真实进度请页面自绘进度条 |
| `cu-steps` | 父级 `current` 不消费 | 逐 `cu-steps-item` 传 `status` |
| `cu-tabbar` | 父级 `value` / `change` 不消费 | 逐 `cu-tabbar-item` 传 `active`，`@click` 自行回写 |
| `cu-toast` | 无自动隐藏、无全局调用，`duration` 不生效 | 页面用定时器控制 `show` |
| `cu-custom` | `bgImage` 的内联 `background-image` 在 App 端不渲染（真机采样 0 非白像素），标题反白 ⇒ 白底白字（限制 15） | 用 `bgColor` 类名，或页面里用原生 `<image>` 叠层 |

完整的 37 条限制摘要见包内 `LIMITS.md`。

## 组件 API

组件的 props / 事件 / slot 以源码 `defineProps` 声明为准；每个 prop 上方都有中文说明。组件标签用法见各组件目录下的 `.uvue` 文件。

## 许可

本包以 **MIT License** 发布，全文见包内 `LICENSE`；第三方来源与许可全文见包内 `THIRD-PARTY-NOTICES.md`。

本包的视觉风格参考了第三方开源设计语言的通用视觉语汇（配色、尺寸、圆角、阴影、间距等），组件 API 契约参照了主流组件库的通行设计；均为按规格重写，未复制第三方源码（样式层有少量逐字相同的声明）。逐项来源、许可与使用形态见 `THIRD-PARTY-NOTICES.md`。

- **图标字形随本包分发**，296 枚派生自 [火山引擎 IconPark](https://iconpark.oceanengine.com/official)（**Apache License 2.0**），经本仓构建管线归一化为 1024 网格的闭合轮廓后合成自有字体 `cuIcon`。许可全文随包（`icons/LICENSE-APACHE-2.0.txt`），改了哪些地方与逐枚对应关系见 `icons/NOTICE.txt` 与 `icons/manifest.tsv` 的 `note` 列；品牌类图标（本包只有 `cuIcon-weixin` 一枚）的图形仍归各自商标权人，本包只授予使用其形状的权利，不授权商标。本包**不含**任何第三方图标字体文件，也不外链图标 CDN。
