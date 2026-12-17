/**
 * Port „Arbeitsstände“ (M15, Ticket 49): der private, lokale Bestand im Nutzerdatenordner,
 * nie eine Datei im Projekt. Unabhängig von Quellchat und Git-Historie; ohne Netzwerk und Konto.
 * Umgesetzt mit `node:sqlite` in `adapters/sqlite/work-contexts.ts` (Forschung 47).
 *
 * Projekte, Arbeitsstände, Einträge und Vorgänge haben zufällige, nie wiederverwendete IDs. Jede schreibende
 * Transaktion erhöht die Bestandsgeneration; Revisionen tragen sie. Seit Ticket 50 sichert jede
 * Änderung Einträge, Revision mit Urheber und Quellsession, Historie, Konflikte und den Vorgang
 * in einer Transaktion; Entwürfe liegen getrennt vom bestätigten Inhalt. Abschnittsrechte (51),
 * Vorlagen und Aufgaben (54), Meilensteine (56), Lebenszyklus und Verknüpfungen (57) folgen mit
 * weiteren Schemaschritten.
 *
 * Sicherungen (Forschung 47): Den aktiven Bestand nie durch eine ältere Kopie ersetzen. Eine
 * Sicherung ist eine isolierte Eingabe, die erst gegen Löschstand und Rechte abzugleichen ist.
 * Eine Rücksicherung gibt es hier nicht.
 */
import * as v from 'valibot'
import type { Refused } from '../../shared/file-problem'
import type { CheckoutFacts } from '../../shared/work-contexts/binding'
import {
  draftSchema,
  ENTRY_LIMITS,
  entryChangeSchema,
  entrySchema,
  historyItemSchema,
  provenanceSchema,
  textLength,
  type EntryChange,
  type HistoryItem,
  type Provenance,
  type WorkContextDraftState,
  type WorkContextEntry
} from '../../shared/work-contexts/entries'
import {
  idSchema,
  revisionSchema,
  UNCLEAR_CAUSES,
  WORK_CONTEXT_REASONS,
  workContextRevisionSchema,
  workContextSchema,
  workContextSummarySchema,
  workContextTitle,
  type UnclearCause,
  type WorkContext,
  type WorkContextReason,
  type WorkContextRevision,
  type WorkContextSummary
} from '../../shared/work-contexts/model'

export type StoreReply<T> = { value: T } | Refused<WorkContextReason>

/** Projekt und Arbeitskopie, oder warum eine manuelle Wiederverknüpfung nötig ist. */
type ProjectBinding =
  | { kind: 'bound'; projectId: string; checkoutId: string }
  | { kind: 'unclear'; cause: UnclearCause }

export interface NewWorkContext {
  /** Gleiche ID mit gleichem Inhalt legt nur einmal an. */
  operationId: string
  title: string
  entries: WorkContextEntry[]
  provenance: Provenance
}

export interface WorkContextChange {
  /** Gleiche ID mit gleichem Inhalt wirkt einmal; mit anderem Inhalt `operation-reused`. */
  operationId: string
  /** Die Revision, auf der die Änderung beruht; zusammengeführt wird je Eintrag. */
  base: number
  /** Ohne Titel bleibt der bisherige. */
  title?: string | undefined
  /** Die Revision, deren Titel der Schreiber vor sich hatte; sonst `base`. */
  titleBase?: number | undefined
  /** Je Änderung gilt ihre eigene `base`, sonst die des Vorgangs. */
  changes: EntryChange[]
  provenance: Provenance
  /** Der Entwurf, den diese Änderung bestätigt; er entfällt in derselben Transaktion. */
  draftId?: string | undefined
}

export type DraftInput = Omit<WorkContextDraftState, 'saved'>

export interface WorkContextStore {
  /** Ordnet die Arbeitskopie zu; legt Projekt und Bindung nur bei eindeutigem Befund an. */
  bind(facts: CheckoutFacts): Promise<StoreReply<ProjectBinding>>
  list(projectId: string): Promise<StoreReply<WorkContextSummary[]>>
  /** Legt den Stand mit seiner ersten Revision in einer Transaktion an. */
  create(projectId: string, draft: NewWorkContext): Promise<StoreReply<WorkContext>>
  /** `not-found` auch für einen Stand eines anderen Projekts. */
  read(projectId: string, id: string): Promise<StoreReply<WorkContext>>
  /** Der Inhalt zu einer früheren Revision samt Herkunft. */
  revision(projectId: string, id: string, revision: number): Promise<StoreReply<WorkContextRevision>>
  /** Alle Revisionen, älteste zuerst. */
  history(projectId: string, id: string): Promise<StoreReply<HistoryItem[]>>
  /** Führt je Eintrag zusammen und hängt eine neue Revision an; frühere bleiben unverändert. */
  update(projectId: string, id: string, change: WorkContextChange): Promise<StoreReply<WorkContext>>
  drafts(projectId: string, id: string): Promise<StoreReply<WorkContextDraftState[]>>
  /** Sichert einen Entwurf, ohne den bestätigten Inhalt zu berühren. */
  saveDraft(projectId: string, id: string, draft: DraftInput): Promise<StoreReply<WorkContextDraftState>>
  /** Verwirft ausdrücklich; ein schon fehlender Entwurf gilt als verworfen. */
  discardDraft(projectId: string, id: string, draftId: string): Promise<StoreReply<true>>
  close(): Promise<StoreReply<true>>
}

type ContextOp<K extends string, T = object> = { op: K; projectId: string; id: string } & T
export type WorkContextRequest =
  | { op: 'bind'; facts: CheckoutFacts; at: number }
  | { op: 'list'; projectId: string }
  | ({ op: 'create'; projectId: string; at: number } & NewWorkContext)
  | ContextOp<'read'>
  | ContextOp<'revision', { revision: number }>
  | ContextOp<'history'>
  | ContextOp<'update', WorkContextChange & { at: number }>
  | ContextOp<'drafts'>
  | ContextOp<'save-draft', { draft: DraftInput; at: number }>
  | ContextOp<'discard-draft', { draftId: string }>
  | { op: 'close' }

const facts = v.variant('kind', [
  v.strictObject({ kind: v.literal('unreadable') }),
  v.strictObject({
    kind: v.picklist(['git', 'folder']),
    path: v.pipe(v.string(), v.nonEmpty()),
    folder: v.pipe(v.string(), v.nonEmpty()),
    anchor: v.pipe(v.string(), v.nonEmpty()),
    anchorPath: v.pipe(v.string(), v.nonEmpty())
  })
])
const binding = v.variant('kind', [
  v.object({ kind: v.literal('bound'), projectId: idSchema, checkoutId: idSchema }),
  v.object({ kind: v.literal('unclear'), cause: v.picklist(UNCLEAR_CAUSES) })
])
const failure = v.object({ reason: v.picklist(WORK_CONTEXT_REASONS) })
const withinText = (items: (WorkContextEntry | EntryChange)[]) => textLength(items) <= ENTRY_LIMITS.text
const entryList = v.pipe(
  v.array(entrySchema),
  v.maxLength(ENTRY_LIMITS.entries),
  v.check((items: WorkContextEntry[]) => withinText(items))
)
const changeList = v.pipe(
  v.array(entryChangeSchema),
  v.maxLength(ENTRY_LIMITS.entries),
  v.check((items: EntryChange[]) => withinText(items))
)
const optionalTitle = v.optional(workContextTitle)
const newContext = v.object({
  operationId: idSchema,
  title: workContextTitle,
  entries: entryList,
  provenance: provenanceSchema
})
const change = v.object({
  operationId: idSchema,
  base: revisionSchema,
  title: optionalTitle,
  titleBase: v.optional(revisionSchema),
  changes: changeList,
  provenance: provenanceSchema,
  draftId: v.optional(idSchema)
})
const draftInput = v.object({
  id: idSchema,
  base: revisionSchema,
  operationId: idSchema,
  title: v.optional(v.pipe(v.string(), v.maxLength(ENTRY_LIMITS.label))),
  titleBase: v.optional(revisionSchema),
  changes: changeList
})
const ids = v.object({ projectId: idSchema, id: idSchema })

/** Eine Ablehnung des Bestands oder die Antwort nach Schema; sonst `corrupt`. */
function answer<T>(reply: unknown, schema: v.GenericSchema<unknown, T>): StoreReply<T> {
  const refused = v.safeParse(failure, reply)
  if (refused.success) return refused.output
  const read = v.safeParse(schema, reply)
  return read.success ? { value: read.output } : { reason: 'corrupt' }
}

/** Ohne `undefined`-Felder: Der Vorgang vergleicht seinen Inhalt Feld für Feld. */
function defined<T extends object>(value: T): T {
  return Object.fromEntries(Object.entries(value).filter(([, field]) => field !== undefined)) as T
}

/** Gemeinsame Prüfung an der Portgrenze: Eingaben vor dem Senden, Antworten mit Schema. */
export function workContextClient(
  send: (request: WorkContextRequest) => Promise<unknown>,
  now: () => number = Date.now
): WorkContextStore {
  let closed = false
  async function call<T>(request: WorkContextRequest, schema: v.GenericSchema<unknown, T>): Promise<StoreReply<T>> {
    if (closed) return { reason: 'storage' }
    closed = request.op === 'close'
    return answer(await send(request), schema)
  }
  const invalid = { reason: 'invalid' } as const
  /** Prüft Projekt und Stand, dazu eine Eingabe; erst dann geht die Anfrage hinaus. */
  async function inContext<I, T>(
    projectId: string,
    id: string,
    input: [v.GenericSchema<unknown, I>, unknown] | undefined,
    request: (input: I) => WorkContextRequest,
    schema: v.GenericSchema<unknown, T>
  ): Promise<StoreReply<T>> {
    if (!v.is(ids, { projectId, id })) return invalid
    const read = input ? v.safeParse(input[0], input[1]) : { success: true as const, output: undefined as I }
    return read.success ? call(request(read.output), schema) : invalid
  }
  return {
    bind: async (input) => (v.is(facts, input) ? call({ op: 'bind', facts: input, at: now() }, binding) : invalid),
    list: async (projectId) =>
      v.is(idSchema, projectId) ? call({ op: 'list', projectId }, v.array(workContextSummarySchema)) : invalid,
    async create(projectId, input) {
      const read = v.safeParse(newContext, input)
      if (!read.success || !v.is(idSchema, projectId)) return invalid
      return call({ op: 'create', projectId, at: now(), ...defined(read.output) }, workContextSchema)
    },
    read: (projectId, id) =>
      inContext(projectId, id, undefined, () => ({ op: 'read', projectId, id }), workContextSchema),
    revision: (projectId, id, revision) =>
      inContext(
        projectId,
        id,
        [revisionSchema, revision],
        (number) => ({ op: 'revision', projectId, id, revision: number }),
        workContextRevisionSchema
      ),
    history: (projectId, id) =>
      inContext(projectId, id, undefined, () => ({ op: 'history', projectId, id }), v.array(historyItemSchema)),
    update: (projectId, id, input) =>
      inContext(
        projectId,
        id,
        [change, input],
        (output) => ({ op: 'update', projectId, id, at: now(), ...defined(output) }),
        workContextSchema
      ),
    drafts: (projectId, id) =>
      inContext(projectId, id, undefined, () => ({ op: 'drafts', projectId, id }), v.array(draftSchema)),
    saveDraft: (projectId, id, input) =>
      inContext(
        projectId,
        id,
        [draftInput, input],
        (draft) => ({ op: 'save-draft', projectId, id, draft: defined(draft), at: now() }),
        draftSchema
      ),
    discardDraft: (projectId, id, draftId) =>
      inContext(
        projectId,
        id,
        [idSchema, draftId],
        (draft) => ({ op: 'discard-draft', projectId, id, draftId: draft }),
        v.literal(true)
      ),
    close: () => call({ op: 'close' }, v.literal(true))
  }
}
