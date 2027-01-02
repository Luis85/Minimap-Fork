/** Maskieren vor dem Kürzen. Unbekannte Freitexte können weiterhin sensible Angaben enthalten. */
import { createHash } from 'node:crypto'
import * as v from 'valibot'
import { toolDetailSchema, type RawToolDetail, type ToolDetail } from '../../shared/costs/tool-details'

const sensitive =
  /secret|password|passwd|passphrase|api[-_]?key|token|credential|authorization|cookie|private[-_]?key|access[-_]?key|signature/i
const hidden = '[…]'

function preview(value: unknown): string {
  let text: string
  try {
    text =
      typeof value === 'string'
        ? value
        : JSON.stringify(value, (key, item: unknown) => (sensitive.test(key) ? hidden : item))
  } catch {
    return hidden
  }
  if (!text || text.length > 131072) return text === '' ? '' : hidden
  // Bei erkannten Zugangsdaten im Freitext das ganze Feld entfernen – auch Folgezeilen und zitierte Werte.
  if (
    /-----BEGIN [^\n]*PRIVATE KEY|\b(?:Bearer|Basic)\s+\S|:\/\/[^/\s]+@|\b(?:gh[pousr]_|github_pat_|sk-|AKIA|xox[baprs]-|eyJ)[\w.-]{8,}/i.test(
      text
    )
  )
    return hidden
  const plain = text.replace(/"[^"]+":"\[…\]"/g, '')
  if (sensitive.test(plain)) return hidden
  return text.length > 2048 ? text.slice(0, 2047) + '…' : text
}

function masked(raw: RawToolDetail): ToolDetail | undefined {
  const { provider, sessionId, name, at, status } = raw
  const id = createHash('sha256')
    .update(JSON.stringify([provider, sessionId, raw.id]))
    .digest('hex')
  const parsed = v.safeParse(toolDetailSchema, {
    provider,
    sessionId,
    name,
    at,
    status,
    id,
    ...(raw.input !== undefined && { input: preview(raw.input) }),
    ...(raw.result !== undefined && { result: preview(raw.result) })
  })
  return parsed.success ? parsed.output : undefined
}

export function mergePreviews(
  previous: ToolDetail[],
  transcript: RawToolDetail[],
  native: RawToolDetail[],
  since: number,
  now: number
) {
  const covered = new Set(transcript.map((call) => call.sessionId))
  const rows = new Map(previous.map((call) => [call.id, call]))
  const fresh = [...transcript, ...native.filter((call) => !covered.has(call.sessionId))]
  for (const raw of fresh
    .filter((call) => call.at >= since && call.at <= now)
    .sort((a, b) => b.at - a.at)
    .slice(0, 500)) {
    const row = masked(raw)
    if (!row) continue
    const saved = rows.get(row.id)
    rows.set(row.id, saved && saved.status !== 'open' ? { ...row, ...saved } : { ...saved, ...row })
  }
  return [...rows.values()].sort((a, b) => b.at - a.at).slice(0, 500)
}
