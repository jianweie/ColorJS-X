# ColorUI-X 异常 props 清单（机械生成件）

> 生成命令：`node docs/04-测试与验收/实测记录/_api_extract.mjs --props-report colorui-x/uni_modules/colorui-x/PROPS.md`
> 口径：剥掉注释与 `defineProps` 块后数 prop 名出现次数 ⇒ `0` 判「零引用」；声明行本身或紧邻上方连续注释（最多 3 行）含「声明未消费 / 只声明未消费 / 声明后未消费 / 未接通」判「空写」、含「待核实」判「待核实」（源码注记优先）。
> 边界①：**有引用 ≠ 真机验证生效**。本件只回答「传了也不会被读取」这一类，不代替真机判定。
> 边界②：体检报告（`docs/04-测试与验收/实测记录/代码库体检-*.md`）只作交叉参考；本件按 prop 计数、体检按注记处数，**不承诺逐条相等**，冲突项单列文末「待人工复核」。
> 记号：Ccu-button 是 `docs/03-规则与台账/编码基线.md:13` 定义的 C<组件> 路径简写（= `colorui-x/uni_modules/colorui-x/components/cu-button/cu-button.uvue`），不是笔误。
> 全量 props / emits / slots 见仓库 `docs/01-交付与接入/组件文档.md`；本件只列异常项，不复制全量表。

共 91 件组件、props 全量 1325 条；本件列出 **397** 条（零引用 314 / 空写 78 / 待核实 5），另有待人工复核 **16** 条。

| 组件 | prop | 类型与默认值 | 机制判定 | 源码注记 | 证据行号 |
|---|---|---|---|---|---|
| `cu-action-sheet` | `customStyle` | Object = (): UTSJSONObject => ({}) | 空写 | 上游 customStyle 经 mixin 进 u-popup 的 customStyle（本件模板未绑，同上游）⇒ 声明未消费 | 58 |
| `cu-action-sheet` | `linkType` | String = 'navigateTo' | 零引用 | — | 61 |
| `cu-action-sheet` | `openType` | String = '' | 零引用 | — | 52 |
| `cu-action-sheet` | `url` | String = '' | 零引用 | — | 59 |
| `cu-album` | `keyName` | String = '' | 零引用 | — | 29 |
| `cu-album` | `linkType` | String = 'navigateTo' | 零引用 | — | 46 |
| `cu-album` | `singleMode` | String = 'scaleToFill' | 空写 | 声明未消费：理由见文件头 ① | 36 |
| `cu-alert` | `linkType` | String = 'navigateTo' | 零引用 | — | 40 |
| `cu-alert` | `url` | String = '' | 零引用 | — | 38 |
| `cu-avatar` | `colorIndex` | String = '' | 零引用 | — | 45 |
| `cu-avatar` | `linkType` | String = 'navigateTo' | 零引用 | — | 52 |
| `cu-avatar` | `mpAvatar` | Boolean = false | 空写 | open-data 小程序专属（u-avatar.vue:13-25）→ 声明未消费（先例 附 D 第 2 条） | 40 |
| `cu-avatar` | `randomBgColor` | Boolean = false | 空写 | 随机底色依赖上游写死的 20 条 hex 数组（u-avatar.vue:90-94），会打穿 §6 第 2 条零 hex 门 → 声明未消费，见「未做项」 | 42 |
| `cu-avatar` | `url` | String = '' | 零引用 | — | 50 |
| `cu-avatar-group` | `keyName` | String = '' | 空写 | → 声明未消费，本件 urls 只收字符串数组（同 cu-subsection 的 keyName 处置） | 34 |
| `cu-avatar-group` | `linkType` | String = 'navigateTo' | 零引用 | — | 43 |
| `cu-back-top` | `iconStyle` | Object = (): UTSJSONObject => ({ color: '#909399', fontSize: '19px' } | 空写 | 且 cu-icon 契约只有 name/size/color（Ccu-icon:10-25），无 customStyle 入口 → 声明未消费（同附 D 第 14 条处置） | 38 |
| `cu-back-top` | `linkType` | String = 'navigateTo' | 零引用 | — | 42 |
| `cu-back-top` | `url` | String = '' | 零引用 | — | 40 |
| `cu-back-top` | `zIndex` | Number = 9 | 空写 | 上游声明位（props.js:44-47），但上游 backTopStyle 写的是字面量 zIndex: 10（u-back-top.vue:62），`this.zIndex` 全文零命中 → 声明未消费（证据支持） | 34 |
| `cu-badge` | `absolute` | Boolean = false | 空写 | 上游靠它下发 position:absolute（u-badge.vue:51-60）；本仓绝对定位无实测先例 → 声明未消费 | 39 |
| `cu-badge` | `customStyle` | Object = (): UTSJSONObject => ({}) | 零引用 | — | 40 |
| `cu-badge` | `linkType` | String = 'navigateTo' | 零引用 | — | 43 |
| `cu-badge` | `offset` | Array = (): number[] => [] | 待核实 | Array 型 props 本仓零先例；工厂默认值写法沿用 peers/cu-subsection.uvue:22 的形态（待核实） | 35 |
| `cu-badge` | `url` | String = '' | 零引用 | — | 41 |
| `cu-button` | `appParameter` | String = '' | 零引用 | — | 35 |
| `cu-button` | `dataName` | String = '' | 零引用 | — | 43 |
| `cu-button` | `formType` | String = '' | 零引用 | — | 34 |
| `cu-button` | `hoverStopPropagation` | Boolean = true | 零引用 | — | 36 |
| `cu-button` | `iconColor` | String = '' | 零引用 | — | 49 |
| `cu-button` | `linkType` | String = 'navigateTo' | 零引用 | — | 54 |
| `cu-button` | `loadingMode` | String = 'spinner' | 零引用 | — | 31 |
| `cu-button` | `loadingSize` | Number = 15 | 零引用 | — | 32 |
| `cu-button` | `openType` | String = '' | 零引用 | — | 33 |
| `cu-button` | `sendMessageImg` | String = '' | 零引用 | — | 41 |
| `cu-button` | `sendMessagePath` | String = '' | 零引用 | — | 40 |
| `cu-button` | `sendMessageTitle` | String = '' | 零引用 | — | 39 |
| `cu-button` | `sessionFrom` | String = '' | 零引用 | — | 38 |
| `cu-button` | `showMessageCard` | Boolean = false | 零引用 | — | 42 |
| `cu-button` | `url` | String = '' | 零引用 | — | 52 |
| `cu-calendar` | `formatter` | Object = (): UTSJSONObject => ({}) | 零引用 | — | 128 |
| `cu-calendar` | `linkType` | String = 'navigateTo' | 零引用 | — | 162 |
| `cu-calendar` | `url` | String = '' | 空写 | 声明未消费（编码基线 §3 第 7 条）：日历无跳转语义，本件不调 uni.navigateTo（先例 cu-search、cu-datetime-picker） | 160 |
| `cu-capsule` | `linkType` | String = 'navigateTo' | 零引用 | — | 34 |
| `cu-capsule` | `url` | String = '' | 零引用 | — | 32 |
| `cu-card` | `linkType` | String = 'navigateTo' | 零引用 | — | 37 |
| `cu-card` | `url` | String = '' | 零引用 | — | 35 |
| `cu-cascader` | `linkType` | String = 'navigateTo' | 零引用 | — | 85 |
| `cu-cascader` | `url` | String = '' | 零引用 | — | 83 |
| `cu-cell` | `iconStyle` | Object = (): UTSJSONObject => ({}) | 零引用 | — | 57 |
| `cu-cell` | `required` | Boolean = false | 零引用 | — | 53 |
| `cu-cell` | `rightIconStyle` | Object = (): UTSJSONObject => ({}) | 零引用 | — | 58 |
| `cu-cell` | `stop` | Boolean = true | 零引用 | — | 60 |
| `cu-cell-group` | `linkType` | String = 'navigateTo' | 零引用 | — | 27 |
| `cu-cell-group` | `url` | String = '' | 零引用 | — | 25 |
| `cu-chat` | `linkType` | String = 'navigateTo' | 零引用 | — | 50 |
| `cu-chat` | `url` | String = '' | 零引用 | — | 48 |
| `cu-checkbox` | `iconColor` | String = '' | 零引用 | — | 49 |
| `cu-checkbox` | `linkType` | String = 'navigateTo' | 零引用 | — | 61 |
| `cu-checkbox` | `url` | String = '' | 空写 | → 声明未消费，与 Ccu-tag:44-45 / Ccu-cell-group:25-26 同处理 | 59 |
| `cu-checkbox-group` | `activeColor` | String = '' | 零引用 | — | 30 |
| `cu-checkbox-group` | `borderBottom` | Boolean = false | 零引用 | — | 41 |
| `cu-checkbox-group` | `disabled` | Boolean = false | 零引用 | — | 26 |
| `cu-checkbox-group` | `iconColor` | String = '' | 零引用 | — | 38 |
| `cu-checkbox-group` | `iconPlacement` | String = 'left' | 零引用 | — | 40 |
| `cu-checkbox-group` | `iconSize` | Number = 12 | 零引用 | — | 39 |
| `cu-checkbox-group` | `inactiveColor` | String = '' | 零引用 | — | 31 |
| `cu-checkbox-group` | `labelColor` | String = '' | 零引用 | — | 36 |
| `cu-checkbox-group` | `labelDisabled` | Boolean = false | 零引用 | — | 37 |
| `cu-checkbox-group` | `labelSize` | Number = 14 | 零引用 | — | 35 |
| `cu-checkbox-group` | `linkType` | String = 'navigateTo' | 零引用 | — | 47 |
| `cu-checkbox-group` | `name` | String = '' | 零引用 | — | 18 |
| `cu-checkbox-group` | `shape` | String = 'square' | 零引用 | — | 24 |
| `cu-checkbox-group` | `size` | Number = 18 | 零引用 | — | 32 |
| `cu-checkbox-group` | `url` | String = '' | 空写 | （`grep -nE "openPage\|url\|linkType" u-checkbox-group.vue` 零命中）→ 声明未消费，与 Ccu-cell-group:25-26 同处理 | 45 |
| `cu-checkbox-group` | `value` | Array = (): string[] => [] | 零引用 | — | 23 |
| `cu-code` | `linkType` | String = 'navigateTo' | 零引用 | — | 50 |
| `cu-code` | `url` | String = '' | 空写 | mixin 的 url / linkType：上游 u-code 模板与 methods 零跳转逻辑（u-code.vue 全文无 openPage / url 分支）→ 声明未消费（§3 第 7 条） | 48 |
| `cu-code-input` | `adjustPosition` | Boolean = true | 零引用 | — | 52 |
| `cu-code-input` | `linkType` | String = 'navigateTo' | 零引用 | — | 85 |
| `cu-code-input` | `url` | String = '' | 空写 | mixin 的 url/linkType：上游 u-code-input 模板零跳转逻辑（`grep -nE "openPage\|linkType" u-code-input.vue` 零命中）→ 声明未消费 | 83 |
| `cu-collapse` | `accordion` | Boolean = false | 零引用 | — | 29 |
| `cu-collapse` | `linkType` | String = 'navigateTo' | 零引用 | — | 35 |
| `cu-collapse` | `url` | String = '' | 空写 | 上游本件无 @tap、无 methods（u-collapse.vue 全文）→ url/linkType 声明未消费，同 Ccu-cell-group:25-26 | 33 |
| `cu-collapse` | `value` | Array = (): Array<string> => [] | 零引用 | — | 27 |
| `cu-collapse-item` | `clickable` | Boolean = true | 零引用 | — | 55 |
| `cu-collapse-item` | `linkType` | String = 'navigateTo' | 零引用 | — | 67 |
| `cu-collapse-item` | `url` | String = '' | 零引用 | — | 65 |
| `cu-column-notice` | `bgColor` | String = '' | 零引用 | — | 50 |
| `cu-column-notice` | `linkType` | String = 'navigateTo' | 零引用 | — | 64 |
| `cu-column-notice` | `speed` | Number = 80 | 零引用 | — | 53 |
| `cu-column-notice` | `url` | String = '' | 零引用 | — | 62 |
| `cu-count-down` | `linkType` | String = 'navigateTo' | 零引用 | — | 28 |
| `cu-count-down` | `url` | String = '' | 零引用 | — | 26 |
| `cu-count-to` | `linkType` | String = 'navigateTo' | 零引用 | — | 35 |
| `cu-count-to` | `url` | String = '' | 零引用 | — | 33 |
| `cu-custom` | `isCustom` | Boolean = false | 零引用 | — | 47 |
| `cu-custom` | `linkType` | String = 'navigateTo' | 零引用 | — | 62 |
| `cu-datetime-picker` | `filter` | Object = (): UTSJSONObject => ({}) | 零引用 | — | 55 |
| `cu-datetime-picker` | `formatter` | Object = (): UTSJSONObject => ({}) | 零引用 | — | 58 |
| `cu-datetime-picker` | `linkType` | String = 'navigateTo' | 零引用 | — | 86 |
| `cu-datetime-picker` | `url` | String = '' | 空写 | 下两条声明未消费（编码基线 §3 第 7 条）：上游与本件模板都不做跳转派发（先例 cu-search.uvue 同口径），不得删 | 84 |
| `cu-divider` | `linkType` | String = 'navigateTo' | 零引用 | — | 43 |
| `cu-divider` | `url` | String = '' | 零引用 | — | 41 |
| `cu-dropdown` | `activeStyle` | String = '' | 零引用 | — | 32 |
| `cu-dropdown` | `borderRadius` | String = '' | 零引用 | — | 50 |
| `cu-dropdown` | `closeOnClickMask` | Boolean = true | 空写 | 上游 u-dropdown/props.js:20-23 ⇒ 点击遮罩是否关闭。判定发生在子件的遮罩回调里，本件无遮罩 ⇒ 声明未消费，由使用者镜像传给子件 | 36 |
| `cu-dropdown` | `closeOnClickSelf` | Boolean = true | 空写 | 上游 u-dropdown/props.js:25-28 ⇒ 再点已展开的标题是否收起。同上，判定在子件标题上 ⇒ 声明未消费 | 38 |
| `cu-dropdown` | `duration` | Number = 300 | 空写 | 声明未消费：docs/01-交付与接入/限制说明.md 第 13 条判定 CSS 动画层在 App 端不生效，本件面板为瞬时切换（PRD §3.9 第 6 条「保留但无效，切换瞬时完成」）， | 42 |
| `cu-dropdown` | `inactiveStyle` | String = '' | 空写 | 同上（u-dropdown/props.js:12-18），收成依据同上一条 ⇒ 声明未消费 | 34 |
| `cu-dropdown` | `linkType` | String = 'navigateTo' | 零引用 | — | 60 |
| `cu-dropdown` | `menuIcon` | String = 'arrow-down' | 零引用 | — | 53 |
| `cu-dropdown` | `menuIconSize` | Number = 14 | 空写 | 上游 [Number, String] 且默认值是数字（u-dropdown/props.js:60-62）→ 收成 Number。同 menuIcon，字号落在子件字符上 ⇒ 声明未消费 | 55 |
| `cu-dropdown` | `titleSize` | Number = 14 | 空写 | 上游 [Number, String] 且默认值是数字（u-dropdown/props.js:45-47）→ 收成 Number。字号落在子件标题文字上 ⇒ 声明未消费，由使用者镜像传给子件 | 47 |
| `cu-dropdown` | `url` | String = '' | 空写 | 上游 u-dropdown.vue 全文无 @tap、无 methods、无跳转 ⇒ url / linkType 声明未消费，同 Ccu-collapse:33-34 的口径 | 58 |
| `cu-dropdown-item` | `linkType` | String = 'navigateTo' | 零引用 | — | 108 |
| `cu-dropdown-item` | `url` | String = '' | 空写 | 上游子件无 @tap 跳转、无 openPage 消费（父件 u-dropdown.vue 全文亦零命中）⇒ url / linkType 声明未消费，同 Ccu-collapse:33-34 | 106 |
| `cu-empty` | `iconColor` | String = '' | 空写 | 声明未消费：cu-icon 的 color 只能收字面量串，传空串会拼出非法 CSS（同 附 D 第 4 条 cu-button.iconColor 先例），基线色由 cu-icon 自带默认值承担 | 35 |
| `cu-empty` | `linkType` | String = 'navigateTo' | 零引用 | — | 46 |
| `cu-empty` | `url` | String = '' | 零引用 | — | 44 |
| `cu-form` | `borderBottom` | Boolean = true | 零引用 | — | 24 |
| `cu-form` | `errorType` | String = 'message' | 空写 | 以下 6 条上游只在本组件的 parentData 里被 u-form-item 读取（u-form.vue:72-81 的 propsChange 计算属性），本仓无 inject 入口 ⇒ 声明未消费 | 23 |
| `cu-form` | `labelAlign` | String = 'left' | 零引用 | — | 28 |
| `cu-form` | `labelPosition` | String = 'left' | 零引用 | — | 25 |
| `cu-form` | `labelStyle` | Object = (): UTSJSONObject => ({}) | 零引用 | — | 29 |
| `cu-form` | `labelWidth` | Number = 45 | 零引用 | — | 27 |
| `cu-form` | `linkType` | String = 'navigateTo' | 零引用 | — | 34 |
| `cu-form` | `model` | Object = (): UTSJSONObject => ({}) | 零引用 | — | 17 |
| `cu-form` | `rules` | Object = (): UTSJSONObject => ({}) | 空写 | Function/Array 形态只被 async-validator 消费，而校验器本批未接通（编码基线 §3.2 禁联合类型） | 20 |
| `cu-form` | `url` | String = '' | 零引用 | — | 32 |
| `cu-form-item` | `leftIconStyle` | String = '' | 空写 | 上游 `[String, Object]`（props.js:43-46）且默认 ''（formItem.js:21）→ 收成 String；上游把它透传给 u-icon 的 customStyle，而 cu-icon 契约只有 name/size/color 三条（cu-icon:10-25）⇒ 声明未消费 | 60 |
| `cu-form-item` | `linkType` | String = 'navigateTo' | 零引用 | — | 65 |
| `cu-form-item` | `prop` | String = '' | 空写 | 上游契约名 prop（u-form-item/props.js:9-12）：字面量 '' （config/props/formItem.js:14），本仓仅作为校验字段标识透传给未接通的校验器，模板零消费 | 46 |
| `cu-form-item` | `url` | String = '' | 零引用 | — | 63 |
| `cu-gap` | `linkType` | String = 'navigateTo' | 零引用 | — | 22 |
| `cu-gap` | `url` | String = '' | 零引用 | — | 20 |
| `cu-grid` | `border` | Boolean = false | 零引用 | — | 19 |
| `cu-grid` | `col` | Number = 3 | 零引用 | — | 18 |
| `cu-grid` | `customStyle` | Object = (): UTSJSONObject => ({}) | 零引用 | — | 24 |
| `cu-grid` | `linkType` | String = 'navigateTo' | 零引用 | — | 28 |
| `cu-grid` | `url` | String = '' | 零引用 | — | 26 |
| `cu-grid-item` | `linkType` | String = 'navigateTo' | 零引用 | — | 27 |
| `cu-grid-item` | `url` | String = '' | 零引用 | — | 25 |
| `cu-image` | `bgColor` | String = '#f3f4f6' | 空写 | → 本仓无 loading 遮罩，该 prop 无落点 → 声明未消费（错误遮罩底色走 $cu-bg-skeleton 类档） | 53 |
| `cu-image` | `duration` | Number = 500 | 零引用 | — | 51 |
| `cu-image` | `fade` | Boolean = true | 空写 | 上游淡入整体被注释掉（u-image.vue:138-144、:171-184），且 transition 渲染未核实 → 声明未消费（先例 附 D 第 3、17 条） | 46 |
| `cu-image` | `lazyLoad` | Boolean = true | 空写 | 上游透传给 <image lazy-load>（:19）；本仓 <image> 未试过该属性 → 声明未消费 | 35 |
| `cu-image` | `linkType` | String = 'navigateTo' | 零引用 | — | 59 |
| `cu-image` | `loadingIcon` | String = 'cuIcon-pic' | 空写 | 本仓不渲染 loading 遮罩（无 @load 可用，见「未做项」）→ 声明未消费。 | 40 |
| `cu-image` | `showLoading` | Boolean = true | 空写 | 依赖 @load/@error 才能知道「加载中」何时结束 → 声明未消费 | 44 |
| `cu-image` | `showMenuByLongpress` | Boolean = true | 空写 | 微信小程序专属（u-image.vue:18）→ 声明未消费（先例 附 D 第 2 条） | 37 |
| `cu-image` | `url` | String = '' | 零引用 | — | 57 |
| `cu-image` | `webp` | Boolean = false | 空写 | 微信小程序专属（props.js:69-72）→ 声明未消费 | 48 |
| `cu-index-anchor` | `linkType` | String = 'navigateTo' | 零引用 | — | 30 |
| `cu-index-anchor` | `url` | String = '' | 零引用 | — | 28 |
| `cu-index-item` | `linkType` | String = 'navigateTo' | 零引用 | — | 20 |
| `cu-index-item` | `url` | String = '' | 零引用 | — | 18 |
| `cu-index-list` | `customNavHeight` | Number = 0 | 零引用 | — | 52 |
| `cu-index-list` | `linkType` | String = 'navigateTo' | 零引用 | — | 56 |
| `cu-index-list` | `sticky` | Boolean = true | 空写 | 上游声明位（props.js:19-22），但上游模板与样式对 `sticky` 零消费（grep 只在 JSDoc :115 命中），锚点吸顶由 CSS position:sticky 无条件生效 → 本仓同样声明未消费 | 48 |
| `cu-index-list` | `url` | String = '' | 零引用 | — | 54 |
| `cu-input` | `adjustPosition` | Boolean = true | 零引用 | — | 83 |
| `cu-input` | `autoBlur` | Boolean = false | 零引用 | — | 76 |
| `cu-input` | `confirmHold` | Boolean = false | 零引用 | — | 73 |
| `cu-input` | `confirmType` | String = 'done' | 零引用 | — | 72 |
| `cu-input` | `cursor` | Number = -1 | 零引用 | — | 78 |
| `cu-input` | `cursorSpacing` | Number = 30 | 零引用 | — | 80 |
| `cu-input` | `disableDefaultPadding` | Boolean = false | 零引用 | — | 77 |
| `cu-input` | `fixed` | Boolean = false | 零引用 | — | 57 |
| `cu-input` | `formatter` | Object = (): UTSJSONObject => ({}) | 零引用 | — | 99 |
| `cu-input` | `holdKeyboard` | Boolean = false | 零引用 | — | 74 |
| `cu-input` | `ignoreCompositionEvent` | Boolean = true | 零引用 | — | 100 |
| `cu-input` | `linkType` | String = 'navigateTo' | 零引用 | — | 105 |
| `cu-input` | `placeholderClass` | String = 'input-placeholder' | 零引用 | — | 68 |
| `cu-input` | `placeholderStyle` | String = 'color: #c0c4cc' | 零引用 | — | 69 |
| `cu-input` | `prefixIconStyle` | String = '' | 空写 | 上游 `[String, Object]` 且默认 ''（props.js:147-150、config/props/input.js:40）→ 收成 String；上游透传给 u-icon 的 customStyle，cu-icon 契约无该入口（cu-icon:10-25）⇒ 声明未消费 | 90 |
| `cu-input` | `selectionEnd` | Number = -1 | 零引用 | — | 82 |
| `cu-input` | `selectionStart` | Number = -1 | 零引用 | — | 81 |
| `cu-input` | `showWordLimit` | Boolean = false | 零引用 | — | 71 |
| `cu-input` | `suffixIconStyle` | String = '' | 零引用 | — | 92 |
| `cu-input` | `url` | String = '' | 零引用 | — | 103 |
| `cu-line` | `hairline` | Boolean = true | 空写 | 声明未消费：见文件头改写说明 (a)。上游用它决定是否 scaleY/scaleX(0.5)（u-line.vue:38/44） | 21 |
| `cu-line` | `linkType` | String = 'navigateTo' | 零引用 | — | 29 |
| `cu-line` | `url` | String = '' | 零引用 | — | 27 |
| `cu-link` | `href` | String = '' | 零引用 | — | 23 |
| `cu-link` | `lineColor` | String = '' | 空写 | 上游自身已把下划线颜色分支注释掉（u-link.vue:39-42）→ 声明未消费，与上游同状态 | 28 |
| `cu-link` | `linkType` | String = 'navigateTo' | 零引用 | — | 33 |
| `cu-link` | `mpTips` | String = '链接已复制，请在浏览器打开' | 空写 | 小程序剪贴板提示语（u-link.vue:60），本仓 target 仅 APP-ANDROID → 声明未消费 | 25 |
| `cu-link` | `url` | String = '' | 零引用 | — | 31 |
| `cu-list` | `enableBackToTop` | Boolean = false | 待核实 | uni-app x 的 scroll-view 有无 enable-back-to-top 属性零实测（待核实），传不存在的内置属性有编译报错风险 → 声明保留、消费留空，损失登记报告。 | 37 |
| `cu-list` | `enableFlex` | Boolean = false | 零引用 | — | 29 |
| `cu-list` | `height` | Number = 0 | 待核实 | uni-app x 的 scroll-view 有无 enable-back-to-top 属性零实测（待核实），传不存在的内置属性有编译报错风险 → 声明保留、消费留空，损失登记报告。 | 37 |
| `cu-list` | `linkType` | String = 'navigateTo' | 零引用 | — | 44 |
| `cu-list` | `offsetAccuracy` | Number = 10 | 零引用 | — | 27 |
| `cu-list` | `pagingEnabled` | Boolean = false | 零引用 | — | 31 |
| `cu-list` | `preLoadScreen` | Number = 1 | 零引用 | — | 40 |
| `cu-list` | `scrollable` | Boolean = true | 零引用 | — | 32 |
| `cu-list` | `showScrollbar` | Boolean = false | 待核实 | 但本仓不绑：uni-app x 的 scroll-view 有无 show-scrollbar 属性零实测（待核实），内置组件传不存在的属性会编译报错 → 声明保留、消费留空，损失登记报告。 | 21 |
| `cu-list` | `url` | String = '' | 零引用 | — | 42 |
| `cu-list` | `width` | Number = 0 | 零引用 | — | 38 |
| `cu-list-item` | `linkType` | String = 'navigateTo' | 零引用 | — | 26 |
| `cu-list-item` | `url` | String = '' | 零引用 | — | 24 |
| `cu-loading-icon` | `duration` | Number = 1200 | 零引用 | — | 36 |
| `cu-loading-icon` | `linkType` | String = 'navigateTo' | 零引用 | — | 44 |
| `cu-loading-icon` | `timingFunction` | String = 'ease-in-out' | 空写 | 声明未消费：动画时长/缓动属动画层，时间单位 s/ms 不在 §7 白名单内（同 cu-transition 的 duration/timingFunction 处置） | 35 |
| `cu-loading-icon` | `url` | String = '' | 零引用 | — | 42 |
| `cu-loading-page` | `linkType` | String = 'navigateTo' | 零引用 | — | 45 |
| `cu-loading-page` | `loadingMode` | String = 'circle' | 空写 | 声明未消费：三档形态由上游 u-loading-icon 承担（本批不跨批引用），本件只出一种静态环 | 28 |
| `cu-loading-page` | `url` | String = '' | 空写 | 下两条来自上游 mixin（mixins/mixin.js:62-73）：上游本组件无跳转派发 → 声明未消费 | 43 |
| `cu-modal` | `asyncClose` | Boolean = false | 空写 | 上游 asyncClose 靠内部 loading + u-loading-icon（u-modal.vue:77/139-141）；cu-loading-icon 属批次 A2 ⇒ 声明未消费 | 50 |
| `cu-modal` | `confirmButtonShape` | String = '' | 零引用 | — | 57 |
| `cu-modal` | `linkType` | String = 'navigateTo' | 零引用 | — | 63 |
| `cu-modal` | `url` | String = '' | 零引用 | — | 61 |
| `cu-navbar` | `linkType` | String = 'navigateTo' | 零引用 | — | 76 |
| `cu-navbar` | `url` | String = '' | 空写 | 上游模板与 methods 对 url/linkType 零命中（u-navbar.vue:75-123 全文无跳转派发）→ 声明未消费（编码基线 §3 第 7 条） | 74 |
| `cu-no-network` | `linkType` | String = 'navigateTo' | 零引用 | — | 39 |
| `cu-no-network` | `url` | String = '' | 零引用 | — | 37 |
| `cu-notify` | `duration` | Number = 3000 | 零引用 | — | 35 |
| `cu-notify` | `linkType` | String = 'navigateTo' | 零引用 | — | 44 |
| `cu-notify` | `safeAreaInsetTop` | Boolean = false | 零引用 | — | 38 |
| `cu-notify` | `url` | String = '' | 零引用 | — | 42 |
| `cu-number-box` | `cursorSpacing` | Number = 100 | 零引用 | — | 79 |
| `cu-number-box` | `iconStyle` | String = '' | 零引用 | — | 83 |
| `cu-number-box` | `linkType` | String = 'navigateTo' | 零引用 | — | 88 |
| `cu-number-box` | `url` | String = '' | 空写 | mixin 的 url / linkType：上游 u-number-box.vue 全文零 openPage / url 分支 ⇒ 声明未消费（编码基线 §3 第 7 条，同 cu-checkbox:58-61 做法） | 86 |
| `cu-number-keyboard` | `linkType` | String = 'navigateTo' | 零引用 | — | 46 |
| `cu-number-keyboard` | `url` | String = '' | 零引用 | — | 44 |
| `cu-overlay` | `duration` | Number = 300 | 空写 | 上游交给 u-transition 的动画时长（u-overlay.vue:5）；本仓不用 u-transition ⇒ 声明未消费（§3 第 7 条） | 18 |
| `cu-overlay` | `linkType` | String = 'navigateTo' | 零引用 | — | 24 |
| `cu-overlay` | `url` | String = '' | 零引用 | — | 22 |
| `cu-parse` | `bgColor` | String = '' | 空写 | 上游 bgColor 在 `#ifdef APP-PLUS-NVUE` 条件编译块内（props.js:3-5），本仓目标平台只有 APP-ANDROID（T0-3 附 §4 实测）→ 声明未消费 | 20 |
| `cu-parse` | `copyLink` | Boolean = true | 零引用 | — | 23 |
| `cu-parse` | `domain` | String = '' | 零引用 | — | 23 |
| `cu-parse` | `errorImg` | String = '' | 零引用 | — | 25 |
| `cu-parse` | `lazyLoad` | Boolean = false | 零引用 | — | 26 |
| `cu-parse` | `linkType` | String = 'navigateTo' | 零引用 | — | 42 |
| `cu-parse` | `loadingImg` | String = '' | 零引用 | — | 27 |
| `cu-parse` | `pauseVideo` | Boolean = true | 零引用 | — | 28 |
| `cu-parse` | `previewImg` | Boolean = true | 零引用 | — | 29 |
| `cu-parse` | `scrollTable` | Boolean = false | 零引用 | — | 30 |
| `cu-parse` | `selectable` | Boolean = false | 零引用 | — | 32 |
| `cu-parse` | `setTitle` | Boolean = true | 零引用 | — | 33 |
| `cu-parse` | `showImgMenu` | Boolean = true | 零引用 | — | 34 |
| `cu-parse` | `tagStyle` | Object = (): UTSJSONObject => ({}) | 零引用 | — | 35 |
| `cu-parse` | `url` | String = '' | 空写 | url / linkType：mixin props（编码基线 §3 第 5 条）。上游 u-parse.vue 对两者零消费（grep -nE "openPage\|linkType" 零命中）→ 声明未消费 | 40 |
| `cu-parse` | `useAnchor` | Boolean = false | 待核实 | ⚠ 待核实：上游 useAnchor 写作 `useAnchor: null`（props.js:43），即无类型也无默认值，本仓无取证可依；禁联合类型（编码基线 §3 第 2 条）→ 暂收成 Boolean 且声明未消费，不得当成已知契约使用 | 37 |
| `cu-picker` | `linkType` | String = 'navigateTo' | 零引用 | — | 78 |
| `cu-picker` | `url` | String = '' | 空写 | 下两条声明未消费：上游无跳转派发（§3 第 7 条），本件同样不调 uni.navigateTo —— 选择器无跳转语义 | 76 |
| `cu-popup` | `duration` | Number = 300 | 空写 | 交给 u-transition 的动画时长（u-popup.vue:16）；本仓不用 u-transition ⇒ 声明未消费 | 31 |
| `cu-popup` | `linkType` | String = 'navigateTo' | 零引用 | — | 51 |
| `cu-popup` | `safeAreaInsetBottom` | Boolean = true | 零引用 | — | 38 |
| `cu-popup` | `safeAreaInsetTop` | Boolean = false | 零引用 | — | 39 |
| `cu-popup` | `url` | String = '' | 零引用 | — | 49 |
| `cu-popup` | `zoom` | Boolean = true | 零引用 | — | 43 |
| `cu-progress` | `linkType` | String = 'navigateTo' | 零引用 | — | 31 |
| `cu-progress` | `url` | String = '' | 零引用 | — | 29 |
| `cu-radio` | `iconColor` | String = '' | 零引用 | — | 46 |
| `cu-radio` | `linkType` | String = 'navigateTo' | 零引用 | — | 54 |
| `cu-radio` | `url` | String = '' | 空写 | mixin 的 url/linkType：上游 u-radio 模板零跳转逻辑（`grep -nE "openPage\|url\|linkType" u-radio.vue` 零命中）→ 声明未消费 | 52 |
| `cu-radio-group` | `activeColor` | String = '' | 零引用 | — | 28 |
| `cu-radio-group` | `borderBottom` | Boolean = false | 零引用 | — | 41 |
| `cu-radio-group` | `disabled` | Boolean = false | 零引用 | — | 24 |
| `cu-radio-group` | `iconColor` | String = '' | 零引用 | — | 39 |
| `cu-radio-group` | `iconPlacement` | String = 'left' | 零引用 | — | 42 |
| `cu-radio-group` | `iconSize` | Number = 12 | 零引用 | — | 40 |
| `cu-radio-group` | `inactiveColor` | String = '' | 零引用 | — | 29 |
| `cu-radio-group` | `label` | String = '' | 零引用 | — | 34 |
| `cu-radio-group` | `labelColor` | String = '' | 零引用 | — | 36 |
| `cu-radio-group` | `labelDisabled` | Boolean = false | 零引用 | — | 38 |
| `cu-radio-group` | `labelSize` | Number = 14 | 零引用 | — | 37 |
| `cu-radio-group` | `linkType` | String = 'navigateTo' | 零引用 | — | 47 |
| `cu-radio-group` | `name` | String = '' | 零引用 | — | 29 |
| `cu-radio-group` | `shape` | String = 'circle' | 零引用 | — | 24 |
| `cu-radio-group` | `size` | Number = 18 | 零引用 | — | 31 |
| `cu-radio-group` | `url` | String = '' | 空写 | mixin 的 url/linkType：上游模板零跳转逻辑（`grep -nE "openPage\|url\|linkType" u-radio-group.vue` 零命中）→ 声明未消费 | 45 |
| `cu-radio-group` | `value` | String = '' | 零引用 | — | 22 |
| `cu-rate` | `customStyle` | Object = (): UTSJSONObject => ({}) | 零引用 | — | 67 |
| `cu-rate` | `linkType` | String = 'navigateTo' | 零引用 | — | 71 |
| `cu-rate` | `url` | String = '' | 空写 | 上游 u-rate.vue 全文对 url / linkType 零命中（无跳转派发）⇒ 声明未消费（编码基线 §3 第 7 条，写法同 cu-navbar:60-63） | 69 |
| `cu-read-more` | `linkType` | String = 'navigateTo' | 零引用 | — | 51 |
| `cu-read-more` | `shadowStyle` | Object = (): UTSJSONObject => ({}) | 空写 | 声明未消费：理由见文件头 | 43 |
| `cu-read-more` | `textIndent` | String = '' | 零引用 | — | 44 |
| `cu-read-more` | `url` | String = '' | 零引用 | — | 49 |
| `cu-row-notice` | `bgColor` | String = '' | 零引用 | — | 40 |
| `cu-row-notice` | `linkType` | String = 'navigateTo' | 零引用 | — | 50 |
| `cu-row-notice` | `speed` | Number = 80 | 零引用 | — | 44 |
| `cu-row-notice` | `url` | String = '' | 零引用 | — | 48 |
| `cu-scroll-list` | `linkType` | String = 'navigateTo' | 零引用 | — | 39 |
| `cu-scroll-list` | `url` | String = '' | 零引用 | — | 37 |
| `cu-search` | `linkType` | String = 'navigateTo' | 零引用 | — | 105 |
| `cu-search` | `url` | String = '' | 空写 | 上游 u-search.vue 与 props.js 对 url/linkType 各零命中（grep 全文复算 2026-10-21，同 u-toolbar 先例）⇒ 声明未消费（编码基线 §3 第 7 条），点击只发 @click | 103 |
| `cu-skeleton` | `animate` | Boolean = true | 空写 | 声明未消费：见文件头动效说明（上游 :12/:30/:34 把 animate 拼进类名数组） | 27 |
| `cu-skeleton` | `linkType` | String = 'navigateTo' | 零引用 | — | 46 |
| `cu-skeleton` | `url` | String = '' | 零引用 | — | 44 |
| `cu-slider` | `linkType` | String = 'navigateTo' | 零引用 | — | 69 |
| `cu-slider` | `url` | String = '' | 空写 | 上游 u-slider.vue 与 props.js 对 url/linkType 各零命中（无跳转派发）⇒ 声明未消费（编码基线 §3 第 7 条，同 cu-toolbar:39-41） | 67 |
| `cu-steps` | `activeColor` | String = '' | 零引用 | — | 23 |
| `cu-steps` | `activeIcon` | String = '' | 零引用 | — | 26 |
| `cu-steps` | `current` | Number = 0 | 零引用 | — | 19 |
| `cu-steps` | `dot` | Boolean = false | 零引用 | — | 27 |
| `cu-steps` | `inactiveColor` | String = '' | 零引用 | — | 25 |
| `cu-steps` | `inactiveIcon` | String = '' | 零引用 | — | 27 |
| `cu-steps` | `linkType` | String = 'navigateTo' | 零引用 | — | 33 |
| `cu-steps` | `url` | String = '' | 零引用 | — | 31 |
| `cu-steps-item` | `linkType` | String = 'navigateTo' | 零引用 | — | 62 |
| `cu-steps-item` | `url` | String = '' | 零引用 | — | 60 |
| `cu-sticky` | `linkType` | String = 'navigateTo' | 零引用 | — | 34 |
| `cu-sticky` | `url` | String = '' | 零引用 | — | 32 |
| `cu-subsection` | `keyName` | String = 'name' | 空写 | 本件取 string[]（字符串数组是最常见用法且类型安全），故 keyName 声明未消费，登记为契约偏差（非猜测，理由如上） | 34 |
| `cu-subsection` | `linkType` | String = 'navigateTo' | 零引用 | — | 39 |
| `cu-subsection` | `url` | String = '' | 零引用 | — | 37 |
| `cu-swipe-action` | `autoClose` | Boolean = true | 空写 | 声明未消费：本件没有 children 链手段执行 u-swipe-action.vue:51-60 的 closeOther 遍历 → 「只开一个」由页面用单一 openName 态实现，本 prop 是页面读取该策略的契约位 | 15 |
| `cu-swipe-action` | `linkType` | String = 'navigateTo' | 零引用 | — | 20 |
| `cu-swipe-action` | `url` | String = '' | 零引用 | — | 18 |
| `cu-swipe-action-item` | `autoClose` | Boolean = true | 空写 | 声明未消费：上游由父实例历遍 children 执行（u-swipe-action.vue:51-60 + wxs.js:10-13），本仓无父链 → 「只开一个」由页面单开态实现 | 42 |
| `cu-swipe-action-item` | `duration` | Number = 300 | 空写 | 上游 [String, Number] 且默认数字 → 收成 Number（§3 第 2 条）；声明未消费：transition 只写在 wxs 的 setStyle 里（index.wxs:129），且 s/ms 不在 §7 单位白名单 | 50 |
| `cu-swipe-action-item` | `linkType` | String = 'navigateTo' | 零引用 | — | 55 |
| `cu-swipe-action-item` | `url` | String = '' | 空写 | 下两条来自上游 mixin（mixins/mixin.js:62-73）：上游本组件无跳转派发 → 声明未消费 | 53 |
| `cu-swiper` | `acceleration` | Boolean = false | 零引用 | — | 71 |
| `cu-swiper` | `displayMultipleItems` | Number = 1 | 零引用 | — | 72 |
| `cu-swiper` | `easingFunction` | String = 'default' | 空写 | 上游 JSDoc 自陈「只对微信小程序有效」（u-swiper.vue:114）；easing-function 在 App-Android 亦标 "x" → 声明未消费 | 74 |
| `cu-swiper` | `linkType` | String = 'navigateTo' | 零引用 | — | 92 |
| `cu-swiper` | `nextMargin` | Number = 0 | 零引用 | — | 70 |
| `cu-swiper` | `previousMargin` | Number = 0 | 零引用 | — | 69 |
| `cu-swiper` | `url` | String = '' | 零引用 | — | 90 |
| `cu-swiper-indicator` | `linkType` | String = 'navigateTo' | 零引用 | — | 45 |
| `cu-swiper-indicator` | `url` | String = '' | 零引用 | — | 43 |
| `cu-switch` | `customStyle` | Object = (): UTSJSONObject => ({}) | 零引用 | — | 45 |
| `cu-switch` | `linkType` | String = 'navigateTo' | 零引用 | — | 49 |
| `cu-switch` | `url` | String = '' | 空写 | mixin 的 url/linkType：上游 u-switch 模板零跳转逻辑（`grep -nE "openPage\|url\|linkType" u-switch.vue` 零命中）→ 声明未消费 | 47 |
| `cu-tabbar` | `activeColor` | String = '#1989fa' | 零引用 | — | 35 |
| `cu-tabbar` | `inactiveColor` | String = '#7d7e80' | 零引用 | — | 37 |
| `cu-tabbar` | `linkType` | String = 'navigateTo' | 零引用 | — | 44 |
| `cu-tabbar` | `url` | String = '' | 空写 | 上游模板与 methods 对 url/linkType 零命中（u-tabbar.vue 全文无跳转派发）→ 声明未消费 | 42 |
| `cu-tabbar` | `value` | String = '' | 零引用 | — | 28 |
| `cu-tabbar-item` | `badge` | String = '' | 零引用 | — | 30 |
| `cu-tabbar-item` | `badgeStyle` | String = 'top: 6px;right:2px;' | 零引用 | — | 35 |
| `cu-tabbar-item` | `dot` | Boolean = false | 零引用 | — | 31 |
| `cu-tabbar-item` | `linkType` | String = 'navigateTo' | 零引用 | — | 44 |
| `cu-tabbar-item` | `url` | String = '' | 空写 | 上游模板与 methods 对 url/linkType 零命中 → 声明未消费 | 42 |
| `cu-tabs` | `duration` | Number = 300 | 空写 | 滑块过渡毫秒数：上游 u-tabs.vue:67 内联 transitionDuration —— transition 族本仓未实测（附D 第 22 条）→ 声明未消费 | 33 |
| `cu-tabs` | `lineBgSize` | String = 'cover' | 空写 | 上游滑块背景尺寸（u-tabs.vue:56/70 backgroundSize）：滑块本仓不引图片背景 → 声明未消费 | 47 |
| `cu-tabs` | `linkType` | String = 'navigateTo' | 零引用 | — | 58 |
| `cu-tabs` | `url` | String = '' | 空写 | 上游模板与 methods 对 url/linkType 零命中（u-tabs.vue:159-298 无跳转派发）→ 声明未消费 | 56 |
| `cu-tabs-item` | `customClass` | String = '' | 零引用 | — | 17 |
| `cu-tabs-item` | `customStyle` | Object = (): UTSJSONObject => ({}) | 零引用 | — | 16 |
| `cu-tabs-item` | `linkType` | String = 'navigateTo' | 零引用 | — | 19 |
| `cu-tabs-item` | `url` | String = '' | 零引用 | — | 17 |
| `cu-tag` | `disabled` | Boolean = false | 零引用 | — | 28 |
| `cu-tag` | `linkType` | String = 'navigateTo' | 零引用 | — | 47 |
| `cu-tag` | `url` | String = '' | 零引用 | — | 45 |
| `cu-text` | `block` | Boolean = false | 空写 | 上游落 `display: block`（u-text.vue:125），该写法被编译拒（编码基线 §7 第 2 条黑名单）→ 声明未消费 | 43 |
| `cu-text` | `iconStyle` | Object = (): UTSJSONObject => ({ fontSize: '15px' }) | 空写 | 透传目标是 u-icon 的 customStyle，而本仓 cu-icon 契约只有 name/size/color 三条（cu-icon.uvue:10-25）→ 声明未消费 | 54 |
| `cu-text` | `lines` | String = '' | 空写 | 上游 `[String, Number]` 且默认 `''` → 收成 String；多行省略在 App 端依赖 text 的 lines 能力，未实测 → 声明未消费 | 45 |
| `cu-text` | `linkType` | String = 'navigateTo' | 零引用 | — | 66 |
| `cu-text` | `openType` | String = '' | 空写 | 小程序专属（u-text.vue:30-52 的 button 分支靠 isMp 生效），本仓 target 仅 APP-ANDROID → 声明未消费 | 41 |
| `cu-text` | `url` | String = '' | 零引用 | — | 64 |
| `cu-text` | `wordWrap` | String = 'normal' | 空写 | 上游落 word-wrap（u-text.vue:118），该属性在本仓无实测依据 → 声明未消费 | 62 |
| `cu-textarea` | `adjustPosition` | Boolean = true | 零引用 | — | 54 |
| `cu-textarea` | `autoHeight` | Boolean = false | 零引用 | — | 46 |
| `cu-textarea` | `confirmType` | String = 'done' | 零引用 | — | 41 |
| `cu-textarea` | `cursor` | String = '' | 零引用 | — | 49 |
| `cu-textarea` | `cursorSpacing` | Number = 0 | 零引用 | — | 48 |
| `cu-textarea` | `disableDefaultPadding` | Boolean = false | 零引用 | — | 55 |
| `cu-textarea` | `fixed` | Boolean = false | 零引用 | — | 46 |
| `cu-textarea` | `formatter` | Object = (): UTSJSONObject => ({}) | 零引用 | — | 61 |
| `cu-textarea` | `holdKeyboard` | Boolean = false | 零引用 | — | 56 |
| `cu-textarea` | `ignoreCompositionEvent` | Boolean = true | 零引用 | — | 62 |
| `cu-textarea` | `linkType` | String = 'navigateTo' | 零引用 | — | 67 |
| `cu-textarea` | `placeholderClass` | String = 'input-placeholder' | 零引用 | — | 36 |
| `cu-textarea` | `placeholderStyle` | String = 'color: #c0c4cc' | 零引用 | — | 38 |
| `cu-textarea` | `selectionEnd` | Number = -1 | 零引用 | — | 53 |
| `cu-textarea` | `selectionStart` | Number = -1 | 零引用 | — | 52 |
| `cu-textarea` | `showConfirmBar` | Boolean = true | 零引用 | — | 51 |
| `cu-textarea` | `url` | String = '' | 零引用 | — | 65 |
| `cu-timeline` | `linkType` | String = 'navigateTo' | 零引用 | — | 20 |
| `cu-timeline` | `url` | String = '' | 零引用 | — | 18 |
| `cu-timeline-item` | `linkType` | String = 'navigateTo' | 零引用 | — | 56 |
| `cu-timeline-item` | `url` | String = '' | 零引用 | — | 54 |
| `cu-toast` | `back` | Boolean = false | 零引用 | — | 44 |
| `cu-toast` | `customStyle` | Object = (): UTSJSONObject => ({}) | 零引用 | — | 49 |
| `cu-toast` | `duration` | Number = 2000 | 零引用 | — | 35 |
| `cu-toast` | `isTab` | Boolean = false | 零引用 | — | 40 |
| `cu-toast` | `linkType` | String = 'navigateTo' | 零引用 | — | 54 |
| `cu-toast` | `loadingMode` | String = '' | 零引用 | — | 47 |
| `cu-toast` | `overlay` | Boolean = false | 零引用 | — | 38 |
| `cu-toast` | `params` | Object = (): UTSJSONObject => ({}) | 零引用 | — | 42 |
| `cu-toast` | `url` | String = '' | 零引用 | — | 51 |
| `cu-toolbar` | `linkType` | String = 'navigateTo' | 零引用 | — | 41 |
| `cu-toolbar` | `url` | String = '' | 空写 | 上游 u-toolbar 模板与 methods 对 url/linkType 零命中（无跳转派发）→ 声明未消费（编码基线 §3 第 7 条） | 39 |
| `cu-tooltip` | `linkType` | String = 'navigateTo' | 零引用 | — | 56 |
| `cu-tooltip` | `url` | String = '' | 零引用 | — | 54 |
| `cu-transition` | `duration` | Number = 300 | 空写 | 声明未消费：本仓不写 animation-duration/transition-duration —— 时间单位 s/ms 不在 §7 单位白名单（rpx/px/%）内，属未核实写法； | 22 |
| `cu-transition` | `linkType` | String = 'navigateTo' | 零引用 | — | 29 |
| `cu-transition` | `timingFunction` | String = 'ease-out' | 空写 | 声明未消费：同上（animation-timing-function 属动画层，animation.css:18 已给 ease-out） | 24 |
| `cu-transition` | `url` | String = '' | 零引用 | — | 27 |
| `cu-upload` | `linkType` | String = 'navigateTo' | 零引用 | — | 144 |

## 待人工复核（注记说未消费，但 prop 名在别处仍有引用）

| 组件 | prop | 类型与默认值 | 机制判定 | 源码注记 | 证据行号 |
|---|---|---|---|---|---|
| `cu-avatar-group` | `urls` | Array = (): string[] => [] | 待核实 | 上游 Array 且默认 `() => []`（avatarGroup.js:14）→ 工厂默认值写法同 peers/cu-subsection.uvue:22（Array props 本仓无强类型先例，待核实） | 25 |
| `cu-badge` | `isDot` | Boolean = false | 空写 | position:absolute 系（absolute/offset/top/right，u-badge.vue:51-60）本仓无实测先例 → 声明未消费，见「未做项」。 | 18 |
| `cu-cascader` | `customStyle` | Object = (): UTSJSONObject => ({}) | 空写 | 本件把 customStyle/customClass 落到内容根（面板），遮罩不带；url/linkType 声明未消费（选择器无跳转语义，不调 uni.navigateTo） | 82 |
| `cu-custom` | `isBack` | Boolean = false | 待核实 | 二手来源标注的三条上游 prop 默认值（待核实） | 43 |
| `cu-divider` | `dot` | Boolean = false | 空写 | 透传给两侧 cu-line，在 cu-line 侧同样是声明未消费（0.5px 无档，见 cu-line 文件头） | 28 |
| `cu-divider` | `hairline` | Boolean = true | 空写 | 透传给两侧 cu-line，在 cu-line 侧同样是声明未消费（0.5px 无档，见 cu-line 文件头） | 28 |
| `cu-index-list` | `indexList` | Array = (): string[] => [] | 待核实 | Array 型 prop 本仓零先例，默认值工厂与元素类型推断均属待核实（同 cu-subsection 头注） | 47 |
| `cu-link` | `text` | String = '' | 空写 | 上游自身已把下划线颜色分支注释掉（u-link.vue:39-42）→ 声明未消费，与上游同状态 | 28 |
| `cu-number-keyboard` | `customStyle` | Object = (): UTSJSONObject => ({}) | 空写 | 上游 u-number-keyboard 模板与 methods 对这四条零命中 ⇒ 属本仓按基线补的净增条；customStyle/customClass 落根面板，url/linkType 声明未消费（纯展示键盘无跳转语义） | 43 |
| `cu-overlay` | `opacity` | Number = 0.5 | 空写 | 上游交给 u-transition 的动画时长（u-overlay.vue:5）；本仓不用 u-transition ⇒ 声明未消费（§3 第 7 条） | 18 |
| `cu-parse` | `content` | String = '' | 空写 | 上游 bgColor 在 `#ifdef APP-PLUS-NVUE` 条件编译块内（props.js:3-5），本仓目标平台只有 APP-ANDROID（T0-3 附 §4 实测）→ 声明未消费 | 21 |
| `cu-sticky` | `index` | String = '' | 空写 | 上游声明位（props.js:35-38），源码内 `this.index` 零命中（只由外部按文档用法自取）→ 声明未消费（证据支持） | 29 |
| `cu-subsection` | `list` | Array = (): string[] => [] | 待核实 | Array 型 prop 本仓零先例（波次 1 五件无一条 Array）→ 默认值工厂写法与元素类型推断均属待核实，见 T2-D6 报告 | 21 |
| `cu-swiper` | `keyName` | String = 'url' | 空写 | 上游 JSDoc 自陈「只对微信小程序有效」（u-swiper.vue:114）；easing-function 在 App-Android 亦标 "x" → 声明未消费 | 74 |
| `cu-text` | `bold` | Boolean = false | 空写 | 小程序专属（u-text.vue:30-52 的 button 分支靠 isMp 生效），本仓 target 仅 APP-ANDROID → 声明未消费 | 41 |
| `cu-upload` | `url` | String = '' | 空写 | ⇒ 声明未消费（编码基线 §3 第 7 条），写法同 cu-search、cu-datetime-picker、cu-album:44-46 | 142 |
