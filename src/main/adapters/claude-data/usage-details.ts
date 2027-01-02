/**
 * Technische Einzelaufrufe und freigegebene Vorschauen für Claude. Liest unabhängig vom Kostenbuch und
 * behält zwischen zwei Aufrufen keine Inhalte. Für große Umgebungen haben die
 * zuletzt geschriebenen Transkripte Vorrang, je Datei das Ende mit ganzen Zeilen.
 */
import { open, stat } from 'node:fs/promises'
import * as v from 'valibot'
import type { SessionId } from '../../../shared/brands'
import {
  emptyFileUsage,
  takeUsageLines,
  USAGE_CONTEXT_PARTS,
  type UsageContext,
  usageFileKey,
  type UsagePart
} from '../../../shared/claude-data/usage-file'
import {
  toolInstant,
  toolResultSchema,
  toolStatName,
  toolUseSchema
} from '../../../shared/claude-data/usage-metrics-parts'
import { matchesUsagePlaces, type UsageScope } from '../../../shared/claude-data/usage-session'
import { dayReader, type TokenCounts } from '../../../shared/claude-data/usage-sums'
import { modelKey } from '../../../shared/costs/estimate'
import { BUILT_IN_PRICES } from '../../../shared/costs/prices'
import { searchFacts } from '../../../shared/costs/search-facts'
import { compareText } from '../../../shared/util/compare'
import { orUndefined } from '../../../shared/util/lenient'
import type { RawToolDetail } from '../../../shared/costs/tool-details'
import type { SessionFiles } from './usage-reader'

const MAX_FILES = 128
const FILE_BYTES = 4 * 1024 * 1024
const BATCH_BYTES = 16 * 1024 * 1024
const MAX_CALLS = 500

interface Source {
  sessionId: SessionId
  file: string
  path: string
  main: string | undefined
  modified: number
  size: number
}

async function recentFiles(sessions: ReadonlyMap<SessionId, SessionFiles>): Promise<Source[]> {
  const sources: Source[] = []
  for (const [sessionId, { main, subagents }] of sessions) {
    const paths = new Map<string | undefined, string>(subagents)
    if (main) paths.set(undefined, main)
    for (const [agent, path] of paths) {
      const info = await stat(path).catch(() => undefined)
      if (!info?.isFile()) continue
      sources.push({
        sessionId,
        file: usageFileKey(sessionId, agent),
        path,
        main,
        modified: info.mtimeMs,
        size: info.size
      })
    }
  }
  return sources.sort((a, b) => b.modified - a.modified || compareText(a.file, b.file)).slice(0, MAX_FILES)
}

/** Eine angeschnittene erste oder letzte Zeile bleibt ganz draußen. */
async function tail(source: Source, bytes: number): Promise<string> {
  const handle = await open(source.path, 'r')
  try {
    const buffer = Buffer.alloc(bytes)
    const offset = source.size - bytes
    const { bytesRead } = await handle.read(buffer, 0, bytes, offset)
    const lines = buffer.subarray(0, bytesRead)
    const start = offset ? lines.indexOf('\n') + 1 : 0
    return lines.toString('utf8', start, lines.lastIndexOf('\n') + 1)
  } finally {
    await handle.close()
  }
}

const knownModels = new Set(BUILT_IN_PRICES.map(({ model }) => model))
const model = v.pipe(
  v.string(),
  v.maxLength(128),
  v.transform(modelKey),
  v.check((id) => knownModels.has(id))
)
const turn = v.pipe(v.string(), v.regex(/^[a-zA-Z0-9_.:-]{1,256}$/))
const message = v.object({
  type: v.picklist(['assistant', 'user']),
  message: v.object({ content: v.array(v.unknown()), id: orUndefined(turn), model: orUndefined(model) }),
  toolUseResult: orUndefined(v.object({ durationMs: toolResultSchema.entries.durationMs, agentId: orUndefined(turn) }))
})
const use = v.object({ ...toolUseSchema.entries, input: v.optional(v.unknown()) })
const result = v.object({ ...toolResultSchema.entries, content: v.optional(v.unknown()) })

type AgentLinks = Map<string, { parent: string; task: string }>

function technicalOrigin(source: Source, id: string | undefined, tokens?: TokenCounts) {
  const actor = source.file
  if (!id || !tokens) return { actor }
  const { input, output, cacheRead, cacheWrite5m, cacheWrite1h } = tokens
  return {
    actor,
    usage: { scope: 'message' as const, input, output, cacheRead, cacheWrite: cacheWrite5m + cacheWrite1h }
  }
}

/** Nur Aufruf und zugehöriger Ergebnisblock, nie der übrige Inhalt einer Nachricht. */
function collector(
  source: Source,
  since: number,
  calls: Map<string, RawToolDetail>,
  links: AgentLinks | undefined
): UsagePart {
  const { sessionId } = source
  return (_, { json, facts }) => {
    const line = v.safeParse(message, json)
    if (!line.success) return
    const at = toolInstant(facts.timestamp)
    const { content, model, id } = line.output.message
    if (line.output.type === 'user') {
      collectResults(source, calls, links, line.output, at)
    } else if (at !== undefined && at >= since) {
      const origin = {
        sessionId,
        at,
        ...(links && technicalOrigin(source, id, facts.answer?.tokens)),
        ...(id && { turn: id }),
        ...(model && { model })
      }
      for (const block of content) takeCall(calls, block, origin)
    }
  }
}

function collectResults(
  source: Source,
  calls: Map<string, RawToolDetail>,
  links: AgentLinks | undefined,
  line: v.InferOutput<typeof message>,
  at: number | undefined
) {
  const { content } = line.message
  const reported = content.length === 1 ? line.toolUseResult?.durationMs : undefined
  for (const block of content) {
    const call = takeResult(calls, block, at, reported)
    const agent = line.toolUseResult?.agentId
    if (links && agent && content.length === 1 && call && (call.name === 'Agent' || call.name === 'Task')) {
      call.task = call.id
      links.set(usageFileKey(source.sessionId, agent), { parent: source.file, task: call.id })
    }
  }
}

function takeCall(
  calls: Map<string, RawToolDetail>,
  block: unknown,
  origin: Pick<RawToolDetail, 'sessionId' | 'at' | 'turn' | 'model' | 'actor' | 'usage'>
): void {
  const read = v.safeParse(use, block)
  if (!read.success) return
  const { id, name, input } = read.output
  if (calls.has(id)) return
  const shown = toolStatName(name, input)
  const wireName = name === 'mcp__minimap__call-operation' && name !== shown ? name : undefined
  calls.set(id, {
    ...origin,
    id,
    provider: 'claude',
    source: 'transcript',
    name: shown,
    ...(wireName && { wireName }),
    status: 'open',
    input
  })
}

function takeResult(
  calls: Map<string, RawToolDetail>,
  block: unknown,
  end: number | undefined,
  reported: number | undefined
): RawToolDetail | undefined {
  const read = v.safeParse(result, block)
  if (!read.success) return
  const { tool_use_id, is_error, content, durationMs } = read.output
  const call = calls.get(tool_use_id)
  if (!call || 'result' in call) return
  call.result = content
  if (is_error === true) call.status = 'failed'
  if (is_error === false) call.status = 'succeeded'
  recordTiming(call, end, durationMs ?? reported)
  return call
}

/** Wie bei den Tageswerten zählt die gemeldete Dauer vor dem beobachteten Abstand. Das Ende bleibt der Ergebniszeitpunkt. */
function recordTiming(call: RawToolDetail, end: number | undefined, reported: number | undefined): void {
  if (end !== undefined && end >= call.at) call.endedAt = end
  if (reported !== undefined) {
    call.durationSource = 'reported'
    call.durationMs = reported
  } else if (end !== undefined && end > call.at) {
    call.durationSource = 'observed'
    call.durationMs = end - call.at
  }
}

function detailsOf(
  source: Source,
  text: string,
  context: UsageContext,
  scope: UsageScope,
  since: number,
  links: AgentLinks | undefined
): RawToolDetail[] {
  const usage = emptyFileUsage()
  const calls = new Map<string, RawToolDetail>()
  const localLinks: AgentLinks | undefined = links && new Map()
  takeUsageLines(usage, text, context, [...USAGE_CONTEXT_PARTS, collector(source, since, calls, localLinks)])
  const places = [...usage.cwds, ...usage.originalCwds]
  if (!matchesUsagePlaces(places, source.main, scope)) return []
  if (source.file !== source.sessionId) for (const call of calls.values()) call.actor = source.file
  if (links && localLinks) {
    for (const [agent, link] of localLinks) links.set(agent, link)
    for (const call of calls.values()) {
      const search = call.status !== 'failed' && searchFacts(call.name, call.result)
      if (search) call.search = search
      delete call.input
      delete call.result
    }
  }
  return [...calls.values()]
}

export async function readToolDetails(
  sessions: ReadonlyMap<SessionId, SessionFiles>,
  scope: UsageScope,
  since: number,
  mode?: 'technical'
): Promise<RawToolDetail[]> {
  const links: AgentLinks | undefined = mode === 'technical' ? new Map() : undefined
  const context = { seen: new Map<string, string>(), dayOf: dayReader(scope.timeZone) }
  const calls: RawToolDetail[] = []
  let remaining = BATCH_BYTES
  for (const source of await recentFiles(sessions)) {
    if (!remaining) break
    const bytes = Math.min(remaining, FILE_BYTES, source.size)
    remaining -= bytes
    const text = await tail(source, bytes).catch(() => '')
    calls.push(...detailsOf(source, text, { ...context, file: source.file }, scope, since, links))
    if (links) continue
    calls.sort(
      (a, b) =>
        b.at - a.at ||
        compareText(a.sessionId, b.sessionId) ||
        compareText(a.actor ?? '', b.actor ?? '') ||
        compareText(a.id, b.id)
    )
    if (calls.length > MAX_CALLS) calls.length = MAX_CALLS
  }
  if (links)
    for (const call of calls) {
      const link = call.actor && links.get(call.actor)
      if (link) Object.assign(call, link)
    }
  return calls
}
