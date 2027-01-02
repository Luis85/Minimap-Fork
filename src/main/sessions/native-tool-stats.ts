/** Werkzeugstatistik aus dem geladenen Chatjournal. Je Auftrag zählt jede Aktionskennung nur einmal,
 * auch bei mehreren Dateipfaden oder Zwischenständen. Inhalte und Ziele bleiben im Journal. */
import { isClaudeInstance, providerOfInstance } from '../../shared/accounts/instance'
import { isSessionServerTool } from '../../shared/agent-api/session-tools'
import { targets } from '../../shared/provider-settings'
import type { SessionId } from '../../shared/brands'
import { dayReader } from '../../shared/claude-data/usage-sums'
import { mergeToolStats, safeToolName, type ToolSessionStat, type ToolStat } from '../../shared/costs/tool-stats'
import type { NativeEvent } from '../../shared/sessions/native-session'
import type { NativeEntry } from './native-store'

type Turn = NativeEntry['conversation']['history'][number]
type Tool = Extract<NativeEvent, { kind: 'tool' }>['tool']
type Call = { tool: Tool; start?: number | undefined; end?: number | undefined }

function nameOf(tool: Tool, provider: string) {
  if (isClaudeInstance(provider)) {
    if (tool.action === 'command') return 'Bash'
    if (tool.exploration === 'read') return 'Read'
  }
  if (tool.action !== 'other' || !tool.target) return tool.exploration ?? tool.action
  if (isSessionServerTool(tool.target)) return tool.target
  // Nur diese Adapter schreiben unter „other“ ausschließlich registrierte Namen. Ältere
  // Ollama-Ereignisse ohne Zeitstempel konnten hier auch einen Pfad enthalten.
  const named =
    provider === targets.chat.instanceId || (provider === targets.ollama.instanceId && tool.observedAt !== undefined)
  if (named && (tool.target.startsWith('mcp__') || tool.target === 'webSearch')) return safeToolName(tool.target)
  return 'other'
}

function callsOf(turn: Turn) {
  const calls = new Map<string, Call>()
  for (const event of turn.events) {
    if (event.kind !== 'tool') continue
    const { tool } = event
    const previous = calls.get(tool.actionId)
    if (previous && previous.tool.status !== 'running') continue
    const at = tool.observedAt ?? turn.observed?.[event.sequence]
    if (tool.status === 'running') calls.set(tool.actionId, { tool, start: previous?.start ?? at })
    else calls.set(tool.actionId, { tool, start: previous?.start, end: at })
  }
  return calls.values()
}

function calendarDay(at: number | undefined, dayOf: ReturnType<typeof dayReader>) {
  if (!at) return ''
  const date = new Date(at)
  if (Number.isNaN(date.getTime())) return ''
  const day = dayOf(date.toISOString())
  return /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : ''
}

function statOf({ tool, start, end }: Call, dayOf: ReturnType<typeof dayReader>, provider: string): ToolStat {
  const known = tool.status === 'completed' || tool.status === 'failed'
  const failed = tool.status === 'failed' || (tool.status === 'completed' && !!tool.exitCode)
  const elapsed = known && start !== undefined && end !== undefined && end >= start ? end - start : undefined
  const duration = tool.durationMs ?? elapsed
  return {
    day: calendarDay(start ?? end, dayOf),
    name: nameOf(tool, provider),
    calls: 1,
    failed: Number(failed),
    succeeded: Number(known && !failed),
    timed: Number(duration !== undefined),
    durationMs: duration ?? 0
  }
}

/** Dieselbe lokale Claude-Kennung wie im Kostenbuch, auch bei mehreren Konten. */
export function nativeToolStats(
  entries: readonly NativeEntry[],
  timeZone: string,
  localId: (account: string, id: SessionId) => SessionId = (_account, id) => id
): ToolSessionStat[] {
  const dayOf = dayReader(timeZone)
  return entries.flatMap(({ conversation: { snapshot, history } }) => {
    const { providerId } = snapshot
    const provider = safeToolName(providerOfInstance(providerId))
    const sessionId = isClaudeInstance(providerId) ? localId(providerId, snapshot.sessionId) : snapshot.sessionId
    const rows: ToolStat[] = []
    for (const turn of history) {
      for (const call of callsOf(turn)) rows.push(statOf(call, dayOf, provider))
    }
    return mergeToolStats(rows).map((row) => ({ ...row, sessionId, provider }))
  })
}
