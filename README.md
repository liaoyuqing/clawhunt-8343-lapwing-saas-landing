# clawhunt-8343-lapwing-saas-landing

B1 Visual Coding 网站开发 · SaaS 落地页 · 专家：**Lapwing**（虚构 SaaS 状态页与故障通报工具）落地页的完整采集题包与可执行参考成品。

## 仓库地图

| 路径 | 说明 |
| --- | --- |
| [`lapwing-task/README.md`](./lapwing-task/README.md) | 题包总览、使用方法与快速开始（建议从这里读起） |
| [`lapwing-task/brief/`](./lapwing-task/brief/) | 原始需求三版演进：`requirement-v1.md`、`requirement-v2.md`、`requirement-v3.md` |
| [`lapwing-task/assets/`](./lapwing-task/assets/) | 输入素材：3 个视口参考图、设计令牌、组件/套餐/案例/FAQ 数据、定稿文案、SVG 图标与素材许可 |
| [`lapwing-task/reference/`](./lapwing-task/reference/) | 参考成品源码（Stencil 4.45.8 + TypeScript）与构建/测试/验收脚本 |
| [`lapwing-task/rubric/`](./lapwing-task/rubric/) | 验收 rubric：`rubric.md` 与机器可读的 `checks.json`（15 条是/否条件） |
| [`lapwing-task/PROVENANCE.md`](./lapwing-task/PROVENANCE.md) | 素材来源与授权说明（CC0 覆盖训练与改写；代码 MIT） |
| [`lapwing-task/VERIFY.md`](./lapwing-task/VERIFY.md) | 实跑结果与证据索引 |
| [`evidence/`](./evidence/) | 真实构建、测试、浏览器检查、Lighthouse、体积预算日志与 3 个视口截图 |
| [`LICENSE`](./LICENSE) | 代码 MIT 许可 |

## 四部分（均在一个仓库内）

1. **原始需求**：`lapwing-task/brief/requirement-v1.md` → `v2.md` → `v3.md`（三版累加演进）。
2. **输入素材**：`lapwing-task/assets/`（参考图 + 设计令牌 + 数据 + 文案 + 图标）。
3. **参考成品**：`lapwing-task/reference/`（`npm ci && npm run build && npm start` 可运行，含测试与自动检查）。
4. **验收 rubric**：`lapwing-task/rubric/rubric.md` 与 `checks.json`（视觉 5 / 功能 5 / 定量 5）。

## 快速开始

```bash
cd lapwing-task/reference
npm ci
npm run build
npm start
```

预览默认使用端口 4173（`LAPWING_PORT` 可改；IPv6 回环地址 `http://[::1]:4173/`）。完整命令、浏览器检查与 Lighthouse 说明见 [`lapwing-task/README.md`](./lapwing-task/README.md)。

## 选题与原创性

Lapwing 品牌、文案、4 个组件与三态分钟数、3 个套餐、6 条虚构客户故事、4 条 FAQ、Stencil Web Components 架构及「状态模拟器 × 规模筛选 × 单开手风琴 × 静态定价卡」组合均为本包原创；所有公司、角色、数字均为虚构，不含真实生产数据、个人隐私或有效凭证。素材与文档以 CC0 1.0 发布（覆盖 AI 训练、评测与改写），代码以 MIT 发布；逐文件清单见 [`lapwing-task/PROVENANCE.md`](./lapwing-task/PROVENANCE.md)。
