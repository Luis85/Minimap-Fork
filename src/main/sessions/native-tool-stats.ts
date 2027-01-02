/** Werkzeugstatistik aus dem geladenen Chatjournal. Je Auftrag zählt jede Aktionskennung nur einmal,
 * auch bei mehreren Dateipfaden oder Zwischenständen. Nur die gesonderten Wege für Aufrufdetails
 * liefern Inhalte an die lokale Freigabeprüfung und Maskierung im Hauptprozess. */
import { isClaudeInstance, providerOfInstance } from '../../shared/accounts/instance'
import type { NativeExtras } from './native-extras'
import type { NativeReply, NativeToolCapture } from '../ports/native-agent-provider'
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { RawToolDetail } from '../../shared/costs/tool-details'
import { dayReader } from '../../shared/claude-data/usage-sums'
import { mergeToolStats, safeToolName, type ToolSessionStat, type ToolStat } from '../../shared/costs/tool-stats'
import type { NativeEvent } from '../../shared/sessions/native-session'
import type { NativeEntry } from './native-store'

type LocalId = (account: string, id: SessionId) => SessionId
type Turn = NativeEntry['conversation']['history'][number]
type Tool = Extract<NativeEvent, { kind: 'tool' }>['tool']
type Call = { tool: Tool; start?: number | undefined; end?: number | undefined }

function nameOf(tool: Tool, provider: string) {
  if (tool.name) return tool.name
  // Das Ziel eines älteren Aufrufs kann ein beliebiger Pfad, eine Frage oder ein Befehl sein.
  if (isClaudeInstance(provider)) {
    if (tool.action === 'command') return 'Bash'
    if (tool.exploration === 'read') return 'Read'
  }
  return tool.exploration ?? tool.action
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

function outcome(tool: Tool): RawToolDetail['status'] {
  if (tool.status === 'failed') return 'failed'
  if (tool.status !== 'completed') return 'open'
  return tool.exitCode ? 'failed' : 'succeeded'
}

function statOf({ tool, start, end }: Call, dayOf: ReturnType<typeof dayReader>, provider: string): ToolStat {
  const status = outcome(tool)
  const elapsed =
    status !== 'open' && start !== undefined && end !== undefined && end >= start ? end - start : undefined
  const duration = tool.durationMs ?? elapsed
  return {
    day: calendarDay(start ?? end, dayOf),
    name: nameOf(tool, provider),
    calls: 1,
    failed: Number(status === 'failed'),
    succeeded: Number(status === 'succeeded'),
    timed: Number(duration !== undefined),
    durationMs: duration ?? 0
  }
}

/** Dieselbe lokale Claude-Kennung wie im Kostenbuch, auch bei mehreren Konten. */
function identity({ providerId, sessionId }: NativeEntry['conversation']['snapshot'], localId?: LocalId) {
  return {
    provider: safeToolName(providerOfInstance(providerId)),
    sessionId: localId && isClaudeInstance(providerId) ? localId(providerId, sessionId) : sessionId
  }
}

export function nativeToolStats(
  entries: readonly NativeEntry[],
  timeZone: string,
  localId?: LocalId
): ToolSessionStat[] {
  const dayOf = dayReader(timeZone)
  return entries.flatMap(({ conversation: { snapshot, history } }) => {
    const { provider, sessionId } = identity(snapshot, localId)
    const rows: ToolStat[] = []
    for (const turn of history) {
      for (const call of callsOf(turn)) rows.push(statOf(call, dayOf, provider))
    }
    return mergeToolStats(rows).map((row) => ({ ...row, sessionId, provider }))
  })
}

function contentOf({ target, output, exitCode, name }: Tool) {
  // Bei MCP steht als Ziel oft nur der Werkzeugname. Er belegt keine Eingabe.
  const input = target === name || name?.startsWith('mcp__') ? undefined : target
  const text = output?.text
  const result = exitCode === undefined ? text : { exitCode, ...(text !== undefined && { text }) }
  return {
    ...(input !== undefined && { input }),
    ...(result !== undefined && { result })
  }
}

function rawCall(session: ReturnType<typeof identity>, turn: Turn, tool: Tool, at: number): RawToolDetail {
  return {
    ...session,
    at,
    id: JSON.stringify([turn.commandId, tool.actionId]),
    name: nameOf(tool, session.provider),
    status: outcome(tool)
  }
}

/** Nur für das zuletzt angenommene Werkzeug des laufenden Auftrags. Die Inhalte bleiben außerhalb des Journals. */
export function liveToolCapture(
  entry: NativeEntry,
  record: NonNullable<NativeExtras['recordTool']>
): NativeToolCapture {
  return ({ actionId, at, input, result }) => {
    const { snapshot, history } = entry.conversation
    const turn = history.at(-1)
    const event = turn?.events.at(-1)
    if (!turn || snapshot.phase !== 'active' || event?.kind !== 'tool') return
    if (event.runId !== snapshot.runId || event.tool.actionId !== actionId) return
    const call = rawCall(identity(snapshot), turn, event.tool, at)
    record(entry.environment, { ...call, input, result })
  }
}

/** Nur für die lokale Maskierung. Ohne Zeitpunkt lässt sich die Freigabe für den Aufruf nicht belegen. */
function detailsOf({ snapshot, history }: NativeEntry['conversation'], since: number, localId?: LocalId) {
  const session = identity(snapshot, localId)
  const rows: RawToolDetail[] = []
  for (const turn of history) {
    for (const { start, end, tool } of callsOf(turn)) {
      const at = start ?? end
      if (!at || at < since) continue
      rows.push({
        ...rawCall(session, turn, tool, at),
        ...contentOf(tool)
      })
    }
  }
  return rows
}

export function toolsInEnvironment(relations: (root: AbsolutePath) => NativeReply<NativeEntry[]>) {
  return {
    toolStats(root: AbsolutePath, timeZone: string, localId?: LocalId) {
      const entries = relations(root)
      return 'reason' in entries ? [] : nativeToolStats(entries.value, timeZone, localId)
    },
    toolDetails(root: AbsolutePath, since: number, localId?: LocalId): RawToolDetail[] {
      if (!Number.isSafeInteger(since) || since < 0) return []
      const entries = relations(root)
      return 'reason' in entries
        ? []
        : entries.value.flatMap(({ conversation }) => detailsOf(conversation, since, localId))
    }
  }
}
