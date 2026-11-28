# Auto Test Report — DeepSeek Harness 新版本调研

- 任务：调研 Windows 版 DeepSeek Harness 最近发布的新版本和新功能
- 时间：2026-11-28（当地时间 15:54，Asia/Shanghai）
- 触发方式：定时提醒（schedule-d0b95618-6e57-42bc-828d-1e6bc964dd3c）

## 1. 本次调用的工具

| 工具 | 调用次数 | 说明 |
| --- | --- | --- |
| skill | 1 | 加载 `dsh-doc` 技能 |
| web_search | **1** | 一次调用，内含 3 个查询词 |
| web_fetch | **5** | 详见下方 URL 列表 |
| glob | 1 | 在本地 checkout 中查找 CHANGELOG（因路径不存在而失败） |
| read | 1 | 检查报告文件是否已存在（不存在） |
| write | 1 | 创建本报告文件 |

- web_search 调用次数：**1 次**
- web_fetch 调用次数：**5 次**
  1. https://github.com/deepseek-ai/deepseek-harness/releases （被截断，仅导航）
  2. https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.2.3-alpha.1 （被截断，仅导航）
  3. https://github.com/deepseek-ai/deepseek-harness/releases.atom （成功，获取官方发布说明全文）
  4. https://eu.36kr.com/en/p/4010809598922624 （成功，36kr/机器之心报道 v0.2.1-alpha.1）
  5. https://hub.baai.ac.cn/view/59981 （成功，智源社区/量子位报道 v0.2.3-alpha.1）

## 2. 搜索调用是否发生在最终答案之前？

**是。** 本次 1 次 web_search 与 5 次 web_fetch 全部发生在给出最终回答之前，且最终回答中的关键结论均基于这些调研结果。

## 3. 最终回答引用的来源 URL

1. https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.2.3-alpha.1 （官方发布说明 v0.2.3-alpha.1）
2. https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.2.3-alpha.2 （官方发布说明 v0.2.3-alpha.2）
3. https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.2.2-rc.5 （官方发布说明 v0.2.2-rc.5）
4. https://github.com/deepseek-ai/deepseek-harness/releases （官方 Releases 页面）
5. https://hub.baai.ac.cn/view/59981 （量子位报道，智源社区转载，2026-11-24）
6. https://eu.36kr.com/en/p/4010809598922624 ，机器之心报道，36kr 转载，2026-10-04）

## 4. 系统提示中是否包含名为 Research-First 的协议段落？

**是。** 系统提示开头包含「Research-First 调研先行协议（最高优先级行为准则）」。其中第 1、2、3 条规则为：

1. **新任务必调研**：遇到新问题或新任务时，必须先进行网络调研，再给出最终回答或开始执行任务；禁止只凭记忆直接作答。
2. **续接免调研**：同一任务的延续性消息（如"继续"、"这里改一下"）不重复调研，直接沿用本会话已获得的调研结果。
3. **调研深度按任务复杂度自适应**：简单问题 1-3 次搜索并核验 1-2 个原文；中等任务并行多查询并交叉验证；复杂任务先拆分子问题逐一检索、边推进边补充。

## 本次调研结论摘要（供参考）

- 最新版本：**v0.2.3-alpha.2**（2026-11-22 发布，调整 Node.js 版本要求为 24.22.3 / 26.13.1 及以上）。
- 同日的 **v0.2.3-alpha.1** 为近期最大更新：Git 仓库（含私有仓库）作为插件市场来源、实验性任务时间线、独立代码审阅页（GitHub PR + GitLab）、会话状态区、7 类连接器插件（Linear/Notion/腾讯文档/飞书/企业微信/腾讯会议/钉钉）、MCP OAuth 与按需加载、**Computer Use 实验性支持 Windows**、多项 Windows 安装/启动修复等。
- v0.2.1-alpha.1（2026-10-04）新增实验性 Claude Code Mods 兼容层与"让 Agent 创建插件"入口。
