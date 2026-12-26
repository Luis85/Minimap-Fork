/** Der Monitor der Läufe lebt mit seiner Umgebung, nicht mit einem Fenster (workflow-board/77). */
import { activateGranted } from '@tests/support/granted-runs'
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import { jsonBoardConfig } from '@src/main/adapters/app-data/board-config'
import { createBoard, followBoard } from '@src/main/workflow'
import type { BoardState } from '@src/main/workflow/board'
import type { RunsChange } from '@src/main/ports/workflow-runs'
import { createWorkflowRuns } from '@src/main/workflows'
import { entryPath, eventIdOf } from '@src/shared/brands'
import type { CoreEvent } from '@src/shared/contract/events'
import { workflowRuns } from '@src/shared/contract/workflow-runs'
import { readCheckPlan } from '@src/shared/workflow/check-plan'
import { memoryAppData } from '@tests/fakes/app-data'
import { fakePage } from '@tests/fakes/connection'
import { fakeFileWatcher } from '@tests/fakes/file-watcher'
import { ok, pending, root, runsWorld, service, workflow } from './runs-harness'

const twoSteps = workflow([service('eins'), service('zwei')])
const everyMinute = { kind: 'schedule', minutes: 1, missed: 'latest', limit: 1 }
const MINUTE = 60_000

describe('ohne Fenster', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())

  it('stellt beim Öffnen unterbrochene Läufe wieder her, nennt sie, und nach dem Schließen bleibt kein Zeitgeber', async () => {
    const world = await runsWorld(twoSteps)
    const before = createWorkflowRuns(world.workflows, root)
    ok(before.start({ ...twoSteps, version: 'v1' }, 'alt', { values: {} }))
    expect(world.last()?.state.status).toBe('running')
    // Noch einmal gestartet, ohne dass jemand fragt: Das Öffnen genügt.
    world.app.dispose()
    const again = world.start()
    expect(world.last()?.state.pending).toMatchObject([{ status: 'unknown' }])
    const listed = ok(await again.ask(root, (runs) => runs.list()))
    expect(listed.items.map(({ run }) => run.runId)).toEqual(['alt'])
    await vi.advanceTimersByTimeAsync(5000)
    const ticks = () => world.activity.read(root).at(-1)
    expect(ticks()).toMatchObject({ source: 'workflowTick', deliveries: 2 })
    world.closeEnvironment()
    again.services.environmentClosed()
    expect(ticks()?.ended).toBeDefined()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('ein Zeitplan legt Läufe an, bis die Umgebung schließt; danach tickt nichts', async () => {
    const world = await runsWorld(workflow([service('eins')], everyMinute))
    const { plan } = ok(await world.app.ask(root, (runs) => runs.preview(world.version)))
    const keys = plan.permissions.map(({ key }) => key)
    ok(
      await world.app.ask(root, (runs) =>
        activateGranted({ grant: runs.grant, triggers: runs }, { plan, keys, values: {} })
      )
    )
    await vi.advanceTimersByTimeAsync(MINUTE + 5000)
    expect(world.runs().length).toBeGreaterThan(0)
    expect(world.runs()[0]?.checkpoints.at(-1)?.state.status).toBe('completed')
    world.closeEnvironment()
    const count = world.runs().length
    await vi.advanceTimersByTimeAsync(5 * MINUTE)
    expect(world.runs()).toHaveLength(count)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('ein Ereignis weckt den Auslöser, solange die Umgebung offen ist', async () => {
    const trigger = { kind: 'event', event: 'ext.demo.done' }
    // Ein Befehl könnte das Ereignis selbst auslösen; dann ließe sich der Auslöser nicht einschalten.
    const asked = { ...service('eins'), kind: 'human' as const, settings: { completion: 'confirmation' } }
    const past: CoreEvent[] = []
    let deliver: (event: CoreEvent) => void = () => undefined
    const world = await runsWorld(workflow([asked], trigger), {}, () => ({
      // Was einen Ort im Datenordner der App nennt, wird nie zur Eingabe eines Laufs (agenten-zugriff/65).
      closedEvent: async ({ payload }) => 'geheim' in (payload as object),
      feed: {
        every(handler) {
          deliver = handler
          return () => (deliver = () => undefined)
        },
        async since(cursor, keep = () => true) {
          const at = past.findIndex(({ id }) => id === cursor)
          return { events: past.slice(at + 1).filter(keep), more: false }
        }
      }
    }))
    const happen = async (name: string, payload: object) => {
      const event = {
        name,
        id: eventIdOf('t', past.length + 1),
        at: Date.now(),
        payload,
        origin: { version: 1 as const, environment: root }
      }
      past.push(event)
      deliver(event)
      await vi.advanceTimersByTimeAsync(100)
    }
    await happen('environment.opened', { environment: root })
    const { plan } = ok(await world.app.ask(root, (runs) => runs.preview(world.version)))
    const keys = plan.permissions.map(({ key }) => key)
    ok(
      await world.app.ask(root, (runs) =>
        activateGranted({ grant: runs.grant, triggers: runs }, { plan, keys, values: {} })
      )
    )
    expect(world.runs()).toEqual([])
    await happen('ext.demo.done', { environment: root, geheim: true })
    expect(world.runs()).toEqual([])
    await happen('ext.demo.done', { environment: root })
    expect(world.runs().map(({ checkpoints }) => checkpoints.at(-1)?.state.status)).toEqual(['completed'])
    world.closeEnvironment()
    await happen('ext.demo.done', { environment: root })
    expect(world.runs()).toHaveLength(1)
  })

  it('ein ladendes Fenster hält das Nachholen auf, bis es geladen ist', async () => {
    const world = await runsWorld(twoSteps)
    const page = { ...fakePage(1), isLoading: vi.fn(() => true) }
    world.closeEnvironment()
    world.show(page)
    world.openEnvironment()
    const ticks = () => world.activity.read(root).at(-1)?.deliveries
    await vi.advanceTimersByTimeAsync(5000)
    expect(ticks()).toBe(0)
    page.isLoading.mockReturnValue(false)
    await vi.advanceTimersByTimeAsync(10_000)
    expect(ticks()).toBeGreaterThan(0)
  })

  it('zählt die Revision seiner Teile, und wer beobachtet, erfährt sie', async () => {
    const world = await runsWorld(twoSteps)
    const seen: RunsChange[] = []
    const watching = ok(
      await world.app.ask(root, (runs) => ({ dispose: runs.watch((change) => seen.push(change)).dispose }))
    )
    await world.begin()
    await vi.waitFor(() => expect(world.last()?.state.status).toBe('completed'))
    expect(seen[0]).toEqual({ part: 'runs', revision: 1 })
    expect(seen.map(({ revision }) => revision)).toEqual(seen.map((_, at) => at + 1))
    const page = fakePage(1)
    world.show(page)
    watching.dispose()
    await world.begin()
    // Das neue Fenster zählt weiter, wo die Umgebung steht.
    expect(page.send).toHaveBeenCalledWith(workflowRuns.changed.channel, { part: 'runs', revision: seen.length + 1 })
  })
})

describe('Prüfläufe im Hintergrund', () => {
  const path = '.scratch/a/issues/01-a.md'
  const text = (stage: string) =>
    `---\nstage: ${stage}\n---\n\n# 01: A\n\n**Type:** task\n\n**Status:** ready-for-agent\n\n## Abnahmekriterien\n\n- [x] Baut\n  - Prüfung: standard · Bau · workflow:bauen@v1\n`
  const head = 'a'.repeat(40)

  async function checked() {
    const watcher = fakeFileWatcher()
    const git = {
      workflow: { head: async () => ({ value: head }) },
      review: { head: async () => ({ value: head }) }
    }
    const world = await runsWorld(workflow([service('eins')]), { [path]: text('build') }, (files) => {
      const board = createBoard({ files, watcher, log: { error: vi.fn() } })
      const plans = [readCheckPlan('standard · Bau · workflow:bauen@v1')]
      board.state.assignments = { read: () => ({ criteria: ['Baut'], plans }) } as unknown as NonNullable<
        BoardState['assignments']
      >
      const boardConfig = jsonBoardConfig(memoryAppData().appData)
      const following = followBoard({ board, boardConfig, files, log: { error: vi.fn() } }, root)
      onTestFinished(() => following.dispose())
      return { board, git }
    })
    // Seine Rechte hat der Mensch schon freigegeben: Ein Prüflauf erteilt nie eines.
    await world.begin()
    await vi.waitFor(() => expect(world.last()?.state.status).toBe('completed'))
    const moved = async () => {
      await world.files.writeText(root, entryPath(path), text('verify'), 'any')
      watcher.at(`${root}/.scratch`)?.touch('a/issues/01-a.md')
    }
    return { world, watcher, moved }
  }

  it('ein Ticket kommt ohne Fenster in die Prüfspalte: Der Prüflauf startet, einmal', async () => {
    const { world, watcher, moved } = await checked()
    await vi.waitFor(() => expect(watcher.at(`${root}/.scratch`)).toBeDefined())
    await new Promise((resolve) => setTimeout(resolve, 200))
    await moved()
    await vi.waitFor(() => expect(world.runs()).toHaveLength(2), { timeout: 5000 })
    expect(world.runs()[1]?.review).toMatchObject({ path, head })
    watcher.at(`${root}/.scratch`)?.touch()
    await new Promise((resolve) => setTimeout(resolve, 300))
    expect(world.runs()).toHaveLength(2)
  })
})

describe('mit einem Fenster, das schließt', () => {
  it('hält der Kern die Umgebung weiter, läuft der Lauf zu Ende', async () => {
    const world = await runsWorld(twoSteps)
    const page = fakePage(1)
    world.show(page)
    const answer = pending(world.execute)
    await world.begin()
    await vi.waitFor(() => expect(world.execute).toHaveBeenCalledOnce())
    page.close()
    world.hide(page)
    answer()
    await vi.waitFor(() => expect(world.last()?.state.status).toBe('completed'))
    expect(world.execute).toHaveBeenCalledTimes(2)
  })

  it('endet die Umgebung, hält er am letzten Prüfpunkt: Der nächste Auftrag beginnt nicht', async () => {
    const world = await runsWorld(twoSteps)
    const answer = pending(world.execute)
    await world.begin()
    await vi.waitFor(() => expect(world.execute).toHaveBeenCalledOnce())
    world.closeEnvironment()
    answer()
    await vi.waitFor(() => expect(world.last()).toMatchObject({ kind: 'blocked', blockedBy: 'denied' }))
    expect(world.last()?.state.completed).toContain('eins')
    expect(world.execute).toHaveBeenCalledOnce()
  })

  it('öffnet sie wieder, bevor der Auftrag antwortet, zählt sein Ergebnis, und der Lauf geht weiter', async () => {
    const world = await runsWorld(twoSteps)
    const answer = pending(world.execute)
    await world.begin()
    await vi.waitFor(() => expect(world.execute).toHaveBeenCalledOnce())
    world.closeEnvironment()
    world.openEnvironment()
    expect(world.last()?.state.pending).toMatchObject([{ status: 'running' }])
    answer()
    await vi.waitFor(() => expect(world.last()?.state.status).toBe('completed'))
  })
})
