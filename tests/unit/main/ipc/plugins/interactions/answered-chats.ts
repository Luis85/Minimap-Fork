/** Echte Chats, Geräte und Fragen über ihrem Speicher, für die Tests der Zustellung (remote-control/432); nur der Anbieter ist eine Attrappe. */
import * as v from 'valibot'
import { jsonAnswerSenders } from '@src/main/adapters/app-data/answer-senders'
import { answerDelivery } from '@src/main/device-sessions'
import { answersFromComputer, createAnswerHolds, createStoredController } from '@src/main/interaction-mcp'
import { agentQuestionsOf } from '@src/main/ipc/plugins/interactions/agent-questions'
import type { SessionId } from '@src/shared/brands'
import type { CoreEvent } from '@src/shared/contract/events'
import { eventIdFrom, interactionIdFrom } from '@src/shared/interactions/ids'
import { interactionRequestSchema } from '@src/shared/interactions/mcp'
import type { NativeStart } from '@src/shared/sessions/native-provider'
import { memoryAppData } from '@tests/fakes/app-data'
import { memoryInteractionStore } from '@tests/fakes/interaction-store'
import { fakeNativeProvider } from '@tests/fakes/native-agent-provider'
import { nativeAppData } from '@tests/fakes/native-app-data'
import { deviceStock } from '@tests/support/device-stock'
import { root, shareable, startable } from '@tests/unit/main/remote-control/computer'

const content = {
  type: 'choice',
  question: 'Welche Farbe?',
  options: [
    { id: 'rot', label: 'Rot' },
    { id: 'blau', label: 'Blau' }
  ]
}
const NOW = Date.parse('2026-12-29T10:00:00Z')
const stops: (() => void)[] = []
/** Beendet alles, was ein Test begann. */
export const stopAll = (): void => stops.splice(0).forEach((stop) => stop())

/** Was einen Neustart überdauert. */
export const disk = () => ({
  data: nativeAppData(),
  senders: memoryAppData().appData,
  store: memoryInteractionStore(() => NOW).store,
  stock: deviceStock()
})
export type Disk = ReturnType<typeof disk>

/** Minimap läuft, ein Projekt ist offen; `finish` beendet den Lauf, der gerade arbeitet. */
export async function app(place: Disk = disk(), { name = 'fake', isShared = false } = {}) {
  const runs: { input: NativeStart; finish: (text: string) => void }[] = []
  const provider = fakeNativeProvider('wait', name, (input, finish) => void runs.push({ input, finish }))
  provider.capabilities = async () => ({ value: startable })
  const state = { isEnabled: true, open: [root] }
  const heard = new Set<(event: CoreEvent) => void>()
  const publish = (event: string) => heard.forEach((hear) => hear({ name: event } as CoreEvent))
  const changed = () => publish('interactions.changed')
  const holds = createAnswerHolds(changed)
  let made = 0
  const controller = createStoredController(
    {
      now: () => NOW,
      newId: () => interactionIdFrom(`frage-${++made}`)!,
      newEventId: () => eventIdFrom(`e-${++made}`)!
    },
    place.store
  )
  controller.onChange(changed)
  const senders = jsonAnswerSenders(place.senders)
  const questionsOver = (over: typeof controller) =>
    agentQuestionsOf({ controller: over, now: () => NOW, enabled: () => state.isEnabled, holds })
  const questions = questionsOver(controller)
  /** Wie im Fenster: Vor der Antwort steht fest, dass sie vom Rechner kam. */
  const atComputer = questionsOver(answersFromComputer(controller, senders))
  const parts = shareable({
    ...{ provider, data: place.data, stock: place.stock },
    sources: {
      agentQuestions: () => questions,
      answerSenders: senders,
      openEnvironments: () => state.open,
      events: {
        every: (hear) => (heard.add(hear), () => void heard.delete(hear)),
        since: async () => ({ reason: 'expired' }),
        accepts: () => true
      }
    }
  })
  let time = NOW
  const later: { at: number; go: () => void }[] = []
  const clock = {
    now: () => time,
    // Kurzes Sammeln kostet im Test nichts; auf alles Längere wartet er ausdrücklich.
    wait: (ms: number) =>
      ms < 1000 ? Promise.resolve() : new Promise<void>((go) => void later.push({ at: time + ms, go }))
  }
  const pass = (ms: number) => {
    time += ms
    for (const one of later.splice(0)) {
      if (one.at <= time) one.go()
      else later.push(one)
    }
  }
  await place.stock.devices.start()
  if (isShared) await parts.shares.change({ enabled: true })
  const share = { ...parts.answers }
  const delivering = answerDelivery({ ...parts, sources: { ...parts.sources, clock }, gate: undefined, share })
  const stop = () => delivering.dispose()
  stops.push(stop)

  const call = (session: SessionId, tool: string, input: object) =>
    controller.call(
      { environmentId: root, principal: 'claude', sessionId: session, runId: 'lauf' },
      v.parse(interactionRequestSchema, { tool, input }),
      new AbortController().signal
    )
  let keys = 0
  /** Der Agent fragt; die Kennung der Frage. */
  async function ask(session: SessionId) {
    const reply = await call(session, 'create_interaction', { requestKey: `k${++keys}`, content })
    if (!('value' in reply)) throw Error(JSON.stringify(reply))
    return (reply.value as { interactionId: string }).interactionId
  }
  /** Am Rechner beantwortet. */
  const answer = (id: string, eventId = `antwort-${id}`, from = atComputer) =>
    from.answer({
      ...{ root, id },
      answer: { action: 'option', version: 1, eventId: eventIdFrom(eventId)!, optionId: 'blau' }
    })
  /** Der Agent holt die Antwort ab und bestätigt sie. */
  const fetch = (session: SessionId, id: string, isConfirmed = true) =>
    call(session, 'get_response', { interactionId: id, afterSequence: 0, ...(isConfirmed && { ackThrough: 1 }) })
  const settled = async () => {
    for (let i = 0; i < 40; i++) await new Promise((done) => setImmediate(done))
  }
  /** Eine Antwort aus der Zeit, als niemand ihre Herkunft vermerkte. */
  const answerAsBefore = (id: string) => answer(id, `alt-${id}`, questions)
  const own = { ...{ provider, runs, state, controller, holds, senders }, ...{ ask, answer, answerAsBefore, fetch } }
  return { ...parts, ...own, ...{ publish, pass, stop, settled } }
}
export type App = Awaited<ReturnType<typeof app>>

/** Der erste Lauf des Chats fragte und ist zu Ende: Niemand wartet mehr auf die Antwort. */
export async function asked(running: App) {
  const { sessionId, start } = await running.open('Los')
  await start()
  const id = await running.ask(sessionId)
  running.runs[0]!.finish('Ich habe gefragt.')
  await running.settled()
  return { sessionId, id }
}
export const woke = ({ runs }: App) => runs.slice(1)
