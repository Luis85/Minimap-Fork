/**
 * Bringt eine gespeicherte Antwort zu ihrem Agenten, wenn er nicht mehr auf sie wartet (remote-control/432): Sein Chat geht
 * von selbst mit ihr weiter, gleich ob sie am Rechner oder am Handy gegeben wurde und ob gerade eine Freigabe läuft.
 *
 * Der Auftrag nennt nur die Frage; den Inhalt holt der Agent selbst ab. Gesichert ist die Antwort in der Erweiterung, hier
 * wird nichts ausgeliehen: Geht es nicht, bleibt sie dort mit ihrem Grund stehen. Jede Antwort geht höchstens einmal hinaus;
 * ob sie es schon tat, sagt der gespeicherte Verlauf des Chats, also auch nach einem Neustart. Ist nicht bekannt, von wem sie
 * kam, beginnt nichts: So bleibt auch liegen, was aus der Zeit vor 432 noch aussteht.
 */
import { createHash } from 'node:crypto'
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { PendingAnswer } from '../../shared/capabilities/agent-questions'
import type { AnswerHold } from '../../shared/interactions/answer-hold'
import { newToolName } from '../../shared/interactions/operation-names'
import type { NativeSessions } from '../sessions'
import type { ContextGate } from '../work-contexts'
import type { Disposable } from '../ports/disposable'
import { controlsOf, deviceOf } from './order-right'
import type { AgentQuestions, NativeItem, RemoteSources } from './sources'
import type { WaitingOutcome } from './waiting-messages'
import { startWaiting } from './waiting-start'

/** Die laufende Freigabe, soweit sie für die Antwort eines Geräts zählt. */
export interface AnswerShare {
  /** Was der Antwort eines Geräts in diesem Chat gerade im Weg steht; ohne Freigabe `paused`. */
  answerHold(root: AbsolutePath, session: SessionId): Promise<AnswerHold | undefined>
  /** Eine Freigabe hat begonnen. */
  onChanged(listener: () => void): Disposable
}
interface DeliveryParts {
  sessions: NativeSessions
  sources: Pick<
    RemoteSources,
    'agentQuestions' | 'answerSenders' | 'clock' | 'devices' | 'events' | 'log' | 'openEnvironments' | 'promptText'
  >
  gate: ContextGate | undefined
  share: AnswerShare
}
interface Attempt {
  root: AbsolutePath
  item: NativeItem
  answer: PendingAnswer
  /** Das Gerät, das antwortete; ohne kam die Antwort vom Rechner. */
  device: string | undefined
}

/** So lange sammelt sich, was zusammen geschieht. */
const SETTLE_MS = 300
/** Nach so langer Zeit noch einmal, solange nur ein anderer Schreiber im Weg ist; bei jedem Versuch doppelt so lang. */
const AGAIN_MS = 15_000
const LONGEST_MS = 5 * 60_000

const HOLDS: Record<Exclude<WaitingOutcome, object | 'sent'>, AnswerHold> = {
  ...{ early: 'busy', occupied: 'occupied', forbidden: 'right', revoked: 'failed' },
  ...{ refused: 'failed', declined: 'failed', unsuited: 'unsuited', unclear: 'unclear' }
}
/** Die Kennung ihres Auftrags; gekürzt, denn die Kennungen der Frage und der Antwort sind zusammen länger als erlaubt. */
const orderOf = ({ id, eventId }: PendingAnswer): string =>
  'answer:' + createHash('sha256').update(`${id}\n${eventId}`).digest('hex').slice(0, 40)
const promptOf = ({ id }: PendingAnswer): string =>
  `Read the pending response for interaction ${id} with ${newToolName('get_response')}. Acknowledge it only after processing it.`

const isOf = (commandId: string, order: string): boolean => commandId === order || commandId.startsWith(order + ':')

/** Der wievielte Versuch es ist: Eine abgelehnte Kennung behält ihre Ablehnung, darum bekommt der nächste eine neue. */
function commandOf({ entry }: NativeItem, order: string): string {
  const refused = entry.refusals?.filter(({ commandId }) => isOf(commandId, order)).length ?? 0
  return refused ? `${order}:${refused}` : order
}

/** Der Chat hat sich seit dem gescheiterten Versuch nicht bewegt: Dann scheitert auch der nächste. */
const standOf = ({ snapshot, entry }: NativeItem): string =>
  `${snapshot.lastRun?.runId ?? ''}:${entry.conversation.history.length}`

/** Der letzte Lauf endete, bevor der Agent fertig war, etwa weil das Kontingent leer ist. */
const brokeOff = ({ snapshot: { lastRun } }: NativeItem): boolean => !!lastRun && lastRun.result.kind !== 'completed'

export function answerDelivery({ sessions, sources, gate, share }: DeliveryParts): Disposable {
  const { answerSenders, clock, log } = sources
  let alive = true
  /** Was je Projekt zuletzt ausstand; ohne Eintrag ist es unbekannt. */
  const known = new Map<AbsolutePath, readonly PendingAnswer[]>()
  /** Was im vorigen Durchgang ausstand. */
  const seen = new Map<AbsolutePath, readonly PendingAnswer[]>()
  /** Welche Antworten einen Grund zeigen, und in welchem Projekt. */
  const shown = new Map<string, AbsolutePath>()
  /** Versuche, die am Ordner scheiterten: wann der nächste darf. */
  const later = new Map<string, { tries: number; at: number }>()
  /** Versuche, die der Chat selbst ablehnte, mit seinem Stand dabei. */
  const stuck = new Map<string, { stand: string; hold: AnswerHold }>()

  const isOpen = (root: AbsolutePath): boolean => sources.openEnvironments().includes(root)

  /** Startet die Erweiterung nicht, antwortet ihr Stellvertreter ohne Wert oder wirft; die Antworten bleiben gesichert. */
  async function ask<T>(question: (from: AgentQuestions) => Promise<T>): Promise<T | undefined> {
    try {
      const from = sources.agentQuestions()
      return from && (await question(from))
    } catch (error) {
      log.warn('Ausstehende Antworten lesen', { error })
      return undefined
    }
  }

  async function pendingIn(root: AbsolutePath): Promise<readonly PendingAnswer[]> {
    // Stand nichts aus, sagt erst ein Ereignis, dass sich das änderte. Sonst zählt der Stand von jetzt: Dass ein Agent seine
    // Antwort abholte, meldet niemand.
    const before = known.get(root)
    if (before?.length === 0) return before
    const reply = await ask((from) => from.pending({ root }))
    if (!reply || !('value' in reply)) {
      known.delete(root)
      return []
    }
    known.set(root, reply.value)
    return reply.value
  }

  async function show(root: AbsolutePath, id: string, hold: AnswerHold | undefined): Promise<void> {
    if (!hold && !shown.has(id)) return
    if (hold) shown.set(id, root)
    else shown.delete(id)
    await ask((from) => from.held({ root, id, ...(hold && { hold }) }))
  }

  /** Vom Handy gilt, was das Gerät jetzt selbst dürfte; vom Rechner antwortet der Besitzer. */
  const approves = ({ device }: Attempt): boolean => device === undefined || controlsOf(sources, device)

  /** Einen beendeten Chat setzt ein Gerät nur fort, wenn es Sessions starten darf. */
  const mayStart = ({ device, item }: Attempt): boolean =>
    device === undefined || item.snapshot.phase !== 'ended' || !!deviceOf(sources, device)?.start

  /** Warum sie jetzt nicht hinausgeht, ohne dass der Chat davon erfährt. */
  async function hindrance(attempt: Attempt): Promise<AnswerHold | undefined> {
    const { root, item, answer, device } = attempt
    if (answer.state === 'off') return 'off'
    if (item.snapshot.phase === 'active') return 'busy'
    if (item.entry.archived) return 'archived'
    const failed = stuck.get(orderOf(answer))
    if (failed?.stand === standOf(item)) return failed.hold
    if (device === undefined) return undefined
    // Schon das Antworten verlangt dieses Recht; ein entzogenes oder entferntes Gerät löst nichts mehr aus.
    if (!controlsOf(sources, device) || !mayStart(attempt)) return 'right'
    return share.answerHold(root, item.snapshot.sessionId)
  }

  /** Noch dieselbe Lage wie bei der Entscheidung, zuletzt unmittelbar vor der Übergabe gefragt. */
  function stillWanted({ root, item, answer, device }: Attempt): boolean {
    if (!alive || !isOpen(root)) return false
    const found = sessions.find(root, item.snapshot.sessionId)
    if (!('value' in found) || found.value !== item || item.entry.archived) return false
    if (device !== undefined && !controlsOf(sources, device)) return false
    return known.get(root)?.some((one) => orderOf(one) === orderOf(answer) && one.state === 'ready') ?? false
  }

  async function hand(attempt: Attempt): Promise<AnswerHold | undefined> {
    const { item, answer } = attempt
    const order = orderOf(answer)
    const wanted = () => stillWanted(attempt)
    // Freigabe, Autopilot und gesperrter Ordner gelten bis unmittelbar vor der Übergabe.
    const blocked = async () =>
      attempt.device !== undefined && !!(await share.answerHold(attempt.root, item.snapshot.sessionId))
    const start = startWaiting(item, {
      ...{ sessions, gate, promptText: sources.promptText, prompt: promptOf(answer), attached: undefined },
      ...{ current: wanted, authorized: wanted, mayStart: () => mayStart(attempt), approves: () => approves(attempt) },
      ...{ held: blocked, pathsAllowed: async () => !(await blocked()) },
      woken: [{ by: 'answer', question: answer.title }]
    })
    const outcome = await start(commandOf(item, order), undefined)
    // Inzwischen abgeholt, geschlossen oder gelöscht: kein Fehlschlag, der nächste Durchgang sieht den neuen Stand.
    if (outcome !== 'sent' && !wanted()) return undefined
    if (outcome === 'sent') {
      later.delete(order)
      stuck.delete(order)
      return undefined
    }
    const now = await hindrance(attempt)
    if (now && now !== 'busy') return now
    const hold = typeof outcome === 'string' ? HOLDS[outcome] : 'failed'
    if (outcome === 'early' || outcome === 'occupied') {
      const tries = (later.get(order)?.tries ?? 0) + 1
      const wait = Math.min(AGAIN_MS * 2 ** (tries - 1), LONGEST_MS)
      later.set(order, { tries, at: clock.now() + wait })
      void clock.wait(wait).then(schedule)
    } else if (hold !== 'right') stuck.set(order, { stand: standOf(item), hold })
    return hold
  }

  /** Ihr Agent bekam sie schon oder sie ging schon hinaus: was der Nutzer darüber wissen muss. */
  function afterwards(item: NativeItem, answer: PendingAnswer, isKnown: boolean): AnswerHold | undefined {
    if (item.snapshot.phase === 'active') return undefined
    if (answer.state === 'fetched') return isKnown && brokeOff(item) ? 'unconfirmed' : undefined
    // Holte der Agent sie in diesem Lauf nicht ab, entscheidet der Nutzer.
    return 'unclear'
  }

  async function tryNow(attempt: Attempt): Promise<AnswerHold | undefined> {
    const held = await hindrance(attempt)
    if (held) return held
    if ((later.get(orderOf(attempt.answer))?.at ?? 0) > clock.now()) return 'occupied'
    return stillWanted(attempt) ? hand(attempt) : undefined
  }

  /** Bringt sie einen Schritt weiter und sagt, was im Weg steht. */
  async function advance(root: AbsolutePath, answer: PendingAnswer): Promise<AnswerHold | undefined> {
    if (answer.state === 'waiting') return undefined
    const found = sessions.find(root, answer.session as SessionId)
    // Ein gelöschter Chat beginnt nicht neu; einen aus einem Terminal kennt Minimap hier nicht.
    if ('reason' in found) return found.reason === 'corrupt' ? 'failed' : undefined
    const item = found.value
    const order = orderOf(answer)
    const sent = item.entry.conversation.history.some(({ commandId }) => isOf(commandId, order))
    const sender = answerSenders.of(item.snapshot.sessionId, answer.eventId)
    if (sent || answer.state === 'fetched') return afterwards(item, answer, 'device' in sender)
    if ('reason' in sender) return sender.reason === 'unreadable' ? 'unread' : 'unclear'
    return tryNow({ root, item, answer, device: sender.device })
  }

  /**
   * Wer antwortete, zählt nur, bis der Agent die Antwort bestätigt oder es die Frage nicht mehr gibt. Vergessen wird, was
   * hier schon ausstand: Der Eintrag steht schon vor der Antwort da.
   */
  function forgetSenders(root: AbsolutePath, pending: readonly PendingAnswer[]): void {
    const open = new Set(pending.map(({ eventId }) => eventId))
    for (const { session, eventId } of seen.get(root) ?? [])
      if (!open.has(eventId)) answerSenders.forget(session as SessionId, eventId)
    seen.set(root, pending)
  }

  async function deliverIn(root: AbsolutePath): Promise<void> {
    const pending = await pendingIn(root)
    if (!alive || !known.has(root)) return
    forgetSenders(root, pending)
    const ids = new Set(pending.map(({ id }) => id))
    for (const [id, place] of [...shown]) if (place === root && !ids.has(id)) await show(root, id, undefined)
    // Der Reihe nach: Die erste eines Chats beginnt seinen Lauf, die nächste wartet schon auf dessen Ende.
    const holds = new Map<string, AnswerHold | undefined>()
    for (const answer of pending) {
      const hold = await advance(root, answer)
      holds.set(answer.id, holds.get(answer.id) ?? hold)
    }
    for (const [id, hold] of holds) await show(root, id, hold)
  }

  let isPlanned = false
  let turn = Promise.resolve()
  function schedule(): void {
    if (isPlanned || !alive) return
    isPlanned = true
    void clock.wait(SETTLE_MS).then(() => {
      isPlanned = false
      turn = turn.then(async () => {
        for (const root of sources.openEnvironments()) if (alive) await deliverIn(root)
      })
      turn = turn.catch((error: unknown) => log.error('Antworten zustellen', error))
    })
  }
  const events = sources.events?.every(({ name }) => {
    if (name === 'interactions.changed' || name === 'interactions.access-changed') known.clear()
    else if (name !== 'environment.opened') return
    schedule()
  })
  const stops = [
    // Endet ein Lauf, ist der Chat frei; ohne etwas Ausstehendes kostet das nichts.
    sessions.overview.onChanged((root) => {
      // Ließ es sich zuletzt nicht lesen, ist das ein Anlass, es wieder zu versuchen.
      if (known.get(root)?.length !== 0) schedule()
    }),
    share.onChanged(schedule)
  ]
  const devices = sources.devices?.onChange(schedule)
  schedule()
  return {
    dispose() {
      alive = false
      events?.()
      devices?.()
      for (const stop of stops) stop.dispose()
    }
  }
}
