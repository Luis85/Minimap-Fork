/**
 * Arbeitsstände je Fenster (Ticket 49): Der Ordner des Fensters wird bei jeder Anfrage
 * einem Projekt zugeordnet; gelesen und geschrieben wird nur in diesem Projekt. Ein Stand
 * eines anderen Projekts gilt als nicht vorhanden. Nichts wird in den Ordner geschrieben.
 *
 * Seit Ticket 51 nennt jeder Zugriff seinen Empfänger (`as`): der Nutzer im Fenster, ein vom
 * Hauptprozess bestätigter Agent oder eine ungeklärte Identität. Der Bestand prüft ihn zentral mit
 * den heutigen Rechten in derselben Transaktion wie die Wirkung (ADR 0029, D28). Rechte und
 * Freigaben ändert nur der Nutzer.
 */
import type {
  AccessPurpose,
  AccessState,
  Grant,
  NewGrant,
  Recipient,
  SectionRight
} from '../../shared/work-contexts/access'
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
import type { SectionChange, SectionLayout } from '../../shared/work-contexts/structure'
import type { RestoreInput } from '../ports/work-context-history'
import type { Comparison, Milestone } from '../../shared/work-contexts/history'
import { checkoutFacts, type FactFiles } from './checkout-facts'

type Access<T> = Promise<WorkContextAccess<T>>
type Refusal = Exclude<WorkContextAccess<never>, { value: never }>
type Effect = Extract<Awaited<ReturnType<WorkContextStore['check']>>, { value: unknown }>['value']

/** Was ein Empfänger mit den Ständen eines Ordners tun kann; jede Anfrage geht durch die Prüfung. */
interface WorkContextView {
  list(environment: string): Access<WorkContextSummary[]>
  create(environment: string, draft: NewWorkContext): Access<WorkContext>
  read(environment: string, id: string): Access<WorkContext>
  revision(environment: string, id: string, revision: number): Access<WorkContextRevision>
  history(environment: string, id: string): Access<HistoryItem[]>
  /** Ein Agent schreibt mit seiner eigenen Herkunft; die mitgegebene gilt nur für den Nutzer. */
  update(environment: string, id: string, change: WorkContextChange): Access<WorkContext>
  drafts(environment: string, id: string): Access<WorkContextDraftState[]>
  saveDraft(environment: string, id: string, draft: DraftInput): Access<WorkContextDraftState>
  discardDraft(environment: string, id: string, draftId: string): Access<true>
  /** Versionen (Ticket 56): Meilensteine benennt nur der Nutzer; Wiederherstellen ist eine Änderung. */
  milestones(environment: string, id: string): Access<Milestone[]>
  mark(environment: string, id: string, revision: number, name: string): Access<Milestone[]>
  compare(environment: string, id: string, from: number, to: number): Access<Comparison>
  restore(environment: string, id: string, input: RestoreInput): Access<WorkContext>
  /** Die Entscheidung für Suche, Vergleich, Meilenstein oder Export, unmittelbar vor der Wirkung. */
  check(environment: string, id: string, purpose: AccessPurpose, section?: string): Access<Effect>
}

export interface WorkContexts {
  /** Der Zugang für genau diesen Empfänger; ohne ihn gibt es keinen. */
  as(recipient: Recipient): WorkContextView
  /** Abschnittsrechte und Freigaben eines Stands; nur für den Nutzer. */
  access(environment: string, id: string): Access<AccessState>
  setSectionRight(environment: string, id: string, right: SectionRight): Access<AccessState>
  grant(environment: string, id: string, grant: NewGrant): Access<Grant>
  revoke(environment: string, id: string, grantId: string): Access<Grant>
  /** Struktur der Abschnitte (Ticket 54); nur für den Nutzer, Inhalt und Rechte bleiben unberührt. */
  structure(environment: string, id: string): Access<SectionLayout[]>
  setSection(environment: string, id: string, change: SectionChange): Access<SectionLayout[]>
  moveSection(environment: string, id: string, section: string, position: number): Access<SectionLayout[]>
  addSection(environment: string, id: string, name: string): Access<SectionLayout[]>
  /** Schließt den Bestand beim Beenden der App. */
  dispose(): void
}

const userOnly = { reason: 'denied', cause: 'user-only' } as const

export function createWorkContexts(
  store: WorkContextStore,
  files: FactFiles,
  now: () => number = Date.now
): WorkContexts {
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
  /** Entwürfe und Anlegen bleiben beim Nutzer; ein anderer Empfänger erhält den Grund. */
  function ownerOnly<A extends unknown[], T>(
    recipient: Recipient,
    work: (projectId: string, ...args: A) => Promise<StoreReply<T>>
  ) {
    return recipient.kind === 'user' ? inProject(work) : async (): Access<T> => userOnly
  }
  function view(recipient: Recipient): WorkContextView {
    /** Der Zeitpunkt gilt je Anfrage: Erst unmittelbar vor der Wirkung wird geprüft. */
    const as = () => ({ recipient, at: now() })
    const author = <C extends Pick<WorkContextChange, 'provenance'>>(change: C): C =>
      recipient.kind === 'agent'
        ? { ...change, provenance: { origin: 'agent', author: recipient.agent, sourceSession: recipient.session } }
        : change
    return {
      list: inProject((projectId) => store.list(projectId, as())),
      create: ownerOnly(recipient, (projectId, draft: NewWorkContext) => store.create(projectId, draft)),
      read: inProject((projectId, id: string) => store.read(projectId, id, as())),
      revision: inProject((projectId, id: string, revision: number) => store.revision(projectId, id, revision, as())),
      history: inProject((projectId, id: string) => store.history(projectId, id, as())),
      update: inProject((projectId, id: string, change: WorkContextChange) =>
        store.update(projectId, id, author(change), as())
      ),
      drafts: ownerOnly(recipient, (projectId, id: string) => store.drafts(projectId, id)),
      saveDraft: ownerOnly(recipient, (projectId, id: string, draft: DraftInput) =>
        store.saveDraft(projectId, id, draft)
      ),
      discardDraft: ownerOnly(recipient, (projectId, id: string, draftId: string) =>
        store.discardDraft(projectId, id, draftId)
      ),
      milestones: inProject((projectId, id: string) => store.milestones(projectId, id, as())),
      mark: ownerOnly(recipient, (projectId, id: string, revision: number, name: string) =>
        store.mark(projectId, id, revision, name, as())
      ),
      compare: inProject((projectId, id: string, from: number, to: number) =>
        store.compare(projectId, id, from, to, as())
      ),
      restore: inProject((projectId, id: string, input: RestoreInput) =>
        store.restore(projectId, id, author(input), as())
      ),
      check: inProject((projectId, id: string, purpose: AccessPurpose, section?: string) =>
        store.check(projectId, id, as(), purpose, section)
      )
    }
  }
  return {
    as: view,
    access: inProject((projectId, id: string) => store.access(projectId, id)),
    setSectionRight: inProject((projectId, id: string, right: SectionRight) =>
      store.setSectionRight(projectId, id, right)
    ),
    grant: inProject((projectId, id: string, grant: NewGrant) => store.grant(projectId, id, grant)),
    revoke: inProject((projectId, id: string, grantId: string) => store.revoke(projectId, id, grantId)),
    structure: inProject((projectId, id: string) => store.structure(projectId, id)),
    setSection: inProject((projectId, id: string, change: SectionChange) => store.setSection(projectId, id, change)),
    moveSection: inProject((projectId, id: string, section: string, position: number) =>
      store.moveSection(projectId, id, section, position)
    ),
    addSection: inProject((projectId, id: string, name: string) => store.addSection(projectId, id, name)),
    dispose: () => void store.close()
  }
}
