/**
 * Der Vertrag der Zustellung gegen beide Anbieter (agent-inbox/17): derselbe Ablauf mit dem echten Adapter von Claude
 * Code und von Codex. Was hier steht, gilt für jeden Anbieter; was nur eine CLI kann, prüft ihr Adaptertest.
 */
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { inboxJournal } from '@src/main/adapters/app-data/inbox-journal'
import { DeliveryEngine } from '@src/main/agent-inbox/delivery-engine'
import { loadDeliveryJournal } from '@src/main/agent-inbox/delivery-journal'
import type { DeliveryRuntime, InboxAnswer } from '@src/main/agent-inbox/delivery-turn'
import type { AccountHold } from '@src/main/ports/unattended-account'
import type { DeliveryReason } from '@src/shared/agent-inbox/delivery'
import { absolutePath } from '@src/shared/brands'
import { inboxProviders, type ModelStep } from '@tests/fakes/provider-turns'
import { deliveryProgress, message, names, snapshot, uid } from './delivery-fixture'

const reply = (body: string) => ({ kind: 'reply', body })
const wait = { timeout: 10_000, interval: 20 }

describe.each(inboxProviders)('Zustellung über $provider', ({ provider, bench }) => {
  let dir = ''
  const engines: DeliveryEngine[] = []
  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'minimap-vertrag-'))
  })
  afterEach(async () => {
    await Promise.all(engines.splice(0).map((engine) => engine.close()))
    await rm(dir, { recursive: true, force: true })
  })

  /** `steps`: was das Modell je Turn tut; danach antwortet es nicht mehr mit Text, sondern mit `no_reply`. */
  async function build(steps: ModelStep[], patch: Partial<DeliveryRuntime> = {}) {
    const cli = bench(() => steps.shift() ?? { kind: 'no_reply' })
    const answers: InboxAnswer[] = []
    async function start() {
      const root = absolutePath(join(dir, 'projekt'))
      const journal = await loadDeliveryJournal(
        inboxJournal((...parts) => absolutePath(join(dir, ...parts))),
        root
      )
      if ('reason' in journal) throw new Error(journal.reason)
      let next = 1_000 + journal.deliveries.size * 1_000
      const agent = { authStatus: async () => 'signed-in' as const, turns: cli.turns }
      const runtime: DeliveryRuntime = {
        now: Date.now,
        uuid: () => uid(next++),
        provider: agent,
        providerFor: (kind) => (kind === provider ? agent : undefined),
        writeAnswer: async (_root, answer) => {
          answers.push(answer)
          return { ok: true }
        },
        ...patch
      }
      const engine = new DeliveryEngine(root, journal, runtime, deliveryProgress().publish)
      engines.push(engine)
      await engine.initialize()
      engine.resume()
      return engine
    }
    const engine = await start()
    const observe = (numbers: number[], live = engine) => {
      const base = snapshot(numbers.map((number) => message(number)))
      return live.observe({ ...base, profiles: base.profiles.map((profile) => ({ ...profile, provider })) })
    }
    const reaches = (expected: object, index = 0, live = engine) =>
      vi.waitFor(() => expect(live.snapshot().deliveries[index]).toMatchObject(expected), wait)
    return { cli, engine, answers, observe, reaches, start }
  }

  it('schreibt die Antwort und setzt die Session mit der nächsten Nachricht fort', async () => {
    const { cli, answers, observe, reaches } = await build([reply('Erstens'), reply('Zweitens')])
    await observe([1])
    await reaches({ status: 'completed' })
    await observe([1, 2])
    await reaches({ status: 'completed' }, 1)
    expect(answers.map(({ decision }) => decision)).toEqual([reply('Erstens'), reply('Zweitens')])
    expect(cli.seen.map(({ resumed }) => resumed)).toEqual([false, true])
    expect(cli.seen[1]!.sessionId).toBe(cli.seen[0]!.sessionId)
    expect(cli.alive()).toBe(0)
  })

  it('baut eine verlorene Session einmal neu auf', async () => {
    const { cli, observe, reaches } = await build([])
    await observe([1])
    await reaches({ status: 'completed' })
    cli.forget()
    await observe([1, 2])
    await reaches({ status: 'completed' }, 1)
    expect(cli.seen).toHaveLength(2)
    expect(cli.seen[1]!.sessionId).not.toBe(cli.seen[0]!.sessionId)
  })

  it('bündelt wartende Nachrichten in einen Turn', async () => {
    const bundling = { quietMs: 0, longestMs: 0, count: 2, bytes: 20_000 }
    const { cli, answers, observe, reaches } = await build([reply('Beides')], { bundling })
    await observe([1, 2])
    await reaches({ status: 'completed' })
    await reaches({ status: 'completed' }, 1)
    expect(cli.seen).toHaveLength(1)
    expect(cli.seen[0]!.text).toContain('2/2')
    expect(answers).toHaveLength(1)
  })

  it('lässt eine Nachricht an einen beschäftigten Empfänger warten und bricht nur auf Wunsch ab', async () => {
    const { cli, engine, observe, reaches } = await build(['hang'])
    await observe([1])
    await vi.waitFor(() => expect(cli.seen).toHaveLength(1), wait)
    await observe([1, 2])
    expect(engine.snapshot().deliveries.map(({ status }) => status)).toEqual(['running', 'queued'])
    expect(cli.alive()).toBe(1)
    await engine.control({ id: engine.snapshot().deliveries[0]!.id, action: 'stop' })
    await reaches({ status: 'canceled' })
    await reaches({ status: 'completed' }, 1)
    expect(cli.alive()).toBe(0)
  })

  it('trägt eine Frage an den Menschen und eine Weitergabe unverändert weiter', async () => {
    const question = { kind: 'request_human', body: 'Darf ich?' }
    const handover = { kind: 'delegate', target: 'agent:' + names[1], body: 'Bitte prüfen' }
    const { answers, observe, reaches } = await build([question, handover])
    await observe([1])
    await reaches({ status: 'completed' })
    await observe([1, 2])
    await reaches({ status: 'completed' }, 1)
    expect(answers.map(({ decision }) => decision)).toEqual([question, handover])
  })

  it('fragt nach einer abgelehnten Berechtigung den Menschen und wiederholt nichts von selbst', async () => {
    const { cli, answers, observe, reaches } = await build(['permission'])
    await observe([1])
    await reaches({ status: 'awaiting_approval', reason: 'permission-required' })
    expect(answers.map(({ decision }) => decision.kind)).toEqual(['request_human'])
    expect(cli.seen).toHaveLength(1)
  })

  it.each<[ModelStep, string, DeliveryReason]>([
    ['rate-limited', 'failed', 'rate-limited'],
    ['signed-out', 'failed', 'signed-out'],
    ['crash', 'uncertain', 'unclear'],
    [{ kind: 'reply' }, 'failed', 'invalid-result']
  ])('%o endet als %s mit dem Grund %s', async (step, status, reason) => {
    const { cli, answers, observe, reaches } = await build([step])
    await observe([1])
    await reaches({ status, reason })
    expect(answers).toEqual([])
    expect(cli.seen).toHaveLength(1)
    expect(cli.alive()).toBe(0)
  })

  it('hält eine Sperre des Kontos ein und startet, wenn sie endet', async () => {
    let hold: AccountHold | undefined = { reason: 'rate-limited', open: false }
    const accounts = { of: () => undefined, stopIn: () => undefined, hold: async () => hold }
    const { cli, engine, observe, reaches } = await build([], { accounts })
    await observe([1])
    await reaches({ status: 'blocked', reason: 'rate-limited' })
    expect(cli.seen).toEqual([])
    hold = undefined
    await engine.refresh()
    await observe([1])
    await reaches({ status: 'completed' })
  })

  it('startet nach einem Neustart keinen laufenden Auftrag noch einmal', async () => {
    const { cli, engine, observe, reaches, start } = await build(['hang'])
    await observe([1])
    await vi.waitFor(() => expect(cli.seen).toHaveLength(1), wait)
    await engine.close()
    expect(cli.alive()).toBe(0)
    const again = await start()
    await observe([1], again)
    // Die Session steht schon im Journal, auch wenn der Anbieter ihre ID erst beim Start vergibt.
    const { sessionId } = cli.seen[0]!
    await reaches({ status: 'uncertain', reason: 'interrupted', sessionId }, 0, again)
    expect(cli.seen).toHaveLength(1)
  })
})
