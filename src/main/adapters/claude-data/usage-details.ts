/**
 * Freigegebene Einzelansicht für Claude. Liest unabhängig vom Kostenbuch und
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
import { dayReader } from '../../../shared/claude-data/usage-sums'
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
  return sources.sort((a, b) => b.modified - a.modified).slice(0, MAX_FILES)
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

const message = v.object({
  type: v.picklist(['assistant', 'user']),
  message: v.object({ content: v.array(v.unknown()) })
})
const use = v.object({ ...toolUseSchema.entries, input: v.optional(v.unknown()) })
const result = v.object({ ...toolResultSchema.entries, content: v.optional(v.unknown()) })

/** Nur Aufruf und zugehöriger Ergebnisblock, nie der übrige Inhalt einer Nachricht. */
function collector(sessionId: SessionId, since: number, calls: Map<string, RawToolDetail>): UsagePart {
  return (_, { json, facts }) => {
    const line = v.safeParse(message, json)
    if (!line.success) return
    const at = toolInstant(facts.timestamp)
    for (const block of line.output.message.content) {
      if (line.output.type === 'user') takeResult(calls, block)
      else if (at !== undefined && at >= since) takeCall(calls, block, sessionId, at)
    }
  }
}

function takeCall(calls: Map<string, RawToolDetail>, block: unknown, sessionId: SessionId, at: number): void {
  const read = v.safeParse(use, block)
  if (!read.success) return
  const { id, name, input } = read.output
  if (calls.has(id)) return
  calls.set(id, { sessionId, id, at, provider: 'claude', name: toolStatName(name, input), status: 'open', input })
}

function takeResult(calls: Map<string, RawToolDetail>, block: unknown): void {
  const read = v.safeParse(result, block)
  if (!read.success) return
  const { tool_use_id, is_error, content } = read.output
  const call = calls.get(tool_use_id)
  if (!call || 'result' in call) return
  call.result = content
  if (is_error === true) call.status = 'failed'
  if (is_error === false) call.status = 'succeeded'
}

function detailsOf(
  source: Source,
  text: string,
  context: UsageContext,
  scope: UsageScope,
  since: number
): RawToolDetail[] {
  const usage = emptyFileUsage()
  const calls = new Map<string, RawToolDetail>()
  takeUsageLines(usage, text, context, [...USAGE_CONTEXT_PARTS, collector(source.sessionId, since, calls)])
  const places = [...usage.cwds, ...usage.originalCwds]
  return matchesUsagePlaces(places, source.main, scope) ? [...calls.values()] : []
}

export async function readToolDetails(
  sessions: ReadonlyMap<SessionId, SessionFiles>,
  scope: UsageScope,
  since: number
): Promise<RawToolDetail[]> {
  const context = { seen: new Map<string, string>(), dayOf: dayReader(scope.timeZone) }
  const calls: RawToolDetail[] = []
  let remaining = BATCH_BYTES
  for (const source of await recentFiles(sessions)) {
    if (!remaining) break
    const bytes = Math.min(remaining, FILE_BYTES, source.size)
    remaining -= bytes
    const text = await tail(source, bytes).catch(() => '')
    calls.push(...detailsOf(source, text, { ...context, file: source.file }, scope, since))
    calls.sort((a, b) => b.at - a.at)
    if (calls.length > MAX_CALLS) calls.length = MAX_CALLS
  }
  return calls
}
