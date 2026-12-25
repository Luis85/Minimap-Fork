// Gleiche Laufdateien, gleiche Commits und dieselbe Zeit ergeben dieselbe Ausgabe, auf jedem Rechner.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { byName, dayAndTime, number, usd } from '@scripts/leitstand/zahlen.ts'
import { runSchema, readStrict } from '@scripts/leitstand/schema.ts'
import { tempFolder, updated, workshop } from './leitstand.testutil.ts'

const at = (hour: string, used: number) => ({
  account: 'Claude',
  minutes: 10080,
  at: `2026-01-05T${hour}:00Z`,
  used,
  resets: '2026-01-05T23:00:00Z'
})
const RUN = {
  title: 'Kasse İstanbul',
  summary: { updated: '2026-01-04T23:30:00Z', headline: 'Läuft.' },
  strands: [{ title: 'S', total: 1448, built: 3, metrics: { criteria: { done: 0, total: 1448 } } }],
  departments: [{ id: 'bau', updated, state: 'arbeitet' }],
  quota: {
    version: 1,
    measurements: [at('08:00', 20), at('11:00', 30)],
    costs: [{ session: 'a', at: updated, usd: 1118.4, department: 'bau' }]
  }
}
const CLOCK = ['--jetzt', '2026-01-05T12:00:00Z']

it('schreibt mit anderer Uhr, Zeitzone und Sprache byteweise dieselbe Seite und denselben Text', () => {
  const folder = tempFolder()
  const run = join(folder, 'lauf.json')
  writeFileSync(run, JSON.stringify(RUN))
  const outputs = [
    { TZ: 'UTC', LANG: 'C' },
    { TZ: 'Asia/Tokyo', LANG: 'tr_TR.UTF-8', LC_ALL: 'tr_TR.UTF-8' }
  ].map((env, index) => {
    const page = join(folder, `seite${index}`)
    const call = (...args: string[]) =>
      execFileSync(process.execPath, [resolve('scripts/dev/leitstand.mjs'), ...args, ...CLOCK, '--lauf', run], {
        encoding: 'utf8',
        env: { ...process.env, PATH: '', PLAYWRIGHT_BROWSERS_PATH: '', MINIMAP_DIAGRAM_BROWSER: '', ...env }
      })
    call('bauen', page)
    return [readFileSync(join(page, 'index.html'), 'utf8'), call('zeigen'), call('zeigen', '--json'), call('pruefen')]
  })
  expect(outputs[1]).toEqual(outputs[0])
  expect(outputs[0]?.[0]).toContain('Stand 05.01.2026, 12:00 UTC')
}, 60_000)

describe('Die feste Uhr', () => {
  it('geht der Uhr des Rechners vor, bei zeigen, bauen und pruefen', async () => {
    const { root, call } = workshop(RUN, { now: () => Date.parse('2027-07-07T07:07:07Z') })
    expect((await call(['zeigen', '--json', ...CLOCK])).out).toContain('"updated": "2026-01-05T12:00:00.000Z"')
    expect((await call(['pruefen', ...CLOCK])).out).toBe('Die Kurzfassung ist älter als erlaubt oder fehlt')
    await call(['bauen', 'seite', ...CLOCK])
    expect(readFileSync(join(root, 'seite/index.html'), 'utf8')).toContain('Stand 05.01.2026, 12:00 UTC')
  })

  it.each(['2026-01-05T12:00:00', 'gestern', '2026-02-30T12:00:00Z'])('nimmt „%s“ nicht an', async (jetzt) => {
    const { call } = workshop(RUN)
    expect(await call(['zeigen', '--jetzt', jetzt])).toMatchObject({
      exitCode: 2,
      err: expect.stringContaining('--jetzt: erwartet einen Zeitpunkt mit Zone')
    })
  })
})

it('lehnt einen Zeitpunkt ohne Zone in der Laufdatei ab: Er hieße auf jedem Rechner etwas anderes', () => {
  const read = (when: string) => readStrict(runSchema, { title: 'K', summary: { updated: when } }, 'lauf.json')
  expect(read('2026-01-05T10:30:00')).toEqual({
    problems: ['lauf.json: summary.updated: erwartet Zeitpunkt wie 2026-01-05T10:30:00Z, da steht ein anderer Text']
  })
  for (const when of ['2026-01-05T10:30:00Z', '2026-01-05T10:30+01:00', '2026-01-05'])
    expect(read(when)).toHaveProperty('ok')
})

it('schreibt Zahlen, Zeiten und Reihenfolgen selbst, statt die Sprachdaten von Node zu fragen', () => {
  expect([number(1448), number(4.8, 1), number(2, 1), usd(505), usd(1118.4)]).toEqual([
    '1.448',
    '4,8',
    '2',
    '505 $',
    '1.118,40 $'
  ])
  expect(dayAndTime('2026-01-05T01:30:00+02:00')).toBe('04.01.2026, 23:30 UTC')
  expect(['Zoll', 'Über', 'ultra', 'Abo', 'ärger', 'abo'].toSorted(byName)).toEqual([
    'Abo',
    'abo',
    'ärger',
    'Über',
    'ultra',
    'Zoll'
  ])
})

describe('Die Schrift', () => {
  it('steckt mit beiden Teilen in der gebauten Seite, die sonst nichts nachlädt', async () => {
    const { root, call } = workshop(RUN)
    await call(['bauen', 'seite'])
    const page = readFileSync(join(root, 'seite/index.html'), 'utf8')
    expect(page.match(/@font-face\{font-family:"Hanken Grotesk"/gu)).toHaveLength(2)
    expect(page.match(/url\([^)]{20}/gu)).toEqual(Array(2).fill('url(data:font/woff2;base'))
    expect(page).not.toMatch(/<link|src="|@import/u)
    expect(page.length).toBeLessThan(120_000)
  })

  it('liegt mit ihrer Lizenz im Repository', () => {
    const folder = 'scripts/leitstand/schrift'
    expect(readFileSync(join(folder, 'HankenGrotesk-OFL.txt'), 'utf8')).toContain('SIL Open Font License, Version 1.1')
    for (const part of ['latin', 'latin-ext'])
      expect(readFileSync(join(folder, `hanken-grotesk-${part}-wght-normal.woff2`)).toString('latin1', 0, 4)).toBe(
        'wOF2'
      )
  })
})
