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

function durationOf({ tool, start, end }: Call) {
  if (tool.durationMs !== undefined) return tool.durationMs
  if (outcome(tool) === 'open' || start === undefined || end === undefined || end < start) return
  return end - start
}

function statOf(call: Call, dayOf: ReturnType<typeof dayReader>, provider: string): ToolStat {
  const { tool, start, end } = call
  const status = outcome(tool)
  const duration = durationOf(call)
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

/** Der konkrete Modellname vom Start dieses Auftrags. Weder der letzte Lauf noch eine Vorgabe belegen ihn. */
function modelOf(turn: Turn) {
  const first = turn.events[0]
  if (first?.kind !== 'started') return
  const { model } = first.config
  if (model === 'default' || model === 'auto' || !/^[a-zA-Z0-9_][a-zA-Z0-9_.:-]{0,127}$/.test(model)) return
  return model
}

/** Das Journal trennt die Dauer des Anbieters nicht von einer Messung des Adapters.
 * Ein synthetischer Abschluss ohne Messung belegt keinen Endzeitpunkt. */
function timing(call: Call, at: number) {
  const durationMs = durationOf(call)
  const closed = durationMs !== undefined || outcome(call.tool) !== 'open'
  return {
    ...(closed && call.end !== undefined && call.end >= at && { endedAt: call.end }),
    ...(durationMs !== undefined && { durationMs, durationSource: 'observed' as const })
  }
}

function rawCall(
  session: ReturnType<typeof identity>,
  turn: Turn,
  call: Call,
  at: number,
  source: 'journal' | 'live'
): RawToolDetail {
  const model = modelOf(turn)
  return {
    ...session,
    at,
    source,
    turn: turn.commandId,
    ...(model && { model }),
    ...timing(call, at),
    ...(call.tool.search && { search: call.tool.search }),
    id: JSON.stringify([turn.commandId, call.tool.actionId]),
    name: nameOf(call.tool, session.provider),
    status: outcome(call.tool)
  }
}

/** Bei einem einzelnen Abschluss ohne Start ist `at` die Endzeit. Nur ein belegter Start
 * in derselben Millisekunde zählt dann als gemessene Null. */
function liveCall(turn: Turn, tool: Tool, at: number): Call {
  const end = tool.status === 'running' ? undefined : tool.observedAt
  if (end !== at || tool.durationMs !== undefined) return { tool, start: at, end }
  const started = turn.events.some(
    (event) => event.kind === 'tool' && event.tool.actionId === tool.actionId && event.tool.status === 'running'
  )
  return { tool, start: started ? at : undefined, end }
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
    const call = liveCall(turn, event.tool, at)
    const detail = rawCall(identity(snapshot), turn, call, at, 'live')
    record(entry.environment, { ...detail, input, result })
  }
}

/** Eine Verbrauchsmeldung umfasst den ganzen Auftrag, auch wenn mehrere Werkzeuge liefen. */
function turnUsage(turn: Turn): RawToolDetail['usage'] {
  const report = turn.events.findLast((event) => event.kind === 'usage')
  if (!report) return
  const cached = report.meter?.cached
  return {
    scope: 'turn',
    input: report.inputTokens,
    output: report.outputTokens,
    ...(cached && { cacheRead: cached.read, cacheWrite: cached.written })
  }
}

function turnOrigin(turn: Turn, actor: string, parentLink: NativeEntry['parentLink']) {
  const usage = turnUsage(turn)
  return { actor, ...(parentLink && { parent: parentLink.sessionId, task: parentLink.id }), ...(usage && { usage }) }
}

/** Ein laufender Auftrag steht bereits im Journal. So braucht die Analyse keinen zweiten Live-Puffer. */
function detailsOf(
  { conversation: { snapshot, history }, parentLink }: NativeEntry,
  since: number,
  localId?: LocalId,
  mode?: 'technical'
) {
  const session = identity(snapshot, localId)
  const rows: RawToolDetail[] = []
  for (const turn of history) {
    const origin = mode && turnOrigin(turn, snapshot.sessionId, parentLink)
    const source = mode && snapshot.phase === 'active' && turn === history.at(-1) ? 'live' : 'journal'
    for (const call of callsOf(turn)) {
      const at = call.start ?? call.end
      if (!at || at < since) continue
      rows.push({
        ...rawCall(session, turn, call, at, source),
        ...(origin ?? contentOf(call.tool))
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
    toolDetails(root: AbsolutePath, since: number, localId?: LocalId, mode?: 'technical'): RawToolDetail[] {
      if (!Number.isSafeInteger(since) || since < 0) return []
      const entries = relations(root)
      return 'reason' in entries ? [] : entries.value.flatMap((entry) => detailsOf(entry, since, localId, mode))
    }
  }
}
