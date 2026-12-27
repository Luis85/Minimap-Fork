/**
 * Das Verhalten eines Minimap-Agenten als Daten (agents-actors-and-personas/71, M2, E152): ein Baum aus dem
 * geschlossenen Satz von sieben Knoten und einer geschlossenen Liste von Prädikaten. Kein Code, keine Ausdrücke. Rein.
 *
 * - **Tatsache oder Ereignis:** Eine Tatsache steht im Weltbild, ein Ereignis gilt nur in seinem Takt. Weil jeder Takt
 *   den Baum von oben auswertet, liefe ein Ast mit einem Ereignis vor `read` oder `think` nie weiter; `readBehavior`
 *   lehnt ihn ab.
 * - **Kennung:** Jeder Knoten mit Wirkung hat eine feste `id`. Mit der Nachricht, um die es geht, ergibt sie den
 *   Schlüssel seiner Wirkung (`tick.ts`), unabhängig von seinem Platz im Baum.
 * - **Grenzen:** höchstens 64 Ebenen und 1000 Knoten (`MAX_DEPTH`, `MAX_NODES`). Geprüft wird auch der Baum eines
 *   Agenten, den niemand aktiviert hat; er darf den Hauptprozess weder aufhalten noch einen Fehler werfen lassen.
 */
import * as v from 'valibot'
import { AGENT_OPERATIONS } from '../agent-api/catalog'
import { isCall } from '../agent-api/define-operation'
import { AGENT_PREDICATES, type AgentPredicate } from '../contract/minimap-agents'
import { profileIdSchema } from '../agent-profiles/model'
import { isRecord } from '../util/as-object'

/** Je Prädikat, ob es eine Tatsache des Weltbilds ist oder ein Ereignis nur dieses Takts. */
const PREDICATE_KINDS: Readonly<Record<AgentPredicate, 'fact' | 'event'>> = {
  'message-received': 'event',
  'message-unanswered': 'fact',
  'brain-connected': 'fact',
  'thought-ended': 'fact',
  'thought-succeeded': 'fact'
}

/** Die Vorlagen für `reply`; ihre Texte stehen im Katalog (`agentMessages.shipped.replies`). */
export const REPLY_TEMPLATES = ['view-and-offer', 'offer', 'answer', 'thought-failed'] as const
export type ReplyTemplate = (typeof REPLY_TEMPLATES)[number]

/**
 * Was `read` lesen darf: die lesenden Aufrufe der Agenten-API ohne Bild; ein Strom antwortet nicht einmal. Der Agent
 * ruft ohne Lauf und mit der Eingabe `{}`; was nur eigene Läufe dürfen oder ein Feld verlangt, scheiterte immer.
 */
const readable: readonly string[] = AGENT_OPERATIONS.filter(
  (operation) =>
    isCall(operation) &&
    operation.effect === 'read' &&
    !operation.image &&
    !operation.callers &&
    v.is(operation.input, {})
).map(({ id }) => id)

export type BehaviorNode =
  | { type: 'selector' | 'sequence'; children: BehaviorNode[] }
  | { type: 'fact'; predicate: AgentPredicate; negate?: boolean | undefined }
  | { type: 'read'; id: string; operation: string }
  | { type: 'reply'; id: string; template: ReplyTemplate }
  | { type: 'think'; id: string }
  | { type: 'wait' }

/** So viele Ebenen und Knoten hat ein Baum höchstens. */
const MAX_DEPTH = 64
const MAX_NODES = 1_000

const control = (type: 'selector' | 'sequence') =>
  v.strictObject({
    type: v.literal(type),
    children: v.pipe(v.array(v.lazy(() => nodeSchema)), v.minLength(1), v.maxLength(100))
  })

const nodeSchema: v.GenericSchema<BehaviorNode> = v.variant('type', [
  control('selector'),
  control('sequence'),
  v.strictObject({
    type: v.literal('fact'),
    predicate: v.picklist(AGENT_PREDICATES),
    negate: v.optional(v.boolean())
  }),
  v.strictObject({
    type: v.literal('read'),
    id: profileIdSchema,
    operation: v.pipe(
      v.string(),
      v.check((name) => readable.includes(name))
    )
  }),
  v.strictObject({ type: v.literal('reply'), id: profileIdSchema, template: v.picklist(REPLY_TEMPLATES) }),
  v.strictObject({ type: v.literal('think'), id: profileIdSchema }),
  v.strictObject({ type: v.literal('wait') })
])

const childrenOf = (node: unknown): unknown[] =>
  isRecord(node) && Array.isArray(node['children']) ? node['children'] : []

/** Sprengt der ungeprüfte Baum die Grenzen? Ebene für Ebene und ohne Rekursion, denn das Schema danach hat eine. */
function isTooLarge(tree: unknown): boolean {
  let level = [tree]
  let nodes = 0
  for (let depth = 1; level.length > 0; depth++) {
    nodes += level.length
    if (depth > MAX_DEPTH || nodes > MAX_NODES) return true
    level = level.flatMap(childrenOf)
  }
  return false
}

/** Was ein Ast enthält: ein Ereignis, einen Knoten, der über den Takt hinaus wartet, einen Fehler. */
interface Branch {
  event: boolean
  lasting: boolean
  invalid: boolean
}

/**
 * Liest den Baum in einem Durchlauf. Ein Fehler ist eine doppelte Kennung oder in einer Sequenz ein Ereignis vor einem
 * Ast, der über den Takt hinaus wartet. `ids` sammelt die Kennungen aller Knoten.
 */
function branchOf(node: BehaviorNode, ids: Set<string>): Branch {
  if ('children' in node) {
    const children = node.children.map((child) => branchOf(child, ids))
    const event = children.findIndex((child) => child.event)
    const waits = node.type === 'sequence' && event >= 0 && children.slice(event).some((child) => child.lasting)
    return {
      event: event >= 0,
      lasting: children.some((child) => child.lasting),
      invalid: waits || children.some((child) => child.invalid)
    }
  }
  const repeated = 'id' in node && ids.has(node.id)
  if ('id' in node) ids.add(node.id)
  return {
    event: node.type === 'fact' && PREDICATE_KINDS[node.predicate] === 'event',
    lasting: node.type === 'read' || node.type === 'think',
    invalid: repeated
  }
}

/**
 * Prüft den ganzen Baum, auch Äste, die kein Ereignis je erreicht. Ein unbekannter Knoten oder ein zu großer Baum ist
 * ein sichtbarer Fehler („Verhalten fehlerhaft“), nie stille Untätigkeit und nie ein Wurf.
 */
export function readBehavior(tree: unknown): BehaviorNode | { reason: 'behavior-invalid' } {
  const invalid = { reason: 'behavior-invalid' } as const
  if (isTooLarge(tree)) return invalid
  const parsed = v.safeParse(nodeSchema, tree)
  return parsed.success && !branchOf(parsed.output, new Set()).invalid ? parsed.output : invalid
}

/** Ein Agent, wie die Laufzeit ihn bekommt. */
export interface AgentDefinition {
  readonly id: string
  readonly name: string
  /** `shipped`: im Paket der App, ab Werk aktiv (M10); `project`: aus Projektdateien, erst nach der Aktivierung. */
  readonly origin: 'shipped' | 'project'
  /** Das Profil, wie die Aktivierung es deckt; beim mitgelieferten leer. */
  readonly profile?: string | undefined
  /** Wortlaut der eigenen tree.json, wenn das Projekt einen Baum vorgibt. */
  readonly treeSource?: string | undefined
  readonly tools?: readonly string[] | undefined
  /** Der Baum, ungeprüft. */
  readonly tree: unknown
}

/** Eine Projektdefinition ist noch keine Aktivierung. Vom Gedächtnis liest das Verzeichnis nur die Namen. */
interface ProjectDefinition extends AgentDefinition {
  readonly origin: 'project'
  readonly profile: string
  readonly tree: BehaviorNode
  readonly tools: readonly string[]
  readonly memory: readonly string[]
}

/** Auch ein fehlerhaftes Projektprofil hat einen Platz im Verzeichnis, aber keine ausführbare Definition. */
export type ProjectAgent = { id: string; name: string } & (
  | { project: 'folder' | 'file'; status: 'inactive'; definition: ProjectDefinition }
  | { project: 'duplicate' | 'profile-invalid'; status: 'inactive' }
  | { project: 'folder'; status: 'behavior-invalid' }
)
