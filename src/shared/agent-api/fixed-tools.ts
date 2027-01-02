/**
 * Die Werkzeuge des Servers `minimap` als Ganzes (agenten-zugriff/41, E104): die Operationen mit dem Merkmal `mcpTool`
 * (`./mcp-face.ts`) und zwei feste, mit denen ein Agent auch die übrigen findet und ruft. Beide Zugänge, Endpunkt
 * (`src/main/agent-api/mcp-server.ts`) und stdio (`src/main/adapters/agent-api-stdio/serve.ts`), nehmen `servedTools`
 * und `answerTool`. Rein: kein Node, kein Electron.
 *
 * - **`search-catalog`** liest nur, was der Aufrufer sieht (`gate.available`). Es ruft keine Operation und fragt nie
 *   nach dem Zugriff. Sagt Minimap nicht, was er sieht, antwortet es mit dem Grund, nie mit einer leeren Liste.
 * - **`call-operation`** geht mit Kennung und Eingabe durch dasselbe Tor wie das eigene Werkzeug der Operation; hier
 *   zählt nur die Form seiner zwei Felder. Einen Strom gibt es auf diesem Weg nicht (`unknown-operation`).
 *
 * Die festen Werkzeuge sind keine Operationen: CLI, Tür und `catalog.list` kennen sie nicht. Ihre Namen haben keinen
 * Unterstrich, der Name einer Operation immer einen (`toolNameOf`).
 */
import * as v from 'valibot'
import { searchIndex, visibility } from './search-index'
import { inputBreach } from '../interactions/reasons'
import { replyBytes } from '../mcp/tool-content'
import { asObject } from '../util/as-object'
import {
  AGENT_API_REASONS,
  findOperation,
  isCall,
  toolNameOf,
  type AgentCall,
  type AgentOperation,
  type OperationCatalog
} from './define-operation'
import {
  agentApiReply,
  agentApiTools,
  catalogEntryOf,
  envelopeWith,
  jsonSchema,
  operationOfTool,
  publishedSchemasOf,
  type AgentApiAnswer,
  type AgentApiReply,
  type AgentApiTool
} from './mcp-face'

const SEARCH = 'search-catalog'
const CALL = 'call-operation'

/** So viele Treffer kommen mit Beschreibung und Schemas; die übrigen nennt `more` nur mit Kennung. */
export const SEARCH_HITS = 10
/** So groß werden diese Treffer zusammen höchstens; weit unter `MCP_REPLY_MAX_BYTES`, denn ein Modell liest sie. */
const SEARCH_MAX_BYTES = 128 * 1024

const searchInput = v.strictObject({
  query: v.pipe(
    v.string(),
    v.trim(),
    v.minLength(1),
    v.maxLength(200),
    v.description('One or more words, matched against id and description. Operations matching more words come first.')
  )
})

/** Prüft nur die Form: `v.record` lässt `__proto__`, `prototype` und `constructor` still fallen, das Tor sieht sie (`rawInput`). */
const callInput = v.strictObject({
  operation: v.pipe(
    v.string(),
    v.minLength(1),
    v.maxLength(128),
    v.description('The id of the operation, for example catalog.describe.')
  ),
  input: v.optional(
    v.pipe(
      v.record(v.string(), v.unknown()),
      v.description("The operation's own input, as its input schema says; leave it out for an empty one.")
    ),
    {}
  )
})

const record = v.record(v.string(), v.unknown())

const FIXED_TOOLS: readonly AgentApiTool[] = [
  {
    name: SEARCH,
    description:
      'Finds operations of Minimap, also those without a tool of their own, each with its id, description, input and ' +
      `output schema and the access level it requires. At most ${SEARCH_HITS} matches carry schemas; \`more\` names ` +
      `further ones. Run one with \`${CALL}\`. kind "stream" cannot be called over MCP, only with the CLI \`minimap\`.`,
    inputSchema: jsonSchema(searchInput),
    outputSchema: {
      type: 'object',
      ...jsonSchema(
        envelopeWith(
          v.object({ operations: v.array(record), more: v.array(v.string()), index: searchIndex }),
          v.picklist(AGENT_API_REASONS)
        )
      )
    },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
  },
  {
    name: CALL,
    description:
      `Runs any operation of Minimap by its id, as found with \`${SEARCH}\`. Access, input checks, reasons and result ` +
      'are those of the operation itself. If an operation has a tool of its own, prefer that tool.',
    inputSchema: jsonSchema(callInput),
    // Gründe als Text: Welche es gibt, hängt an der gerufenen Operation.
    outputSchema: { type: 'object', ...jsonSchema(envelopeWith(v.unknown(), v.string())) },
    // Es kann jede Operation rufen, auch eine, die endgültig löscht; darum der strengste Hinweis.
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false }
  }
]

/** Was `tools/list` einem Aufrufer nennt, der diese Operationen sieht. */
export const servedTools = (available: OperationCatalog): AgentApiTool[] => [
  ...agentApiTools(available),
  ...FIXED_TOOLS
]

/** Wie gut eine Operation passt: ein Wort in der Kennung (oder im Werkzeugnamen) zählt doppelt; 0 heißt gar nicht. */
function score({ id, description }: AgentOperation, words: readonly string[]): number {
  const [names, text] = [`${id} ${toolNameOf(id)}`.toLowerCase(), description.toLowerCase()]
  return words.reduce((sum, word) => sum + (names.includes(word) ? 2 : 0) + (text.includes(word) ? 1 : 0), 0)
}

/** Die passenden Operationen, die besten zuerst; bei Gleichstand in der Folge des Katalogs. */
function search(catalog: OperationCatalog, available: OperationCatalog, query: string) {
  const words = [...new Set(query.toLowerCase().split(/\s+/))]
  const found = available
    .map((operation) => ({ operation, score: score(operation, words) }))
    .filter((hit) => hit.score > 0)
    .toSorted((one, other) => other.score - one.score)
  const operations: object[] = []
  const more: string[] = []
  const ranks: number[] = []
  let room = SEARCH_MAX_BYTES
  for (const [position, { operation }] of found.entries()) {
    const hit = { ...catalogEntryOf(operation), ...publishedSchemasOf(operation) }
    const bytes = replyBytes({ text: '', structured: hit })
    if (operations.length < SEARCH_HITS && bytes <= room) {
      operations.push(hit)
      ranks.push(position + 1)
      room -= bytes
    } else more.push(operation.id)
  }
  return {
    operations,
    more,
    index: { ...visibility(catalog, available), ranks, scores: found.map((hit) => hit.score) }
  }
}

type Seen = OperationCatalog | Extract<AgentApiAnswer, { reason: string }>

/** Was ein Zugang zu einem Aufruf beiträgt. */
interface ToolFace {
  /** Der ganze Katalog, auch mit dem, was der Aufrufer nicht sieht: Den Grund nennt das Tor. */
  operations: OperationCatalog
  /** Was dieser Aufrufer jetzt sieht, oder warum Minimap es nicht sagen kann (`app-not-running`, `server-disabled`). */
  available(): Seen | Promise<Seen>
  /** Der Aufruf am Tor mit der rohen Eingabe; ohne Operation einer, die es nicht gibt. */
  ask(operation: AgentCall | undefined, input: unknown): Promise<AgentApiAnswer>
}

const invalid = (issues: readonly v.BaseIssue<unknown>[]): AgentApiAnswer => {
  const { path, rule } = inputBreach(issues)
  return { reason: 'invalid-input', detail: { ...(path && { path }), ...(rule && { rule }) } }
}

/**
 * Die Eingabe der Operation, wie sie ankam: Welche Felder sie hat, prüft allein das Tor, wie beim direkten Aufruf.
 * Beim eigenen Werkzeug lässt das MCP-SDK ein Feld `__proto__` auf oberster Ebene fallen, bevor Minimap es sieht;
 * `call-operation` lehnt es ab, wo das Schema fremde Felder ablehnt.
 */
const rawInput = (input: unknown): unknown => asObject(input)['input'] ?? {}

async function answerSearch(input: unknown, face: ToolFace): Promise<AgentApiAnswer> {
  const read = v.safeParse(searchInput, input)
  if (!read.success) return invalid(read.issues)
  const seen = await face.available()
  return 'reason' in seen ? seen : { ok: true, value: search(face.operations, seen, read.output.query) }
}

/** Fragt das Tor; ein Strom ist über MCP eine Operation, die es nicht gibt. */
const askCall = (face: ToolFace, operation: AgentOperation | undefined, input: unknown): Promise<AgentApiAnswer> =>
  face.ask(operation && isCall(operation) ? operation : undefined, input)

async function answerCall(input: unknown, face: ToolFace): Promise<AgentApiAnswer> {
  const read = v.safeParse(callInput, input)
  if (!read.success) return invalid(read.issues)
  return askCall(face, findOperation(face.operations, read.output.operation), rawInput(input))
}

async function answerOf(tool: string, input: unknown, face: ToolFace): Promise<AgentApiAnswer> {
  if (tool === SEARCH) return answerSearch(input, face)
  if (tool === CALL) return answerCall(input, face)
  return askCall(face, operationOfTool(face.operations, tool), input)
}

/** Die Antwort auf einen Werkzeugaufruf, gleich an welchem Zugang. */
export const answerTool = async (tool: string, input: unknown, face: ToolFace): Promise<AgentApiReply> =>
  agentApiReply(await answerOf(tool, input, face))

const called = v.object({ operation: v.string() })

/**
 * Unter welchem Namen ein Aufruf angezeigt wird: Bei `call-operation` steht der Werkzeugname der gerufenen Operation,
 * wie beim direkten Aufruf. Eine Kennung, die der Katalog nicht kennt, ist Text des Modells und erscheint nicht.
 */
export function shownTool(operations: OperationCatalog, tool: string, input: unknown): string {
  if (tool !== CALL || !v.is(called, input)) return tool
  const operation = findOperation(operations, input.operation)
  return operation ? toolNameOf(operation.id) : tool
}
