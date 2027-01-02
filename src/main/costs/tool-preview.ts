import { compareText } from '../../shared/util/compare'
import { catalogResult } from './catalog-result'
import { isCatalogSearch, knownSearch, searchFacts } from '../../shared/costs/search-facts'
/** Maskieren vor dem Kürzen. Unbekannte Freitexte können weiterhin sensible Angaben enthalten. */
import { createHash } from 'node:crypto'
import * as v from 'valibot'
import {
  technicalCallSchema,
  type TechnicalCall,
  type RawToolDetail,
  type ToolDetail
} from '../../shared/costs/tool-details'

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

const digest = (id: string) => createHash('sha256').update(id).digest('hex')

function provenance(raw: RawToolDetail) {
  const { durationMs, durationSource, source, endedAt, model, wireName } = raw
  return {
    ...(durationMs !== undefined && { durationMs }),
    ...(durationSource && { durationSource }),
    ...(endedAt !== undefined && { endedAt }),
    ...(model && { model }),
    ...(source && { source }),
    ...(wireName && { wireName }),
    ...(raw.turn && { turn: digest(raw.turn) }),
    ...(raw.actor && { actor: digest(raw.actor) }),
    ...(raw.parent && { parent: digest(raw.parent) }),
    ...(raw.task && { task: digest(raw.task) }),
    ...(raw.usage && { usage: raw.usage })
  }
}

/** Dieselbe Kennung wie in der Vorschau, ohne Inhalt der Eingabe oder des Ergebnisses. */
const journalId = v.pipe(v.string(), v.parseJson(), v.tuple([v.string(), v.string()]))
/** Im Claude-Journal ist die tool_use_id um den Turn ergänzt. Im Transkript steht sie allein. */
function sourceId(raw: RawToolDetail) {
  if (raw.provider !== 'claude' || (raw.source !== 'journal' && raw.source !== 'live')) return raw.id
  const parsed = v.safeParse(journalId, raw.id)
  return parsed.success ? parsed.output[1] : raw.id
}

export function technicalCall(raw: RawToolDetail): TechnicalCall | undefined {
  const { provider, sessionId, name, at, status } = raw
  const id = createHash('sha256')
    .update(JSON.stringify([provider, sessionId, sourceId(raw)]))
    .digest('hex')
  const search =
    status !== 'failed' &&
    isCatalogSearch(name) &&
    (raw.search ? knownSearch(raw.search) : searchFacts(name, raw.result))
  const parsed = v.safeParse(technicalCallSchema, {
    ...(search && { search }),
    provider,
    sessionId,
    name,
    at,
    status,
    id,
    ...provenance(raw)
  })
  return parsed.success ? parsed.output : undefined
}

const knownQuery = v.strictObject({ query: v.literal('token usage') })
function maskedInput(raw: RawToolDetail) {
  if (isCatalogSearch(raw.name) && v.is(knownQuery, raw.input)) return '{"query":"token usage"}'
  return preview(raw.input)
}

function masked(raw: RawToolDetail): ToolDetail | undefined {
  const call = technicalCall(raw)
  if (!call) return
  // Den vollständigen technischen Katalog nicht ins Vorschauprofil kopieren.
  const { search, ...fields } = call
  const catalog = catalogResult(raw, search)
  return {
    ...fields,
    ...(catalog && { catalog }),
    ...(raw.input !== undefined && { input: maskedInput(raw) }),
    ...(raw.name !== 'mcp__minimap__analytics_read' && raw.result !== undefined && { result: preview(raw.result) })
  }
}

export function mergePreviews(
  previous: ToolDetail[],
  transcript: RawToolDetail[],
  native: RawToolDetail[],
  since: number,
  now: number
) {
  const rows = new Map(previous.map((call) => [call.id, call]))
  const fresh = [...transcript, ...native]
  for (const raw of fresh
    .filter((call) => call.at >= since && call.at <= now)
    .sort((a, b) => b.at - a.at || compareText(a.id, b.id))
    .slice(0, 500)) {
    const row = masked(raw)
    if (!row) continue
    const saved = rows.get(row.id)
    rows.set(row.id, saved && saved.status !== 'open' ? { ...row, ...saved } : { ...saved, ...row })
  }
  return [...rows.values()].sort((a, b) => b.at - a.at || compareText(a.id, b.id)).slice(0, 500)
}
