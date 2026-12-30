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
  /**
   * Je Projekt die Chats, deren Agent noch etwas zu bekommen hat: Eine Frage ist offen, oder er holte die Antwort noch nicht
   * ab. Antworten unbekannter Herkunft zählen nicht, sonst stünden alte Chats wieder da.
   */
  const awaiting = new Map<AbsolutePath, ReadonlySet<string>>()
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
  async function listed(root: AbsolutePath) {
    const answer = await unlessBroken((from) => from.list({ root }))
    return answer && 'value' in answer && current() ? answer.value : undefined
  }
  /** Die offenen Fragen; lässt sich etwas nicht lesen, gilt für `awaiting` der Stand davor. */
  async function openIn(root: AbsolutePath) {
    const all = await listed(root)
    const pending = await unlessBroken((from) => from.pending({ root }))
    if (!all) return []
    const open = all.filter(({ state }) => state === 'open')
    if (pending && 'value' in pending) {
      const unfetched = pending.value.filter(
        ({ session, eventId, state }) => state !== 'fetched' && 'device' in senders.of(session as SessionId, eventId)
      )
      awaiting.set(root, new Set([...open, ...unfetched].map(({ session }) => session)))
    }
    return open
  }

  async function answer({ session, question, answer: given }: RemoteAnswer, authorized: () => boolean, device: string) {
    const target = targetOf(session)
    const questions = source()
    const root = target?.environment.path
    if (!questions || !root) return { reason: 'gone' } as const
    // Nur eine Frage aus genau diesem Chat; sonst ließe sich über einen sichtbaren eine andere beantworten.
    const found = await questions.read({ root, id: question })
    if ('reason' in found || found.value.session !== target.session.id) return { reason: 'gone' } as const
    if (!authorized() || !targetOf(session)) return { reason: 'gone' } as const
    // Vor der Antwort: Endet Minimap dazwischen, gälte sie sonst als eine vom Rechner, die mehr darf als das Gerät.
    const noted = senders.note(target.session.id, given.eventId, device)
    if ('reason' in noted) return { reason: 'failed' } as const
    const done = await questions.answer({ root, id: question, answer: given })
    // Zählt sie nicht, bleibt kein Eintrag; ist es offen, bleibt er für den nächsten Versuch.
    const counts = 'reason' in done ? done.reason === 'uncertain' : done.value.taken
    if (!counts && noted.isNew) senders.forget(target.session.id, given.eventId)
    if (!('reason' in done)) return { taken: done.value.taken, question: shown(done.value.question) }
    if (done.reason === 'invalid' || done.reason === 'uncertain') return { reason: done.reason } as const
    return { reason: done.reason === 'unsaved' ? 'failed' : 'gone' } as const
  }

  return {
    /** Ob dieser Chat auch beendet am Handy stehen bleibt, Stand des letzten `waitingIn`. */
    isAwaiting: (session: string): boolean => [...awaiting.values()].some((chats) => chats.has(session)),
    /** Die Chats dieser Projekte, deren Agent auf eine Antwort wartet: je Session die erste offene Frage. */
    async waitingIn(roots: ReadonlySet<AbsolutePath>): Promise<ReadonlyMap<SessionId, string>> {
      for (const root of awaiting.keys()) if (!roots.has(root)) awaiting.delete(root)
      const open = (await Promise.all([...roots].map(openIn))).flat().sort((one, other) => other.askedAt - one.askedAt)
      return new Map(open.map(({ session, title }) => [session as SessionId, title]))
    },
    /** Alle offenen Fragen dieses Chats, die älteste zuerst, danach die zuletzt beantworteten. */
    async ofChat({ environment: { path: root }, session }: Place): Promise<RemoteQuestion[]> {
      const own = ((await listed(root)) ?? []).filter((one) => one.session === session.id)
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
