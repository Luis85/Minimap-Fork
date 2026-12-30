/** Das mitlaufende Protokoll im Terminal des Servers (remote-control/482). */
import { expect, it } from 'vitest'
import { createServeLog } from '@src/main/app/serve-log'
import { cliWordsOf } from '@src/shared/agent-api/cli-face'

const size = { rows: 8, columns: 80 }
const line = (operation: string, over: Record<string, unknown> = {}) =>
  JSON.stringify({ at: '2026-12-30T17:41:23.588Z', level: 'info', operation, ...over })

function setup(count = 0) {
  const log = createServeLog(cliWordsOf('de'), new Date('2026-12-30T17:00:00Z'))
  for (let at = 1; at <= count; at++) log.add(line(`eintrag.${at}`))
  const text = (over = size) =>
    log
      .render(over)
      .map((row) => row.text)
      .join('\n')
  return { log, text }
}

it('zeigt Zeit, Stufe als Wort, Vorgang und Werte, ohne Kennung und Aufrufstellen', () => {
  const { log, text } = setup()
  expect(text()).toContain('Noch keine Meldung')
  expect(
    log.add(line('main-thread.blocked', { level: 'warn', ms: 5116, during: ['a', 'b'], requestId: 'r', frames: ['x'] }))
  ).toBe(true)
  expect(text()).toMatch(/\d\d:41:23 {2}Warnung {2}main-thread\.blocked {2}ms=5116 {2}during=a, b\n/u)
  expect(log.problems()).toEqual({ warn: 1, error: 0 })
})

it('nimmt nur Zeilen des Protokolls und macht Steuerzeichen unschädlich', () => {
  const { log, text } = setup()
  for (const other of ['', 'kein JSON', '{"event":"remote-state"}', '{"level":"info"}'])
    expect(log.add(other)).toBe(false)
  expect(log.add(line('früher', { at: '2026-12-30T16:59:59.000Z' }))).toBe(false)
  log.add(line('x', { message: 'a\u001B[2Jb\nc' }))
  expect(text()).not.toContain('\u001B')
  expect(text()).toContain('b c')
})

it('läuft mit, hält beim Blättern die Stelle und läuft am Ende wieder mit', () => {
  const { log, text } = setup(20)
  expect(text()).toContain('läuft mit')
  expect(text()).toContain('eintrag.20')
  log.key('up')
  text()
  log.key('up')
  const held = text().split('\n').slice(1)
  expect(held.join('\n')).toContain('eintrag.18')
  log.add(line('neu'))
  expect(text().split('\n').slice(1)).toEqual(held)
  expect(text()).toContain('angehalten, 3 neuere darunter')
  log.key('end')
  expect(text()).toContain('neu')
  expect(text()).toContain('läuft mit')
})

it('blättert seitenweise bis zum Anfang und nicht darüber hinaus', () => {
  const { log, text } = setup(12)
  text()
  log.key('page-up')
  // Eine Zeile bleibt zum Anschluss stehen.
  expect(text()).toContain('eintrag.8\n')
  expect(text()).not.toContain('eintrag.9')
  for (let at = 0; at < 5; at++) {
    log.key('page-up')
    text()
  }
  expect(text()).toMatch(/eintrag\.1\n.*eintrag\.2\n.*eintrag\.3\n.*eintrag\.4\n.*eintrag\.5\n/u)
  log.key('page-down')
  expect(text()).toContain('eintrag.9\n')
})

it('zeigt auf Wunsch nur Warnungen und Fehler', () => {
  const { log, text } = setup(3)
  log.add(line('kaputt', { level: 'error', type: 'Error', message: 'ENOSPC' }))
  log.key({ char: 'W' })
  expect(text()).toContain('Fehler   kaputt  type=Error  message=ENOSPC')
  expect(text()).not.toContain('eintrag')
  log.key({ char: 'w' })
  expect(text()).toContain('eintrag.3')
})

it('bricht lange Meldungen um und behält höchstens 2000 Einträge', () => {
  const { log, text } = setup()
  log.add(line('lang', { message: 'x'.repeat(150) }))
  expect(text().replaceAll(/[^x]/gu, '')).toHaveLength(150)
  for (let at = 0; at < 2_001; at++) log.add(line(`e.${at}`))
  log.key('home')
  expect(text({ rows: 5_000, columns: 80 })).not.toContain('e.0\n')
  log.key('end')
  expect(text({ rows: 5_000, columns: 80 })).toContain('e.1\n')
})
