/** Verknüpfungen, die nur der Rechner kennt, auf dem Board (remote-control/265). */
import { describe, expect, it, vi } from 'vitest'
import { jsonBoardSessions } from '@src/main/adapters/app-data/board-sessions'
import { APP_FILES } from '@src/main/ports/app-data'
import type { BoardSession } from '@src/main/ports/board-sessions'
import { looseFrom, withBoardSessions, withTicketSessions } from '@src/main/workflow/board-sessions'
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
    tickets: tickets.map(([number, title, sessions = []]) => ({
      ...{ feature: 'chat', number, title, sessions },
      path: `chat/${number}`
    }))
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

const linked = (one: BoardSession): BoardSession => ({ ...one, linked: true })

describe('bloß verknüpft oder an der Arbeit (536)', () => {
  const snapshot = board(['01', 'Eins', ['s1']], ['02', 'Zwei'])

  /** Von Hand verknüpft, beim Schreiben dieser Datei. */
  const byHand = (one: BoardSession, file = one.id): BoardSession => ({ ...linked(one), file })
  const links = (rows: BoardSession[]) => withBoardSessions(snapshot, rows).tickets.map(({ onlyLinked }) => onlyLinked)

  it('nennt, wozu eine Zeile es sagt, und keine, die daran arbeitet', () => {
    const rows = [
      ...[byHand(row('chat/01', 'Eins')), linked(row('chat/01', 'Eins', 's2'))],
      ...[row('chat/02', 'Zwei', 's3'), linked(row('chat/02', 'Zwei', 's3'))]
    ]
    expect(links(rows)).toEqual([['s1', 's2'], undefined])
    expect(withTicketSessions(snapshot.tickets[0]!, rows)).toMatchObject({
      ...{ sessions: ['s1', 's2'], onlyLinked: ['s1', 's2'] }
    })
  })

  it('glaubt es zu einer Session in der Datei nur einer Zeile, die beim Schreiben genau dieser Datei entstand', () => {
    const others = [
      linked(row('chat/01', 'Eins')),
      byHand(row('chat/01', 'Früher')),
      byHand(row('chat/09', 'Eins'), 'chat/01'),
      byHand(row('chat/01', 'Eins'), 'chat/01-zwei')
    ]
    for (const one of others) {
      expect(links([one])).toEqual([undefined, undefined])
      expect(withTicketSessions(snapshot.tickets[0]!, [one]).onlyLinked).toBeUndefined()
    }
  })
})

describe('looseFrom', () => {
  const eins = { id: 'chat/01', title: 'Eins' }
  const loose = (targets: { id: string; title: string }[], ...rows: BoardSession[]) =>
    rows.filter(looseFrom('ticket', eins, [sid('s1')], targets)).map(({ id }) => id)

  it('löst nur dieses Ziel, auch wenn ein anderes genauso heißt', () => {
    const other = { id: 'west/07', title: 'Eins' }
    expect(loose([eins, other], row('chat/01', 'Eins'), row('west/07', 'Eins'), row('chat/01', 'Eins', 's2'))).toEqual([
      'chat/01'
    ])
  })

  it('findet es auch unter seiner früheren Nummer und seinem früheren Titel', () => {
    expect(loose([eins], row('chat/09', 'Eins'), row('chat/01', 'Früher'))).toEqual(['chat/09', 'chat/01'])
  })

  it('lässt, was einem umgezogenen Ticket gehört, dessen Nummer es heute trägt', () => {
    expect(loose([eins, { id: 'chat/05', title: 'Umgezogen' }], row('chat/01', 'Umgezogen'))).toEqual([])
  })
})

describe('Ablage', () => {
  const root = absolutePath('/env')

  it('macht aus einer Verknüpfung ein Arbeiten und nicht umgekehrt, viele in einem Schritt', () => {
    const store = jsonBoardSessions(memoryAppData().appData, 'posix')
    const heard = vi.fn()
    store.onSaved(heard)
    store.link(root, [linked(row('chat/01', 'Eins')), linked(row('chat/02', 'Zwei'))])
    expect(store.of(root)).toHaveLength(2)
    store.link(root, [row('chat/01', 'Eins')])
    expect(store.of(root)[0]).toEqual(row('chat/01', 'Eins'))
    store.link(root, [linked(row('chat/01', 'Eins'))])
    expect(store.of(root)[0]).toEqual(row('chat/01', 'Eins'))
    expect(heard).toHaveBeenCalledTimes(2)
  })

  it('merkt sich die Datei, sobald der Nutzer verknüpft, und behält sie, wenn danach der Agent verknüpft', () => {
    const store = jsonBoardSessions(memoryAppData().appData, 'posix')
    const byHand = { ...linked(row('chat/01', 'Eins')), file: 'chat/01' }
    store.link(root, [linked(row('chat/01', 'Eins'))])
    store.link(root, [byHand])
    store.link(root, [linked(row('chat/01', 'Eins'))])
    expect(store.of(root)).toEqual([byHand])
  })

  it('meldet nur wirkliche Änderungen, mit der Umgebung', () => {
    const store = jsonBoardSessions(memoryAppData().appData, 'posix')
    const heard = vi.fn()
    store.onSaved(heard)
    expect([store.link(root, [row('chat/01', 'Eins')]), store.link(root, [row('chat/01', 'Eins')])]).toEqual([
      true,
      true
    ])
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
    store.link(absolutePath('c:\\work\\app'), [row('chat/01', 'Eins', 's2')])
    expect(Object.keys(files.get(APP_FILES.boardSessions) as object)).toEqual(['C:\\Work\\App'])
    expect(store.of(absolutePath('c:\\work\\app'))).toHaveLength(2)
  })
})
