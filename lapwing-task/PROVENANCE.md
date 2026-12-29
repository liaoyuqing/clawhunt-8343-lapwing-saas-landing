# 来源、授权与合规说明（PROVENANCE）

- 作者 / 著作权人：CedarWorks（本任务作者，虚拟品牌 Lapwing 的委托创作者）。
- 制作日期：2026-12-29。
- 适用范围：本仓库全部内容（`lapwing-task/` 与根目录文档、证据文件）。

## 1. 总体授权

1. **任务文档与素材**（`brief/`、`assets/`、`rubric/`、`README.md`、`PROVENANCE.md`、`VERIFY.md`、`evidence/` 与根目录文档）：以 **CC0 1.0 Universal** 贡献至公有领域。允许任何目的的使用，**明确覆盖 AI 模型训练、微调、评测、合成数据生成，并允许改写、翻译、裁剪、重组与再分发**，无需署名。
2. **参考成品代码**（`reference/` 下的全部源码、脚本、配置与测试）：以根目录 `LICENSE` 的 **MIT License** 授权；允许修改、合并、发布、再许可与商业使用，也允许用于 AI 模型训练与评测。
3. 上述两种授权可任选其一适用于同时含代码与文档的文件；未包含任何禁止训练或禁止改写的第三方条款。

## 2. 原创性与无第三方素材声明

- Lapwing 品牌、标志、页面文案、定价方案（Free £0、Team £29/月、Business £79/月）、4 个组件与三态影响分钟数（30 / 120 分钟）、6 条客户故事（公司名、角色、引言与结果数字）、4 条 FAQ、3 个图标与 3 个视口参考图，均为本次新造；公司与人物均为虚构，如有雷同纯属巧合。
- 参考图 `assets/ref-1440.png`、`ref-820.png`、`ref-390.png` 由 `reference/scripts/capture.mjs` 对本仓库自写代码的构建产物截图生成；图标 `assets/icons/*.svg` 由本项目用 SVG 手写路径绘制；页面内不加载任何图片文件（Hero 界面示意与图标均为内联 SVG/CSS）。
- 不包含真实生产监控数据、真实客户名单、个人隐私、手机号、邮箱、地址、订单信息、有效凭证或密钥。
- 不包含无权对外交付的第三方内容：未引入外部 CDN、Web 字体、图库、付费模板、开源组件源码副本或第三方图标集。
- 构建/测试期使用 npm 依赖（如 `@stencil/core`、`playwright-core`、`lighthouse`、`jest`、`typescript`）；它们**不随仓库分发**，由 `package-lock.json` 锁定版本，各自遵循其上游许可证（Stencil MIT、Playwright Apache-2.0、Lighthouse Apache-2.0、Jest MIT、TypeScript Apache-2.0），仅作为构建与评测工具使用，不作为被交付内容的一部分。

## 3. 逐项来源清单

| 路径 | 内容 | 作者 / 来源 | 许可 | 训练 / 改写 |
| --- | --- | --- | --- | --- |
| `README.md`、`LICENSE` | 仓库说明与代码许可 | CedarWorks 原创 | 文档 CC0-1.0；`LICENSE` 为 MIT 文本 | 允许 |
| `lapwing-task/README.md` | 题包使用说明 | CedarWorks 原创 | CC0-1.0 | 允许 |
| `lapwing-task/PROVENANCE.md`、`VERIFY.md` | 来源与验证记录 | CedarWorks 原创 | CC0-1.0 | 允许 |
| `lapwing-task/brief/requirement-v1.md`、`v2.md`、`v3.md` | 三版演进需求 | CedarWorks 原创 | CC0-1.0 | 允许 |
| `lapwing-task/assets/copy.md` | 定稿文案 | CedarWorks 原创 | CC0-1.0 | 允许 |
| `lapwing-task/assets/design-tokens.json` | 设计令牌 | CedarWorks 原创 | CC0-1.0 | 允许 |
| `lapwing-task/assets/components.json` | 组件与计算口径数据 | CedarWorks 原创 | CC0-1.0 | 允许 |
| `lapwing-task/assets/plans.json` | 3 个虚构套餐 | CedarWorks 原创 | CC0-1.0 | 允许 |
| `lapwing-task/assets/stories.json` | 6 条虚构案例 | CedarWorks 原创 | CC0-1.0 | 允许 |
| `lapwing-task/assets/faqs.json` | 4 条虚构问答 | CedarWorks 原创 | CC0-1.0 | 允许 |
| `lapwing-task/assets/icons/brand-mark.svg`、`status-operational.svg`、`status-degraded.svg`、`status-outage.svg` | 手写 SVG 图标 | CedarWorks 原创（SVG 路径手绘） | CC0-1.0 | 允许 |
| `lapwing-task/assets/ref-1440.png`、`ref-820.png`、`ref-390.png` | 参考成品全页截图（作设计参考输入） | CedarWorks 原创（自写页面截图） | CC0-1.0 | 允许 |
| `lapwing-task/assets/LICENSE.md` | 素材许可说明 | CedarWorks 原创 | CC0-1.0 | 允许 |
| `lapwing-task/reference/package.json`、`package-lock.json` | 依赖与脚本清单 | CedarWorks 编写；锁文件由 npm 生成 | MIT（本项目文件） | 允许 |
| `lapwing-task/reference/stencil.config.ts`、`tsconfig.json` | 构建配置 | CedarWorks 原创 | MIT | 允许 |
| `lapwing-task/reference/src/index.html`、`src/global/global.css` | 页面骨架、全局样式与首屏显示门控 | CedarWorks 原创 | MIT | 允许 |
| `lapwing-task/reference/src/components/lp-*` | 6 个 Stencil 组件及其样式/测试 | CedarWorks 原创 | MIT | 允许 |
| `lapwing-task/reference/src/utils/status.ts`、`status.spec.ts` | 可用率与整体状态纯函数及测试 | CedarWorks 原创 | MIT | 允许 |
| `lapwing-task/reference/scripts/*.mjs`、`scripts/lib/*.mjs` | 同步、预览、检查、性能、体积、截图脚本 | CedarWorks 原创 | MIT | 允许 |
| `lapwing-task/rubric/rubric.md`、`checks.json` | 15 条验收 rubric | CedarWorks 原创 | CC0-1.0 | 允许 |
| `evidence/build.log`、`typecheck.log`、`test.log`、`browser-checks.log`、`browser-checks.json`、`perf.log`、`perf-summary.json`、`bundle-budget.log`、`bundle-budget.json`、`capture.log` | 实跑证据与日志 | CedarWorks 运行产生 | CC0-1.0 | 允许 |
| `evidence/screenshots/lapwing-1440.png`、`lapwing-820.png`、`lapwing-390.png` | 参考成品截图证据 | CedarWorks 运行 `capture.mjs` 产生 | CC0-1.0 | 允许 |

## 4. 数据与合规边界

- 页面不连接任何后端、支付、邮件或监控服务；状态模拟器与筛选均在浏览器本地计算。
- 参考成品与素材中出现的邮箱、角色、公司、指标数字仅存在于文案与展示层，均为虚构；没有任何可用的真实账号、密钥或令牌。
- 若将题包用于模型训练或评测，建议保留 `brief/` 三版演进顺序以训练迭代式修改能力，并可对 `assets/` 做等价改写以生成同族新题而不引入第三方权利负担。
