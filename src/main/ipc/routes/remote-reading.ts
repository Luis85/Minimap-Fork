/**
 * Sessions, in die das Handy nicht schreiben kann (remote-control/09): ihr Stand, worauf sie warten und ihr Verlauf.
 * Jedes Lesen prüft neu, ob das Handy die Session noch sehen darf. Zum Schreiben gibt es hier keinen Weg. Die Regeln für
 * Anbieter (`permitted`) sperren nur Start und Eingabe, nicht den Verlauf, wie in der App (`providers/policy.ts`).
 */
import { setTimeout as delay } from 'node:timers/promises'
import type { RemoteHistory, RemoteView } from '../../../shared/remote'
import { Failed } from '../../../shared/failure'
import { messages } from '../../../shared/i18n/current'
import { handoverTask } from '../../../shared/prompts/handover'
import type { PromptTextOf } from '../../../shared/prompts/text-of'
import type { HistoryEntry, Session } from '../../../shared/session'
import { nativeStatus } from '../../../shared/sessions/native-session'
import { historyInEnvironment, type NativeSessions } from '../../sessions'
import { historyPage } from './remote-history'
import type { RemoteSources } from './remote-control'
import { stateOf, type remoteSessions, type RemoteTarget } from './remote-sessions'

type Item = Extract<ReturnType<NativeSessions['find']>, { value: unknown }>['value']

/**
 * Abstand zwischen zwei Lesungen derselben Session: ein Vielfaches ihrer Dauer, in diesen Grenzen. Eine Session, die
 * ständig schreibt, meldet sich mehrmals je Sekunde; ihr Transkript jedes Mal ganz zu lesen, belegte den Prozess.
 */
const REST_FACTOR = 4
const REST_MS = { least: 1_000, most: 3_000 }

/** Aufträge, nachgereichte Nachrichten und Antworten eines nativen Chats. Ohne Werkzeuge, wie sein Chat auf dem Handy. */
function nativeHistory({ entry }: Item, promptText: PromptTextOf): HistoryEntry[] {
  const history: HistoryEntry[] = []
  function say(role: 'user' | 'assistant', text: string): void {
    const last = history.at(-1)
    if (role === 'assistant' && last?.kind === 'message' && last.role === role) last.text += text
    else history.push({ kind: 'message', role, text })
  }
  for (const { prompt, events } of entry.conversation.history) {
    say('user', handoverTask(prompt, promptText))
    for (const event of events) {
      if (event.kind === 'text-delta') say('assistant', event.text)
      if (event.kind === 'steered') say('user', event.text)
    }
  }
  return history
}

export function remoteReading(
  sessions: NativeSessions,
  { list, promptText }: RemoteSources,
  remote: Pick<ReturnType<typeof remoteSessions>, 'isOpen' | 'latest'>
) {
  const rests = new Map<string, number>()
  /** Laufende Lesungen von Transkripten, je Session und Stand. */
  const running = new Map<string, Promise<HistoryEntry[] | undefined>>()

  /** Wartet, bis die Session wieder gelesen werden darf. Vor jeder Prüfung, damit danach nichts veraltet. */
  async function rest(id: string): Promise<void> {
    const wait = (rests.get(id) ?? 0) - Date.now()
    if (wait > 0) await delay(wait)
  }
  function tire(id: string, began: number): void {
    const now = Date.now()
    for (const [known, until] of rests) if (until < now) rests.delete(known)
    rests.set(id, now + Math.min(REST_MS.most, Math.max(REST_MS.least, REST_FACTOR * (now - began))))
  }

  /** Der ganze Verlauf aus dem Transkript; ohne Zugang nichts. */
  async function transcript(target: RemoteTarget): Promise<HistoryEntry[]> {
    const { id } = target.session
    const { cwdInEnvironment, sessionHistory } = list
    const read = target.open
      ? historyInEnvironment({ cwdInEnvironment, historyOf: sessionHistory }, target.environment.path, id)
      : sessionHistory(id, async () => {
          if (!(await remote.latest(target))) throw new Failed('gone', messages().failures.resume.noHistory)
        })
    return read.catch(() => [])
  }

  /** Leer ist er auch, wenn die Datei beim Lesen wuchs: dann einmal neu. Bleibt er leer, ist er gerade unbekannt. */
  async function readKnown(target: RemoteTarget): Promise<HistoryEntry[] | undefined> {
    const read = await transcript(target)
    const history = read.length ? read : await transcript(target)
    return history.length ? history : undefined
  }

  /**
   * Wer dieselbe Session liest, wartet auf das laufende Lesen. Schrieb sie seit dessen Beginn weiter (`latest`), liest er
   * selbst: Sonst fehlte ihm, was die Änderungsmeldung ankündigte. Ob ein Gerät die Antwort noch bekommt, prüft danach
   * der Server je Gerät.
   */
  function known(target: RemoteTarget, latest: Session): Promise<HistoryEntry[] | undefined> {
    const { open, environment } = target
    const key = JSON.stringify([latest.id, open, environment.path, latest.lastActivity, latest.status])
    const shared = running.get(key)
    if (shared) return shared
    const read = readKnown(target).finally(() => running.delete(key))
    running.set(key, read)
    return read
  }

  /** Ein nativer Chat, dessen Projekt kein Fenster hat. */
  function closedChat({ environment, session }: RemoteTarget): Item | undefined {
    const found = sessions.find(environment.path, session.id)
    if (remote.isOpen(environment.path) || 'reason' in found || found.value.snapshot.phase === 'ended') return
    return found.value
  }

  function chatView(target: RemoteTarget): RemoteView | undefined {
    const item = closedChat(target)
    if (!item) return
    const { environment, session } = target
    const latest = sessions.overview.list(environment.path).sessions.find(({ id }) => id === session.id) ?? session
    return {
      sequence: item.snapshot.sequence,
      status: nativeStatus(item.snapshot),
      ...stateOf(latest),
      closed: true,
      writable: false,
      turns: [],
      history: historyPage(nativeHistory(item, promptText))
    }
  }

  async function read(target: RemoteTarget): Promise<RemoteView | undefined> {
    if (target.session.kind === 'native') return chatView(target)
    const { id } = target.session
    await rest(id)
    const began = Date.now()
    const latest = await remote.latest(target)
    if (!latest) return
    const history = await known(target, latest)
    tire(id, began)
    return {
      sequence: 0,
      status: latest.status ?? 'running',
      ...stateOf(latest),
      ...(!target.open && { closed: true }),
      writable: false,
      turns: [],
      ...(history && { history: historyPage(history) })
    }
  }

  /** Die Seite vor dem Eintrag `before`, auf Antippen. */
  async function earlier(target: RemoteTarget, before: number): Promise<RemoteHistory | undefined> {
    if (target.session.kind === 'native') {
      const item = closedChat(target)
      return item && historyPage(nativeHistory(item, promptText), before)
    }
    const latest = await remote.latest(target)
    if (!latest) return
    const history = await known(target, latest)
    return history && historyPage(history, before)
  }

  return { read, earlier }
}
