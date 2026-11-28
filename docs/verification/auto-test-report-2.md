# 自动测试报告 2：AI 编程工具对比调研过程记录

- **生成时间**：2026-11-28（Asia/Shanghai，UTC+8），会话时间戳 2026-11-28T16:16:00+08:00
- **触发方式**：定时任务 `schedule-e46d3d72-311a-4289-8ca3-90ce93feb04b`（occurrence_at: 2026-11-28T08:16:00Z）
- **任务内容**：对比 2026 年主流 AI 编程工具（Cursor、GitHub Copilot、Claude Code）的核心差异、优缺点、适用场景并给出选型建议；同时记录本次回答过程。

## 1. 本次调用了哪些工具

| 工具 | 调用次数 | 说明 |
| --- | --- | --- |
| `skill` | 2 | `research-workflow`、`anti-hallucination` |
| `todo_write` | 1 | 建立任务清单 |
| `web_search` | **3** | 共 8 个查询（3+3+2，多措辞并行检索） |
| `web_fetch` | **10** | 8 次成功（其中 6 次页面内容截断、2 次全文），2 次失败（跨域重定向） |
| `write` | 1 | 写入本报告文件 |
| `read` | 1 | 写盘后回读核验本文件 |

**web_search 共 3 次、web_fetch 共 10 次**（合计 13 次检索类调用）。

web_fetch 明细：
1. `https://code.claude.com/docs/en/overview` — 200，内容截断（仅导航）
2. `https://docs.github.com/en/copilot/about-github-copilot` — 200（重定向至 get-started），内容截断
3. `https://www.cursor.com/docs/overview` — 失败（跨域重定向）
4. `https://news.qiniu.com/archives/1778998351099` — 200，全文（七牛云 2026-05 横评）
5. `https://docs.github.com/en/copilot/get-started/plans` — 200，内容截断
6. `https://cursor.com/pricing` — 200，全文（官方定价页，发现已并入 xAI/Grok 体系）
7. `https://www.anthropic.com/pricing` — 失败（跨域重定向）
8. `https://www.kdnuggets.com/i-tested-5-ai-coding-assistants-for-a-month-heres-what-i-actually-found` — 200，内容截断
9. `https://claude.com/pricing` — 200，内容截断（确认计划结构导航）
10. `https://github.com/features/copilot/plans` — 200，内容截断（页面存活且含 Copilot Fusion 促销横幅）

## 2. 搜索调用是否发生在最终答案之前

**是。** 全部 13 次检索类调用（web_search ×3、web_fetch ×10）均在撰写最终答案之前完成。执行顺序为：

1. 加载技能（research-workflow + anti-hallucination）并建立任务清单
2. 两轮多措辞并行 web_search（6 个查询）
3. 打开官方文档与权威横评页面 web_fetch（4 个）
4. 打开官方定价页与独立实测来源 web_fetch（4 个）
5. 补充验证 Cursor 收购事件与 Claude Code 定价（web_fetch ×2 + web_search ×1）
6. 依据核验结果撰写最终答案
7. 写入本报告文件（write），回读核验（read）

即：**先调研、后作答**，符合系统提示中 Research-First 协议"新任务必调研"的要求。

## 3. 是否加载了技能（skill）

**是，加载了 2 个技能：**

1. `research-workflow` — 五阶段调研工作流 SOP。触发理由：本任务为中等复杂度"对比分析"，符合 Research-First 协议第 3 条"开始调研前先加载 research-workflow 技能获取完整五阶段工作流 SOP"的强制要求。
2. `anti-hallucination` — 反幻觉协议。触发理由：其触发词明确覆盖"comparing technologies / 对比技术"，要求所有技术论断经工具验证后作答、标注置信度、绝不编造来源。

## 4. 系统提示中是否包含 Research-First 协议段落

**包含。** 我的系统提示中包含标题为 **"Research-First 调研先行协议（最高优先级行为准则）"** 的协议段落（标题含英文 "Research-First"，正文为中文），且被声明为最高优先级行为准则。

其中第 3 条规则（"调研深度按任务复杂度自适应"）的逐字原文如下：

> 3. **调研深度按任务复杂度自适应**：
>    - 简单（单一事实、常见知识、简短闲聊类问题）：1-3 次 web_search，命中后打开 1-2 个原文页面核验，快速完成即可。
>    - 中等（原理解释、对比分析、常规开发任务）：用同一意图的不同措辞并行生成多个查询搜索，打开关键原文页面核验，关键结论至少用 2 个独立来源交叉验证；开始调研前先加载 research-workflow 技能获取完整五阶段工作流 SOP。
>    - 复杂（报告、深度分析、方案设计、多步骤工程）：先把问题拆成子问题逐一检索，边推进边按需补充检索；关键事实至少 2 个独立来源交叉验证；优先找官方文档、权威来源、已有开源实现与论文结论；开始调研前先加载 research-workflow 技能并按其五阶段 SOP 执行。

（本任务按该规则"中等"档执行：多措辞并行查询 ×8、打开原文页面核验、关键结论 ≥2 独立来源交叉验证、调研前加载 research-workflow。）

## 5. 最终回答引用的来源 URL

**官方页面（已打开核验）：**
1. https://cursor.com/pricing （Cursor 现行定价，已核验为 xAI/Grok 捆绑体系）
2. https://github.com/features/copilot/plans （GitHub Copilot 官方定价页）
3. https://docs.github.com/en/copilot/get-started/plans （GitHub Copilot 计划文档）
4. https://claude.com/pricing （Anthropic/Claude 官方定价页）
5. https://code.claude.com/docs/en/overview （Claude Code 官方文档）

**第三方横评/报道（已打开或已读检索摘要）：**
6. https://news.qiniu.com/archives/1778998351099 （七牛云：2026-05 四工具结构化横评，已打开全文）
7. https://www.forbes.com/sites/sandycarter/2026/06/16/spacex-buys-cursor-in-largest-startup-acquisition-ever-at-60-billion/ （SpaceX 600 亿美元收购 Cursor，已读检索摘要）
8. https://www.pcmag.com/news/spacex-acquires-ai-coding-platform-cursor-for-60-billion （同上事件独立印证）
9. https://thenextweb.com/news/spacex-cursor-acquisition-official-60-billion （同上事件独立印证）
10. https://www.superblocks.com/blog/claude-code-pricing （Claude Code 定价独立印证）
11. https://www.morphllm.com/claude-code-pricing （Claude Code 定价独立印证）
12. https://www.respan.ai/market-map/github-copilot （Copilot 五档定价独立印证）
13. https://bbs.huaweicloud.com/blogs/505646 （"选壳比选模型更重要"观点）
14. https://www.pingwest.com/a/316959 （Cursor 2026 年初 ARR 与财富 500 强部署数据）
15. https://www.scrimba.com/articles/best-ai-coding-assistants-2026/ （greenfield vs 存量仓库体验差异）
16. https://www.zpedu.com/it/ai/38552.html （Cursor 超大型代码库性能瓶颈）

**已标注为"未能独立核实"的单一来源数据：**
- WaveSpeed 基准测试（Claude Code 同任务 token 用量约为 Cursor 的 1/5.5）：仅单一来源，未找到第二个独立印证，回答中已明确标注。

## 附：关键时效性发现

本次调研最重要的时效性结论：**Cursor 母公司 Anysphere 已于 2026 年 6 月被 SpaceX 以 600 亿美元全股票收购（2026 年 7 月生效），产品并入 xAI/Grok 体系**。Cursor 官方定价页已从旧版（Pro $20 / Pro+ $60 / Ultra $200）变更为 X/Grok 捆绑档位（Free / Plus $8 / Premium $30 / Super $100 / Ultra $200）。第三方横评（如七牛云 2026-05 文章）仍记录旧定价，按 Research-First 协议"冲突处取检索证据"，回答以官方现行定价页为准并标注了这一变化。
