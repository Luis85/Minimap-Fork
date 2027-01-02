/**
 * Treffer der Minimap-Katalogsuche vor dem Kürzen der Vorschau. Liest nur die
 * Antwortformen aus `answerTool` und MCP, nie eingebettete Schemas oder Freitext.
 */
import * as v from 'valibot'
import { AGENT_OPERATIONS } from '../../shared/agent-api/catalog'
import { SESSION_SERVER_PREFIX } from '../../shared/agent-api/session-server'
import type { RawToolDetail } from '../../shared/costs/tool-details'
import { parsedOr } from '../../shared/util/lenient'

const tools = [SESSION_SERVER_PREFIX + 'search-catalog', SESSION_SERVER_PREFIX + 'catalog-search']
const known: readonly string[] = AGENT_OPERATIONS.map(({ id }) => id)
// Die Suche gibt höchstens 128 KiB mit Schemas aus. Platz für weitere Kennungen und die JSON-Hülle lassen.
const json = v.pipe(v.string(), v.maxLength(512 * 1024), v.parseJson())
const id = v.pipe(v.string(), v.nonEmpty(), v.maxLength(128))
const bounded = v.pipe(
  v.unknown(),
  v.check((value) => Array.isArray(value) && value.length <= 4096)
)
const success = {
  isError: v.optional(v.literal(false)),
  is_error: v.optional(v.literal(false)),
  ok: v.optional(v.literal(true))
}
const found = v.object({
  ...success,
  operations: v.pipe(bounded, v.array(v.object({ id }))),
  more: v.pipe(bounded, v.array(id))
})
const answer = v.union([
  found,
  v.pipe(
    v.object({ ...success, ok: v.literal(true), result: found }),
    v.transform(({ result }) => result)
  )
])
const wrapper = v.object({
  ...success,
  structuredContent: v.optional(v.unknown()),
  structured_content: v.optional(v.unknown()),
  structured: v.optional(v.unknown()),
  content: v.optional(v.unknown())
})
const block = v.object({ type: v.literal('text'), text: json })

function decoded(value: unknown): unknown {
  return typeof value === 'string' ? parsedOr(json, value) : value
}

/** Claude liefert Textblöcke, Codex zusätzlich den strukturierten Wert. Ollama gibt den JSON-Text direkt weiter. */
function response(value: unknown) {
  const raw = decoded(value)
  const direct = parsedOr(answer, raw)
  if (direct) return direct
  const mcp = parsedOr(wrapper, raw)
  const structured = mcp?.structuredContent ?? mcp?.structured_content ?? mcp?.structured
  if (structured != null) return parsedOr(answer, decoded(structured))
  return fromBlocks(Array.isArray(raw) ? raw : mcp?.content)
}

function fromBlocks(content: unknown) {
  if (!Array.isArray(content) || content.length > 16) return undefined
  for (const entry of content) {
    const text = parsedOr(block, entry)
    if (text) return parsedOr(answer, text.text)
  }
  return undefined
}

/**
 * Nur zwei leere Listen belegen null Treffer. Auch heute unbekannte Operationen zählen,
 * ihre Kennungen dürfen wie Beschreibungen und Schemas nicht in die Trefferliste.
 */
export function catalogResult(raw: RawToolDetail): { hits: string[]; total: number } | undefined {
  if (!tools.includes(raw.name) || raw.status === 'failed') return undefined
  const catalog = response(raw.result)
  if (!catalog) return undefined
  const ids = [...catalog.operations.map(({ id }) => id), ...catalog.more]
  return { hits: ids.filter((id) => known.includes(id)).slice(0, 50), total: ids.length }
}
