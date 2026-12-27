/**
 * Der Vergleich stabiler Operationen der Agenten-API mit ihrer veröffentlichten Fassung (agenten-zugriff/40): je
 * Kennung die Schemas, wie Aufrufer sie sehen, die Eingabe, gegen die das Tor prüft, und die eigenen Gründe. Die
 * Aufnahme liegt unter `fixtures/agenten-zugriff/stable-operations.json`.
 */
import { isDeepStrictEqual } from 'node:util'
import { toJsonSchema } from '@valibot/to-json-schema'
import { traitsOf, type AgentOperation, type OperationCatalog } from '@src/shared/agent-api/define-operation'
import { publishedSchemasOf } from '@src/shared/agent-api/mcp-face'

type Published = Readonly<Record<string, unknown>>

/**
 * Wie in der Datei: ohne Felder, die `undefined` sind. `checked` ist die Eingabe des Tors: Nennt die Operation ein eigenes
 * Schema (`publishedInput`), zeigte `input` eine engere Prüfung nicht. Regeln ohne Gegenstück in JSON Schema fehlen darin.
 */
const asPublished = (operation: AgentOperation): unknown => {
  const checked = toJsonSchema(operation.input, { errorMode: 'ignore' })
  return JSON.parse(JSON.stringify({ ...publishedSchemasOf(operation), checked, reasons: operation.reasons }))
}

/** Was ein Katalog als stabil verspricht. */
export const stableOf = (catalog: OperationCatalog): Published =>
  Object.fromEntries(
    catalog.filter((one) => traitsOf(one).stability === 'stable').map((one) => [one.id, asPublished(one)])
  )

/** Die Kennungen, die nicht zur veröffentlichten Fassung passen: geändert, nicht mehr stabil, oder nicht aufgenommen. */
export function brokenPromises(catalog: OperationCatalog, published: Published): string[] {
  const now = stableOf(catalog)
  const ids = new Set([...Object.keys(published), ...Object.keys(now)])
  return [...ids].filter((id) => !isDeepStrictEqual(now[id], published[id]))
}
