/**
 * „Noch einmal freigeben“ (workflow-board/94, E322) von der Route des Fensters bis zum freigegebenen Lauf: echter Haupt-Teil
 * der Interaktionsseiten mit seinem Buch der Fragen, echter Monitor und echtes Laufjournal; nichts beantwortet die Frage an
 * der App vorbei. Zwei Läufe warten auf dieselbe Entscheidung, die der Mensch im Rahmen beantwortet.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Connection, WindowConnection } from '@src/main/ports/connection'
import { interactions } from '@src/shared/contract/interactions'
import type { FrameItem } from '@src/shared/interactions/frame'
import { interactionOperations } from '@src/shared/plugins/interactions/operations'
import type { WorkflowNode } from '@src/shared/workflows/model'
import { fakeConnection, fakePage } from '@tests/fakes/connection'
import { codex, ownAgent } from '@tests/support/agent-api-example'
import { startGranted } from '@tests/support/granted-runs'
import { gateOfBoard } from '@tests/support/window-operations'
import { connectedRun, idOf, setUp } from '../ipc/plugins/interactions/main-part.testutil'
import { ok, root, runsWorld, service, workflow } from '../workflow/runs/runs-harness'
import { servicesOf, statusOf } from './workflow-steering.testutil'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

const TICKS = 20_000
const page = fakePage(1)
const asked = {
  requestKey: 'k1',
  content: {
    type: 'choice',
    question: 'Freigeben?',
    options: [
      { id: 'yes', label: 'Ja' },
      { id: 'no', label: 'Nein' }
    ]
  }
}

/** Zwei Läufe warten auf die Frage einer Session; `yes` am Fenster gab den ersten frei. */
async function answeredOnce(more: { wait?: object; expiresInMs?: number } = {}) {
  const app = setUp()
  const expiresAt = more.expiresInMs && new Date(Date.now() + more.expiresInMs).toISOString()
  const session = connectedRun(app, { ...asked, ...(expiresAt && { expiresAt }) })
  const interactionId = idOf(await session.ask())
  const wait = { kind: 'decision', interactionId: '{{start.id}}', approve: ['yes'], ...more.wait }
  const gate: WorkflowNode = { ...service('gate'), kind: 'human', settings: { completion: 'result', wait } }
  const definition = workflow([gate, service('danach')])
  definition.settings = { startFields: [{ name: 'id', type: 'string' }] }
  const world = await runsWorld(definition, {}, () => ({ contributions: app.contributions }))
  const ran: string[] = []
  world.execute.mockImplementation(async ({ run }) => {
    ran.push(run.runId)
    return { value: { kind: 'complete' } }
  })
  const start = async () => {
    const { plan } = ok(await world.app.ask(root, (runs) => runs.preview(world.version)))
    const input = { plan, keys: plan.permissions.map(({ key }) => key), values: { 'start.id': interactionId } }
    const { runId } = ok(await world.app.ask(root, (runs) => startGranted(runs, input)))
    await vi.waitFor(() => expect(statusOf(world, runId)).toBe('waiting'))
    return runId
  }
  const ticks = () => vi.advanceTimersByTimeAsync(TICKS)
  const item = async (from: WindowConnection = page) =>
    (await app.route.call(interactions.items, undefined, from)).find((one) => one.interactionId === interactionId)!
  const runs = [await start(), await start()]
  const target = { interactionId, version: 1 }
  ok(await app.route.call(interactions.open, { interactionId }, page))
  ok(await app.route.call(interactions.select, { ...target, optionId: 'yes' }, page))
  const answer = { ...target, action: 'send', eventId: 'antwort-1', optionId: 'yes' } as const
  ok(await app.route.call(interactions.send, answer, page))
  await ticks()
  await vi.waitFor(() => expect(ran).toHaveLength(1))
  await ticks()
  const [first, second] = [ran[0]!, runs.find((runId) => runId !== ran[0])!]
  const again = (eventId = 'antwort-2', from: WindowConnection = page) =>
    app.route.call(interactions.releaseAgain, { ...target, eventId, supersedes: 'antwort-1' }, from)
  /** Alles, was die Session zu ihrer Frage lesen kann. */
  const received = async (afterSequence = 0) => {
    const read = await session.call('interactions.responses', { interactionId, afterSequence })
    return ('value' in read ? read.value['events'] : []) as Record<string, unknown>[]
  }
  return { app, world, session, interactionId, ran, first, second, start, ticks, item, again, received }
}

describe('Der Mensch gibt an der beantworteten Frage noch einmal frei', () => {
  it('der zweite Lauf geht weiter, der erste läuft nicht erneut, die Session bekommt eine Korrektur', async () => {
    const { world, ran, first, second, ticks, item, again, received } = await answeredOnce()
    expect(statusOf(world, first)).toBe('completed')
    expect(statusOf(world, second)).toBe('waiting')
    expect(await item()).toMatchObject({ state: 'answered', releaseAgain: 'antwort-1' })

    const after = ok<FrameItem | { reason: string }>(await again())
    expect(after).not.toHaveProperty('releaseAgain')
    // Ein Doppelklick ist dieselbe Übermittlung.
    ok(await again())
    await ticks()
    await vi.waitFor(() => expect(statusOf(world, second)).toBe('completed'))
    await ticks()
    expect(ran).toEqual([first, second])
    const used = world.runs().map((run) => run.checkpoints.flatMap(({ usedAnswer }) => usedAnswer?.eventId ?? []))
    expect(used.flat().sort()).toEqual(['antwort-1', 'antwort-2'])
    // vertrag.md, 08: Jede Antwort hat ihre Sequenz und kommt einmal an, die Korrektur mit ihrem Bezug.
    expect(await received()).toMatchObject([
      { sequence: 1, eventId: 'antwort-1', kind: 'answer', payload: { optionId: 'yes' } },
      {
        ...{ sequence: 2, eventId: 'antwort-2', kind: 'correction', supersedes: 'antwort-1' },
        payload: { answer: { optionId: 'yes' } }
      }
    ])
    expect(await received(1)).toHaveLength(1)
  })

  it('eine Freigabe gibt genau einen Lauf frei; der dritte wartet auf die übernächste', async () => {
    const { app, world, interactionId, ran, first, second, start, ticks, item, again } = await answeredOnce()
    const third = await start()
    ok(await again())
    await ticks()
    await ticks()
    expect(ran).toEqual([first, second])
    expect(statusOf(world, third)).toBe('waiting')
    expect((await item()).releaseAgain).toBe('antwort-2')
    const next = { interactionId, version: 1, eventId: 'antwort-3', supersedes: 'antwort-2' }
    ok(await app.route.call(interactions.releaseAgain, next, page))
    await ticks()
    await vi.waitFor(() => expect(ran).toEqual([first, second, third]))
  })

  it('wartet kein Lauf mehr, gibt es den Weg nicht, auch nicht mit einer alten Anzeige', async () => {
    const { world, second, item, again, received } = await answeredOnce()
    const sequence = world.runs().find(({ runId }) => runId === second)!.checkpoints.length
    ok(await world.app.ask(root, (runs) => runs.control({ kind: 'stop', runId: second, sequence })))
    expect(await item()).not.toHaveProperty('releaseAgain')
    expect(await again()).toMatchObject({ reason: 'conflict' })
    expect(await received()).toHaveLength(1)
  })

  it('endet der wartende Lauf, während seine Umgebung zu ist, gibt es den Weg nach dem Öffnen nicht mehr', async () => {
    const { world, second, ticks, item, again, received } = await answeredOnce()
    world.closeEnvironment()
    const sequence = world.runs().find(({ runId }) => runId === second)!.checkpoints.length
    ok(await world.app.ask(root, (runs) => runs.control({ kind: 'stop', runId: second, sequence })))
    // Schon vor dem Öffnen, nicht erst mit dem nächsten Takt.
    expect(await item()).not.toHaveProperty('releaseAgain')
    world.openEnvironment()
    await ticks()
    expect(statusOf(world, second)).toBe('stopped')
    expect(await item()).not.toHaveProperty('releaseAgain')
    expect(await again()).toMatchObject({ reason: 'conflict' })
    expect(await received()).toHaveLength(1)
  })

  it('wartet der Lauf nach dem Schließen und Öffnen noch, gibt der Mensch ihn wie zuvor frei', async () => {
    const { world, ran, first, second, ticks, item, again } = await answeredOnce()
    world.closeEnvironment()
    await ticks()
    world.openEnvironment()
    await ticks()
    expect(await item()).toHaveProperty('releaseAgain', 'antwort-1')
    ok(await again())
    await ticks()
    await vi.waitFor(() => expect(ran).toEqual([first, second]))
  })

  it('nach dem Ablaufdatum gibt es ihn nicht, und der wartende Lauf ist mit der Frist als Grund abgelehnt (E332)', async () => {
    const { world, ran, first, second, ticks, item, again, received } = await answeredOnce({ expiresInMs: 10 * TICKS })
    expect(await item()).toHaveProperty('releaseAgain')
    await vi.advanceTimersByTimeAsync(10 * TICKS)
    expect(await item()).not.toHaveProperty('releaseAgain')
    // Ein später Klick auf einer alten Anzeige: ein klares Wort, keine Korrektur.
    expect(await again()).toMatchObject({ reason: 'expired' })
    expect(await received()).toHaveLength(1)
    await ticks()
    const points = (runId: string) => world.runs().find((run) => run.runId === runId)!.checkpoints
    expect(statusOf(world, second)).not.toBe('waiting')
    expect(points(second).slice(-2)).toMatchObject([
      { kind: 'answer', refused: true, expired: true },
      { kind: 'reject', state: { pending: [{ status: 'rejected' }] } }
    ])
    expect(statusOf(world, first)).toBe('completed')
    expect(ran).toEqual([first])
  })

  it('läuft die Frist ab, während die Umgebung zu ist, ist der Lauf nach dem Öffnen abgelehnt', async () => {
    const { world, ran, first, second, ticks, again } = await answeredOnce({ expiresInMs: 10 * TICKS })
    world.closeEnvironment()
    await vi.advanceTimersByTimeAsync(10 * TICKS)
    expect(statusOf(world, second)).toBe('waiting')
    expect(await again()).toMatchObject({ reason: 'expired' })
    world.openEnvironment()
    await ticks()
    expect(
      world
        .runs()
        .find(({ runId }) => runId === second)!
        .checkpoints.at(-1)?.kind
    ).toBe('reject')
    expect(ran).toEqual([first])
  })

  it('gilt auch für einen Schritt, der nur eine Fassung der Frage annimmt', async () => {
    const { ran, first, second, ticks, again } = await answeredOnce({ wait: { version: 1 } })
    ok(await again())
    await ticks()
    await vi.waitFor(() => expect(ran).toEqual([first, second]))
  })

  it('nach einer neuen Fassung beantwortet der Mensch die Frage neu; eine Antwort auf eine andere Fassung gibt nicht frei', async () => {
    const { app, session, interactionId, ran, first, ticks, item, again } = await answeredOnce({ wait: { version: 1 } })
    const revised = { ...asked.content, question: 'Wirklich freigeben?' }
    const update = { requestKey: 'k2', interactionId, baseVersion: 1, content: revised }
    expect(await session.call('interactions.update', update)).toMatchObject({ value: { version: 2 } })
    expect(await item()).toMatchObject({ version: 2, state: 'pending' })
    expect(await item()).not.toHaveProperty('releaseAgain')
    expect(await again()).toMatchObject({ reason: 'conflict' })
    const target = { interactionId, version: 2 }
    ok(await app.route.call(interactions.open, { interactionId }, page))
    ok(await app.route.call(interactions.select, { ...target, optionId: 'yes' }, page))
    const answer = { ...target, action: 'send', eventId: 'antwort-v2', optionId: 'yes' } as const
    ok(await app.route.call(interactions.send, answer, page))
    await ticks()
    expect(ran).toEqual([first])
    expect(await item()).not.toHaveProperty('releaseAgain')
  })
})

describe('Nur das Fenster darf noch einmal freigeben', () => {
  type Given = Awaited<ReturnType<typeof answeredOnce>>
  const event = { version: 1, eventId: 'fremd', supersedes: 'antwort-1' }
  const correction = { ...event, kind: 'correction', payload: { answer: { optionId: 'yes' } } }
  const atGate = async ({ world, interactionId }: Given, caller: object) =>
    gateOfBoard(servicesOf(world)).answer({
      ...{ operation: 'interactions.release-again', input: { interactionId, ...event } },
      caller: { ...caller, environment: root }
    } as never)
  const asClient = (kind: 'extension-host' | 'local') => (given: Given) =>
    given
      .again('fremd', fakeConnection(`${kind}-1`, kind) as Connection as WindowConnection)
      .catch((error: unknown) => error)

  it.each<[string, (given: Given) => Promise<unknown>]>([
    ['ein Minimap-Agent durch das Tor', (given) => atGate(given, ownAgent)],
    ['ein fremder Client durch das Tor', (given) => atGate(given, codex)],
    ['eine Erweiterung', asClient('extension-host')],
    ['ein lokaler Client', asClient('local')],
    ['ein Fenster, das die Frage nicht zeigt', ({ again }) => again('fremd', fakePage(2))],
    [
      'die fragende Session mit jeder ihrer Operationen',
      async ({ session, interactionId }) => {
        for (const { id } of interactionOperations) {
          // Warten und Schließen sind erlaubte Wege der Session; Schließen endet ohne Freigabe.
          if (id === 'interactions.close') continue
          await session.call(id, { interactionId, ...correction, requestKey: 'x', baseVersion: 1, afterSequence: 1 })
        }
      }
    ]
  ])('%s gibt nichts frei', async (_, attempt) => {
    const given = await answeredOnce()
    const { world, ran, first, second, ticks, received } = given
    const said = await attempt(given)
    if (said !== undefined)
      expect(JSON.stringify(said)).toMatch(/refused|unauthorized|unknown|denied|"kind"|not-found|unsupported|invalid/)
    await ticks()
    expect(await received()).toHaveLength(1)
    expect(ran).toEqual([first])
    expect(statusOf(world, second)).toBe('waiting')
    // Der Mensch am Fenster kann es danach noch.
    ok(await given.again())
    await ticks()
    await vi.waitFor(() => expect(ran).toEqual([first, second]))
  })
})
