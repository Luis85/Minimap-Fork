/**
 * Sessions und Grundkontext je Fenster (M15, Ticket 58; D12, D22, D47, D54, ADR 0029). Die
 * Oberfläche nennt nur Session, Stand und die bestätigte Fassung; Instanz und Konto liest der
 * Hauptprozess aus der nativen Bindung. Den Grundkontext baut erst der Versand (`contextGate`): im
 * selben Schritt, der den Auftrag zusammensetzt, prüft der Bestand Zustand, Fassung, Prüfsumme,
 * Identität und Freigabe neu und liefert nur, was dieser Agent heute lesen darf. Nach der Antwort des
 * Anbieters gilt die Fassung als verwendet, als ungewiss oder, bei klarer Ablehnung, als nie gesendet.
 */
import type { NativeDraft } from '../../shared/contract/native'
import { messages } from '../../shared/i18n/current'
import type { AgentRecipient } from '../../shared/work-contexts/access'
import { BASE_ATTACHMENT, baseText } from '../../shared/work-contexts/base-context'
import type { WorkContextAccess } from '../../shared/work-contexts/model'
import type { Attached, SessionLinks } from '../../shared/work-contexts/session-links'
import type { NativeReason } from '../../shared/sessions/native-values'
import type { WorkContextStore } from '../ports/work-context-store'

type Access<T> = Promise<WorkContextAccess<T>>
type Refusal = Exclude<WorkContextAccess<never>, { value: never }>
type ProjectOf = (environment: string) => Promise<{ projectId: string } | Refusal>

/** Die Identität einer nativen Session, wie ihre Bindung sie bestätigt. */
type Identity = { sessionId: string; providerId: string; accountId: string }

/** Der Empfänger aus der Bindung; als Agent gilt der Hauptagent der Instanz (Forschung 46). */
export const recipientOf = ({ sessionId, providerId, accountId }: Identity): AgentRecipient => ({
  kind: 'agent',
  session: sessionId,
  instance: providerId,
  agent: providerId,
  account: accountId
})

export interface WorkContextSessions {
  sessionLinks(environment: string): Access<SessionLinks>
  /** Macht den Stand zum Schreibziel der Session; mit `attached` als vorbereiteten Anhang. */
  attachSession(
    environment: string,
    id: string,
    session: Identity,
    attached: Attached | undefined,
    origin: boolean
  ): Access<true>
  detachSession(environment: string, session: string): Access<true>
}

export function sessionLinkMethods(store: WorkContextStore, projectOf: ProjectOf): WorkContextSessions {
  async function inProject<T>(environment: string, work: (projectId: string) => Access<T>): Access<T> {
    const project = await projectOf(environment)
    return 'reason' in project ? project : work(project.projectId)
  }
  return {
    sessionLinks: (environment) => inProject(environment, (projectId) => store.sessionLinks(projectId)),
    attachSession: (environment, id, session, attached, origin) =>
      inProject(environment, (projectId) =>
        store.attachSession(projectId, id, {
          session: session.sessionId,
          instance: session.providerId,
          account: session.accountId,
          attached,
          origin
        })
      ),
    detachSession: (environment, session) =>
      inProject(environment, (projectId) => store.detachSession(projectId, session))
  }
}

/** Eine native Session, wie der Versand sie sieht. */
interface Sending {
  entry: { environment: string }
  snapshot: Identity
}

/** Nach der Antwort des Anbieters; ohne Grundkontext tut es nichts. */
type Settle = (reply: { value: unknown } | { reason: NativeReason }) => Promise<void>
/** `allowed`: die Freigabe gilt unmittelbar vor der Übergabe an den Anbieter noch (Widerruf wirkt sofort). */
type Prepared = { draft: NativeDraft; allowed: () => Promise<boolean>; settle: Settle } | { reason: NativeReason }

export interface ContextGate {
  prepare(item: Sending, draft: NativeDraft): Promise<Prepared>
}

/** Eine Ablehnung des Bestands als Grund des Chats: geändert, nicht erlaubt oder fehlend. */
function refusal(reply: Refusal): NativeReason {
  if (reply.reason === 'stale') return 'wrong-request'
  if (reply.reason === 'denied' || reply.reason === 'relink') return 'permission-required'
  if (reply.reason === 'not-found' || reply.reason === 'unavailable' || reply.reason === 'no-environment')
    return 'missing'
  return reply.reason === 'busy' ? 'busy' : 'storage'
}

const nothing: Settle = async () => undefined
const always = async () => true

/** Ohne Bestand der Arbeitsstände geht kein Auftrag mit Kontext hinaus. */
export function withoutContext(input: NativeDraft): Prepared {
  const { workContext, ...draft } = input
  return workContext ? { reason: 'unsupported' } : { draft, allowed: always, settle: nothing }
}

/** Der Grundkontext als Anhang des ersten ausdrücklich gesendeten Auftrags (D22). */
export function contextGate(store: WorkContextStore, projectOf: ProjectOf): ContextGate {
  return {
    async prepare(item, input) {
      const { workContext, ...draft } = input
      if (!workContext) return { draft, allowed: always, settle: nothing }
      const project = await projectOf(item.entry.environment)
      if ('reason' in project) return { reason: refusal(project) }
      const { projectId } = project
      const { sessionId } = item.snapshot
      const reserved = await store.reserveContext(projectId, workContext.id, {
        session: sessionId,
        recipient: recipientOf(item.snapshot),
        revision: workContext.revision,
        digest: workContext.digest,
        commandId: draft.commandId
      })
      if (!('value' in reserved)) return { reason: refusal(reserved) }
      // Derselbe Auftrag noch einmal: Die Sitzung meldet ihr früheres Ergebnis, nichts geht neu hinaus.
      if (reserved.value.kind === 'repeat') return { draft, allowed: always, settle: nothing }
      const { title, revision, base } = reserved.value
      const words = messages().workContextStructure
      const text = baseText(title, revision, base, {
        kinds: words.kinds,
        priorityName: words.tasks.priorityName,
        progress: words.tasks.progress
      })
      const attachments = [...(draft.attachments ?? []), { name: BASE_ATTACHMENT, text }]
      const references = [...draft.references, { kind: 'attachment' as const, name: BASE_ATTACHMENT }]
      const recipient = recipientOf(item.snapshot)
      return {
        draft: { ...draft, attachments, references },
        allowed: async () => {
          const reply = await store.check(projectId, workContext.id, { recipient, at: Date.now() }, 'read')
          return 'value' in reply
        },
        settle: async (reply) => {
          const outcome = 'value' in reply ? 'sent' : reply.reason === 'unclear' ? 'unclear' : 'refused'
          await store.settleContext(projectId, workContext.id, sessionId, draft.commandId, outcome)
        }
      }
    }
  }
}
