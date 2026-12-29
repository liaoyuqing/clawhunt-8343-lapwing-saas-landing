# Lapwing SaaS 落地页 · Visual Coding 题包（专家）

一道完整的「Visual Coding 网站开发 · SaaS 落地页 · 专家」题目：为虚构 SaaS 产品 **Lapwing**（面向小型 SaaS 团队的状态页与故障通报工具）实现一页营销落地页。题包包含四部分，可整体用于 Visual Coding 能力评测，也可用于采集/训练创意编程任务数据。

## 四部分一览

| 部分 | 位置 | 内容 |
| --- | --- | --- |
| 1. 原始需求（含多轮演进） | [`brief/requirement-v1.md`](./brief/requirement-v1.md)、[`v2.md`](./brief/requirement-v2.md)、[`v3.md`](./brief/requirement-v3.md) | v1 结构与文案 → v2 状态模拟器/筛选/手风琴/粘性导航 → v3 无障碍、390px 与性能预算；按顺序下发可考察迭代能力 |
| 2. 输入素材 | [`assets/`](./assets/) | 3 个视口参考图、设计令牌、components/plans/stories/faqs 数据、定稿文案、SVG 图标；[`PROVENANCE.md`](./PROVENANCE.md) 与 [`assets/LICENSE.md`](./assets/LICENSE.md) 说明来源与授权 |
| 3. 参考成品 | [`reference/`](./reference/) | Stencil 4.45.8 + TypeScript 的 6 个 Web Components；零依赖预览服务器；构建、类型检查、spec 测试、浏览器检查、Lighthouse 与体积预算脚本 |
| 4. 验收 rubric | [`rubric/rubric.md`](./rubric/rubric.md)、[`checks.json`](./rubric/checks.json) | 15 条是/否条件：视觉 5（V1–V5）、功能 5（F1–F5）、定量 5（Q1–Q5），每条配可执行命令与预期输出 |

另附 [`VERIFY.md`](./VERIFY.md)（实跑结果与证据索引）、[`PROVENANCE.md`](./PROVENANCE.md)（逐文件来源与授权）、[`LICENSE`](../LICENSE)（代码 MIT）。

## 场景与难度

- 场景：SaaS 落地页；题型：Visual Coding 网站开发；难度：专家。
- 专家难度来自真实工程复杂度而非篇幅：4 个组件 × 3 态的单选组交互与可用率实时计算、键盘 roving tabindex、筛选与单开手风琴的 ARIA 状态同步、`IntersectionObserver` 滚动高亮、锚点偏移、三视口响应式、WCAG AA 对比度、Lighthouse 移动预算、JS gzip 与禁用重框架运行时。
- 独立选题：品牌、文案、组件分钟数、套餐、6 条案例、4 条 FAQ、Stencil Web Components 架构与「状态模拟器 × 规模筛选 × 手风琴 × 静态定价卡」组合均为原创，未复用其他题包的数据与结构。

## 怎么用（考生 / 评测者）

- 作为考试题：只向考生提供 `brief/`、`assets/`（不含 `reference/`、`rubric/`、`evidence/`），按 v1 → v2 → v3 逐轮追加需求；要求交付可运行工程与自检结果。
- 作为参考解与评分：评测者在干净目录使用 `reference/` 实跑，再按 `rubric/` 的 15 条命令逐条判定。
- 作为数据：`brief/` 的多轮演进 + `assets/` 的一手设计约束 + `reference/` 的可执行解 + 15 条机器可判条件，可配对生成「需求-代码-验证」样本；`PROVENANCE.md` 与 `assets/LICENSE.md` 已覆盖训练与改写授权。

## 快速开始（参考成品）

环境：Node.js 22（已验证 v22.22.2）与 npm；浏览器检查与 Lighthouse 需要本机有 Chromium / Chrome / Edge（可用环境变量 `CHROME_PATH` 指定可执行文件）。

```bash
cd reference
npm ci
npm run build      # 同步 assets 数据到 src/data 并运行 stencil build，产物在 www/
npm start          # 零依赖静态预览，默认端口 4173；被占用时用 LAPWING_PORT=4174 npm start
npm test           # Stencil spec：4 个套件 / 13 个用例
npm run typecheck  # tsc --noEmit
```

- 预览服务器默认监听端口 4173；可在浏览器访问 IPv6 回环地址 `http://[::1]:4173/`（若仅启用 IPv4，则访问本机回环 IPv4 地址的同一端口）。
- 预览进程对文本资源（HTML/JS/CSS/JSON/SVG）自动 gzip，与 Lighthouse 预算口径一致。
- `npm run checks` 会自动在空闲临时端口启动预览服务器并执行 V1–V5、F1–F5、Q3（11 条）；单条执行用 `node scripts/run-checks.mjs --id V3`；加 `--no-write` 不写 `evidence/browser-checks.json`。
- `npm run perf`（Lighthouse 移动性能）、`npm run budget`（JS gzip 与运行时特征）、`npm run screenshots`（重拍三个视口参考图与证据截图）。

依赖与外部账号：全部功能在执行 `npm ci` 后即可离线运行（构建期需要 npm registry 或已缓存依赖）；页面运行时零外部请求、零账号、零密钥、无 mock 服务。若环境无外网，请预先准备 npm 缓存或使用可访问的 npm 镜像。

## 实现要点（参考成品）

- 组件：`lp-nav`、`lp-hero`、`lp-status-sim`、`lp-pricing`、`lp-stories`、`lp-faq`（`src/components/`）；CTA 与页脚为 `src/index.html` 静态标记。
- 数据：`scripts/sync-data.mjs` 在构建/测试前把 `../assets/{stories,faqs,plans,components}.json` 复制到 `src/data/`，组件通过 JSON import 读取，`assets/` 为唯一事实来源。
- 计算：`src/utils/status.ts` 的 `overallStatus`（最差态）、`impactMinutes`（30/120 分钟）与 `uptimePercent`（以 43,200 分钟为基数的整数基点四舍五入）。
- 访问性：每组单选按钮采用 roving tabindex 与 `aria-checked`；整体横幅与可用率数字各带 `aria-live="polite"`；故事筛选使用 `aria-pressed`；FAQ 使用 `aria-expanded`/`aria-controls`/`hidden`/`role="region"`。
- 首屏与布局稳定：`src/index.html` 在所有 6 个组件水合完成前隐藏 `main`/`footer`，完成后再一次性显示，首帧即终态布局（CLS=0）；折叠下方区块使用 `content-visibility: auto` 与按断点标定的 `contain-intrinsic-size`，并已在 F5 中验证不破坏锚点定位。
- 无障碍对比度：全部可见文本 ≥ 4.5:1（实测最小 5.47:1）；焦点环为 3px outline（深色区使用琥珀色）。
- 体积：运行时依赖只有 `@stencil/core`；`www/build/` 全部 JS gzip 合计 20.32 KB（预算 80 KB）。

## 已运行验证摘要

详见 [`VERIFY.md`](./VERIFY.md) 与仓库根目录 `evidence/`：`npm ci`（干净副本）→ `build` / `typecheck` / `test`（13 passed）/ `run-checks`（11/11 PASS）/ `perf`（Performance 98、LCP 0.75 s、CLS 0.0000）/ `bundle-budget`（20.32 KB gzip、禁用运行时命中 0）。

## 已知边界与说明

- Stencil 4 的内置 Jest spec 运行器会打印一条「v5 将移除」的弃用警告；不影响 `npm test` 退出码与结果（4 套件 / 13 用例全部通过）。
- 性能检查使用 Lighthouse 13.9.1 的移动仿真（模拟节流），分数随机器负载有波动；`VERIFY.md` 记录了一次证据运行与重复观测范围（94–98）。
- 无 JS 时页面只有静态 CTA/页脚，且会在 load 后 2.5 s 被显示门控放出；动态区块依赖脚本渲染（本任务要求 JavaScript 交互）。
- 授权与来源逐项说明见 [`PROVENANCE.md`](./PROVENANCE.md)；素材许可为 CC0-1.0，代码为 MIT。
