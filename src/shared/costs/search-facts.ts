/**
 * Treffer der Minimap-Katalogsuche vor dem Kürzen der Vorschau. Liest nur die
 * Antwortformen aus `answerTool` und MCP, nie eingebettete Schemas oder Freitext.
 */
import * as v from 'valibot'
import { AGENT_OPERATIONS } from '../agent-api/catalog'
import { SESSION_SERVER_PREFIX } from '../agent-api/session-server'
import type { SearchFacts } from './tool-details'
import { availableAt, indexVersion, searchIndex } from '../agent-api/search-index'
import { orUndefined, parsedOr } from '../util/lenient'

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
  index: orUndefined(searchIndex),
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

export function isCatalogSearch(name: string | undefined) {
  return !!name && tools.includes(name)
}

const operations = new Set(known)

/** Alte Antworten belegen nur die Reihenfolge der beiden gelieferten Listen.
 * Der Index der neuen Antworten belegt auch übersprungene große Schemata. */
export function searchFacts(name: string | undefined, result: unknown): SearchFacts | undefined {
  if (!isCatalogSearch(name)) return
  const catalog = response(result)
  if (!catalog) return
  const { operations: rows, more, index } = catalog
  const total = rows.length + more.length
  const ranked =
    index &&
    index.scores.length === total &&
    index.ranks.length === rows.length &&
    index.ranks.every((rank, i) => rank <= total && rank > (index.ranks[i - 1] ?? 0))
  const hits = rankedHits(catalog, ranked ? index : undefined)
  const available = ranked && availableAt(index, known)
  if (!index || !available || total !== hits.length || !hits.every((hit) => available.includes(hit.id)))
    return { total, hits }
  return { total, hits, version: index.version, available }
}

function rankedHits(
  { operations: rows, more }: v.InferOutput<typeof found>,
  index: v.InferOutput<typeof searchIndex> | undefined
) {
  const total = rows.length + more.length
  const hits: SearchFacts['hits'] = []
  let full = 0
  let short = 0
  for (let rank = 1; rank <= total; rank++) {
    const withSchema = index ? index.ranks[full] === rank : full < rows.length
    const id = withSchema ? rows[full++]?.id : more[short++]
    if (!id || !operations.has(id)) continue
    const score = index && index.scores[rank - 1]
    hits.push({ id, rank, withSchema, ...(score && { score }) })
  }
  return hits
}

/** Alte Journale können Kennungen früherer Versionen enthalten. */
export function knownSearch(search: SearchFacts): SearchFacts {
  const { total, version } = search
  const hits = search.hits.filter((hit) => operations.has(hit.id))
  const available = version === indexVersion(known) && search.available?.filter((id) => operations.has(id))
  return { total, hits, ...(available && version && { version, available }) }
}
