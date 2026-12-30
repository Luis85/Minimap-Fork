/** Verknüpfungen, die nur der Rechner kennt, auf dem Board (remote-control/265). */
import { describe, expect, it, vi } from 'vitest'
import { jsonBoardSessions } from '@src/main/adapters/app-data/board-sessions'
import { APP_FILES } from '@src/main/ports/app-data'
import type { BoardSession } from '@src/main/ports/board-sessions'
import { withBoardSessions } from '@src/main/workflow/board-sessions'
import { absolutePath } from '@src/shared/brands'
import type { WorkflowSnapshot } from '@src/shared/workflow/model'
import { memoryAppData } from '@tests/fakes/app-data'
import { sid } from '@tests/fakes/session-id'

const row = (id: string, title: string, session = 's1'): BoardSession => ({
  ...{ kind: 'ticket', id, title },
  session: sid(session)
})
const board = (...tickets: [number: string, title: string, sessions?: string[]][]) =>
  ({
    root: '.scratch',
    features: [],
    unreadable: [],
    tickets: tickets.map(([number, title, sessions = []]) => ({ feature: 'chat', number, title, sessions }))
  }) as unknown as WorkflowSnapshot
const shown = (snapshot: WorkflowSnapshot, ...rows: BoardSession[]) =>
  withBoardSessions(snapshot, rows).tickets.map(({ sessions }) => sessions)

describe('withBoardSessions', () => {
  it('legt sie zu denen der Datei, jede einmal, und lässt den Stand ohne welche, wie er ist', () => {
    const snapshot = board(['01', 'Eins', ['s1', 's2']])
    expect(shown(snapshot, row('chat/01', 'Eins'), row('chat/01', 'Eins', 's3'))).toEqual([['s1', 's2', 's3']])
    expect(withBoardSessions(snapshot, [])).toBe(snapshot)
  })

  it('folgt einem Ticket mit neuer Nummer, auch wenn ein anderes die alte nimmt', () => {
    expect(shown(board(['01', 'Neu'], ['02', 'Eins']), row('chat/01', 'Eins'))).toEqual([[], ['s1']])
  })

  it('bleibt bei der Kennung, wenn der Titel sich ändert oder mehrere ihn tragen', () => {
    expect(shown(board(['01', 'Umbenannt']), row('chat/01', 'Eins'))).toEqual([['s1']])
    expect(shown(board(['01', 'X'], ['02', 'Eins'], ['03', 'Eins']), row('chat/01', 'Eins'))).toEqual([['s1'], [], []])
    expect(shown(board(['02', 'Zwei']), row('chat/01', 'Eins'))).toEqual([[]])
  })
})

describe('Ablage', () => {
  const root = absolutePath('/env')

  it('meldet nur wirkliche Änderungen, mit der Umgebung', () => {
    const store = jsonBoardSessions(memoryAppData().appData, 'posix')
    const heard = vi.fn()
    store.onSaved(heard)
    expect([store.link(root, row('chat/01', 'Eins')), store.link(root, row('chat/01', 'Eins'))]).toEqual([true, true])
    expect(store.unlink(root, () => false)).toBe(true)
    expect(heard).toHaveBeenCalledExactlyOnceWith(root)
  })

  it('verwirft Unlesbares und behält die anderen Umgebungen', () => {
    const { appData, files } = memoryAppData({
      [APP_FILES.boardSessions]: { '/env': [row('chat/01', 'Eins'), { kind: 'epic' }, 7], '/west': [row('a/01', 'W')] }
    })
    const store = jsonBoardSessions(appData, 'posix')
    expect(store.of(root)).toEqual([row('chat/01', 'Eins')])
    store.unlink(root, () => true)
    expect(files.get(APP_FILES.boardSessions)).toEqual({ '/west': [row('a/01', 'W')] })
  })

  it('nimmt unter Windows jede Schreibweise des Ordners', () => {
    const { appData, files } = memoryAppData({
      [APP_FILES.boardSessions]: { 'C:\\Work\\App': [row('chat/01', 'Eins')] }
    })
    const store = jsonBoardSessions(appData, 'win32')
    store.link(absolutePath('c:\\work\\app'), row('chat/01', 'Eins', 's2'))
    expect(Object.keys(files.get(APP_FILES.boardSessions) as object)).toEqual(['C:\\Work\\App'])
    expect(store.of(absolutePath('c:\\work\\app'))).toHaveLength(2)
  })
})
