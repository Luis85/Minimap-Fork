/**
 * Arbeitsstände je Fenster (Ticket 49): Der Ordner des Fensters wird bei jeder Anfrage
 * einem Projekt zugeordnet; gelesen und geschrieben wird nur in diesem Projekt. Ein Stand
 * eines anderen Projekts gilt als nicht vorhanden. Nichts wird in den Ordner geschrieben.
 */
import type { HistoryItem, WorkContextDraftState } from '../../shared/work-contexts/entries'
import type {
  WorkContext,
  WorkContextAccess,
  WorkContextRevision,
  WorkContextSummary
} from '../../shared/work-contexts/model'
import type {
  DraftInput,
  NewWorkContext,
  StoreReply,
  WorkContextChange,
  WorkContextStore
} from '../ports/work-context-store'
import { checkoutFacts, type FactFiles } from './checkout-facts'

type Access<T> = Promise<WorkContextAccess<T>>
type Refusal = Exclude<WorkContextAccess<never>, { value: never }>

export interface WorkContexts {
  list(environment: string): Access<WorkContextSummary[]>
  create(environment: string, draft: NewWorkContext): Access<WorkContext>
  read(environment: string, id: string): Access<WorkContext>
  revision(environment: string, id: string, revision: number): Access<WorkContextRevision>
  history(environment: string, id: string): Access<HistoryItem[]>
  update(environment: string, id: string, change: WorkContextChange): Access<WorkContext>
  drafts(environment: string, id: string): Access<WorkContextDraftState[]>
  saveDraft(environment: string, id: string, draft: DraftInput): Access<WorkContextDraftState>
  discardDraft(environment: string, id: string, draftId: string): Access<true>
  /** Schließt den Bestand beim Beenden der App. */
  dispose(): void
}

export function createWorkContexts(store: WorkContextStore, files: FactFiles): WorkContexts {
  /** Das Projekt des Ordners, oder warum es keines gibt. */
  async function projectOf(environment: string): Promise<{ projectId: string } | Refusal> {
    const facts = await checkoutFacts(environment, files)
    if (!facts) return { reason: 'unavailable' }
    const bound = await store.bind(facts)
    if ('reason' in bound) return bound
    return bound.value.kind === 'bound' ? bound.value : { reason: 'relink', cause: bound.value.cause }
  }
  function inProject<A extends unknown[], T>(work: (projectId: string, ...args: A) => Promise<StoreReply<T>>) {
    return async (environment: string, ...args: A): Access<T> => {
      const project = await projectOf(environment)
      return 'reason' in project ? project : work(project.projectId, ...args)
    }
  }
  return {
    list: inProject((projectId) => store.list(projectId)),
    create: inProject((projectId, draft: NewWorkContext) => store.create(projectId, draft)),
    read: inProject((projectId, id: string) => store.read(projectId, id)),
    revision: inProject((projectId, id: string, revision: number) => store.revision(projectId, id, revision)),
    history: inProject((projectId, id: string) => store.history(projectId, id)),
    update: inProject((projectId, id: string, change: WorkContextChange) => store.update(projectId, id, change)),
    drafts: inProject((projectId, id: string) => store.drafts(projectId, id)),
    saveDraft: inProject((projectId, id: string, draft: DraftInput) => store.saveDraft(projectId, id, draft)),
    discardDraft: inProject((projectId, id: string, draftId: string) => store.discardDraft(projectId, id, draftId)),
    dispose: () => void store.close()
  }
}
