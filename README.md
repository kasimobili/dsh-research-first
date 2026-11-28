# dsh-research-first

DeepSeek Harness 插件：**每个新任务自动先调研、再回答或执行**——不需要额外说明"帮我调研"。

附带 `research-workflow` 技能：五阶段可复用调研工作流（每步标注依据论文与量化结论）。

## 特性

- **新任务必调研**：回答或动手前先网络搜索，并打开原文页面核验；
- **续接免调研**：同一任务的"继续 / 改一下"复用已有调研结果，不重复浪费；
- **深度自适应**：简单问题 1-3 次搜索快速核验；中等任务多措辞并行查询 + 至少 2 个独立来源交叉验证；复杂任务拆子问题、加载五阶段 SOP、多轮迭代直到边际增益为零；
- **复用成熟方案优先**：先找官方文档、权威教程、已有实现；不存在才自行设计；
- **核验与引用**：关键结论回溯来源 URL，区分"已核验 / 未能核实"；查不到就明说，绝不编造；
- **对子代理同样生效**。

## 快速开始

前置：DSH 0.2.2-rc.5+；profile 组合需包含内置 web 工具（官方 base 组合自带）。

**方式一：DSH 插件命令**

```bash
dsh plugin --profile <profile> add github:kasimobili/dsh-research-first
```

**方式二：本地安装**

```bash
git clone https://github.com/kasimobili/dsh-research-first.git
```

然后在 DSH 的 Plugins 面板安装该目录（或由 Agent 执行 `install_bundle`）。

重启 DSH，新会话即生效（已存在的会话保持启动时的插件版本）。

**技能安装**（让中/复杂调研更专业）：把技能目录复制到用户技能目录：

- Windows：`C:\Users\<you>\.agents\skills\research-workflow\`
- macOS / Linux：`~/.agents/skills/research-workflow/`

## 使用

无需任何指令：直接提问或派任务，Agent 会自动先调研。中/复杂任务会按协议自动加载 `research-workflow` 技能。若会话没有搜索工具，协议自动降级并明确告知用户。

## 架构

| 层 | 文件 | 作用 |
|---|---|---|
| 协议层 | `index.js`（系统提示段落注入，9 条规则） | 每一轮对话必生效 |
| 方法层 | `skill/research-workflow/SKILL.md` | 中/复杂调研时按需加载五阶段 SOP |

## 配置

在插件行的 `config` 中可设置（见 `cordis.patch.yml`）：

- `enabled: false` — 停用协议（段落不再注入）；
- `protocol: "…"` — 用自定义协议文本替换默认规则。

## 验证记录

两次全自动化行为验证（新会话、测试问题不含"调研"字样、行为报告回写），见 `docs/verification/`。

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

## 已知限制

- 使用 `complete: true` 人设的预设（如 DSH 的 `minimal`）会按设计抑制其他提示段落，协议在其中不生效；
- 协议是行为准则层：准确率仍受模型与信源质量影响，关键结论建议保留人工复核习惯；
- 每次请求携带协议文本（约几百 token），这是"每轮必生效"的固有成本。

## License

[MIT](LICENSE) © 2026 kasimobili
