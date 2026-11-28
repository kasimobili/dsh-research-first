# dsh-research-first · Research-First 调研先行

DeepSeek Harness（DSH）插件：**每个新任务自动先调研、再回答或执行**——不需要你说"帮我调研"。

附带 `research-workflow` 技能：基于 **93 篇研究论文**提炼的五阶段可复用调研工作流（每步标注依据论文与量化结论）。

## 为什么需要它

绝大多数问题与任务都有前人经验与成熟方案。主流 Agent 的默认行为是"凭记忆直接作答"，只有你明确要求才调研。本插件把调研变成**默认行为**：

- **新任务必调研**：回答或动手前先网络搜索，并打开原文页面核验；
- **续接免调研**：同一任务的"继续 / 改一下"复用已有调研结果，不重复浪费；
- **深度自适应**：简单问题 1-3 次搜索快速核验；中等任务多措辞并行查询 + 至少 2 个独立来源交叉验证；复杂任务拆子问题、加载五阶段 SOP、多轮迭代直到边际增益为零。

## 快速开始

**前置**：DSH 0.2.2-rc.5+（本插件在该版本开发与验证）；profile 组合需包含内置 web 工具（官方 base 组合自带）。

**方式一：DSH 插件命令（推荐）**

```bash
dsh plugin --profile <profile> add github:kasimobili/dsh-research-first
```

**方式二：本地安装**

```bash
git clone https://github.com/kasimobili/dsh-research-first.git
```

然后在 DSH 的 Plugins 面板安装该目录（或由 Agent 执行 `install_bundle`）。

**重启 DSH，新会话即生效**（已存在的会话保持启动时的插件版本）。

**技能安装（推荐，让中/复杂调研更专业）**：把技能目录复制到用户技能目录：

- Windows：`C:\Users\<you>\.agents\skills\research-workflow\`
- macOS / Linux：`~/.agents/skills/research-workflow/`

新会话中，中/复杂任务会按协议自动加载它；也可以手动说"加载 research-workflow 技能"。

## 架构：两层

| 层 | 文件 | 作用 | 成本 |
|---|---|---|---|
| **协议层** | `index.js`（系统提示段落注入，9 条规则） | **每一轮对话**必生效 | 每轮约几百 token |
| **方法层** | `skill/research-workflow/SKILL.md` | 中/复杂调研时按需加载五阶段 SOP | 仅调研时 |

### 协议层 9 条规则（摘要）

1. 新任务必调研：先网络调研，再回答或执行；禁止凭记忆直接作答。
2. 续接免调研：同一任务的延续消息复用已有调研。
3. 调研深度按任务复杂度自适应（简单 / 中等 / 复杂三档，中/复杂先加载 research-workflow 技能）。
4. 复用成熟方案优先：先找官方文档、权威教程、已有实现；不存在才自行设计。
5. 核验与引用：关键结论回溯来源 URL；重要事实 ≥2 独立来源；只引用实际打开阅读过的页面；查不到就明说，绝不编造。
6. 标注来源：区分"已核验"与"未能核实"。
7. 无搜索工具时降级：明确告知用户"本会话无搜索工具，未做调研"。
8. 效率边界：调研以"能可靠回答/执行"为饱和点，不做无限延伸。
9. 对子代理同样生效。

### 方法层：五阶段工作流

| 阶段 | 关键步骤（节选，每步标注依据论文） |
|---|---|
| ① 需求定义 | 答案空间与验收标准 · 子问题拆解 · 多元视角枚举 · 复杂度分级 · 证据时间窗 |
| ② 检索与源选择 | 查询改写/消歧 · 多措辞多查询并行（+18% 检索效果）· 多通道互补 · 来源八维打分 · **话题→信源路由** |
| ③ Agent 搜集 | 按需检索嵌入推理 · 提炼降噪再并入 · 引文滚雪球到饱和 · 多来源交叉验证 · 多智能体判定 · **边际增益停止判据** · **三态证据**（confirmed/uncertain/gaps） |
| ④ 整理综合 | 密度链浓缩 · 实体关系图谱 · 分层合并每层回挂证据 · 对抗"迷失在中段" · 原子事实核查 · 知识冲突处理 |
| ⑤ 报告与归因 | 先选源片段再生成 · 句级/引文级引用 · 无支撑论断测试时补证 · 多维引用质检 · **对抗性审查**（引用抽查/覆盖度审计） |

完整 SOP 见 `skill/research-workflow/SKILL.md`；93 篇论文清单（标题/年份/来源/arXiv 或 DOI）见 `docs/papers.md`。

## 验证记录

两次**全自动化行为验证**（新会话、测试问题不含"调研"字样、行为报告回写，见 `docs/verification/`）：

- [auto-test-report.md](docs/verification/auto-test-report.md)：自动搜索发生在最终答案之前，协议段落注入确认。
- [auto-test-report-2.md](docs/verification/auto-test-report-2.md)：重启后新协议逐字核验；`research-workflow` 技能被自动加载；8 个并行查询 + 10 次原文页面核验；引用 16 个来源 URL；单一来源数据如实标注"未能独立核实"。

## 与同类项目的差异

| 项目 | 触发方式 | 我们的差异 |
|---|---|---|
| dsh-deep-research | 模型按工具描述自觉调用 `deep_research` 工具 | 我们是**每轮自动触发**；并已吸收其停止判据/三态证据/对抗审查 |
| dsh-academic-research-skills | 技能触发词（学术专用，13-agent） | 我们通用且轻量分层 |
| ccplugin / deep-research-plus / oneresearch 等 | 显式命令或 MCP 调用 | 我们都无需用户主动触发 |

我们的定位：**自动触发（唯一）+ 双层轻重 + 93 篇论文依据 + 实测记录**。

## 目录结构

```
dsh-research-first/
├── package.json          # dsh bundle 声明
├── cordis.patch.yml      # 插件行：注入 Host 配置
├── index.js              # 协议层：注册全局系统提示段落
├── locale/               # 显示元数据（en / zh）
├── icon.svg
├── docs/
│   ├── DETAIL.md         # 插件详情页
│   ├── papers.md         # 93 篇论文清单
│   └── verification/     # 两次自动化验证报告
└── skill/
    └── research-workflow/SKILL.md   # 方法层：五阶段 SOP
```

## 配置

在插件行 `config` 中可设置（见 `cordis.patch.yml`）：

- `enabled: false` — 停用协议（段落不再注入）；
- `protocol: "…"` — 用自定义协议文本替换默认 9 条规则。

## 已知限制

- 使用 `complete: true` 人设的预设（如 DSH 的 `minimal`）会按设计抑制其他提示段落，协议在其中不生效。
- 协议是行为准则层：准确率仍受模型与信源质量影响，关键结论建议保留人工复核习惯。
- 每次请求携带协议文本（约几百 token），这是"每轮必生效"的固有成本。

## License

[MIT](LICENSE) © 2026 kasimobili
