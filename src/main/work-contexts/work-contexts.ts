/**
 * Arbeitsstände je Fenster (Ticket 49): Der Ordner des Fensters wird bei jeder Anfrage
 * einem Projekt zugeordnet; gelesen und geschrieben wird nur in diesem Projekt. Ein Stand
 * eines anderen Projekts gilt als nicht vorhanden. Nichts wird in den Ordner geschrieben.
 */
import type { WorkContext, WorkContextAccess, WorkContextSummary } from '../../shared/work-contexts/model'
import type { StoreReply, WorkContextChange, WorkContextDraft, WorkContextStore } from '../ports/work-context-store'
import { checkoutFacts, type FactFiles } from './checkout-facts'

type Access<T> = Promise<WorkContextAccess<T>>
type Refusal = Exclude<WorkContextAccess<never>, { value: never }>

export interface WorkContexts {
  list(environment: string): Access<WorkContextSummary[]>
  create(environment: string, draft: WorkContextDraft): Access<WorkContext>
  read(environment: string, id: string): Access<WorkContext>
  update(environment: string, id: string, change: WorkContextChange): Access<WorkContext>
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
    create: inProject((projectId, draft: WorkContextDraft) => store.create(projectId, draft)),
    read: inProject((projectId, id: string) => store.read(projectId, id)),
    update: inProject((projectId, id: string, change: WorkContextChange) => store.update(projectId, id, change)),
    dispose: () => void store.close()
  }
}
