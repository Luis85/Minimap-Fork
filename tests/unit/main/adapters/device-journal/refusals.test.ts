/** Die Reihenfolge der angehängten Zeilen gilt auch nach einer Korrektur der Rechneruhr. */
import { expect, it } from 'vitest'
import { MINUTE, refusals } from '@src/main/adapters/device-journal/refusals'

const first = '32e17707-3ad7-475c-8a8e-b452d92e51b3'
const second = 'c0e0e28b-3653-4f07-8b5a-eedc82913960'

function action(at: number, session: string | null = first, result = 'no-access') {
  return { device: 'd', operation: 'sessions.send', at, session, result }
}

function journal() {
  type Row = ReturnType<typeof action>
  const saved: Row[] = []
  const groups = refusals<Row>((entry) => {
    if (groups.alreadySaved(entry)) return
    saved.push(entry)
    groups.remember(entry)
  })
  return { groups, saved }
}

it('schreibt bei zurückgestellter Uhr eine neue Gruppe vor dem zuletzt gespeicherten Zeitpunkt', () => {
  const { groups, saved } = journal()
  groups.remember(action(MINUTE * 10))
  groups.record(action(50))
  groups.record(action(70))
  groups.save()
  expect(saved).toEqual([{ ...action(50), count: 2 }])
})

it('beendet bei einem Zeitsprung zurück die offene Gruppe und verwendet danach die letzte Zeile', () => {
  const { groups, saved } = journal()
  groups.record(action(MINUTE * 10))
  groups.record(action(10))
  groups.save()
  expect(saved).toEqual([action(MINUTE * 10), action(10)])
  const restarted = journal()
  for (const entry of saved) restarted.groups.remember(entry)
  restarted.groups.record(action(20))
  restarted.groups.save()
  expect(restarted.saved).toEqual([])
  restarted.groups.record(action(MINUTE + 10))
  restarted.groups.save()
  expect(restarted.saved).toEqual([action(MINUTE + 10)])
})

it.each([
  { sessions: [first, second, first], expected: { session: null, multipleSessions: true } },
  { sessions: [null, first, second], expected: { session: null, multipleSessions: true } },
  { sessions: [first, first], expected: { session: first } },
  { sessions: [null, null], expected: { session: null } },
  { sessions: [first, null, first], expected: { session: null } }
])('meldet mehrere Sessions nur bei verschiedenen Kennungen ($sessions)', ({ sessions, expected }) => {
  const { groups, saved } = journal()
  for (const session of sessions) groups.record(action(10, session))
  const pending = groups.pending('d')
  groups.save()
  const rows = [{ ...action(10), ...expected, count: sessions.length }]
  expect(pending).toEqual(rows)
  expect(saved).toEqual(rows)
})

it.each(['failed', 'operation-failed'])('bewahrt je fehlgeschlagenem Auftrag die Session (%s)', (reason) => {
  const { groups, saved } = journal()
  groups.record(action(10, first, reason))
  groups.record(action(20, second, reason))
  groups.record(action(30, first, reason))
  groups.save()
  expect(saved).toEqual([action(10, first, reason), action(20, second, reason), action(30, first, reason)])
})
