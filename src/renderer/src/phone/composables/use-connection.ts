/**
 * Die Verbindung dieses Handys mit dem Rechner: koppeln, Anfragen mit dem Zugang, und ob der Rechner antwortet. Einmal
 * je Seite gebaut (`main.ts`), jede Ansicht holt sie mit `useConnection`.
 */
import { computed, inject, ref, type InjectionKey } from 'vue'
import { NOT_SERVED, remotePaths } from '../../../../shared/remote'
import { follow, request, tell, type Answer } from '../api/client'
import type { Invitation } from '../pairing/invitation'
import { storedDevice, storedToken, storeDevice, storeToken } from '../token-store'

/** Was beim Koppeln schiefging: Code falsch oder Zugang widerrufen, oder der Rechner antwortet nicht. */
type PairingProblem = 'denied' | 'offline'

/** Ein kürzeres Funkloch bleibt unerwähnt: Die Seite fragt ohnehin gleich noch einmal, beim Lesen und nach einem Auftrag. */
const GAP_MS = 3_000

/** So lange gilt ein Lebenszeichen des Stroms: zwei seiner Takte und etwas Luft. */
const ALIVE_MS = 12_000

/** `version`: die Fassung dieser Seite, wie der Rechner sie auslieferte. */
export function createConnection(scope: string, version = '') {
  const token = ref('')
  const problem = ref<PairingProblem>()
  const pairing = ref(false)
  /** Ein Code aus dem QR-Code, der noch auf ein Ja in diesem Browser wartet. */
  const offered = ref('')
  /** Der Browser hat den Zugang nicht behalten. */
  const unsaved = ref(false)
  const online = ref(true)
  /** Die letzte Antwort blieb aus; anders als `online` gilt das schon ab dem kürzesten Funkloch. */
  const cut = ref(false)
  /** Wann der Rechner zuletzt geantwortet hat (ms seit 1970). */
  const seenAt = ref<number>()
  const unknown = { label: '', control: false, start: false, pulls: false, inbox: false, served: false, page: '' }
  const device = ref(unknown)
  /** Der letzte Auftrag ging an etwas, das der Rechner im Servermodus nicht anbietet (remote-control/146). */
  const barred = ref(false)
  const streams = ref(0)
  /** So viele Aufträge sind unterwegs; ein Neuladen nähme ihnen die Antwort. */
  const writes = ref(0)
  /** Wann der Strom zuletzt ein Lebenszeichen gab (ms seit 1970). */
  let aliveAt = -Infinity

  let missing: ReturnType<typeof setTimeout> | undefined
  /** Beim Koppeln zählt schon die erste Antwort, die ausbleibt; sonst erst eine Lücke, auch bei einem Auftrag (remote-control/380). */
  function heard(answer: Answer, pairs = false): void {
    cut.value = 'reason' in answer
    if (!cut.value) {
      clearTimeout(missing)
      missing = undefined
      online.value = true
      seenAt.value = Date.now()
    } else if (pairs || seenAt.value === undefined) online.value = false
    else missing ??= setTimeout(() => (online.value = false), GAP_MS)
  }

  /**
   * Beschäftigt ist nicht weg (remote-control/373): Kam eine Antwort nur zu spät und der Strom lebt, zählt sie wie „dauert
   * noch“, und wer liest, fragt weiter. Bei einem Auftrag bleibt offen, ob er ankam.
   */
  function slowly(answer: Answer, order: boolean): Answer {
    const isLate = 'reason' in answer && answer.late && !order && Date.now() - aliveAt < ALIVE_MS
    return isLate ? { status: 202, text: '' } : answer
  }

  async function send(path: string, body?: unknown, left?: AbortSignal): Promise<Answer> {
    const used = token.value
    // Abgemeldet, während ein Auftrag noch nachfragt.
    if (!used) return { reason: 'offline' }
    if (body !== undefined) writes.value++
    const answer = slowly(await request(used, path, body, left), body !== undefined)
    if (body !== undefined) writes.value--
    // Eine abgebrochene Anfrage sagt nichts über die Verbindung.
    if (used !== token.value || left?.aborted) return answer
    heard(answer)
    if (body !== undefined && 'status' in answer) barred.value = answer.status === 404 && answer.text === NOT_SERVED
    // Abgelaufen oder am Rechner entfernt: neu koppeln.
    if ('status' in answer && answer.status === 401) {
      token.value = ''
      storeDevice(scope)
      problem.value = 'denied'
    }
    return answer
  }

  async function followTopic(topic: string, signal: AbortSignal, changed: () => void): Promise<void> {
    let opened = false
    const alive = () => (aliveAt = Date.now())
    const open = (info: typeof device.value): void => {
      opened = true
      streams.value++
      device.value = info
      storeDevice(scope, info)
    }
    await follow(token.value, topic, signal, { open, alive, changed })
    if (opened) streams.value--
  }

  /** Tauscht den Einmalcode gegen einen Zugang. Gilt er nicht mehr, zählt der schon gemerkte Zugang. */
  async function pair(code: string): Promise<void> {
    if (pairing.value) return
    pairing.value = true
    problem.value = undefined
    const answer = await request(code, remotePaths.pair, {})
    pairing.value = false
    heard(answer, true)
    if ('reason' in answer) {
      problem.value = answer.reason
      return
    }
    offered.value = ''
    const paired = answer.status === 200
    if (paired) unsaved.value = !storeToken(scope, answer.text)
    token.value = paired ? answer.text : storedToken(scope)
    if (!token.value) problem.value = 'denied'
  }

  /**
   * Beim Öffnen: mit dem Code aus dem QR-Code koppeln, sonst mit dem gemerkten Zugang weiter. `ask`: Den Code nicht
   * einlösen, sondern anbieten, weil dieser Browser vielleicht nicht der ist, in dem man bleibt.
   */
  function start({ code, ask }: Invitation): Promise<void> | void {
    if (code && !ask) return pair(code)
    offered.value = code
    // Die Rechte von eben, bis der Rechner sie nennt: Sonst kämen halbe Ansichten erst nach und nach dazu.
    device.value = { ...unknown, ...storedDevice(scope) }
    token.value = storedToken(scope)
  }

  /** Vergisst den Zugang in diesem Browser. */
  function leave(): void {
    storeToken(scope, '')
    storeDevice(scope)
    token.value = ''
  }

  return {
    leave,
    paired: computed(() => token.value !== ''),
    live: computed(() => streams.value > 0),
    writing: computed(() => writes.value > 0),
    /** Die Fassung, die der Rechner inzwischen ausliefert; fehlt, solange es die dieser Seite ist. */
    newer: computed(() => {
      const { page } = device.value
      return version && page && page !== version ? page : undefined
    }),
    problem,
    pairing,
    offered,
    unsaved,
    barred,
    online,
    cut,
    seenAt,
    device,
    start,
    pair,
    send,
    /** Ohne Antwort und ohne Folgen für `online`: Darauf wartet niemand. */
    tell(path: string, body: unknown): void {
      if (token.value) tell(token.value, path, body)
    },
    follow: followTopic
  }
}

type Connection = ReturnType<typeof createConnection>
export const connectionKey: InjectionKey<Connection> = Symbol('connection')

export function useConnection(): Connection {
  const connection = inject(connectionKey)
  if (!connection) throw new Error('Keine Verbindung: main.ts stellt sie bereit.')
  return connection
}
