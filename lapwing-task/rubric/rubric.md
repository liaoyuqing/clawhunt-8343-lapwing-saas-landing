# Lapwing 落地页 · 验收 rubric（15 条，是/否）

本 rubric 由前端工程与无障碍/性能评审视角设计，对应 5 条视觉条件（V1–V5）、5 条功能条件（F1–F5）、5 条定量条件（Q1–Q5）。每条只取「是」或「否」：命令退出码为 0 且输出对应 `[ID] PASS` 行为「是」，否则为「否」。全部 15 条为「是」为满分；同一条件下的多个断言必须全部满足才算「是」。

机器可读版本见 [`checks.json`](./checks.json)（字段：`id`、`category`、`condition`、`command`、`expected`、`evidence`）。

## 运行前准备

在 `lapwing-task/reference/` 下执行：

```bash
npm ci
npm run build
```

浏览器检查脚本需要本机有 Chromium/Chrome/Edge（脚本依次查找 `CHROME_PATH`、Playwright 缓存与系统浏览器），会自动启动临时预览端口，无需手动 `npm start`。`npm run checks` 一次执行 V1–V5、F1–F5、Q3；单条用 `--id <ID>`。

## 视觉条件（5 条）

| ID | 达标条件（是/否） | 检查命令（在 reference/ 下） | 预期输出 / 证据 |
| --- | --- | --- | --- |
| V1 | 在 1440×900、820×1180、390×844 三个视口加载并渲染全部区块后，文档与正文均无横向滚动条，且没有任何可见元素超出视口左右边缘；三个视口全部满足为「是」。 | `node scripts/run-checks.mjs --id V1` | 退出 0，输出 `[V1] PASS — 1440px ... overflowing=0 | 820px ... | 390px ...`；`evidence/browser-checks.log` |
| V2 | 在三个视口下，对 DOM 中每一段可见文本，按其颜色与实际合成背景色计算 WCAG 对比度，最小对比度 ≥ 4.5:1（不设大字号豁免）；三个视口全部满足为「是」。 | `node scripts/run-checks.mjs --id V2` | 退出 0，输出 `[V2] PASS — 1440px checked=173 minRatio=5.47 ... below4.5=0 ...`；`evidence/browser-checks.log` |
| V3 | 页面恰有 1 个 `h1`；按 DOM 顺序收集到的 23 个 `h1–h6` 层级不跳级（相邻标题最多加深一级）；两者都满足为「是」。 | `node scripts/run-checks.mjs --id V3` | 退出 0，输出 `[V3] PASS — h1Count=1 ... headings=23 ... jumps=0`；`evidence/browser-checks.log` |
| V4 | 状态模拟器的 API 状态胶囊在 Operational / Degraded / Outage 三种状态下，分别显示三种不同的状态文字，且每种状态胶囊内恰有 1 个图标、三种状态的图标形状互不相同（文字 + 图标双重编码，不只靠颜色）；全部满足为「是」。 | `node scripts/run-checks.mjs --id V4` | 退出 0，输出 `[V4] PASS — pill texts=[Operational, Degraded, Outage]; icons per state=[1,1,1]; distinct icon shapes=3/3`；`evidence/browser-checks.log` |
| V5 | 仅用 Tab 键可从页面起点循环到达全部可见、可聚焦的交互控件（链接、按钮、每个单选组的当前选中项、筛选 chip、FAQ 触发按钮、表单外链等），且每个获得键盘焦点的控件都有可见焦点环（outline 宽度 ≥ 2px 或等效 box-shadow）；1440 与 390 两个视口均满足为「是」。 | `node scripts/run-checks.mjs --id V5` | 退出 0，输出 `[V5] PASS — 1440px tabbable=25, reached=25, ... missing=0, focusRingMissing=0 | 390px tabbable=24, reached=24, ...`；`evidence/browser-checks.log` |

## 功能条件（5 条）

| ID | 达标条件（是/否） | 检查命令（在 reference/ 下） | 预期输出 / 证据 |
| --- | --- | --- | --- |
| F1 | 不刷新页面的前提下：把 API 切到 Outage 后，整体横幅为 `Major outage`、可用率为 `99.72%`；再把 Billing 切到 Degraded，可用率为 `99.65%` 且横幅为 `Major outage`；把 4 个组件全部切回 Operational，横幅为 `All systems operational`、可用率为 `100.00%`。所有断言成立为「是」。 | `node scripts/run-checks.mjs --id F1` | 退出 0，输出 `[F1] PASS — api=Outage -> Major outage / 99.72%; billing=Degraded -> Major outage / 99.65%; all=Operational -> All systems operational / 100.00%; no-reload marker=alive`；`evidence/browser-checks.log` |
| F2 | 4 个组件各有 3 个单选按钮且初始每组恰有 1 项选中；API 组按 `→ → ← ←` 依次选中 Degraded、Outage、Degraded、Operational；Dashboard、Webhooks、Billing 组从 Operational 按 `←` 循环到 Outage、再按 `→` 回到 Operational；每次按键后焦点位于新选中项且该组 `aria-checked="true"` 恰有 1 个；全部满足为「是」。 | `node scripts/run-checks.mjs --id F2` | 退出 0，输出 `[F2] PASS — groups=[api:3/operational, ...] | api ArrowRight->degraded ... | dashboard ArrowLeft->outage(wrap) ArrowRight->operational ...`；`evidence/browser-checks.log` |
| F3 | 4 个筛选 chip 文案依次为 `全部 6`、`1–10 人 3`、`11–50 人 2`、`51+ 人 1`；默认计数 `显示 6 / 6` 且有 6 张卡片；选择 1–10 人、11–50 人、51+ 人、全部后分别显示 3、2、1、6 张对应规模卡片与 `显示 3 / 6` 等计数，且每次恰有一个 chip 的 `aria-pressed="true"` 且为当前选项；全部满足为「是」。 | `node scripts/run-checks.mjs --id F3` | 退出 0，输出 `[F3] PASS — initial 显示 6 / 6 cards=6 | chips=[全部 6 / 1–10 人 3 / 11–50 人 2 / 51+ 人 1] | 1-10->显示 3 / 6 cards=3 | 11-50->显示 2 / 6 cards=2 | 51+->显示 1 / 6 cards=1 | all->显示 6 / 6 cards=6`；`evidence/browser-checks.log` |
| F4 | FAQ 有 4 个触发按钮；初始全部 `aria-expanded="false"` 且 4 个面板均隐藏；点击第 1 项后仅第 1 项展开；点击第 2 项后第 1 项自动收起且仅第 2 项展开；再次点击第 2 项后全部收起且面板全部隐藏、可见面板数为 0；全部满足为「是」。 | `node scripts/run-checks.mjs --id F4` | 退出 0，输出 `[F4] PASS — triggers=4; initial none open; open#0 expanded=true,false,false,false hidden=false,true,true,true; open#1 closes#0 ...; re-click#1 -> all closed ... visiblePanels=0`；`evidence/browser-checks.log` |
| F5 | 顶栏粘性（滚动后 `nav` 顶部仍在视口顶部 0）；滚动定位到定价、案例、问答时，`aria-current="location"` 分别落在「定价」「案例」「问答」导航项；依次点击概览、状态、定价、案例、问答 5 个导航锚点后，URL hash 正确、当前项高亮正确，且目标标题顶部不低于导航底部（不被遮挡）；全部满足为「是」。 | `node scripts/run-checks.mjs --id F5` | 退出 0，输出 `[F5] PASS — sticky navTop=0; scroll highlight: pricing->定价, stories->案例, faq->问答; anchors: hero ... clearance=152px ... status ... clearance=144px ... faq ... clearance=143px`；`evidence/browser-checks.log` |

## 定量条件（5 条）

| ID | 达标条件（是/否） | 检查命令（在 reference/ 下） | 预期输出 / 证据 |
| --- | --- | --- | --- |
| Q1 | `npm run build` 退出码为 0，构建日志出现 `build finished`，且产物 `www/index.html` 存在；全部满足为「是」。 | `npm run build`，随后 `node -e "console.log(require('node:fs').existsSync('www/index.html'))"` | 构建退出 0；文件存在检查输出 `true`；`evidence/build.log` |
| Q2 | `npm test` 退出码为 0；Stencil spec 测试全部通过（实际为 4 个套件、13 个用例）；`src/utils/status.spec.ts` 包含并通过对 `100.00%`、`99.93%`、`99.72%`、`99.65%`、`98.89%` 的断言；全部满足为「是」。 | `npm test` | 退出 0；日志含 `Test Suites: 4 passed, 4 total` 与 `Tests: 13 passed, 13 total`；`evidence/test.log` |
| Q3 | 加载页面、滚动遍历全页并操作筛选 chip、FAQ 首项与 API→Outage 期间，`console.error` 为 0 条、未捕获 `pageerror` 为 0 个、失败请求为 0 个；全部满足为「是」。 | `node scripts/run-checks.mjs --id Q3` | 退出 0，输出 `[Q3] PASS — console errors=0, page errors=0 separate, failed requests counted together; total=0`；`evidence/browser-checks.log` |
| Q4 | Lighthouse 13（Performance 类别，移动仿真，390×844、DPR 1.75，simulated throttling）对构建产物实测：Performance ≥ 90、LCP < 2.5 s、CLS < 0.1；三个阈值全部满足为「是」。 | `node scripts/perf-check.mjs` | 退出 0，输出 `[Q4] PASS — Lighthouse performance=<分数>/100 (>=90), LCP=<秒>s (<2.5s), CLS=<值> (<0.1) ...`；`evidence/perf.log`、`evidence/perf-summary.json` |
| Q5 | `www/build/` 下全部 `.js` 文件的 gzip 体积合计 ≤ 80 KB（81,920 字节，按 1024 字节/KB），且这些 JS 不包含 React/Vue/Svelte/Solid/Lit/Preact/Alpine/Mithril/Angular/Qwik/Ember/Aurelia/Backbone/Hyperapp/htmx 运行时特征；运行时依赖只有 `@stencil/core`；全部满足为「是」。 | `node scripts/bundle-budget.mjs` | 退出 0，输出 `[Q5] PASS — JS gzip total=20.32 KB (<= 80 KB) ... banned runtime hits=0; runtime deps=[@stencil/core]`；`evidence/bundle-budget.log`、`evidence/bundle-budget.json` |

## 评分与记录

- 计分：每条「是」= 1 分（视觉 5 + 功能 5 + 定量 5 = 15 分）；「否」= 0 分。建议同时报告三类各自得分（x/5）与总分（x/15）。
- 记录要求：逐条记录命令退出码、PASS/FAIL 行或日志摘录；若需人工复判，以本次运行的 `evidence/browser-checks.json`、`evidence/perf-summary.json`、`evidence/bundle-budget.json` 为准。
- 稳定性：Q4 为 Lighthouse 模拟节流，另见 `VERIFY.md` 中重复运行的观测值；判定以当次命令输出为准。
- 版本：v1（2026-12-29），与 `requirement-v3.md` 对应；15 条条件与 `checks.json` 一一对应。
