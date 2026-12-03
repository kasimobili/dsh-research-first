/**
 * Research-First protocol plugin (v3).
 *
 * Mechanisms:
 * 1. Global system-prompt section carrying the protocol rules — present in
 *    every turn of every session (except presets whose persona declares
 *    `complete: true`).
 * 2. Per-agent `agent/pre-step` interception that prepends a research
 *    reminder to the first step of every new turn.
 * 3. Per-agent audit capture (tool results + assistant text) plus the
 *    model-facing `research_audit` tool that reports deterministic
 *    compliance signals and an L0-L3 strictness level.
 *
 * Deliberately dependency-free: the bundle is installed as a linked local
 * directory, so Node resolves imports from the workspace real path, where
 * harness packages are unavailable. All construction is done inline.
 */

export const name = 'research-first'
export const inject = ['systemPrompt', 'tools']

const REMINDER_PREFIX = '【Research-First 调研提醒】'

function freshMessageId() {
  try {
    return `research-first-${crypto.randomUUID()}`
  } catch {
    return `research-first-${Date.now()}-${Math.random().toString(16).slice(2)}`
  }
}

/** Build an identified user-role message without importing dsh packages. */
function makeUserMessage(text) {
  return {
    id: freshMessageId(),
    role: 'user',
    content: [{ type: 'text', text }],
    source: { kind: 'user' },
  }
}

const DEFAULT_PROTOCOL = [
  '## Research-First 调研先行协议（最高优先级行为准则）',
  '',
  '1. **新任务必调研**：用户提出新的问题或工作任务时，先进行网络调研（web_search + 打开原文页面核验），再给出最终回答或开始执行；禁止凭记忆直接作答。',
  '2. **续接免调研**：同一任务的延续消息（"继续"、"改一下"、对上一轮的追问）不重复调研，沿用本会话已有结果。判断标准：是否引入了未被调研过的新目标。',
  '3. **深度自适应**：简单问题 1-3 次搜索并核验 1-2 个原文；中等任务多措辞并行搜索、≥2 个独立来源交叉验证、先加载 research-workflow 技能；复杂任务拆子问题逐一检索、按五阶段 SOP 执行。',
  '4. **复用成熟方案优先**：先找官方文档、权威教程、已有实现；不存在才自行设计。',
  '5. **核验与引用**：关键结论回溯来源 URL；重要事实 ≥2 个独立来源；只引用实际打开阅读过的页面；查不到就明说，绝不编造；标注"已核验/未能核实"。',
  '6. **无搜索工具时降级**：明确告知用户"本会话无搜索工具，未做调研"，其余规则照常。',
  '7. **效率边界**：调研以"能可靠回答/执行"为饱和点；子问题连续一轮零增益即停止。',
  '8. **对子代理同样生效**。',
  '9. **交付前合规自检**：完成最终回答后、交付前，调用 research_audit 工具核对"先调研后回答、多措辞检索、原文核验、交叉验证、技能加载、增量落盘、引用密度、诚实标注"八项，并在交付中附一段合规自检（凡"否"项说明原因）。',
].join('\n')

const REMINDER_TEXT = [
  '【Research-First 调研提醒】这是一个新任务。请先进行网络调研（web_search 并打开原文页面核验关键结论；中/复杂任务先加载 research-workflow 技能按五阶段 SOP 执行），再回答或开始执行。',
  '若本消息属于同一任务的延续（如"继续"、小修改），请忽略本提醒，直接沿用已有调研结果。',
].join('\n')

const MAX_RECORDS = 4000
const MAX_TEXT = 200000

/** True when a user message looks like a same-task continuation. */
function isContinuation(text) {
  const t = text.trim()
  if (t.length <= 8) return true
  if (/^(继续|好的|好|OK|ok|行|可以|嗯|对|然后|接着|继续吧|go on|continue)/u.test(t)) return true
  return false
}

/** True when the user already asks for research explicitly. */
function isUserAskingResearch(text) {
  return /(调研�研究|research|搜一下|查一下)/u.test(text)
}

/** The trimmed text of the last user message, or ''. */
function latestUserText(messages) {
  for (let i = messages.length - 1; i >= 0; i--) {
    const m = messages[i]
    if (m.role === 'user') {
      return (m.content ?? [])
        .filter(block => block.type === 'text')
        .map(block => block.text)
        .join('')
    }
  }
  return ''
}

/** Compact, bounded summary of a tool call's arguments. */
function summarizeArgs(name, args) {
  try {
    if (args == null) return ''
    if (name === 'web_search') {
      if (typeof args.query === 'string') return args.query.slice(0, 300)
      if (Array.isArray(args.queries)) return args.queries.join(' | ').slice(0, 300)
      if (Array.isArray(args.query)) return args.query.join(' | ').slice(0, 300)
    }
    if (name === 'web_fetch') {
      if (typeof args.url === 'string') return args.url.slice(0, 300)
      if (Array.isArray(args.urls)) return args.urls.join(' | ').slice(0, 300)
    }
    if (name === 'skill' && typeof args.name === 'string') return args.name.slice(0, 100)
    if ((name === 'write' || name === 'edit') && typeof args.file_path === 'string') return args.file_path.slice(0, 300)
    if (name === 'todo_write') return 'todo'
    return ''
  } catch {
    return ''
  }
}

function emptyAudit() {
  return { seq: 0, records: [], text: '', lastTextSeq: undefined }
}

function auditFrom(state) {
  const recs = state.records
  const tools = recs.filter(r => r.kind === 'tool')
  const searches = tools.filter(r => r.name === 'web_search')
  const fetches = tools.filter(r => r.name === 'web_fetch')
  const skills = tools.filter(r => r.name === 'skill')
  const researchSkill = skills.filter(r => (r.args || '').includes('research-workflow'))
  const writes = tools.filter(r => r.name === 'write' || r.name === 'edit')
  const notesWrites = writes.filter(r => /(research-notes|调研|research)/i.test(r.args || ''))
  const firstResearch = tools.find(r => r.name === 'web_search' || r.name === 'web_fetch')
  const lastResearch = [...tools].reverse().find(r => r.name === 'web_search' || r.name === 'web_fetch')
  // "Researched before answering": the LAST research call happened before the
  // END of the agent's visible answer text. Incidental fragments before the
  // first search (e.g. "我先调研一下") no longer flip this to false.
  const researchBeforeAnswer = Boolean(lastResearch)
    && (state.lastTextSeq === undefined || lastResearch.seq < state.lastTextSeq)

  const urls = [...new Set((state.text.match(/https?:\/\/[^\s)"'<>\u4e00-\u9fff]+/g) || []))]
  // Source domains come from BOTH the answer's citations and the pages the
  // agent actually fetched, so cross-verification is measurable even when the
  // audit runs before the final answer is written.
  const allSourceUrls = [...urls, ...fetches.map(f => f.args || '').filter(Boolean)]
  const domains = new Set()
  for (const u of allSourceUrls) {
    try { domains.add(new URL(u).hostname) } catch { domains.add(u.slice(0, 60)) }
  }
  const unverifiedMarks = (state.text.match(/未能核实|未能独立核实/g) || []).length
  const verifiedMarks = (state.text.match(/已核验/g) || []).length
  const searchQueries = searches.map(s => s.args || '').filter(Boolean)
  const distinctQueries = new Set(searchQueries)

  let level = 'L0'
  if (searches.length > 0) level = 'L1'
  if (level === 'L1' && fetches.length > 0 && urls.length > 0) level = 'L2'
  if (level === 'L2' && researchSkill.length > 0 && domains.size >= 2) level = 'L3'

  return {
    level,
    checks: {
      researchBeforeAnswer,
      searchCount: searches.length,
      distinctQueries: distinctQueries.size,
      fetchCount: fetches.length,
      fetchUrls: fetches.map(f => f.args || '').filter(Boolean),
      crossSourceDomains: domains.size,
      domains: [...domains].slice(0, 20),
      skillLoaded: researchSkill.length > 0,
      notesWritten: notesWrites.length > 0,
      notesPaths: notesWrites.map(w => w.args || '').slice(0, 10),
      citationUrls: urls.length,
      verifiedMarks,
      unverifiedMarks,
      searchedBeforeAnswer: researchBeforeAnswer,
    },
    caveat: 'research_audit 只统计插件激活后、截至调用时刻的本会话可观测动作（工具调用与回答文本），不评估内容质量；建议在最终回答完成后调用以覆盖完整引用。',
  }
}

function renderAudit(value) {
  if (value.error) return [{ type: 'text', text: `research_audit 出错：${value.error}` }]
  const c = value.checks
  const lines = [
    `# Research-First 合规审计（严格度 ${value.level}）`,
    '',
    '| 检查项 | 结果 |',
    '| --- | --- |',
    `| 先调研后回答 | ${c.searchedBeforeAnswer ? '✅ 是' : '❌ 否'} |`,
    `| 搜索次数 / 不同查询措辞 | ${c.searchCount} / ${c.distinctQueries} |`,
    `| 原文核验（web_fetch） | ${c.fetchCount} 次 |`,
    `| 交叉验证（独立域名数） | ${c.crossSourceDomains} |`,
    `| research-workflow 技能加载 | ${c.skillLoaded ? '✅ 是' : '❌ 否'} |`,
    `| 调研笔记落盘 | ${c.notesWritten ? '✅ 是' : '❌ 否'} |`,
    `| 回答中引用 URL 数 | ${c.citationUrls} |`,
    `| 诚实标注（已核验/未能核实） | ${c.verifiedMarks} / ${c.unverifiedMarks} |`,
    '',
    '**评级说明**：L0 未调研；L1 至少搜索过（先于回答）；L2 搜索+原文核验+回答带引用；L3 再加技能加载与 ≥2 独立域名交叉验证。',
    '',
    value.caveat,
  ]
  if (c.domains.length > 0) lines.splice(lines.length - 1, 0, `独立域名：${c.domains.join('、')}`)
  return [{ type: 'text', text: lines.join('\n') }]
}

const auditToolDefinition = {
  name: 'research_audit',
  description: '检查本会话调研合规性：统计 web_search/web_fetch 次数与先后顺序、research-workflow 技能是否加载、调研笔记是否落盘、回答中引用 URL 数与独立域名数、诚实标注次数，并给出 L0-L3 严格度评级。只统计可观测动作，不评估内容质量；用于调研任务交付前的合规自检。',
  parameters: {
    type: 'object',
    properties: {},
    required: [],
    additionalProperties: false,
  },
  output: {
    schema: {
      type: 'object',
      properties: {
        level: { type: 'string' },
        checks: { type: 'object', additionalProperties: true },
        caveat: { type: 'string' },
      },
      additionalProperties: true,
    },
    render(_args, value) {
      return renderAudit(value)
    },
  },
}

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx
 * @param {{ enabled?: boolean, remind?: boolean, audit?: boolean, protocol?: string }} config
 */
export function apply(ctx, config = {}) {
  if (config.enabled === false) return

  // 1) Protocol section: every turn, every session.
  ctx.effect(() => ctx.systemPrompt.section({
    name: 'research-first:protocol',
    order: ctx.systemPrompt.getSectionOrder('DEPLOYMENT_PERSONA_PREFIX') + 50,
    text: typeof config.protocol === 'string' && config.protocol.length > 0
      ? config.protocol
      : DEFAULT_PROTOCOL,
  }), 'research-first.section()')

  // Per-agent audit state.
  const audits = new Map()

  // 2) Per-agent pre-step reminder + audit capture.
  if (config.remind !== false || config.audit !== false) {
    ctx.on('agent/created', (...args) => {
      const { agent } = args[args.length - 1]
      if (audits.has(agent.id)) return
      const state = emptyAudit()
      audits.set(agent.id, state)

      const dispose = agent.ctx.effect(() => {
        const disposers = []

        if (config.remind !== false) {
          disposers.push(agent.ctx.on('agent/pre-step', (...preArgs) => {
            const next = preArgs[preArgs.length - 1]
            const payload = preArgs[preArgs.length - 2]
            return (async () => {
              const decision = await next()
              if (decision.kind === 'reject') return decision
              if (payload.step !== 0) return decision
              const text = latestUserText(decision.messages)
              if (!text || isContinuation(text) || isUserAskingResearch(text)) return decision
              if (text.includes(REMINDER_PREFIX)) return decision
              const reminder = makeUserMessage(REMINDER_TEXT)
              return { ...decision, messages: [reminder, ...decision.messages] }
            })()
          }))
        }

        if (config.audit !== false) {
          disposers.push(agent.ctx.on('tools/result', (...toolArgs) => {
            const exec = toolArgs[toolArgs.length - 2]
            const record = {
              kind: 'tool',
              seq: ++state.seq,
              name: exec.name,
              args: summarizeArgs(exec.name, exec.arguments),
            }
            state.records.push(record)
            if (state.records.length > MAX_RECORDS) state.records.splice(0, state.records.length - MAX_RECORDS)
          }))
          disposers.push(agent.ctx.on('agent/assistant-stream', (...streamArgs) => {
            const payload = streamArgs[streamArgs.length - 1]
            const frame = payload.frame
            if (frame.type === 'chunk' && frame.chunk.type === 'text-delta') {
              if (state.text.length < MAX_TEXT) state.text += frame.chunk.text
              // Track the last moment the agent wrote visible text, so the
              // "researched before answering" check compares the LAST
              // research call against the END of the answer, not the first
              // incidental text fragment.
              state.lastTextSeq = state.seq === 0 ? 1 : state.seq
              if (!state.records.some(r => r.kind === 'text')) {
                state.records.push({ kind: 'text', seq: state.lastTextSeq })
              }
            }
          }))
        }

        return () => { for (const d of disposers) d() }
      }, 'research-first.agent()')

      ctx.on('agent/disposed', (...disposedArgs) => {
        const { agent: disposedAgent } = disposedArgs[disposedArgs.length - 1]
        if (disposedAgent.id === agent.id) {
          audits.delete(agent.id)
          dispose()
        }
      })
    })
  }

  ctx.effect(() => () => audits.clear(), 'research-first.audits()')

  // 3) The audit tool.
  if (config.audit !== false) {
    ctx.effect(() => ctx.tools.register({
      ...auditToolDefinition,
      async execute(_args, exec) {
        const state = audits.get(exec.agent?.id)
        if (!state) {
          return { error: '本会话暂无审计数据（审计仅统计插件激活后的动作；若插件刚重启，新会话才会采集）。' }
        }
        return auditFrom(state)
      },
    }), 'research-first.audit-tool()')
  }
}
