/**
 * Port „Arbeitsstände“ (M15, Ticket 49): der private, lokale Bestand im Nutzerdatenordner,
 * nie eine Datei im Projekt. Unabhängig von Quellchat und Git-Historie; ohne Netzwerk und Konto.
 * Umgesetzt mit `node:sqlite` in `adapters/sqlite/work-contexts.ts` (Forschung 47).
 *
 * Projekte und Arbeitsstände haben zufällige, nie wiederverwendete IDs. Jede schreibende
 * Transaktion erhöht die Bestandsgeneration; Revisionen tragen sie. Darauf bauen Historie
 * und Konflikte (50), Abschnittsrechte (51), Vorlagen und Aufgaben (54), Lebenszyklus und
 * Verknüpfungen (57) mit weiteren Schemaversionen auf.
 *
 * Sicherungen (Forschung 47): Den aktiven Bestand nie durch eine ältere Kopie ersetzen. Eine
 * Sicherung ist eine isolierte Eingabe, die erst gegen Löschstand und Rechte abzugleichen ist.
 * Eine Rücksicherung gibt es hier nicht.
 */
import * as v from 'valibot'
import type { Refused } from '../../shared/file-problem'
import type { CheckoutFacts } from '../../shared/work-contexts/binding'
import {
  idSchema,
  revisionSchema,
  UNCLEAR_CAUSES,
  WORK_CONTEXT_REASONS,
  workContextContent,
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
export type ProjectBinding =
  | { kind: 'bound'; projectId: string; checkoutId: string }
  | { kind: 'unclear'; cause: UnclearCause }

export interface WorkContextDraft {
  title: string
  content: string
}

export interface WorkContextChange {
  /** Die Revision, auf der die Änderung beruht; sonst `stale`. */
  base: number
  /** Ohne Titel bleibt der bisherige. */
  title?: string | undefined
  content: string
}

export interface WorkContextStore {
  /** Ordnet die Arbeitskopie zu; legt Projekt und Bindung nur bei eindeutigem Befund an. */
  bind(facts: CheckoutFacts): Promise<StoreReply<ProjectBinding>>
  list(projectId: string): Promise<StoreReply<WorkContextSummary[]>>
  /** Legt den Stand mit seiner ersten Revision in einer Transaktion an. */
  create(projectId: string, draft: WorkContextDraft): Promise<StoreReply<WorkContext>>
  /** `not-found` auch für einen Stand eines anderen Projekts. */
  read(projectId: string, id: string): Promise<StoreReply<WorkContext>>
  revision(projectId: string, id: string, revision: number): Promise<StoreReply<WorkContextRevision>>
  /** Hängt eine neue Revision an; frühere bleiben unverändert. */
  update(projectId: string, id: string, change: WorkContextChange): Promise<StoreReply<WorkContext>>
  close(): Promise<StoreReply<true>>
}

export type WorkContextRequest =
  | { op: 'bind'; facts: CheckoutFacts; at: number }
  | { op: 'list'; projectId: string }
  | { op: 'create'; projectId: string; title: string; content: string; at: number }
  | { op: 'read'; projectId: string; id: string }
  | { op: 'revision'; projectId: string; id: string; revision: number }
  | { op: 'update'; projectId: string; id: string; base: number; title?: string; content: string; at: number }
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
const valid = (checks: [v.GenericSchema, unknown][]) => checks.every(([schema, value]) => v.is(schema, value))

/** Gemeinsame Prüfung an der Portgrenze: Eingaben vor dem Senden, Antworten mit Schema. */
export function workContextClient(
  send: (request: WorkContextRequest) => Promise<unknown>,
  now: () => number = Date.now
): WorkContextStore {
  let closed = false
  async function call<T>(request: WorkContextRequest, schema: v.GenericSchema<unknown, T>): Promise<StoreReply<T>> {
    if (closed) return { reason: 'storage' }
    if (request.op === 'close') closed = true
    const reply = await send(request)
    const refused = v.safeParse(failure, reply)
    if (refused.success) return refused.output
    const read = v.safeParse(schema, reply)
    return read.success ? { value: read.output } : { reason: 'corrupt' }
  }
  const invalid = { reason: 'invalid' } as const
  return {
    bind: async (input) => (v.is(facts, input) ? call({ op: 'bind', facts: input, at: now() }, binding) : invalid),
    list: async (projectId) =>
      v.is(idSchema, projectId) ? call({ op: 'list', projectId }, v.array(workContextSummarySchema)) : invalid,
    async create(projectId, { title, content }) {
      const named = v.safeParse(workContextTitle, title)
      if (
        !named.success ||
        !valid([
          [idSchema, projectId],
          [workContextContent, content]
        ])
      )
        return invalid
      return call({ op: 'create', projectId, title: named.output, content, at: now() }, workContextSchema)
    },
    read: async (projectId, id) =>
      valid([
        [idSchema, projectId],
        [idSchema, id]
      ])
        ? call({ op: 'read', projectId, id }, workContextSchema)
        : invalid,
    revision: async (projectId, id, revision) =>
      valid([
        [idSchema, projectId],
        [idSchema, id],
        [revisionSchema, revision]
      ])
        ? call({ op: 'revision', projectId, id, revision }, workContextRevisionSchema)
        : invalid,
    async update(projectId, id, { base, title, content }) {
      const named = title === undefined ? undefined : v.safeParse(workContextTitle, title)
      if (named?.success === false) return invalid
      if (
        !valid([
          [idSchema, projectId],
          [idSchema, id],
          [revisionSchema, base],
          [workContextContent, content]
        ])
      )
        return invalid
      const request = { op: 'update', projectId, id, base, content, at: now() } as const
      return call(named ? { ...request, title: named.output } : request, workContextSchema)
    },
    close: () => call({ op: 'close' }, v.literal(true))
  }
}
