<p align="center">
  <a href="https://xxm222.github.io/ecommerce-batch-listing/"><img src="docs/assets/goods-workspace.svg" width="100%" alt="电商批量上架助手 · Goods Workspace · 整理一次商品资料，按店批量保存草稿"></a>
</p>

<p align="center">
  <a href="https://github.com/XXm222/ecommerce-batch-listing/releases/latest"><img alt="最新正式版" src="https://img.shields.io/github/v/release/XXm222/ecommerce-batch-listing?label=Release&amp;color=315ED8"></a>
  <a href="https://github.com/XXm222/ecommerce-batch-listing/actions/workflows/ci.yml"><img alt="主分支构建与测试" src="https://img.shields.io/github/actions/workflow/status/XXm222/ecommerce-batch-listing/ci.yml?branch=main&amp;label=CI"></a>
  <a href="https://github.com/XXm222/ecommerce-batch-listing/releases"><img alt="发布附件累计下载次数" src="https://img.shields.io/github/downloads/XXm222/ecommerce-batch-listing/total?color=315ED8&amp;label=Downloads"></a>
</p>

<p align="center">
  <a href="https://xxm222.github.io/ecommerce-batch-listing/">官网</a> · <a href="#版本对比">版本对比</a> · <a href="#平台与功能">平台模板</a> · <a href="#第一次保存草稿">上手指南</a> · <a href="#公开许可与商业授权">授权</a>
</p>

**电商批量上架助手**支持拼多多、淘宝 / 天猫和抖店。导入 Excel 或采集自家在售商品，在本机核对图片、规格、价格和库存，再按店铺批量保存草稿。**正式发布由你在商家后台确认。**

<p align="center">
  <a href="https://github.com/XXm222/ecommerce-batch-listing/releases/download/v0.1.71/GoodsWorkspace-0.1.71-win-x64.exe"><img src="docs/assets/download-windows.svg" alt="下载 Windows x64 安装包" width="152"></a>
  &nbsp;
  <a href="https://github.com/XXm222/ecommerce-batch-listing/releases/download/v0.1.71/GoodsWorkspace-0.1.71-mac-arm64.dmg"><img src="docs/assets/download-macos.svg" alt="下载 macOS Apple 芯片安装包" width="152"></a>
</p>

<p align="center">
  公开版 <a href="https://github.com/XXm222/ecommerce-batch-listing/releases/tag/v0.1.71">v0.1.71</a> · <a href="https://github.com/XXm222/ecommerce-batch-listing/releases/download/v0.1.71/SHA256SUMS.txt">SHA-256 校验值</a> · <a href="CHANGELOG.md">更新记录</a>
</p>

<p align="center"><sub>公开版遵循 <a href="LICENSE">PolyForm Noncommercial 1.0.0</a> · 经营性使用请先取得<a href="#公开许可与商业授权">书面授权</a></sub></p>

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/assets/preview-still.webp">
  <img src="docs/assets/listing-preview.webp" width="100%" alt="电商批量上架助手 v0.1.71 演示。查看三平台商品列表、选择目标平台、更换主图并逐项核对规格价格。">
</picture>
<p align="center"><sub>v0.1.71 桌面演示 · 使用虚构商品数据 · <a href="docs/assets/preview-still.webp">查看静态大图</a></sub></p>

<a name="开放版本与商业版pro功能差异"></a>

## 版本对比

本仓库提供公开版源码和安装包。Pro 版独立维护，包含公开版功能，另支持多店并发、按店调价和 AI 生图。

| 功能 | 公开版 | 商业版 Pro |
| --- | --- | --- |
| 商品资料 | Excel 导入、在售采集、本机存储 | 支持跨平台复制，保留图片和规格 |
| 草稿保存 | 每批一家店，可选多件商品 | 最多 10 家店同时保存，单店异常不影响其他店 |
| 多店防重 | 逐件手动调整 | 一键按店调价、轮换主图、调整标题和 SKU 编码 |
| AI 生图 | 使用已有图片 | 自选模型生成主图、详情图和标题 |
| MCP 接入 | 15 个工具，覆盖采集、整理与草稿 | 23 个工具，支持生图、审图和入库 |
| 使用许可 | 非商业许可 | 书面商业授权，可另约店铺或类目适配 |

**同平台、同类目的商品可以复用资料。** 例如 A 店上新 12 款，B 店只上其中 5 款。先为 A 店保存全部草稿，再为 B 店勾选其中 5 款，无需重新导入。用 Pro 按店调价时，资料库中的原价保持不变。

<a name="类目覆盖现状"></a>

## 平台与功能

下表列出已在真实店铺验证的草稿范围。导出模板、采集在售商品和保存草稿对类目的要求各不相同。

| 平台 | 已验证可保存草稿 | 使用前请确认 | Excel 资料 |
| --- | --- | --- | --- |
| **拼多多** | 普通商品，含类目属性 | 核对拼单价与单买价。需要绑定类目属性的规格模板仍待适配 | [模板](resources/templates/商品资料模板.xlsx) · [示例](resources/templates/商品资料示例.xlsx) |
| **淘宝 / 天猫** | 常规单规格、双维度多规格及乘用车轮胎等标准类目 | 可填 3:4 主图、白底图和视频 ID。复杂类目请先确认 | [模板](resources/templates/淘宝商品资料模板.xlsx) · [示例](resources/templates/淘宝商品资料示例.xlsx) |
| **抖店** | 乘用车轮胎，已核对 24 项属性，其中 14 项必填 | 非乘用车轮胎和手机数据线仅完成部分配置，尚未验证草稿 | [模板](resources/templates/抖店商品资料模板.xlsx) · [示例](resources/templates/抖店商品资料示例.xlsx) |

<details>
<summary><strong>已有在售商品，如何复用图片和规格？</strong></summary>

打开「店铺商品采集」，选择自己的来源店铺，勾选 1–50 件商品。单件导出为 Excel，多件打包为 ZIP。

- **拼多多**可直接选择「存入资料库」。再次采集同一件商品时，保留已有的本地修改。
- **淘宝 / 天猫、抖店**在 v0.1.71 桌面端请先导出 Excel，再到「商品资料」上传。多件商品先解压 ZIP。
- 要把整理好的资料交给同事，在「商品资料」中选择「批量导出资料」即可。

</details>

<details>
<summary><strong>怎样确认自己的类目能否使用？</strong></summary>

先确认店铺已开通目标类目。抖店可在「商品资料 → 模板下载 → 按类目导出属性清单」中查看具体类目的必填项、选项和单位。换类目后请重新导出。

建议用一件有代表性的商品验证完整流程。若类目未列出，可在 [Issues](https://github.com/XXm222/ecommerce-batch-listing/issues/new) 提供平台、完整类目路径和规格示例。请勿公开店铺凭据、客户资料或未脱敏的工作簿。

</details>

## 第一次保存草稿

安装前可在[发布页](https://github.com/XXm222/ecommerce-batch-listing/releases/latest)核对文件名与校验值。当前 Windows x64 安装包未签名，macOS 安装包适用于 Apple 芯片，已通过 Developer ID 正式签名和 Apple 公证，并附加公证票据。

1. **准备商品。** 打开「商品资料 → 模板下载」，选择平台并下载填写示例或空白模板。一件商品用一份工作簿，每种规格组合占一行。
2. **导入并检查。** 点击「上传 Excel」或「选择文件夹」。核对主图顺序、规格图、价格和库存，点击「保存商品资料」。这一步只写入本机资料库。
3. **核对店铺。** 在「设置 → 连接与环境」按连接教程完成设置，再到「店铺管理」添加店铺并核对登录。抖店需绑定后台店铺编号。
4. **保存草稿。** 勾选商品，点击「选择店铺」，确认目标店铺后点击「开始填写并保存草稿」。在「执行记录」查看每件商品的结果，再到商家后台复核。

> [!TIP]
> 界面显示「本机检查通过」时，平台仍会校验类目和店铺权限。如果结果显示「待核对」，请先在对应店铺的草稿箱查找，避免重复提交。

[查看使用文档](项目文档/README.md) · [报告问题](https://github.com/XXm222/ecommerce-batch-listing/issues/new) · [查看已知问题](https://github.com/XXm222/ecommerce-batch-listing/issues)

## 集成与开发

<details>
<summary><strong>通过 MCP 接入 AI 助手</strong></summary>

在「设置 → 连接与环境 → MCP 通道」启用服务，点击「复制配置」，将配置添加到支持 MCP 的客户端。配置包含访问密钥，请勿公开分享。

首次接入时，建议先用只读任务确认配置是否生效。

> 查看淘宝商品模板，列出必填字段和图片要求。不要修改资料或保存草稿。

公开版可用 `get_template_spec` 读取模板规范，用 `list_products` 查看商品。确认店铺和商品后，调用 `save_to_draft` 保存草稿，再用 `get_tasks` 查询结果。完整工具清单见[公开版 MCP 实现](electron/mcp-server.ts)。

</details>

<details>
<summary><strong>本地开发、测试与构建</strong></summary>

桌面端使用 Electron、React、TypeScript 和 Vite，本机资料库使用 SQLite（sql.js）。开发环境与 [CI](.github/workflows/ci.yml) 使用 Node.js 24.19.0 和 pnpm 11.19.0。

```bash
git clone https://github.com/XXm222/ecommerce-batch-listing.git
cd ecommerce-batch-listing
pnpm install --frozen-lockfile
node node_modules/electron/install.js
pnpm dev
```

`pnpm dev` 同时启动 Vite 和 Electron。可用 `GOODS_WORKSPACE_DATA_DIR` 指定独立的测试资料目录。

```bash
pnpm format:check
pnpm typecheck
pnpm test
pnpm build
```

</details>

## 公开许可与商业授权

如需 Pro 演示、商业授权或店铺适配，请说明**经营平台、具体类目、店铺数量**，以及是否需要 AI 生图、多店并发或二次开发。

<p align="center">
  <a href="https://xxm222.github.io/ecommerce-batch-listing/#contact"><img src="docs/assets/contact-wechat.png" width="144" alt="微信咨询二维码一"></a>
  &nbsp;&nbsp;
  <a href="https://xxm222.github.io/ecommerce-batch-listing/#contact"><img src="docs/assets/wechat-secondary.png" width="144" alt="微信咨询二维码二"></a>
  <br>
  <sub>任选一个二维码，用微信扫码，备注「上架助手」</sub><br>
  <a href="mailto:suhmyh@foxmail.com">suhmyh@foxmail.com</a> · <a href="https://xxm222.github.io/ecommerce-batch-listing/#contact">联系商业合作</a>
</p>

自营网店、企业经营、代运营和代上架等商业用途须事先取得书面授权。公开版的使用、修改与分发范围见 [LICENSE](LICENSE) 和 [NOTICE](NOTICE)。分发时须提供许可全文或许可网址，并原样转交所有以 `Required Notice:` 开头的声明。第三方组件适用各自的许可。商业授权范围以双方书面约定为准。

Required Notice: Copyright (c) 2026 商品运营台项目 (https://github.com/XXm222/ecommerce-batch-listing)
