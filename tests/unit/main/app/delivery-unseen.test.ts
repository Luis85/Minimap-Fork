/**
 * Die Zustellung in einem Ordner, der offen ist und den kein Fenster zeigt (E312, remote-control/504), wie unter
 * `minimap serve`: Es beginnt nur, was der Nutzer gerade selbst auslöste. Mit dem echten Journal auf der Platte, damit
 * Neustart und Wechsel zwischen App und Server dieselben Zeilen lesen.
 */
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { inboxJournal } from '@src/main/adapters/app-data/inbox-journal'
import { createInboxDelivery } from '@src/main/agent-inbox'
import { defaultDeliverySettings } from '@src/shared/agent-inbox/delivery'
import type { InboxMessage, InboxSnapshot } from '@src/shared/agent-inbox/model'
import type { ProviderAuthStatus, TurnInput } from '@src/shared/agent-provider'
import { absolutePath, type AbsolutePath } from '@src/shared/brands'
import { message, snapshot, uid } from '@tests/fakes/inbox-snapshot'

const root = absolutePath(join(tmpdir(), 'ohne-fenster'))
const patience = { timeout: 10_000, interval: 20 }
const held = { status: 'awaiting_approval', reason: 'manual', attempt: 0 }
/** Trägt den Nutzer als Absender wie jede Nachricht, die ein Workflow in seinem Namen schreibt. */
const other = (number: number) => message(number, { threadId: uid(901), to: ['agent:tester'] })

describe('Zustellung ohne Fenster', { timeout: 30_000 }, () => {
  let dir: string
  const running: { end(): Promise<void> }[] = []

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'ohne-fenster-'))
  })
  afterEach(async () => {
    await Promise.all(running.splice(0).map((app) => app.end()))
    await rm(dir, { recursive: true, force: true })
  })

  /** Eine App oder ein Server über demselben Journal. `messages`: was beim Öffnen schon in der Inbox liegt. */
  function start(messages: InboxMessage[] = []) {
    const turns: { input: TurnInput; signal: AbortSignal; finish(): void }[] = []
    const auth: { status: ProviderAuthStatus } = { status: 'signed-in' }
    let shown: InboxSnapshot = snapshot(messages)
    let notify = (_: InboxSnapshot): void => undefined
    const delivery = createInboxDelivery({
      openJournal: inboxJournal((...parts) => absolutePath(join(dir, ...parts))),
      watchInbox(_root: AbsolutePath, listener) {
        notify = listener
        return { read: async () => shown, dispose: () => undefined }
      },
      provider: {
        authStatus: async () => auth.status,
        turns: {
          async *startTurn(input, signal) {
            const finished = await new Promise<boolean>((resolve) => {
              turns.push({ input, signal, finish: () => resolve(true) })
              signal.addEventListener('abort', () => resolve(false))
            })
            yield finished
              ? { kind: 'result', decision: { kind: 'no_reply' } }
              : { kind: 'failure', reason: 'canceled' }
          }
        }
      },
      sourceMatches: async () => true,
      now: Date.now,
      uuid: () => crypto.randomUUID(),
      log: { error: vi.fn() }
    })
    const rows = async () => (await delivery.read(root)).deliveries
    const app = {
      auth,
      turns,
      delivery,
      rows,
      open: () => delivery.subscribe(root, () => undefined, { unseen: true }),
      window: () => delivery.subscribe(root, () => undefined),
      post(...next: InboxMessage[]) {
        const messages = [...shown.threads.flatMap((thread) => thread.messages), ...next]
        shown = { ...snapshot(messages), revision: shown.revision + 1 }
        notify(shown)
      },
      /** Der Nutzer schreibt vom Handy: veröffentlicht, dann gemeldet. */
      send(next: InboxMessage) {
        app.post(next)
        delivery.send(root, next.id, root)
      },
      reaches: (...expected: object[]) =>
        vi.waitFor(async () => expect(await rows()).toMatchObject(expected), patience),
      tap: async (at = 0, action: 'run' | 'retry' = 'run') =>
        delivery.control(root, { id: (await rows())[at]!.id, action }),
      end: async () => delivery.shutdown()
    }
    running.push(app)
    return app
  }
  /** Lange genug, dass ein Turn begonnen hätte, wenn er dürfte. */
  const quiet = () => new Promise((resolve) => setTimeout(resolve, 150))

  it('eine eben geschickte Nachricht startet genau einen Lauf', async () => {
    const server = start()
    server.open()
    server.send(message(1))
    await server.reaches({ status: 'running', attempt: 1 })
    server.turns[0]!.finish()
    await server.reaches({ status: 'completed', attempt: 1 })
    server.delivery.send(root, uid(1), root)
    await quiet()
    expect(server.turns).toHaveLength(1)
  })

  it('der Absender allein genügt nicht: Was niemand hier schickte, wartet auf den Nutzer', async () => {
    const server = start()
    server.open()
    server.post(message(1), other(2))
    await server.reaches(held, held)
    await quiet()
    expect(server.turns).toEqual([])
  })

  it('ein Tipp startet genau einen Lauf, ein zweiter keinen weiteren', async () => {
    const server = start()
    server.open()
    server.post(other(1))
    await server.reaches(held)
    const taps = await Promise.all([server.tap(), server.tap()])
    expect(taps).toEqual([{ ok: true }, { reason: 'invalid-transition' }])
    await server.reaches({ status: 'running', attempt: 1 })
    server.turns[0]!.finish()
    await server.reaches({ status: 'completed', attempt: 1 })
    expect(await server.tap()).toEqual({ reason: 'invalid-transition' })
    expect(server.turns).toHaveLength(1)
  })

  it('nach einem Neustart wartet Liegendes weiter, auch was vorher geschickt oder angetippt war', async () => {
    const before = start()
    before.open()
    await before.delivery.configure(root, { ...defaultDeliverySettings, paused: true })
    before.send(message(1))
    before.post(other(2))
    await before.reaches({ status: 'queued' }, held)
    expect(await before.tap(1)).toEqual({ ok: true })
    await before.delivery.configure(root, { ...defaultDeliverySettings, paused: true })
    await before.end()

    const server = start([message(1), other(2)])
    server.open()
    await server.reaches(held, held)
    await server.delivery.configure(root, defaultDeliverySettings)
    await quiet()
    expect(server.turns).toEqual([])
    expect(await server.tap(0)).toEqual({ ok: true })
    await server.reaches({ status: 'running' }, held)
    expect(server.turns).toHaveLength(1)
  })

  it('Wechsel zur App: Dort beginnt es wie immer, und zurück am Server nicht noch einmal', async () => {
    const server = start([other(1)])
    server.open()
    await server.reaches(held)
    await server.end()
    const app = start([other(1)])
    app.window()
    await app.reaches({ status: 'running', attempt: 1 })
    app.turns[0]!.finish()
    await app.reaches({ status: 'completed' })
    await app.end()
    const again = start([other(1)])
    again.open()
    await again.reaches({ status: 'completed', attempt: 1 })
    await quiet()
    expect(again.turns).toEqual([])
  })

  it('ein Fenster lässt Wartendes beginnen; schließt es, läuft Begonnenes weiter und Neues wartet', async () => {
    const server = start([message(1)])
    server.open()
    await server.reaches(held)
    const window = server.window()
    await server.reaches({ status: 'running' })
    window.dispose()
    server.post(other(2))
    await server.reaches({ status: 'running' }, held)
    expect(server.turns[0]!.signal.aborted).toBe(false)
    server.turns[0]!.finish()
    await server.reaches({ status: 'completed' }, held)
    await quiet()
    expect(server.turns).toHaveLength(1)
  })

  it('schließt der Ordner, endet die Arbeit, und danach gilt keine Erlaubnis mehr', async () => {
    const server = start()
    const open = server.open()
    server.send(message(1))
    await server.reaches({ status: 'running' })
    open.dispose()
    await server.reaches({ status: 'uncertain', reason: 'interrupted' })
    expect(server.turns[0]!.signal.aborted).toBe(true)
    server.delivery.send(root, uid(2), root)
    expect(server.delivery.mayBegin(root, uid(2))).toBe(false)
    server.post(message(2))
    server.open()
    await server.reaches({ status: 'uncertain' }, held)
  })

  it('Pause, Grenze gleichzeitiger Läufe und Notstopp gelten wie in der App', async () => {
    const server = start()
    server.open()
    await server.delivery.configure(root, { ...defaultDeliverySettings, concurrent: 1, paused: true })
    server.send(message(1))
    await server.reaches({ status: 'queued' })
    await quiet()
    expect(server.turns).toEqual([])
    await server.delivery.configure(root, { ...defaultDeliverySettings, concurrent: 1 })
    await server.reaches({ status: 'running' })
    server.send(message(2, { threadId: uid(902), to: ['agent:tester'] }))
    await server.reaches({ status: 'running' }, { status: 'queued' })
    await quiet()
    expect(server.turns).toHaveLength(1)
    expect(await server.delivery.emergency()).toEqual({ ok: true })
    expect(server.turns[0]!.signal.aborted).toBe(true)
    await server.reaches({ status: 'canceled' }, { status: 'queued' })
    await quiet()
    expect(server.turns).toHaveLength(1)
    expect((await server.delivery.read(root)).settings.paused).toBe(true)
  })

  it('Gehaltenes belegt keinen Platz der Warteschlange', async () => {
    const server = start([message(1)])
    server.open()
    await server.reaches(held)
    await server.delivery.configure(root, { ...defaultDeliverySettings, queue: 1, concurrent: 1 })
    server.send(message(2, { threadId: uid(902), to: ['agent:tester'] }))
    await server.reaches(held, { status: 'running' })
  })

  it('was der Nutzer schickte und auf das Konto wartet, beginnt von selbst, sobald es bereit ist', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    try {
      const server = start([other(3)])
      server.open()
      await server.reaches(held)
      server.auth.status = 'signed-out'
      server.send(message(1))
      await server.reaches(held, { status: 'blocked', reason: 'signed-out' })
      server.auth.status = 'signed-in'
      await vi.advanceTimersByTimeAsync(31_000)
      await server.reaches(held, { status: 'running' })
      expect(server.turns).toHaveLength(1)
    } finally {
      vi.useRealTimers()
    }
  })

  it('was der Nutzer schickt, während der Ordner noch öffnet, beginnt danach von selbst, anderes nicht', async () => {
    const server = start([other(3), message(1)])
    const locked = { reason: 'unavailable' } as const
    const free = { value: { id: 'inbox', context: root, root, checkout: null } }
    let found: typeof locked | typeof free = locked
    server.delivery.follow({ holding: async () => found }, root, () => server.open())
    await quiet()
    server.delivery.send(root, uid(1), root)
    found = free
    await server.reaches(held, { status: 'running' })
    expect(server.turns).toHaveLength(1)
  })

  it('ein gescheiterter Lauf beginnt nur auf erneuten Tipp wieder', async () => {
    const server = start([message(1)])
    const open = server.open()
    await server.reaches(held)
    await server.tap()
    await server.reaches({ status: 'running' })
    open.dispose()
    await server.reaches({ status: 'uncertain' })
    server.open()
    await quiet()
    expect(server.turns).toHaveLength(1)
    expect(await server.tap(0, 'retry')).toEqual({ ok: true })
    await server.reaches({ status: 'running', attempt: 2 })
    expect(server.turns).toHaveLength(2)
  })
})
