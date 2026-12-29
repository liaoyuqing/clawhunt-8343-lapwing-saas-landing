# Lapwing 落地页 · 需求 v2（核心交互）

> 版本：v2（2026-12-29）｜在 v1 基础上累加，v1 全部要求继续有效。

## 1. 客户反馈与目标

「静态页看不出产品的核心价值。客户看完仍不知道状态页如何工作，也不知道团队规模不同的客户怎么用。」因此本版把三个静态区块升级为可交互演示，并把导航做成能指示当前位置的粘性栏。所有交互在浏览器本地完成，不请求任何后端。

## 2. 新增交互要求

### 2.1 状态模拟器（`#status`）

- 四个组件 API、Dashboard、Webhooks、Billing 初始均为 Operational；每个组件是一个三段单选组（`role="radiogroup"`，每组 3 个 `role="radio"` 按钮：Operational / Degraded / Outage）。
- 鼠标点击或键盘 `←` / `→`（`↑` / `↓` 也可，实现者可选）切换状态；每组任意时刻恰好一个 `aria-checked="true"`，并采用 roving tabindex（选中项 `tabindex=0`，其余 `-1`）；键盘切换后焦点跟随新选项。其他按键不改变状态。
- 状态数据来自 `assets/components.json`：30 天 = 43,200 分钟；每次 Degraded 计 30 分钟影响，每次 Outage 计 120 分钟影响；整体状态取四个组件的最差状态，映射为：
  - 全部 Operational → `All systems operational`
  - 无 Outage 但存在 Degraded → `Degraded performance`
  - 存在任意 Outage → `Major outage`
- 30 天可用率 = `round((43200 − 影响分钟) / 43200 × 100, 2)`，固定保留两位小数并带 `%`。
- 每次切换后无需刷新页面，立即更新整体横幅、可用率数字与对应组件的状态胶囊（状态文字 + 图标）。
- 整体横幅与可用率数字分别使用 `aria-live="polite"` 与 `aria-atomic="true"`，便于辅助技术播报。
- 每个组件的状态胶囊同时包含状态文字（Operational / Degraded / Outage）与三态图标（对勾圆圈、感叹号三角、叉号八边形），颜色不能是唯一区分手段。
- 页面中给出计算口径与键盘操作提示。

### 2.2 客户故事筛选（`#stories`）

- 4 个筛选 chip：`全部`、`1–10 人`、`11–50 人`、`51+ 人`，每个 chip 的可见文案包含该选项的现算数量：`全部 6`、`1–10 人 3`、`11–50 人 2`、`51+ 人 1`（数量必须从 `stories.json` 的 `size` 统计得出，不能写死）。
- chip 使用 `aria-pressed` 表示选中态；任意时刻恰有一个 chip 为 `aria-pressed="true"`。
- 按 `stories.json` 的 `size` 过滤卡片；默认全部显示 6 条。计数文案为 `显示 N / 6`（N 为当前可见卡片数），并通过 `aria-live="polite"` 更新。
- 过滤后只显示匹配规模的卡片（1–10 人 3 条、11–50 人 2 条、51+ 人 1 条），再次选择「全部」恢复 6 条。

### 2.3 FAQ 手风琴（`#faq`）

- 4 条问答初始全部收起；每条问题是一个按钮（或等价的可聚焦控件），带 `aria-expanded` 与 `aria-controls`。
- 同一时间最多展开一项；点击另一项时前一项自动收起；再次点击已展开项时收起。
- 面板显隐与 `aria-expanded` 同步（收起时面板带 `hidden` 或等价不可见状态）；面板带 `role="region"` 与 `aria-labelledby` 指向触发按钮。

### 2.4 粘性导航与滚动高亮

- 顶栏在页面向下滚动时保持粘性（sticky）。
- 根据当前滚动位置高亮对应导航项（使用 `aria-current="location"` 与可见的激活样式）；滚动到定价、案例、问答时分别高亮「定价」「案例」「问答」。
- 点击任一导航锚点后，目标区块标题不得被粘性导航遮挡（区块 `scroll-margin-top` 或等价偏移 ≥ 导航高度）。
- 推荐用 `IntersectionObserver` 实现滚动高亮。

## 3. 技术约束

- 优先采用轻量的 Web Components 方案（参考实现使用 Stencil 4.45.8 + TypeScript，6 个组件：`lp-nav`、`lp-hero`、`lp-status-sim`、`lp-pricing`、`lp-stories`、`lp-faq`）；不得引入 React、Vue、Svelte、Solid、Lit、Preact、Alpine、Mithril、Angular、Qwik、Ember、Aurelia、Backbone、Hyperapp、htmx 等全量运行时，JS 体积预算见 v3。
- 数据文件是唯一事实来源：`stories.json`、`faqs.json`、`plans.json`、`components.json` 的改动只需重新构建即可反映到页面。
- 不新增网络请求、不接入真实监控、支付或邮件服务。

## 4. 本版验收（全部为是/否，v1 验收继续有效）

- [ ] 4 个组件 × 3 个单选按钮，每组恰好一个 `aria-checked="true"`；`←` / `→` 可切换并保持焦点与选中态同步。
- [ ] API 切到 Outage：不刷新页面，横幅显示 `Major outage`，可用率显示 `99.72%`；再把 Billing 切到 Degraded：显示 `99.65%`；全部切回 Operational：显示 `All systems operational` 与 `100.00%`。
- [ ] 筛选 chip 文案为 `全部 6` / `1–10 人 3` / `11–50 人 2` / `51+ 人 1`；选择 1–10 人后显示 3 张卡片与 `显示 3 / 6`，`aria-pressed` 同步；其余档位分别为 2、1、6 张。
- [ ] FAQ 初始全部收起；单开；再点收起；`aria-expanded` 与面板显隐同步。
- [ ] 顶栏粘性；滚动到定价/案例/问答时导航高亮正确；点击 5 个锚点后对应标题与导航底部间距 ≥ 0。
