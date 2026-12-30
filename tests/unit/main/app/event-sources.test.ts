import { jsonBoardConfig } from '@src/main/adapters/app-data/board-config'
/** Die Quellen der Ereignisse je offener Umgebung im Zusammenbau (erweiterungen/20). */
import { absolutePath } from '@src/shared/brands'
import type { WorkflowSnapshot } from '@src/shared/workflow/model'
import { expect, it, vi } from 'vitest'
import { environmentEventSources } from '@src/main/app/event-sources'
import type { Board } from '@src/main/workflow'
import { fakeAppData } from '@tests/fakes/app-data'
import { recordingEvents } from '@tests/fakes/event-sink'
import { fakeFileWatcher } from '@tests/fakes/file-watcher'
import { memoryFiles } from '@tests/fakes/memory-files'
import { ticket } from '../../builders'

const environment = absolutePath('/env')
type SnapshotListener = Parameters<Board['watch']['onSnapshot']>[0]

function setup() {
  const watcher = fakeFileWatcher()
  const events = recordingEvents()
  let listener: SnapshotListener | undefined
  const unsubscribe = vi.fn()
  const board = {
    state: {},
    watch: {
      onSnapshot: (next: SnapshotListener) => {
        listener = next
        return { dispose: unsubscribe }
      }
    }
  } as unknown as Board
  const sources = environmentEventSources({
    watcher,
    files: memoryFiles({}),
    boardConfig: jsonBoardConfig(fakeAppData()),
    events,
    board,
    log: { error: vi.fn() }
  })
  const snapshot = (...paths: string[]): WorkflowSnapshot => ({
    root: '.scratch',
    features: [],
    tickets: paths.map((path) => ticket({ path, hash: path })),
    unreadable: []
  })
  return { watcher, events, sources, unsubscribe, snapshot, listener: () => listener! }
}

it('mit der offenen Umgebung beginnt der Wächter, mit ihr endet er', () => {
  const { watcher, sources } = setup()
  const opened = sources.opened(environment)
  expect(watcher.at(environment)).toBeDefined()
  opened.dispose()

  expect(watcher.watches[0]!.closed).toBe(true)
})

it('jeder Stand des Boards geht in den Vergleich: ein neues Ticket meldet ticket.created, nach dem Schließen nicht', async () => {
  const { events, sources, snapshot, listener } = setup()
  const opened = sources.opened(environment)

  listener()(environment, snapshot())
  listener()(environment, snapshot('.scratch/a/issues/01-a.md'))
  await vi.waitFor(() => expect(events.names()).toEqual(['ticket.created']))
  opened.dispose()
  listener()(environment, snapshot('.scratch/a/issues/01-a.md', '.scratch/a/issues/02-b.md'))
  await new Promise((done) => setTimeout(done, 20))

  expect(events.names()).toEqual(['ticket.created'])
})

it('der Abbau meldet den Board-Wächter ab und schließt alle Wächter', () => {
  const { watcher, sources, unsubscribe } = setup()
  sources.opened(environment)
  sources.dispose()
  expect(unsubscribe).toHaveBeenCalledOnce()
  expect(watcher.watches[0]!.closed).toBe(true)
})
