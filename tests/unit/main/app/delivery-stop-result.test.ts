/**
 * Ein Stopp rund um das Ergebnis des Anbieters (AGENT-34, Nacharbeit): Liegt es vor, schließt der Turn gewöhnlich ab, mit
 * genau einer Antwort; sonst endet er abgebrochen. In beiden Fällen ist der Empfänger danach wieder frei. Koordiniert mit
 * echtem Koordinator, echten Ansprüchen und dem echten Adapter jedes Anbieters, dazu der Weg ohne Anspruch.
 */
import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import * as v from 'valibot'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createAppData } from '@src/main/adapters/app-data'
import { issueManagedInboxIdentity } from '@src/main/adapters/app-data/inbox-identity'
import { jsonInbox } from '@src/main/adapters/app-data/inbox-profile'
import { environmentFiles as files } from '@src/main/adapters/node-files/text-files'
import { createInboxAccess, createInboxDelivery, createInboxDispatch, createManagedInbox } from '@src/main/agent-inbox'
import { createInboxScanner } from '@src/main/agent-inbox/scan'
import { defaultDeliverySettings } from '@src/shared/agent-inbox/delivery'
import { inboxSnapshotSchema, type InboxSnapshot } from '@src/shared/agent-inbox/model'
import { absolutePath } from '@src/shared/brands'
import { inboxProviders, type ModelStep, type ProviderBench } from '@tests/fakes/provider-turns'
import { accepted, actor, claimsBench, live, owner, type ClaimsBench } from '../agent-inbox/claims.testutil'
import { deliveryBench, wait } from '../agent-inbox/delivery-bench.testutil'

const reply = { kind: 'reply', body: 'Geprüft' }
const ways = ['emergency', 'stop', 'end'] as const
type Way = (typeof ways)[number]

/** Wo der Stopp trifft, in der Reihenfolge des Ablaufs. */
const moments = ['launch', 'model', 'released', 'source', 'publish', 'published', 'receipt', 'receipted'] as const
type Moment = (typeof moments)[number]
/** Ab hier liegt das Ergebnis vor. */
const answered: readonly Moment[] = moments.slice(moments.indexOf('released'))

describe.each(inboxProviders)('Stopp eines koordinierten Turns mit $provider', ({ provider, bench: cliOf }) => {
  let bench: ClaimsBench
  let cli: ProviderBench
  let step: ModelStep
  let app: Awaited<ReturnType<typeof start>>
  /** Läuft an jeder Stelle; der Test entscheidet, ob er dort stoppt oder wartet. */
  let reached: (moment: Moment) => unknown
  let refuseReceipts = false
  let refuseLaunch = false

  beforeEach(async () => {
    bench = await claimsBench()
    step = reply
    reached = () => undefined
    refuseReceipts = false
    refuseLaunch = false
    cli = cliOf(() => {
      void reached('model')
      return step
    })
    const agents = join(bench.context, '.minimap', 'agents')
    await mkdir(agents, { recursive: true })
    const head = 'schema_version: 2\nid: reviewer\nname: Prüfung\nactivation: addressed\ncapability_profile: read-only'
    const profile = `---\n${head}\nprovider: ${provider}\nallowed_targets: [human:owner]\n---\nPrüfe.\n`
    await writeFile(join(agents, 'reviewer.md'), profile)
    app = await start()
  })
  afterEach(async () => {
    await app.delivery.shutdown()
    await bench.dispose()
  })

  async function start() {
    const { context, inboxId } = bench
    const claims = bench.claims()
    const coordinator: typeof bench.coordinator = {
      ...bench.coordinator,
      async publish(...request) {
        await reached('publish')
        const published = await bench.coordinator.publish(...request)
        await reached('published')
        return published
      }
    }
    const receipts: typeof claims = {
      ...claims,
      async acknowledge(folder, request, allowed) {
        if (request.phase === 'started') return claims.acknowledge(folder, request, allowed)
        await reached('receipt')
        if (refuseReceipts) return { reason: 'unavailable' }
        const receipt = await claims.acknowledge(folder, request, allowed)
        await reached('receipted')
        return receipt
      }
    }
    const file = (...names: string[]) => absolutePath(join(context, 'data', ...names))
    const data = jsonInbox(createAppData(file))
    const access = createInboxAccess(data, bench.coordinator)
    const roles = (choice?: { id: string; token: string; includeOpen: true }) =>
      access.roles.review(files, context, inboxId, () => true, choice)
    for (const { after, token } of accepted(await roles()))
      accepted(await roles({ id: after.profile.id, token, includeOpen: true }))
    const managed = createManagedInbox({
      ...{ coordinator, claims, access, files, data },
      async issue(id, until) {
        await reached('launch')
        if (refuseLaunch) return { reason: 'unavailable' }
        const identity = accepted(await issueManagedInboxIdentity(file, id, until))
        const revoke = async () => {
          await reached('released')
          await identity.revoke()
        }
        return { value: { ...identity, revoke, command: absolutePath(join(context, 'minimap-inbox')) } }
      },
      lease: async (_, work) => work()
    })
    const policy = {
      roles: access.roles,
      classifyFile: () => ({ value: 'verified' as const }),
      review: async () => ({ value: { trust: 'verified' as const, grants: [] } })
    }
    let shown: InboxSnapshot | undefined
    let notify: (next: InboxSnapshot) => void = () => undefined
    let revision = 1
    async function look() {
      const scan = await createInboxScanner(files, context)()
      const threads = scan.threads.map((thread) => ({
        ...thread,
        messages: thread.messages.map((message) => ({ ...message, isNew: true }))
      }))
      shown = v.parse(inboxSnapshotSchema, { ...scan, revision: ++revision, baseline: 1, threads, checkout: null })
      notify(shown)
      return shown
    }
    let finishing = false
    const delivery = createInboxDelivery({
      openJournal: bench.coordinator.openDelivery,
      watchInbox(_root, listener) {
        notify = listener
        return { read: async () => shown ?? look(), dispose: () => undefined }
      },
      provider: { turns: cli.turns, authStatus: async () => 'signed-in' },
      managed,
      dispatch: createInboxDispatch(coordinator, receipts, policy, files),
      async sourceMatches() {
        // Die erste Prüfung gilt dem Start, jede weitere dem Abschluss.
        if (finishing) await reached('source')
        finishing = true
        return true
      },
      now: Date.now,
      uuid: () => randomUUID(),
      log: { error: vi.fn() }
    })
    delivery.subscribe(context, () => undefined)
    return { delivery, look }
  }

  async function post() {
    const { coordinator, context, inboxId } = bench
    const order = { inboxId, actor: owner, to: [actor], body: 'Prüfen', kind: 'assignment' as const }
    const request = { ...order, idempotencyKey: randomUUID(), expectsResponse: true, references: [] }
    const posted = await coordinator.publish(context, request, live)
    if ('reason' in posted) throw new Error(posted.reason)
    await app.look()
    return posted
  }
  const rows = async () => (await app.delivery.read(bench.context)).deliveries
  const states = async () => (await rows()).map(({ status, reason }) => (reason ? `${status}:${reason}` : status))
  const claimed = async () => accepted(await bench.claims().list(bench.context)).map(({ state }) => state)
  const reaches = (expected: string[]) => vi.waitFor(async () => expect(await states()).toEqual(expected), wait)
  async function answers() {
    const { threads } = await createInboxScanner(files, bench.context)()
    return threads.flatMap(({ messages }) => messages).filter(({ from }) => from === actor).length
  }
  async function stop(way: Way) {
    const { delivery } = app
    if (way === 'emergency') return delivery.emergency()
    const [row] = await rows()
    if (way === 'stop') return delivery.control(bench.context, { id: row!.id, action: 'stop' })
    return delivery.manage(bench.context, { action: 'end', correlationId: row!.correlationId! })
  }
  /** Stoppt einmal an dieser Stelle und lässt den Ablauf danach weiter, ohne auf das Ende des Stopps zu warten. */
  function stopAt(moment: Moment, way: Way) {
    const stopped = new Promise<unknown>((resolve) => {
      reached = async (at) => {
        if (at !== moment) return
        reached = () => undefined
        const stopping = stop(way)
        resolve(stopping)
        await new Promise((next) => setTimeout(next, 20))
      }
    })
    return stopped
  }
  /** Nach dem Fortsetzen erreicht eine Nachricht aus einem anderen Chat denselben Agenten, genau einmal. */
  async function reachable(before: string) {
    const [seen, written] = [cli.seen.length, await answers()]
    step = reply
    reached = () => undefined
    expect(await app.delivery.configure(bench.context, defaultDeliverySettings)).toEqual({ ok: true })
    await post()
    await reaches([before, 'completed'])
    expect(cli.seen).toHaveLength(seen + 1)
    expect(await answers()).toBe(written + 1)
  }

  /** Jede Stelle mit dem Notstopp; die beiden anderen Wege vor und nach dem Schreiben der Antwort. */
  const stops = ways.flatMap((way) =>
    (way === 'emergency' ? answered : (['publish', 'receipt'] as const)).map((moment) => ({ way, moment }))
  )
  it.each(stops)(
    'schließt gewöhnlich ab, wenn das Ergebnis schon vorliegt ($way, $moment)',
    async ({ way, moment }) => {
      const stopped = stopAt(moment, way)
      await post()
      expect(await stopped).toEqual({ ok: true })
      await reaches(['completed'])
      expect(await claimed()).toEqual(['completed'])
      expect(await answers()).toBe(1)
      expect((await app.delivery.read(bench.context)).settings.paused).toBe(way === 'emergency')
      await reachable('completed')
    },
    60_000
  )

  it.each(ways)(
    'gibt den Empfänger frei, wenn der Anbieter noch nicht begonnen hat (%s)',
    async (way) => {
      const stopped = stopAt('launch', way)
      await post()
      expect(await stopped).toEqual({ ok: true })
      await reaches(['canceled:canceled'])
      expect(await claimed()).toEqual(['failed'])
      expect([cli.seen.length, await answers()]).toEqual([0, 0])
      await reachable('canceled:canceled')
    },
    60_000
  )

  it.each(ways)(
    'bricht ohne Ergebnis ab, behält den Stand und gibt den Empfänger frei (%s)',
    async (way) => {
      step = 'hang'
      await post()
      await vi.waitFor(() => expect(cli.seen).toHaveLength(1), wait)
      expect(await stop(way)).toEqual({ ok: true })
      await reaches(['canceled:canceled'])
      expect(await claimed()).toEqual(['failed'])
      expect([cli.alive(), await answers()]).toEqual([0, 0])
      await reachable('canceled:canceled')
    },
    60_000
  )

  it('gibt den Empfänger frei, wenn der Turn schon vor dem Anbieter scheiterte und der Notstopp danach kommt', async () => {
    refuseLaunch = true
    const stopped = stopAt('source', 'emergency')
    await post()
    expect(await stopped).toEqual({ ok: true })
    await vi.waitFor(async () => expect(await claimed()).toEqual(['failed']), wait)
    expect(cli.seen).toHaveLength(0)
    refuseLaunch = false
    await app.look()
    await reachable('failed')
  }, 60_000)

  it('holt eine Quittung nach, die beim Abbruch nicht ging, auch nach einem Neustart', async () => {
    step = 'hang'
    await post()
    await vi.waitFor(() => expect(cli.seen).toHaveLength(1), wait)
    refuseReceipts = true
    expect(await stop('emergency')).toEqual({ ok: true })
    await reaches(['canceled:canceled'])
    await app.look()
    expect(await claimed()).toEqual(['running'])
    expect(await states()).toEqual(['canceled:canceled'])
    await app.delivery.shutdown()
    refuseReceipts = false
    app = await start()
    await reachable('canceled:canceled')
    expect(await claimed()).toEqual(['failed', 'completed'])
  }, 60_000)

  /** Mit Antwort erledigt oder ohne sie abgebrochen, nie dazwischen. */
  async function endsCleanly() {
    await vi.waitFor(async () => expect(['completed', 'canceled:canceled']).toContain((await states())[0]), wait)
    const [end] = await states()
    expect(await claimed()).toEqual([end === 'completed' ? 'completed' : 'failed'])
    expect(await answers()).toBe(end === 'completed' ? 1 : 0)
    await reachable(end!)
  }

  it('endet eindeutig, wenn der Notstopp trifft, während das Modell antwortet', async () => {
    const stopped = stopAt('model', 'emergency')
    await post()
    expect(await stopped).toEqual({ ok: true })
    await endsCleanly()
  }, 60_000)

  it.each([1, 2, 3])(
    'hält das bei einem Stopp zu beliebiger Zeit (Startwert %i)',
    async (seed) => {
      let state = seed * 7919 + provider.length
      const random = (below: number) => (state = (state * 48271) % 2147483647) % below
      reached = () => new Promise((resolve) => setTimeout(resolve, random(15)))
      const order = post()
      await vi.waitFor(async () => expect(await states()).toEqual(['running']), { ...wait, interval: 1 }).catch(() => 0)
      await new Promise((resolve) => setTimeout(resolve, random(160)))
      expect(await stop(ways[random(3)]!)).toEqual({ ok: true })
      await order
      await endsCleanly()
    },
    60_000
  )

  // Die Wartezeit von fünf Sekunden läuft echt ab; der Weg danach hängt nicht am Anbieter.
  it.runIf(provider === 'claude-code')(
    'gibt den Empfänger auch frei, wenn der Anbieter den Abbruch erst nach der Wartezeit bestätigt',
    async () => {
      step = 'hang'
      let confirm = (): void => undefined
      const late = new Promise<void>((resolve) => (confirm = resolve))
      reached = (at) => (at === 'released' ? late : undefined)
      await post()
      await vi.waitFor(() => expect(cli.seen).toHaveLength(1), wait)
      expect(await stop('emergency')).toEqual({ ok: true })
      await reaches(['uncertain:interrupted'])
      expect(await claimed()).toEqual(['running'])
      confirm()
      await reaches(['canceled:canceled'])
      expect(await claimed()).toEqual(['failed'])
      await reachable('canceled:canceled')
    },
    60_000
  )
})

describe.each(inboxProviders)('Stopp eines Turns ohne Anspruch mit $provider', (provider) => {
  const build = deliveryBench(provider)

  it.each(['emergency', 'stop'] as const)(
    'schreibt eine vorliegende Antwort genau einmal und bleibt danach erreichbar (%s)',
    async (way) => {
      let stopped: Promise<unknown> | undefined
      const answers: string[] = []
      const { cli, engine, observe, reaches } = await build([reply, reply], {
        async writeAnswer(_root, answer, allowed) {
          const { id } = engine.snapshot().deliveries[0]!
          stopped ??= way === 'emergency' ? engine.manage({ action: way }) : engine.control({ id, action: way })
          if (!(await allowed())) return { reason: 'failed' }
          answers.push(answer.id)
          return { ok: true }
        }
      })
      await observe([1])
      await reaches({ status: 'completed' })
      expect(await stopped).toEqual({ ok: true })
      await engine.configure(defaultDeliverySettings)
      await observe([1, 2])
      await reaches({ status: 'completed' }, 1)
      expect(cli.seen).toHaveLength(2)
      expect(new Set(answers).size).toBe(2)
    }
  )
})
