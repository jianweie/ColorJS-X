# 第三方许可与致谢（THIRD-PARTY NOTICES）

本文件是 `colorui-x` 包的第三方许可聚合件，随 npm 包与插件市场包一同分发。
包自身的许可见同目录 `LICENSE`（MIT）。图标字形的 Apache-2.0 全文单独放在 `icons/LICENSE-APACHE-2.0.txt`，改动说明见 `icons/NOTICE.txt`。

**本包对上游的实际使用形态**（本节是许可声明成立的事实依据，别删）：

| 上游 | 用法 | 是否复制原文 |
|---|---|---|
| [coloruicss](https://github.com/weilanwl/coloruicss) | 视觉语言与色值来源。`theme/base.css` / `theme/color.scss` / `theme/layout.css` 三份样式中**共 640 行与上游 `main.css` 逐字相同**（264 / 157 / 219），判据 `grep -F -x -f <上游 main.css> <文件> \| wc -l`；其余为适配 uni-app x 的改写与新增 | **是**（CSS 声明层） |
| [uView 2.0](https://gitee.com/umicro/uView2.0) | 组件 props / emits / 行为语义的规格参照。抽查比对 `cu-button.uvue` 与上游 `u-button.vue`：逐字重合 **5 行**，且全为 `<template>` / `</script>` 一类结构行 ⇒ `.uvue` 为按规格重写 | 否（`.uvue` 为按规格重写） |
| [IconPark](https://iconpark.oceanengine.com/official) | 296 枚图标字形来源，经本仓管线归一化为 1024 网格闭合轮廓后合成自有字体 `cuIcon` | 字形经转换后随包；许可全文随包 |

> 上一版 README 曾写「本包未复制上游任何源码文件」，该句对 `.vue` 成立、对 CSS 不成立，已在本文件与 README 两处订正为按上表口径表述。

---

## 1. coloruicss（MIT）

```text
MIT License

Copyright (c) 2018 weilanwl

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## 2. uView 2.0（MIT）

```text
MIT License

Copyright (c) 2023 www.uviewui.com

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## 3. IconPark（Apache License 2.0）

本包使用的 296 枚字形派生自 IconPark，按 Apache License 2.0 分发。
许可全文：`icons/LICENSE-APACHE-2.0.txt`；逐枚对应关系与修改说明：`icons/manifest.tsv` 的 `note` 列与 `icons/NOTICE.txt`。
品牌类图标（本包只有 `cuIcon-weixin` 一枚）的图形仍归各自商标权人，本包只授予使用其形状的权利，不授权商标。

---

## 4. 不随包的第三方资产

本包**不含**任何第三方图标字体文件，也不外链图标 CDN；上游 coloruicss 的 `//at.alicdn.com/t/font_533566_*` 字体未进入本仓，图标由自建管线产出。
