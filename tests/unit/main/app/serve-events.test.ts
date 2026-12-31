/** Die Ereignisse im Terminal des Servers (remote-control/516): Worte statt Namen, Schübe in einer Zeile. */
import { expect, it } from 'vitest'
import { createServeEvents } from '@src/main/app/serve-events'
import { cliWordsOf } from '@src/shared/agent-api/cli-face'

const since = new Date('2026-12-31T10:00:00Z')
const session = '5f0c8e2a-3b1d-4c7e-9a64-2d8f1b7e0c93'
const environment = '/projects/demo'
const line = (name: string, payload: object = {}, at = since.getTime() + 1_000) =>
  JSON.stringify({ name, id: 'a:1', at, payload })

function setup(language: 'de' | 'en' = 'de') {
  const events = createServeEvents(cliWordsOf(language), since)
  const rows = () => events.render({ rows: 12, columns: 160 })
  return {
    events,
    rows,
    text: () =>
      rows()
        .map((row) => row.text)
        .join('\n')
  }
}

it('sagt in Worten, was geschah, mit dem Anfang der Kennung und dem Projekt', () => {
  const { events, text, rows } = setup()
  expect(text()).toContain('Noch kein Ereignis')
  events.add(line('session.status-changed', { sessionId: session, kind: 'native', status: 'needs-you', environment }))
  expect(text()).toMatch(/\d\d:00:01 {2}Session · Status geändert · 5f0c8e2a · Braucht dich · demo\n/u)
  expect(rows().find((row) => row.text.includes('Braucht dich'))?.tone).toBe('warn')
  events.add(line('pull-requests.checks-finished', { number: 432, result: 'failed', environment }))
  expect(text()).toContain('Pull Request · Prüfungen beendet · #432 · Fehlgeschlagen · demo')
  expect(rows().find((row) => row.text.includes('#432'))?.tone).toBe('error')
})

it('spricht Englisch und nennt ein unbekanntes Ereignis mit seinem Namen, ohne Steuerzeichen', () => {
  const { events, text } = setup('en')
  events.add(line('ext.probe.done', { word: 'a\u001B[2Jb' }))
  expect(text()).toContain('ext.probe.done · a')
  expect(text()).not.toContain('\u001B')
})

it('blendet Kleinkram erst auf Wunsch ein und fasst einen Schub zu einer Zeile zusammen', () => {
  const { events, text } = setup()
  for (let at = 1; at <= 100; at++)
    events.add(line('ticket.changed', { environment, ticket: `.scratch/a/issues/${at}.md` }))
  events.add(line('ticket.changed', { environment: '/projects/shop', ticket: 'x.md' }))
  expect(text()).toContain('ohne Kleinkram')
  expect(text()).not.toContain('Inhalt geändert')
  events.key({ char: 'A' })
  expect(text()).toContain('100.md · demo  (100-mal)')
  expect(text().match(/Inhalt geändert/gu)).toHaveLength(2)
})

it('zählt Läufe von Sessions einzeln und übergeht Früheres und anderes', () => {
  const { events, text } = setup()
  for (const other of ['', 'kein JSON', '{"at":1}', line('app.updated', {}, since.getTime() - 1)])
    expect(events.add(other)).toBe(false)
  for (let at = 0; at < 2; at++) events.add(line('session.run-finished', { sessionId: session, result: 'completed' }))
  expect(text().match(/Lauf beendet/gu)).toHaveLength(2)
})
