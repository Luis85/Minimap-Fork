import * as v from 'valibot'
import type { NativeEvent } from '../sessions/native-session'
import type { HistoryEntry } from '../session'

export const logLimit = 100
const step = v.object({
  kind: v.picklist(['tool', 'permission', 'steer', 'context', 'subagent', 'block']),
  name: v.string(),
  state: v.string(),
  output: v.string(),
  duration: v.optional(v.number())
})
const row = v.object({
  key: v.string(),
  session: v.string(),
  provider: v.string(),
  ordinal: v.number(),
  at: v.nullable(v.number()),
  status: v.picklist(['completed', 'active', 'interrupted', 'failed', 'unknown']),
  tools: v.number(),
  revision: v.number()
})
const turn = v.object({
  ...row.entries,
  prefix: v.optional(v.string()),
  prompt: v.string(),
  output: v.string(),
  references: v.array(v.string()),
  steps: v.array(step),
  model: v.string(),
  profile: v.string(),
  inputTokens: v.nullable(v.number()),
  outputTokens: v.nullable(v.number()),
  truncated: v.boolean()
})
export const turnSnapshot = v.object({ rows: v.array(row), detail: v.nullable(turn), more: v.boolean() })
export type Turn = v.InferOutput<typeof turn>
export type TurnRow = v.InferOutput<typeof row>
export type TurnSnapshot = v.InferOutput<typeof turnSnapshot>
type Step = v.InferOutput<typeof step>

export function maskText(value: string) {
  return value
    .replace(
      /(Bearer\s+|(?:api[-_]?key|token|password|secret|authorization)["']?\s*[:=]\s*["']?)(?:Bearer\s+)?[^\s"',;]+/gi,
      '$1•••'
    )
    .replace(/\b(?:gh[pousr]_|github_pat_|sk-)[\w-]{10,}/g, '•••')
    .replace(/-----BEGIN [^-]*PRIVATE KEY-----[\s\S]*?(?:-----END [^-]*PRIVATE KEY-----|$)/g, '•••')
}
export function summary(events: readonly NativeEvent[], running: boolean) {
  const tools = new Set<string>()
  let status: TurnRow['status'] = running ? 'active' : 'unknown'
  for (const event of events) {
    if (event.kind === 'tool') tools.add(event.tool.actionId)
    if (event.kind === 'completed' || event.kind === 'failed' || event.kind === 'interrupted') status = event.kind
  }
  return { status, tools: tools.size, revision: events.at(-1)?.sequence ?? 0 }
}
function toolStep(tool: Extract<NativeEvent, { kind: 'tool' }>['tool']): Step {
  return {
    kind: 'tool',
    name: maskText(tool.target ?? tool.action).slice(0, 512),
    state: tool.provenance === 'proposal' ? 'proposal' : tool.status,
    output: maskText(tool.output?.text ?? tool.diff?.text ?? ''),
    duration: tool.durationMs
  }
}
function blockText(block: Extract<NativeEvent, { kind: 'block' }>['block']) {
  if (block.type === 'markdown') return block.text
  if (block.type === 'code') return block.code
  return block.alt
}
function collect(events: readonly NativeEvent[]) {
  const steps = new Map<string, Step>()
  for (const e of events) {
    if (e.kind === 'tool') steps.set('tool:' + e.tool.actionId, toolStep(e.tool))
    if (e.kind === 'requested')
      steps.set('ask:' + e.request.requestId, {
        kind: 'permission',
        name: maskText(e.request.subject),
        state: 'pending',
        output: ''
      })
    if (e.kind === 'resolved') {
      const item = steps.get('ask:' + e.requestId)
      if (item) item.state = e.decision
    }
    if (e.kind === 'steered')
      steps.set('steer:' + e.sequence, { kind: 'steer', name: '', state: '', output: maskText(e.text) })
    if (e.kind === 'block' && e.block.author === 'agent')
      steps.set('block:' + e.block.blockId, {
        kind: 'block',
        name: e.block.type,
        state: e.block.status,
        output: maskText(blockText(e.block))
      })
  }
  return [...steps.values()]
}
export function nativeTurn(info: TurnRow, prompt: string, references: string[], events: readonly NativeEvent[]): Turn {
  const start = events.find((e) => e.kind === 'started')
  const usage = events.findLast((e) => e.kind === 'usage')
  const steps = collect(events)
  const output =
    events.flatMap((e) => (e.kind === 'text-delta' ? [e.text] : [])).join('') ||
    steps
      .filter((s) => s.kind === 'block')
      .map((s) => s.output)
      .join('\n\n')
  return {
    ...info,
    prompt: maskText(prompt).slice(0, 100000),
    references: references.map(maskText),
    model: start?.config.model ?? '',
    profile: start?.config.profile ?? '',
    inputTokens: usage?.inputTokens ?? null,
    outputTokens: usage?.outputTokens ?? null,
    steps: steps.slice(0, 150).map((step) => ({ ...step, output: step.output.slice(0, 4096) })),
    output: maskText(output).slice(0, 100000),
    truncated:
      steps.length > 150 ||
      steps.some((step) => step.output.length > 4096) ||
      output.length > 100000 ||
      prompt.length > 100000 ||
      events.some((e) => e.kind === 'tool' && (e.tool.output?.truncated || e.tool.diff?.coverage === 'partial'))
  }
}

/** Terminals liefern eine geordnete Historie ohne Zeitstempel oder Laufkennungen. */
export function terminalTurns(session: string, provider: string, history: HistoryEntry[]): Turn[] {
  const turns: Turn[] = []
  for (const item of history) {
    if (item.kind === 'message' && item.role === 'user') {
      const ordinal = turns.length + 1
      turns.push({
        key: JSON.stringify([session, ordinal]),
        session,
        provider,
        ordinal,
        at: null,
        status: 'unknown',
        tools: 0,
        revision: 0,
        prompt: maskText(item.text),
        output: '',
        model: '',
        profile: '',
        inputTokens: null,
        outputTokens: null,
        steps: [],
        references: [],
        truncated: false
      })
      continue
    }
    const current = turns.at(-1)
    if (!current) continue
    if (item.kind === 'tool') {
      current.tools++
      current.steps.push({
        kind: item.subagent ? 'subagent' : 'tool',
        name: maskText(item.name),
        state: 'unknown',
        output: ''
      })
    } else current.output += (current.output ? '\n\n' : '') + maskText(item.text)
    current.revision++
  }
  return turns.slice(-logLimit).reverse()
}
