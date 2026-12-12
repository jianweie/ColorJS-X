# 加一枚图标 —— 第三方扩展规则

本目录的 296 枚 SVG 不是手抄的美术资产，是**派生物**：真源有两处 ——
`../theme/icon.css` 的 `.cuIcon-*` 选择器序（定名字与码点）与
`../scripts/icon-select.tsv` 的选择表（定每枚用哪个上游图标）。
加图标 = 改这两处再跑三步命令，**不要直接编辑本目录的 `.svg`、`manifest.tsv` 或 `report.tsv`**，
它们会被 `npm run icon:normalize` 整份覆写。

## 名字与码点的硬约束

- 名字真源是 `theme/icon.css`：`canonicalNames()` 按行序取所有以 `.cuIcon-` 开头的行。
- 码点 = `0xE000 + 该行下标`；段顶是 BMP 私有区尾 `U+F8FF`（6,400 槽），现占 `U+E000–U+E127`（296 枚）。
  段顶不是当前数量 —— 加到第 297 枚只是往后长一格，不会撞段。
- **只能追加到文件末尾，不能插在中间、不能重排、不能改名**。
  插一行等于把它之后所有图标的码点整体正移，宿主旧页面会串位。
- 已对外的名字冻结在 `../scripts/icon-contract-names.txt`（现 296 行），闸逐行比对前 N 条：
  改名、删行、插队都会红。新增**不要**往这份文件里加 —— 它只记已对外的承诺，加了就等于撤回「不改名」这句话。
- 新名必须匹配 `/^cuIcon-[a-z][a-z0-9]*(-[a-z0-9]+)*$/`。
  `scripts/icon-contract.mjs` 里那份 12 项例外白名单是存量历史名（`cuIcon-qr_code`、`cuIcon-loading1` 等），
  **新增不许往里加**。

## 加一枚的完整动作（六步，仓库根执行）

```bash
# 1. 选源：按关键词在上游 2,658 枚里找候选（英文子串 / 中文标题 / 标签）
node colorui-x/uni_modules/colorui-x/scripts/icon-normalize.mjs --find 购物车,cart

# 2. 在 theme/icon.css 末尾追加一条类规则（照存量的两行空体格式，字体块在文件更上方、不要动它）
#    .cuIcon-foo {
#    }

# 3. 在 scripts/icon-select.tsv 末尾追加一行（制表符分隔，前五列必填，rot 可省）
#    cuIcon-foo<TAB>iconpark:shopping-cart<TAB>filled<TAB>电商交易<TAB>购物车

# 4. 归一化：出 icons/cuIcon-foo.svg + 重写 manifest.tsv / report.tsv
npm run icon:normalize

# 5. 打包派生物：重写 static/fonts/cu-icon.ttf、icon.css 的字体块、utils/icon-codepoints.uts
npm run icon:build

# 6. 过闸（这步红了就不许交付）
npm run icon:gate
```

选择表列序：`name`｜`iconpark:<上游 id 或 name>`｜`outline|filled`｜`族`（16 族之一）｜`note`（就近说明）｜`rot`（可选，整枚绕画布中心转的度数）。
`--dry` 只跑不写盘，用于先验源选得对不对。

**只在仓库根跑得起来**：`icon:normalize` / `icon:build` / `icon:gate` 这三条 npm 入口和 `svg2ttf@^6.1.0`、`svgicons2svgfont@^16.0.0` 两枚依赖都登记在**仓库根** `package.json`，模块自身的 `package.json` 里 `scripts` 与 `devDependencies` 都是空的。
从 npm 装包的使用者拿不到那份根配置，也不会有 `node_modules`，所以第 4～6 步得换成直接指脚本：

```bash
npm i -D svg2ttf@^6.1.0 svgicons2svgfont@^16.0.0   # 依赖自己装
node node_modules/colorui-x/scripts/icon-normalize.mjs      # 代替 npm run icon:normalize
node node_modules/colorui-x/scripts/icon-build.mjs          # 代替 npm run icon:build
node node_modules/colorui-x/scripts/icon-gate.mjs           # 代替 npm run icon:gate
```

同理，选源用的上游清单 `icons-vendor/iconpark/icons.json`（3,092,081 B）也不在 `files` 白名单里，只在本仓存在 —— 第 1 步的 `--find` 只能在仓库根跑；外部扩展者请直接从 IconPark 官网按同名图标取 SVG。

## 风格只有两档，不是三档

上游 IconPark 有 outline / filled / 双色调三种，本管线只取前两档，因为字体是单色的：
`outline` ⇒ 丢掉所有 fill，每个图元按描边加粗成墨块（同向并集）；
`filled` ⇒ 外件取「填充 ∪ 描边外沿」成实心，内件（白色）变孔。
双色调无法在单色字体里保真，**不接受**；需要的自己确认能否降级成 filled。

## 闸的红线（`icon-gate.mjs` 硬查，逐条对应上面的约定）

| 查什么 | 上限 / 规则 |
|---|---|
| 行数与名序 | `manifest.tsv` 行数 = `icon.css` 契约条数，且逐行同名同序；每行码点 = `0xE000 + 下标`，越段或重复即 FAIL |
| cmap 对得上 | 字体里的 cmap 与 `active` 行的码点**逐位相等**（缺一个或多个都 FAIL），`unitsPerEm` = 1024 |
| 名字表对得上 | `utils/icon-codepoints.uts` 按 manifest 重算后**逐字节比对**，手改即 FAIL（`cuIconNames` 的长度与顺序就靠这条守住） |
| viewBox | 必须恰为 `0 0 1024 1024` |
| 元素与属性 | **有且只有一个 `<path>`**（多段合并进同一条 `d`）；出现 `<g>` / `<image>` / `<filter>` / `<text>` / `<mask>` / `<clipPath>` / `<use>` / `<defs>` 即 FAIL；出现 `transform=` / `url(#…)` / 渐变 / `stroke=` / `fill=` 即 FAIL |
| 单枚复杂度 | `d` 串 ≤ 8,192 B（现量最大 4,720 B）、轮廓 ≤ 24 块（现量最大 22）、不许有零面积子路径、包围盒不许越出 0–1024（容差 1） |
| 整包预算 | `cu-icon.ttf` ≤ 80 KB（80 × 1,024 = 81,920 B；现量 80,224 B，余量 1,696 B） |
| 派生物同步 | `icon.css` 字体块、`utils/icon-codepoints.uts`、TTF 三项按 manifest 重算比对，手改即 FAIL |
| 退役名册 | `retired.tsv` 每行：名字合法、退役日是 `YYYY-MM-DD`、原因非空、不重复；在册名**必须**仍在 `icon.css` 契约内（封存码点）、manifest 行态**必须**是 `retired`、**不许**留同名 `.svg`、**不许**再出现在 `icon-select.tsv` 里 |
| 交付边界 | `@font-face` 恰两条 src：`#ifdef MP` 内 base64（解码字节数须等于盘上 TTF）、`#ifndef MP` 内 `/uni_modules/colorui-x/static/fonts/cu-icon.ttf`；不许外链；模块内只许那一份 `.ttf` |

## 退役一枚

四步，缺一步闸就红：

1. 在 `icons/retired.tsv` 加一行：`<name><TAB>YYYY-MM-DD<TAB>原因`（这一行是「名字已发布过、码点永久封存」的**唯一机器可读载体**）。
2. 从 `scripts/icon-select.tsv` 删掉那一行。
3. 删掉 `icons/<name>.svg`。
4. 重跑第 4–6 步（normalize → build → gate）。

`theme/icon.css` 的选择器行**留着不动** —— 码点原位封存，`cuIconNames` 仍认这个名字，
`cuIconGlyph()` 仍返回那个字符，只是字体里没有字形，渲染成空白（App 端 PUA 未加载不画豆腐块，实测见
`docs/04-测试与验收/实测记录/T0-1.md` §6.1）。名字一旦发布就永久占用，不许回收给别的图形。
第 4 步之后 `manifest.tsv` 里那一行的状态是 `retired`（不是 `todo`），note 记 `retired:<日期> <原因>`；
字体里那一枚的字形会被摘掉，`--full` 也不再要求它出图（基线 296 减去在册退役项才是要求数）。

## 两条已知边界（别踩，踩了会静默返工）

1. **自绘 SVG 目前进不来**。闸要求 `active` 行必须带 `iconpark:` 前缀的来源 note，而 note 由 `icon-select.tsv`
   生成；手写一枚不在选择表里的 SVG 放进本目录，会被判「SVG 对应的行不是 active」而 FAIL。
   要加新图形，先在上游库里选；确实需要脱离上游的自绘通道，是另一个立项。
2. **退役名册只能手写**。`retired.tsv` 由 `normalize` 只读不写，加错列（少于两列）直接抛；
   想让某枚「暂时不出图但没退役」，那是把选择表行留着、SVG 摘掉 —— 行态会变成 `todo` 并被 `--full` 拦下，
   别拿 `retired` 当「先藏起来」用，退役是不可逆的（码点不许回收）。

## 重新构建会带 8 字节噪音，属预期

第 5 步**不是字节可复现的**：`svg2ttf` 把构建时刻写进字体的 `head` 表，一次纯重跑（一枚字形都没改）也会有 8 个字节变 ——
表目录里 `head` 的校验和 2 字节，加上 `head` 内 `checkSumAdjustment`、`created`、`modified` 各低 2 字节。
连带后果是 `theme/icon.css` 里那行 base64 整行重写（那行 113,794 B），diff 看着很大但内容等价。

所以：**加了图标就跑第 5、6 步并连派生物一起交付，不要为了「缩小 diff」手挑要提交的文件**。
闸不会被这个噪音误报，因为它只要求 `icon.css` 的 base64 与盘上 TTF 同源自洽（重算块比对 + 解码字节数相等），不比对时间戳。

## 上游与许可

本目录字形全部派生自 Volcengine IconPark（<https://iconpark.oceanengine.com/official>），Apache License 2.0。
逐枚对应关系记在 `manifest.tsv` 第 5 列 note 的 `iconpark:<id> <主题>` 前缀里；
许可原文见 `LICENSE-APACHE-2.0.txt`，改动声明见 `NOTICE.txt`。
上游原始数据缓存在 `../icons-vendor/iconpark/icons.json`（2,658 枚，不入库不随包），
跑第 1、4 步需要本地有它。
