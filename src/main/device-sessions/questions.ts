/**
 * Fragen der Agenten auf dem Handy (remote-control/431): was in einem Chat offen oder schon beantwortet ist, und die Antwort
 * eines Geräts. Der Kern kennt nur die Fähigkeit `agent-questions`; ist die Erweiterung aus, gibt es keine Fragen. Dass ein
 * Gerät antworten darf, prüft das Tor (`agent-api/device-admission.ts`).
 */
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { AgentQuestion } from '../../shared/capabilities/agent-questions'
import type { RemoteAnswer, RemoteAnswered, RemoteQuestion } from '../../shared/remote/question'
import type { Disposable } from '../ports/disposable'
import type { AgentQuestions, RemoteSources } from './sources'
import type { RemoteTarget } from './visible-sessions'

interface QuestionParts {
  /** Wer antwortete, bis der Agent die Antwort hat (432). */
  senders: RemoteSources['answerSenders']
  source: () => AgentQuestions | undefined
  events: RemoteSources['events']
  /** Das Ziel, solange dort jemand schreiben darf. */
  targetOf: (id: string) => RemoteTarget | undefined
  current: () => boolean
}
type Place = Pick<RemoteTarget, 'environment' | 'session'>

/** So viele beantwortete zeigt ein Chat noch; offene immer alle. */
const PAST = 3
const QUESTION_EVENTS: readonly string[] = ['interactions.changed', 'environment.opened', 'environment.closed']

const shown = ({ session: _session, ...question }: AgentQuestion): RemoteQuestion => question

export function questionsForDevice({ senders, source, events, targetOf, current }: QuestionParts) {
  /** Die Chats, die hier einmal eine offene Frage hatten: Sie verschwinden nicht mit der Antwort. */
  const asked = new Set<string>()
  /**
   * Fragen ergänzen die Chats, sie tragen sie nicht: Startet die Erweiterung nicht, antwortet ihr Stellvertreter ohne Wert
   * oder wirft, auch vor dem ersten Versprechen. Dann fehlen nur die Fragen, Übersicht und Chat stehen trotzdem da.
   */
  async function unlessBroken<T>(ask: (from: AgentQuestions) => Promise<T>): Promise<T | undefined> {
    try {
      const from = source()
      return from && (await ask(from))
    } catch {
      return undefined
    }
  }
  const listed = async (root: AbsolutePath) => {
    const answer = await unlessBroken((from) => from.list({ root }))
    return answer && 'value' in answer && current() ? answer.value : []
  }

  async function answer({ session, question, answer: given }: RemoteAnswer, authorized: () => boolean, device: string) {
    const target = targetOf(session)
    const asked = source()
    const root = target?.environment.path
    if (!asked || !root) return { reason: 'gone' } as const
    // Nur eine Frage aus genau diesem Chat; sonst ließe sich über einen sichtbaren eine andere beantworten.
    const found = await asked.read({ root, id: question })
    if ('reason' in found || found.value.session !== target.session.id) return { reason: 'gone' } as const
    if (!authorized() || !targetOf(session)) return { reason: 'gone' } as const
    // Vor der Antwort: Endet Minimap dazwischen, gälte sie sonst als eine vom Rechner, die mehr darf als das Gerät.
    if (!senders.note(target.session.id, given.eventId, device)) return { reason: 'failed' } as const
    const done = await asked.answer({ root, id: question, answer: given })
    if (!('reason' in done)) return { taken: done.value.taken, question: shown(done.value.question) }
    if (done.reason === 'invalid' || done.reason === 'uncertain') return { reason: done.reason } as const
    return { reason: done.reason === 'unsaved' ? 'failed' : 'gone' } as const
  }

  return {
    /** Ob der Agent dieses Chats fragte, seit die Freigabe läuft: Auch beendet bleibt er am Handy stehen. */
    hasAsked: (session: string): boolean => asked.has(session),
    /** Die Chats dieser Projekte, deren Agent auf eine Antwort wartet: je Session die erste offene Frage. */
    async waitingIn(roots: ReadonlySet<AbsolutePath>): Promise<ReadonlyMap<SessionId, string>> {
      const all = (await Promise.all([...roots].map(listed))).flat()
      const open = all.filter(({ state }) => state === 'open').sort((one, other) => other.askedAt - one.askedAt)
      for (const { session } of open) asked.add(session)
      return new Map(open.map(({ session, title }) => [session as SessionId, title]))
    },
    /** Alle offenen Fragen dieses Chats, die älteste zuerst, danach die zuletzt beantworteten. */
    async ofChat({ environment: { path: root }, session }: Place): Promise<RemoteQuestion[]> {
      const own = (await listed(root)).filter((one) => one.session === session.id)
      const open = own.filter(({ state }) => state === 'open').sort((one, other) => one.askedAt - other.askedAt)
      const past = own
        .filter(({ state }) => state !== 'open')
        .sort((one, other) => other.askedAt - one.askedAt)
        .slice(0, PAST)
      const read = await Promise.all(
        [...open, ...past].map(({ id }) => unlessBroken((from) => from.read({ root, id })))
      )
      return current() ? read.flatMap((one) => (one && 'value' in one ? [shown(one.value)] : [])) : []
    },
    answer: (order: RemoteAnswer, authorized: () => boolean, device: string): Promise<RemoteAnswered> =>
      answer(order, authorized, device).catch(() => ({ reason: 'uncertain' }) as const),
    onChanged(changed: () => void): Disposable {
      const dispose = events?.every(({ name }) => {
        if (QUESTION_EVENTS.includes(name)) changed()
      })
      return { dispose: () => dispose?.() }
    }
  }
}
