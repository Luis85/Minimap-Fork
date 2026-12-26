/** Die Projektkarte als Dienst einer Umgebung (projektkarte, workflow-board/71): ohne Fenster, durch das Tor des Boards. */
import { expect, it, onTestFinished, vi } from 'vitest'
import { createEventSink } from '@src/main/page/event-sink'
import { localEvents } from '@src/main/page/local-events'
import { createProjectMaps, type ProjectMapParts } from '@src/main/project-map'
import { absolutePath, entryPath, ROOT_ENTRY } from '@src/shared/brands'
import type { MapData } from '@src/shared/project-map'
import { createActivityLedger } from '@src/shared/registration'
import { boardParts, mapParts, servicesOf } from '@tests/fakes/agent-board'
import { fakeGit } from '@tests/fakes/git'
import { memoryFiles } from '@tests/fakes/memory-files'
import { codex, owner } from '@tests/support/agent-api-example'
import { readStream } from '@tests/support/stream-reader'
import { gateOfBoard } from '@tests/support/window-operations'
import { session } from '@tests/unit/builders'

const HERE = absolutePath('/a')

function setup(disabled = false) {
  const environmentList = vi.fn(async () => ({
    revision: 1,
    ...(disabled && { unavailable: 'provider' as never }),
    sessions: Array.from({ length: 150 }, (_, i) => session({ id: String(i), status: 'free' }))
  }))
  let refresh: ((root: string) => void) | undefined
  const subscription = () => ({ dispose: vi.fn() })
  const nativeFolders = vi.fn(async () => ({ value: [] }))
  const local = localEvents(vi.fn())
  const sink = createEventSink({ boot: 'karte', now: () => 1, outlets: [local] })
  const activity = createActivityLedger()
  const git = fakeGit({})
  const parts = boardParts(memoryFiles({}))
  const sources = {
    list: { environmentList, onListed: subscription },
    nativeSessions: { overview: { list: () => ({ revision: 1, sessions: [] }), onChanged: subscription } },
    git: {
      ...git,
      nativeFolders: { ...git.nativeFolders, list: nativeFolders },
      worktrees: {
        ...git.worktrees,
        onViewsChanged(listener: (root: string) => void) {
          refresh = listener
          return subscription()
        }
      }
    },
    autopilot: { stateOf: () => ({ runs: [] }) }
  } as unknown as ReturnType<ProjectMapParts['sources']>
  const maps = createProjectMaps({
    ...mapParts(parts),
    sources: () => sources,
    pullRequestsOn: () => !disabled,
    localEvents: local,
    trackActivity: activity.start
  })
  let open = [HERE]
  const services = servicesOf({ projectMap: { create: maps } }, () => open)
  onTestFinished(() => services.dispose())
  const gate = gateOfBoard(services)
  const watch = (days = 30) =>
    readStream((signal) =>
      gate.subscribe({ operation: 'board.watch-map', caller: { ...codex, environment: HERE }, input: { days }, signal })
    )
  return {
    ...{ gate, activity, sink, environmentList, nativeFolders, watch },
    touch: () => refresh?.(HERE),
    close() {
      open = []
      services.environmentClosed()
    }
  }
}
const pause = () => new Promise((resolve) => setTimeout(resolve, 80))
const mapIn = (element: object) => ('snapshot' in element ? element.snapshot : undefined) as MapData

it('bilanziert zehn Öffnungen, bündelt Doppellieferungen und beendet auch noch wartende Timer', async () => {
  const { activity, sink, environmentList, touch, watch, close } = setup()
  const rows = () => activity.read(HERE)
  const active = () => rows().filter((row) => row.ended === undefined)
  const change = () => sink.publish('files.changed', { environment: HERE, folder: ROOT_ENTRY })
  for (let n = 0; n < 10; n++) {
    const map = await watch()
    await map.next()
    // Der Wächter des Boards meldet sich beim Anschluss einmal selbst.
    if (n === 0) await pause()
    const known = active().filter(({ source }) => source !== 'projectRefresh')
    expect(known).toHaveLength(6)
    change()
    change()
    expect(active().filter((row) => row.source === 'projectRefresh')).toHaveLength(1)
    expect(active().find((row) => row.source === 'projectChanges')?.deliveries).toBe(2)
    await map.stop()
    expect(active()).toEqual([])
    const kept = rows()
    touch()
    change()
    expect(rows()).toEqual(kept)
  }
  expect(activity.read('/fremd')).toEqual([])
  const reads = environmentList.mock.calls.length
  await pause()
  expect(environmentList).toHaveBeenCalledTimes(reads)
  close()
})

it('reagiert nur im eigenen Ordner auf Dateimeldungen und beendet den Empfang beim Abmelden', async () => {
  const { sink, environmentList, watch } = setup()
  const map = await watch()
  await map.next()
  await pause()
  const before = environmentList.mock.calls.length
  const changed = (environment: typeof HERE) => sink.publish('files.changed', { environment, folder: ROOT_ENTRY })
  changed(absolutePath('/anders'))
  await pause()
  expect(environmentList).toHaveBeenCalledTimes(before)
  changed(HERE)
  changed(HERE)
  await pause()
  expect(environmentList).toHaveBeenCalledTimes(before + 1)
  await map.stop()
  changed(HERE)
  await pause()
  expect(environmentList).toHaveBeenCalledTimes(before + 1)
})

it('schließt gesperrte Anbieter aus und liest bei abgeschalteter Erweiterung keine Pull Requests', async () => {
  const { nativeFolders, watch } = setup(true)
  const map = await watch()
  expect(mapIn(await map.next()).nodes).toEqual([])
  expect(nativeFolders).not.toHaveBeenCalled()
  await map.stop()
})

it('zwei Abonnenten: Meldet sich einer ab, bekommt der andere weiter Änderungen; mit der Umgebung enden beide (E126)', async () => {
  const { environmentList, touch, watch, close } = setup()
  const [first, second] = [await watch(), await watch()]
  expect(mapIn(await first.next()).nodes.filter(({ stage }) => stage === 'session')).toHaveLength(150)
  await second.next()
  await pause()
  await first.stop()
  environmentList.mockResolvedValue({ revision: 2, sessions: [] })
  touch()
  expect(await second.next()).toMatchObject({ change: { nodes: [] } })
  expect(first.elements.at(-1)).toEqual({ ended: true })
  close()
  expect(await second.next()).toEqual({ reason: 'environment-not-open' })
})

it('board.feature-plans: ein unbekanntes Feature hat keine Pläne, unlesbare nennen den Grund', async () => {
  const plan = '# Suche\n\n## Anforderungen\n\n- **A1** · muss · Findet nach Titel\n'
  const files = memoryFiles({ '.scratch/alpha/specs/suche.md': plan, '.scratch/alpha/spec.md': '# Alpha\n' })
  const ask = (using: typeof files, feature: string) =>
    gateOfBoard(
      servicesOf({ projectMap: { create: createProjectMaps(mapParts(boardParts(using))) } })
    ).forWindow.answer({
      ...{ operation: 'board.feature-plans', caller: { ...owner, environment: HERE }, input: { feature } }
    })
  expect(await ask(files, 'fremd')).toEqual({ ok: true, value: { plans: [] } })
  expect(await ask(files, 'alpha')).toMatchObject({ value: { plans: [{ requirements: [{ id: 'A1' }] }] } })
  const list: typeof files.list = async (environment, folder, options) =>
    folder === entryPath('.scratch/alpha/specs') ? { reason: 'failed' } : files.list(environment, folder, options)
  expect(await ask({ ...files, list }, 'alpha')).toEqual({ reason: 'unavailable' })
})
