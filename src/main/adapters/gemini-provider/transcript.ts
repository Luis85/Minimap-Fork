/**
 * Passiver Transkript-Parser und `TranscriptIndex` für
 * `~/.gemini/antigravity-cli/brain/<id>/.system_generated/logs/transcript.jsonl`.
 */
import { readFile, stat } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'
import * as v from 'valibot'
import { sessionIdFrom, type SessionId } from '../../../shared/brands'
import type { HistoryEntry } from '../../../shared/session'
import type { TranscriptChange, TranscriptIndex, TranscriptSummary } from '../../ports/agent-session-data'
import type { FileWatcher, WatchRule } from '../../ports/file-watcher'

const toolCallSchema = v.object({
  name: v.pipe(v.string(), v.nonEmpty()),
  args: v.optional(v.record(v.string(), v.unknown()))
})

const transcriptLineSchema = v.object({
  step_index: v.optional(v.number()),
  source: v.optional(v.string()),
  type: v.optional(v.string()),
  status: v.optional(v.string()),
  created_at: v.optional(v.string()),
  content: v.optional(v.string()),
  model: v.optional(v.string()),
  thinking: v.optional(v.string()),
  tool_calls: v.optional(v.array(v.unknown()))
})

type ParsedTranscriptLine = v.InferOutput<typeof transcriptLineSchema>

export type TranscriptActivityStatus = 'needs-you' | 'running' | 'ready'

export interface InspectedTranscript {
  summary: TranscriptSummary
  status?: TranscriptActivityStatus | undefined
  lastModified?: number | undefined
}

const NEEDS_USER_TOOLS = new Set(['ask_question', 'ask_permission'])
const RECENT_MESSAGES_LIMIT = 4

const BRAIN_WATCH_RULE: WatchRule = {
  depth: 3,
  keep: [
    { depth: 1, name: '.system_generated' },
    { depth: 2, name: 'logs' },
    { depth: 3, name: 'transcript.jsonl' }
  ]
}

export function stripUserRequestTags(text: string): string {
  return text.replace(/<\/?USER_REQUEST>/g, '').trim()
}

function parseJsonSafe(line: string): unknown {
  try {
    return JSON.parse(line)
  } catch {
    return undefined
  }
}

function parseToolNames(rawCalls: readonly unknown[] | undefined): string[] {
  if (!rawCalls) return []
  const names: string[] = []
  for (const item of rawCalls) {
    const parsed = v.safeParse(toolCallSchema, item)
    if (parsed.success) names.push(parsed.output.name)
  }
  return names
}

function parseLines(content: string): ParsedTranscriptLine[] {
  const lines: ParsedTranscriptLine[] = []
  for (const rawLine of content.split('\n')) {
    const trimmed = rawLine.trim()
    if (!trimmed) continue
    const parsed = v.safeParse(transcriptLineSchema, parseJsonSafe(trimmed))
    if (parsed.success) lines.push(parsed.output)
  }
  return lines
}

export function parseTranscriptEntries(content: string): HistoryEntry[] {
  const entries: HistoryEntry[] = []
  for (const line of parseLines(content)) {
    if (line.type === 'USER_INPUT') {
      const text = stripUserRequestTags(line.content ?? '')
      if (text) entries.push({ kind: 'message', role: 'user', text })
      continue
    }
    if (line.type === 'PLANNER_RESPONSE') {
      const text = line.content?.trim() ?? ''
      if (text) entries.push({ kind: 'message', role: 'assistant', text })
      for (const name of parseToolNames(line.tool_calls)) {
        entries.push({ kind: 'tool', name, subagent: false })
      }
    }
  }
  return entries
}

function detectStatus(line: ParsedTranscriptLine): TranscriptActivityStatus | undefined {
  if (line.type === 'USER_INPUT') return 'running'
  if (line.type !== 'PLANNER_RESPONSE') return undefined
  const toolNames = parseToolNames(line.tool_calls)
  if (toolNames.some((name) => NEEDS_USER_TOOLS.has(name))) return 'needs-you'
  if (line.status && line.status !== 'DONE') return 'running'
  return 'ready'
}

export function inspectTranscript(content: string): InspectedTranscript {
  const lines = parseLines(content)
  let model: string | undefined
  let status: TranscriptActivityStatus | undefined
  let lastModified: number | undefined
  const messages: string[] = []

  for (const line of lines) {
    if (line.created_at) {
      const parsedMs = Date.parse(line.created_at)
      if (Number.isFinite(parsedMs)) lastModified = Math.max(lastModified ?? 0, parsedMs)
    }
    if (line.type === 'USER_INPUT') {
      const text = stripUserRequestTags(line.content ?? '')
      if (text) messages.push(text)
      status = detectStatus(line)
      continue
    }
    if (line.type === 'PLANNER_RESPONSE') {
      if (line.model?.trim()) model = line.model.trim()
      const text = line.content?.trim() ?? ''
      if (text) messages.push(text)
      status = detectStatus(line)
    }
  }

  const recentMessages = messages.slice(-RECENT_MESSAGES_LIMIT)
  const lastMessage = recentMessages.at(-1)
  const summary: TranscriptSummary = {
    ...(model ? { model } : {}),
    ...(lastMessage ? { lastMessage } : {}),
    ...(recentMessages.length > 0 ? { recentMessages } : {}),
    ...(lines.length > 0 ? { origin: 'cli' } : {})
  }
  return {
    summary,
    ...(status ? { status } : {}),
    ...(lastModified !== undefined ? { lastModified } : {})
  }
}

function transcriptPathOf(brainDir: string, sessionId: SessionId): string {
  return join(brainDir, sessionId, '.system_generated', 'logs', 'transcript.jsonl')
}

function sessionIdFromWatchPath(brainDir: string, targetPath: string): SessionId | undefined {
  const rel = relative(brainDir, targetPath)
  if (!rel || rel.startsWith('..')) return undefined
  const parts = rel.split(sep).filter(Boolean)
  return sessionIdFrom(parts[0])
}

export function watchGeminiTranscripts(
  dataDir: string,
  watcher: FileWatcher,
  changed: (change?: TranscriptChange) => void
): Promise<TranscriptIndex> {
  const brainDir = join(dataDir, 'brain')
  const summaries = new Map<SessionId, Promise<TranscriptSummary>>()
  const modifiedTimes = new Map<SessionId, number>()

  async function readSummary(sessionId: SessionId): Promise<TranscriptSummary> {
    const filePath = transcriptPathOf(brainDir, sessionId)
    try {
      const [content, info] = await Promise.all([readFile(filePath, 'utf8'), stat(filePath)])
      modifiedTimes.set(sessionId, info.mtimeMs)
      return inspectTranscript(content).summary
    } catch {
      return {}
    }
  }

  let resolveReady: (() => void) | undefined
  const ready = new Promise<void>((resolve) => {
    resolveReady = resolve
  })

  const fileWatch = watcher.watch(brainDir, BRAIN_WATCH_RULE, (event) => {
    if (event.kind === 'ready') {
      resolveReady?.()
      resolveReady = undefined
      return
    }
    if (event.kind === 'rescan') {
      summaries.clear()
      modifiedTimes.clear()
      changed()
      return
    }
    if (event.kind !== 'touched') return
    const sessionId = sessionIdFromWatchPath(brainDir, event.path)
    if (!sessionId) return
    summaries.delete(sessionId)
    void stat(transcriptPathOf(brainDir, sessionId))
      .then((info) => {
        modifiedTimes.set(sessionId, info.mtimeMs)
        changed({ sessionId, kind: 'append' })
      })
      .catch(() => {
        modifiedTimes.delete(sessionId)
        changed({ sessionId, kind: 'removed' })
      })
  })

  const index: TranscriptIndex = {
    async canReadSingle(sessionId) {
      try {
        await stat(transcriptPathOf(brainDir, sessionId))
        return true
      } catch {
        return false
      }
    },
    summaryOf(sessionId, options) {
      if (options?.fresh) summaries.delete(sessionId)
      let pending = summaries.get(sessionId)
      if (!pending) {
        pending = readSummary(sessionId)
        summaries.set(sessionId, pending)
      }
      return pending
    },
    modifiedAt: (sessionId) => modifiedTimes.get(sessionId),
    subagentsOf: () => Promise.resolve(undefined),
    startedSessionsOf: () => Promise.resolve([]),
    launchedFrom: () => Promise.resolve(undefined),
    clearedFrom: () => Promise.resolve(undefined),
    neighboursOf: () => [],
    async historyOf(sessionId) {
      try {
        const content = await readFile(transcriptPathOf(brainDir, sessionId), 'utf8')
        return parseTranscriptEntries(content)
      } catch {
        return []
      }
    },
    jobOf: () => Promise.resolve(undefined),
    close() {
      resolveReady?.()
      resolveReady = undefined
      fileWatch.close()
    }
  }

  return ready.then(() => index)
}
