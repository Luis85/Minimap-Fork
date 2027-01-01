/** Die Leistung im Terminal des Servers (remote-control/516): eine Zeile je Messung, Auffälliges hervorgehoben. */
import { expect, it } from 'vitest'
import { createServePerformance } from '@src/main/app/serve-performance'
import { cliWordsOf } from '@src/shared/agent-api/cli-face'

const line = (over: object = {}) =>
  JSON.stringify({
    ...{ at: '2026-12-31T10:00:05.000Z', level: 'info', operation: 'performance.sample' },
    ...{ load: 12, memoryMb: 890, freeMb: 4_700, chats: 1, pauseMs: 40, ...over }
  })

function setup() {
  const performance = createServePerformance(cliWordsOf('de'), new Date('2026-12-31T10:00:00Z'))
  const rows = () => performance.render({ rows: 12, columns: 120 })
  return {
    performance,
    rows,
    text: () =>
      rows()
        .map((row) => row.text)
        .join('\n')
  }
}

it('sagt, ob es mitschreibt, und stellt die Werte unter ihre Namen', () => {
  const { performance, rows, text } = setup()
  expect(text()).toContain('S startet das Leistungsprotokoll')
  performance.turned(true)
  expect(text()).toContain('S beendet das')
  expect(performance.add(line())).toBe(true)
  expect(text()).toMatch(/:00:05 +12 % +890 MB +4700 MB +1 +0 s\n/u)
  const [head, values] = [rows()[2]?.text ?? '', rows()[3]?.text ?? '']
  for (const [name, value] of [
    ['Last', '12 %'],
    ['Speicher', '890 MB'],
    ['längste Pause', '0 s']
  ] as const)
    expect(head.indexOf(name) + name.length).toBe(values.indexOf(value) + value.length)
})

it.each([{ load: 80 }, { pauseMs: 5_100 }, { freeMb: 599 }])('hebt %o hervor und zeigt es auch gefiltert', (over) => {
  const { performance, rows } = setup()
  performance.add(line())
  performance.add(line(over))
  performance.key({ char: 'w' })
  expect(rows().filter((row) => row.text.includes(':00:05'))).toMatchObject([{ tone: 'warn' }])
})

it('übergeht Messungen früherer Läufe und andere Zeilen', () => {
  const { performance } = setup()
  expect(performance.add(line({ at: '2026-12-31T09:59:59.000Z' }))).toBe(false)
  expect(performance.add('{"at":"2026-12-31T10:00:05.000Z","load":"viel"}')).toBe(false)
})
