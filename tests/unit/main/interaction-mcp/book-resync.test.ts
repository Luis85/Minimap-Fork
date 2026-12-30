// Buch und Speicher finden wieder zusammen (agent-driven-interactions/06): Meldet der Speicher eine
// veraltete Basis (`conflict`), liest der Controller die Umgebung neu und versucht den Aufruf einmal am
// frischen Stand. Fehlt eine Interaktion danach in der Datei, ist sie unbekannt. Ein unlesbarer Speicher
// beim ersten Laden ist `unavailable`, nicht `unauthorized`.
import * as v from 'valibot'
import { describe, expect, it } from 'vitest'
import { createStoredController } from '@src/main/interaction-mcp'
import { RETENTION_MS, type InteractionStore } from '@src/main/ports/interaction-store'
import { eventIdFrom, interactionIdFrom } from '@src/shared/interactions/ids'
import { interactionRequestSchema } from '@src/shared/interactions/mcp'
import { memoryInteractionStore } from '../../../fakes/interaction-store'
import { sessionA } from './harness'

const T0 = Date.parse('2026-12-17T10:00:00Z')
const ENV = '/projekt'
const I1 = interactionIdFrom('i1')!
const caller = { environmentId: ENV, principal: 'claude', sessionId: sessionA, runId: 'run-1' }
const content = {
  type: 'custom',
  package: 'fragen',
  question: {
    id: 'layout',
    options: [
      { id: 'side', label: 'Seitenleiste' },
      { id: 'top', label: 'Kopfleiste' }
    ]
  }
}

function controllerOver(store: InteractionStore, ids: string[] = ['i1', 'i2']) {
  let events = 0
  const queue = [...ids]
  const controller = createStoredController(
    { now: () => T0, newId: () => interactionIdFrom(queue.shift()!)!, newEventId: () => eventIdFrom(`e${++events}`)! },
    store
  )
  const tool = (raw: unknown) =>
    controller.call(caller, v.parse(interactionRequestSchema, raw), new AbortController().signal)
  return { controller, tool }
}

/** Ein Speicher, dessen Daten sich austauschen lassen, wie eine gelöschte oder isolierte Datei. */
function swappable(first: InteractionStore) {
  let current = first
  const store: InteractionStore = {
    load: (environment) => current.load(environment),
    latest: (environment, id) => current.latest(environment, id),
    answeredAt: (environment, id, eventId) => current.answeredAt(environment, id, eventId),
    versions: (environment, id) => current.versions(environment, id),
    pending: (environment) => current.pending(environment),
    save: (environment, write) => current.save(environment, write),
    commit: (environment, write) => current.commit(environment, write),
    markAttempt: (environment, id, eventId) => current.markAttempt(environment, id, eventId),
    acknowledge: (environment, id, through) => current.acknowledge(environment, id, through),
    tidy: () => current.tidy(),
    countOutlived: (retention) => current.countOutlived(retention)
  }
  return { store, swap: (next: InteractionStore) => void (current = next) }
}

const answer = { eventId: 'klick-1', version: 1, kind: 'answer', payload: { layout: 'top' } }

describe('Buch und Speicher nach einem Konflikt', () => {
  it('liest nach einer veralteten Basis neu und arbeitet am frischen Stand weiter', async () => {
    const memory = memoryInteractionStore(() => T0)
    const first = controllerOver(memory.store)
    await first.tool({ tool: 'create_interaction', input: { requestKey: 'k1', content } })
    // Ein zweiter Controller über derselben Datei beantwortet die Frage; der erste kennt nur den alten Stand.
    const second = controllerOver(memory.store)
    second.controller.interactionsOf(ENV)
    expect(second.controller.submit(I1, answer)).toHaveProperty('value')

    const close = { requestKey: 'c1', interactionId: 'i1', revision: 1, reason: 'cancelled' }
    expect(await first.tool({ tool: 'close_interaction', input: close })).toMatchObject({ reason: 'conflict' })
    expect(await first.tool({ tool: 'get_state', input: { interactionId: 'i1' } })).toMatchObject({
      value: { state: 'answered', revision: 2 }
    })
    expect(
      await first.tool({ tool: 'close_interaction', input: { ...close, requestKey: 'c2', revision: 2 } })
    ).toMatchObject({ value: { state: 'closed' } })
  })

  it('eine Interaktion, die die Datei nicht mehr hat, ist danach unbekannt; ihr Schlüssel legt neu an', async () => {
    const { store, swap } = swappable(memoryInteractionStore(() => T0).store)
    const { tool } = controllerOver(store)
    await tool({ tool: 'create_interaction', input: { requestKey: 'k1', content } })
    swap(memoryInteractionStore(() => T0).store)
    const close = { requestKey: 'c1', interactionId: 'i1', revision: 1, reason: 'cancelled' }
    expect(await tool({ tool: 'close_interaction', input: close })).toEqual({
      reason: 'unauthorized',
      path: '/interactionId'
    })
    expect(await tool({ tool: 'create_interaction', input: { requestKey: 'k1', content } })).toMatchObject({
      value: { interactionId: 'i2' }
    })
    expect(store.load(ENV)).toMatchObject({ interactions: [{ interaction: { id: 'i2' } }] })
  })
})

describe('Unlesbarer Speicher beim ersten Laden', () => {
  it('ist nicht dasselbe wie eine vergessene Frage: Nur die kennt der Speicher nicht mehr', async () => {
    let now = T0
    const memory = memoryInteractionStore(() => now)
    const before = controllerOver(memory.store)
    await before.tool({ tool: 'create_interaction', input: { requestKey: 'k1', content } })
    before.controller.submit(I1, answer)
    memory.store.acknowledge(ENV, I1, 1)
    // Ein Neustart nach langer Pause: Die beantwortete Frage fällt weg.
    const at = (time: number, store = memory.store) => {
      now = time
      const { controller } = controllerOver(store)
      return { known: controller.interactionsOf(ENV).length, gone: controller.isGone(ENV, 'i1') }
    }
    expect(at(T0 + RETENTION_MS)).toEqual({ known: 1, gone: false })
    expect(at(T0 + RETENTION_MS + 1)).toEqual({ known: 0, gone: true })
    const reason = () => ({ reason: 'unavailable' }) as const
    expect(at(now, { ...memory.store, load: reason, latest: reason })).toEqual({ known: 0, gone: false })
  })

  it('ist unavailable statt unauthorized und legt nichts an', async () => {
    const memory = memoryInteractionStore(() => T0)
    await controllerOver(memory.store).tool({ tool: 'create_interaction', input: { requestKey: 'k1', content } })
    const unreadable: InteractionStore = { ...memory.store, load: () => ({ reason: 'unavailable' }) }
    const { tool } = controllerOver(unreadable)
    expect(await tool({ tool: 'get_state', input: { interactionId: 'i1' } })).toEqual({ reason: 'unavailable' })
    expect(await tool({ tool: 'create_interaction', input: { requestKey: 'k1', content } })).toEqual({
      reason: 'unavailable'
    })
    expect(await tool({ tool: 'list_interactions', input: {} })).toEqual({ reason: 'unavailable' })
  })

  it('eine ganz unlesbare Datei gilt als leer: Das nächste Schreiben sichert sie und nennt den Verlust', async () => {
    const memory = memoryInteractionStore(() => T0)
    const corrupt: InteractionStore = { ...memory.store, load: () => ({ reason: 'corrupt' }) }
    const { tool } = controllerOver(corrupt)
    expect(await tool({ tool: 'create_interaction', input: { requestKey: 'k1', content } })).toMatchObject({
      value: { interactionId: 'i1' }
    })
  })
})

describe('Zeiten der Fassungen für viele Ansichten', () => {
  it('liest sie einmal, bis sich die Frage ändert, und nach einem Fehlschlag wieder', async () => {
    let now = T0
    const memory = memoryInteractionStore(() => now)
    let asked = 0
    let readable = false
    const { controller, tool } = controllerOver({
      ...memory.store,
      versions(environment, id) {
        asked++
        return readable ? memory.store.versions(environment, id) : { reason: 'unavailable' }
      }
    })
    const shown = () => controller.versionTimes(controller.interactionsOf(ENV)[0]!)
    await tool({ tool: 'create_interaction', input: { requestKey: 'k1', content } })
    expect(shown()).toEqual([])
    readable = true
    const first = { savedAt: T0 }
    expect([shown(), shown(), shown()]).toEqual([[first], [first], [first]])
    expect(asked).toBe(2)

    now = T0 + 5
    const update = { requestKey: 'k2', interactionId: 'i1', baseVersion: 1, content }
    expect(await tool({ tool: 'update_interaction', input: update })).toMatchObject({ value: { version: 2 } })
    const both = [first, { savedAt: T0 + 5 }]
    expect([shown(), shown()]).toEqual([both, both])
    expect(asked).toBe(3)

    // Das Neulesen bringt die Zeiten aller Interaktionen gleich mit.
    now = T0 + 9
    controller.reload()
    expect(shown()).toEqual(both)
    expect(asked).toBe(3)
  })

  it('kennt nach dem Neulesen die Zeiten aller Projekte, nicht nur des letzten', async () => {
    const memory = memoryInteractionStore(() => T0)
    let asked = 0
    const { controller, tool } = controllerOver({
      ...memory.store,
      versions: (environment, id) => (asked++, memory.store.versions(environment, id))
    })
    const other = '/anderes'
    await tool({ tool: 'create_interaction', input: { requestKey: 'k1', content } })
    const there = v.parse(interactionRequestSchema, {
      tool: 'create_interaction',
      input: { requestKey: 'k1', content }
    })
    await controller.call({ ...caller, environmentId: other }, there, new AbortController().signal)
    controller.reload()
    const times = [ENV, other].map((root) => controller.versionTimes(controller.interactionsOf(root)[0]!))
    expect(times).toEqual([[{ savedAt: T0 }], [{ savedAt: T0 }]])
    expect(asked).toBe(0)
  })

  it('nimmt nach dem Neulesen den Stand der Datei, nicht den gemerkten', async () => {
    let now = T0
    const memory = memoryInteractionStore(() => now)
    const { controller, tool } = controllerOver(memory.store)
    await tool({ tool: 'create_interaction', input: { requestKey: 'k1', content } })
    const times = () => controller.versionTimes(controller.interactionsOf(ENV)[0]!)
    expect(times()).toEqual([{ savedAt: T0 }])
    // Ein anderer Controller schreibt eine neue Fassung in dieselbe Datei.
    now = T0 + 5
    const other = controllerOver(memory.store)
    const update = { requestKey: 'k2', interactionId: 'i1', baseVersion: 1, content }
    expect(await other.tool({ tool: 'update_interaction', input: update })).toHaveProperty('value')
    controller.reload()
    expect(times()).toEqual([{ savedAt: T0 }, { savedAt: T0 + 5 }])
  })

  it('zeigt eine Seite nicht mehr, deren Frist beim Schreiben einer anderen ablief', async () => {
    let now = T0
    const memory = memoryInteractionStore(() => now)
    const { controller, tool } = controllerOver(memory.store)
    await tool({ tool: 'create_interaction', input: { requestKey: 'k1', content } })
    expect(controller.submit(I1, answer)).toHaveProperty('value')
    memory.store.acknowledge(ENV, I1, 1)
    const [old] = controller.interactionsOf(ENV)
    expect(controller.versionTimes(old!)).toEqual([{ savedAt: T0 }])

    now = T0 + RETENTION_MS + 1
    await tool({ tool: 'create_interaction', input: { requestKey: 'k2', content } })
    // Das meldet der Speicher über `onRemoved` (`retention.ts`).
    controller.reload()
    expect(controller.interactionsOf(ENV).map(({ id }) => id)).toEqual(['i2'])
    expect(controller.versionTimes(old!)).toEqual([])
  })
})
