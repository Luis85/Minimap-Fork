/**
 * Passiver Leser für `~/.gemini/antigravity-cli/history.jsonl`.
 * Ordnet `conversationId` ihrem Arbeitsordner (`cwd`), erstem Prompt und Zeitstempeln zu.
 */
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import * as v from 'valibot'
import { absolutePath, sessionIdFrom, type AbsolutePath, type SessionId } from '../../../shared/brands'

const historyLineSchema = v.object({
  display: v.optional(v.string()),
  timestamp: v.optional(v.number()),
  workspace: v.optional(v.string()),
  conversationId: v.optional(v.string())
})

export interface GeminiHistoryRecord {
  conversationId: SessionId
  cwd?: AbsolutePath | undefined
  firstPrompt?: string | undefined
  firstTimestamp?: number | undefined
  lastTimestamp?: number | undefined
}

function parseJsonSafe(line: string): unknown {
  try {
    return JSON.parse(line)
  } catch {
    return undefined
  }
}

function mergeRecord(existing: GeminiHistoryRecord | undefined, next: GeminiHistoryRecord): GeminiHistoryRecord {
  if (!existing) return next
  const firstTimestamp =
    existing.firstTimestamp !== undefined && next.firstTimestamp !== undefined
      ? Math.min(existing.firstTimestamp, next.firstTimestamp)
      : (existing.firstTimestamp ?? next.firstTimestamp)
  const lastTimestamp =
    existing.lastTimestamp !== undefined && next.lastTimestamp !== undefined
      ? Math.max(existing.lastTimestamp, next.lastTimestamp)
      : (existing.lastTimestamp ?? next.lastTimestamp)
  return {
    conversationId: existing.conversationId,
    cwd: next.cwd ?? existing.cwd,
    firstPrompt: existing.firstPrompt ?? next.firstPrompt,
    ...(firstTimestamp !== undefined ? { firstTimestamp } : {}),
    ...(lastTimestamp !== undefined ? { lastTimestamp } : {})
  }
}

export function parseHistoryJsonl(content: string): Map<SessionId, GeminiHistoryRecord> {
  const byId = new Map<SessionId, GeminiHistoryRecord>()
  for (const rawLine of content.split('\n')) {
    const trimmed = rawLine.trim()
    if (!trimmed) continue
    const parsed = v.safeParse(historyLineSchema, parseJsonSafe(trimmed))
    if (!parsed.success) continue
    const conversationId = sessionIdFrom(parsed.output.conversationId)
    if (!conversationId) continue

    const workspace = parsed.output.workspace?.trim()
    const display = parsed.output.display?.trim()
    const timestamp =
      typeof parsed.output.timestamp === 'number' && Number.isFinite(parsed.output.timestamp)
        ? parsed.output.timestamp
        : undefined

    const record: GeminiHistoryRecord = {
      conversationId,
      ...(workspace ? { cwd: absolutePath(workspace) } : {}),
      ...(display ? { firstPrompt: display } : {}),
      ...(timestamp !== undefined ? { firstTimestamp: timestamp, lastTimestamp: timestamp } : {})
    }
    byId.set(conversationId, mergeRecord(byId.get(conversationId), record))
  }
  return byId
}

export async function readGeminiHistory(dataDir: string): Promise<Map<SessionId, GeminiHistoryRecord>> {
  try {
    const content = await readFile(join(dataDir, 'history.jsonl'), 'utf8')
    return parseHistoryJsonl(content)
  } catch {
    return new Map()
  }
}
