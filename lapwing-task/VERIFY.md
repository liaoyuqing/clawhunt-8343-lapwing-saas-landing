# VERIFY · 实跑验证记录（参考成品）

> 记录时间：2026-12-29（开发机）与 2026-12-30（干净副本复跑）。
> 运行环境：Windows 11 · Node.js v22.22.2 · npm 11.12.1 · Python 3.11.9 · Chromium（Playwright 缓存 chromium-1259，路径由 `scripts/lib/chrome.mjs` 自动发现）。
> 运行目录：`lapwing-task/reference/`。所有命令均为真实执行，下方为原样输出摘录；完整日志见 `evidence/`（开发机）与 `evidence/clean/`（干净副本）。

## 0. 两轮验证的关系

| 轮次 | 目录 | 说明 | 日志 |
| --- | --- | --- | --- |
| 第 1 轮（开发机） | `lapwing-task/reference/` | 迭代开发过程中的实跑 | `evidence/*.log`、`evidence/*.json` |
| 第 2 轮（干净副本） | `.clean-build/lapwing-task/reference/` | 从工作目录复制出、**不含 `node_modules` / `www` / `dist`**，执行 `npm ci` 后重跑全部命令 | `evidence/clean/*.log` |

第 2 轮用于证明「干净环境启动运行」：依赖全部由 `package-lock.json` 重新安装，构建、类型检查、测试、浏览器检查、Lighthouse 与体积预算全部退出码 0。

## 1. 依赖安装

```
> npm ci --no-audit --no-fund
added 341 packages in 1m
NPMCI_EXIT=0
```

## 2. 构建（Q1）

```
> npm run build
> node scripts/sync-data.mjs && stencil build

[sync] stories=6 (1-10:3, 11-50:2, 51+:1); faqs=4; plans=3; components=4
[37:27.1]  build, lapwing, prod mode, started ...
[37:27.9]  transpile finished in 732 ms
[37:28.8]  generate lazy finished in 870 ms
[37:28.9]  build finished in 1.72 s
BUILD_EXIT=0
```

产物存在性检查：`node -e "console.log(require('node:fs').existsSync('www/index.html'))"` → `true`（`www/index.html`、`www/build/lapwing.css`、`www/build/lapwing.esm.js`、`www/build/lapwing.js` 及 3 个 lazy chunk）。

## 3. 类型检查

```
> npm run typecheck
> node scripts/sync-data.mjs && tsc --noEmit -p tsconfig.json

[sync] stories=6 (1-10:3, 11-50:2, 51+:1); faqs=4; plans=3; components=4
TYPECHECK_EXIT=0
```

## 4. 单元与组件测试（Q2）

```
> npm test
> node scripts/sync-data.mjs && stencil test --spec

[34:22.0]  testing spec files
[34:23.5]  jest args: --spec --max-workers=8
PASS src/utils/status.spec.ts
PASS src/components/lp-faq/lp-faq.spec.ts
PASS src/components/lp-stories/lp-stories.spec.ts
PASS src/components/lp-status-sim/lp-status-sim.spec.ts

Test Suites: 4 passed, 4 total
Tests:       13 passed, 13 total
Snapshots:   0 total
Time:        17.184 s
Ran all test suites.
TEST_EXIT=0
```

说明：Stencil 4 的内置 Jest runner 会打印一条「v5 将移除该 runner」的弃用警告，不影响退出码与用例结果。

可用率断言（`src/utils/status.spec.ts`）逐一覆盖 rubric 要求的五个值：

| 场景 | 影响分钟 | 期望可用率 | 用例 |
| --- | --- | --- | --- |
| 全部 Operational | 0 | `100.00%` | `starts with four operational services and 100.00% uptime` |
| API Degraded | 30 | `99.93%` | `counts 30 minutes for a degraded service: 99.93%` |
| API Outage | 120 | `99.72%` | `counts 120 minutes for an outage: 99.72%` |
| API Outage + Billing Degraded | 150 | `99.65%` | `combines API outage and Billing degraded: 150 minutes, 99.65%` |
| 四组件全部 Outage | 480 | `98.89%` | `counts 480 minutes when all four services are Outage: 98.89%` |

## 5. 浏览器与功能检查（V1–V5、F1–F5、Q3）

```
> node scripts/run-checks.mjs

[V1] PASS — 1440px scrollWidth=1440/1440 vw=1440 overflowing=0 | 820px scrollWidth=820/820 vw=820 overflowing=0 | 390px scrollWidth=390/390 vw=390 overflowing=0
[V2] PASS — 1440px checked=173 minRatio=5.47 (span.mock-check ✓) below4.5=0 | 820px checked=173 minRatio=5.47 (span.mock-check ✓) below4.5=0 | 390px checked=172 minRatio=5.47 (span.mock-check ✓) below4.5=0
[V3] PASS — h1Count=1 (故障发生时，让客户先看到你的状态。); headings=23 [h1 h2 h3 h3 h3 h3 h2 h3 h3 h3 h2 h3 h3 h3 h3 h3 h3 h2 h3 h3 h3 h3 h2]; jumps=0
[V4] PASS — pill texts=[Operational, Degraded, Outage]; icons per state=[1,1,1]; distinct icon shapes=3/3
[V5] PASS — 1440px tabbable=25, reached=25, Tab presses=35, missing=0, focusRingMissing=0 | 390px tabbable=24, reached=24, Tab presses=26, missing=0, focusRingMissing=0
[F1] PASS — api=Outage -> Major outage / 99.72%; billing=Degraded -> Major outage / 99.65%; all=Operational -> All systems operational / 100.00%; no-reload marker=alive
[F2] PASS — groups=[api:3/operational, dashboard:3/operational, webhooks:3/operational, billing:3/operational] | api ArrowRight->degraded focus=degraded | api ArrowRight->outage focus=outage | api ArrowLeft->degraded focus=degraded | api ArrowLeft->operational focus=operational | dashboard ArrowLeft->outage(wrap) ArrowRight->operational focus synced | webhooks ArrowLeft->outage(wrap) ArrowRight->operational focus synced | billing ArrowLeft->outage(wrap) ArrowRight->operational focus synced
[F3] PASS — initial 显示 6 / 6 cards=6 | chips=[全部 6 / 1–10 人 3 / 11–50 人 2 / 51+ 人 1] | 1-10->显示 3 / 6 cards=3 | 11-50->显示 2 / 6 cards=2 | 51+->显示 1 / 6 cards=1 | all->显示 6 / 6 cards=6
[F4] PASS — triggers=4; initial none open; open#0 expanded=true,false,false,false hidden=false,true,true,true; open#1 closes#0 -> expanded=false,true,false,false hidden=true,false,true,true; re-click#1 -> all closed expanded=false,false,false,false visiblePanels=0
[F5] PASS — sticky navTop=0; scroll highlight: pricing->定价, stories->案例, faq->问答; anchors: hero active=概览 clearance=152px sectionTop=65px; status active=状态 clearance=144px sectionTop=88px; pricing active=定价 clearance=143px sectionTop=88px; stories active=案例 clearance=144px sectionTop=88px; faq active=问答 clearance=143px sectionTop=88px
[Q3] PASS — console errors=0, page errors=0 separate, failed requests counted together; total=0
SUMMARY 11/11 browser checks passed
```

脚本会自动在空闲回环端口启动预览服务器（无需手动 `npm start`），单条可复跑：`node scripts/run-checks.mjs --id V3`。

## 6. 性能预算（Q4）

```
> node scripts/perf-check.mjs

[Q4] PASS — Lighthouse performance=100/100 (>=90), LCP=0.81s (<2.5s), CLS=0.0000 (<0.1), TBT=76ms, FCP=0.81s (Lighthouse 13.9.1, mobile, simulated throttling)
PERF_EXIT=0
```

配置：Lighthouse 13.9.1，Performance 类别，`formFactor=mobile`，屏幕仿真 390×844、DPR 1.75，`throttlingMethod=simulate`。机器可读结果见 `evidence/perf-summary.json`。

同一命令在开发机上的多次观测：98 / 94 / 91 / 82 / 71 / 62（早期版本未做首帧门控与 `content-visibility` 时波动明显，且 CLS 达 1.0）。当前版本加入「组件水合完成前隐藏 `main`/`footer`」与 `content-visibility: auto` + 按断点标定的 `contain-intrinsic-size` 后，重复观测为 98、94、99、100，CLS 稳定为 0.0000。Lighthouse 为模拟节流，分数随机器负载有波动，判定以当次命令输出为准。

## 7. 体积预算（Q5）

```
> node scripts/bundle-budget.mjs

[Q5] PASS — JS gzip total=20.32 KB (<= 80 KB) across 6 file(s) [index.esm.js:0.02KB, lapwing.esm.js:0.28KB, lapwing.js:1.76KB, p-45009fe8.entry.js:11.71KB, p-B2ai0URQ.js:6.51KB, p-DQuL1Twl.js:0.05KB]; raw=51.20 KB; banned runtime hits=0; runtime deps=[@stencil/core]
BUDGET_EXIT=0
```

禁用运行时特征扫描覆盖：react、vue、svelte、solid、lit、preact、alpine、mithril、angular、qwik、ember、aurelia、backbone、hyperapp、htmx，命中 0。运行时依赖仅 `@stencil/core`。

## 8. 截图

```
> node scripts/capture.mjs

[capture] 1440x900 -> lapwing-1440.png (720613 bytes); page 1440x4644, viewport 1440
[capture] 820x1180 -> lapwing-820.png (683921 bytes); page 820x5932, viewport 820
[capture] 390x844 -> lapwing-390.png (556672 bytes); page 390x7225, viewport 390
CAPTURE_EXIT=0
```

输出：`evidence/screenshots/lapwing-{1440,820,390}.png`（同时复制为 `lapwing-task/assets/ref-{1440,820,390}.png` 作为题包的设计参考输入）。

## 9. 人工复核要点

- **无横向溢出**：三个视口 `document.documentElement.scrollWidth` 均等于视口宽度，且逐元素几何审计未发现越界元素。
- **对比度**：逐文本节点按合成背景色计算，173 个可见文本节点的最小对比度为 5.47:1（阈值 4.5:1）。
- **键盘**：1440 视口 25 个可聚焦控件全部可达，390 视口 24 个全部可达；每个获得焦点的控件 outline 宽度 ≥ 3px（深色区切换为琥珀色）。
- **状态计算**：切换均为纯前端重算，页面不刷新（脚本以 `window.__lpMarker` 校验无导航发生）。
- **锚点**：5 个导航锚点点击后 `location.hash` 正确、`aria-current="location"` 落在对应项，目标标题顶部比导航底部低 143–152px（不被遮挡）。
- **控制台**：加载、全页滚动、切换筛选、展开 FAQ、切换 API 状态后，0 条 `console.error`、0 个未捕获异常、0 个失败请求。

## 10. 已知边界

1. Stencil 内置 spec runner 的弃用警告（不影响退出码与 13/13 通过）。
2. Lighthouse 模拟节流分数存在机器负载相关波动（见第 6 节）。
3. 浏览器检查与 Lighthouse 需要本机存在 Chromium 系浏览器；脚本按 `CHROME_PATH` → Playwright 缓存 → 系统安装顺序自动查找，找不到时给出明确提示。
4. 无 JavaScript 时仅静态 CTA 与页脚可见（会在 `load` 后 2.5 秒被显示门控放出）；本任务要求 JavaScript 交互，故动态区块依赖脚本渲染。
5. 预览服务器默认端口 4173；端口被占用时报错退出，可用 `LAPWING_PORT=4174 npm start` 换端口。
