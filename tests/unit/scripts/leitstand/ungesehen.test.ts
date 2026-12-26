// Was der Leitstand nicht sehen kann, nennt er nicht grün: unlesbare Befunde, fehlende Dateien, Uhrzeiten aus der Zukunft, dazu
// ein Kontingent, das niemand mehr misst, und die vereinbarten Grenzen.
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { readDepartment } from '@scripts/leitstand/dateien.ts'
import type { Process } from '@scripts/leitstand/prozess.ts'
import { processLines, viewOf } from '@scripts/leitstand/prozess-saetze.ts'
import { overview } from '@scripts/leitstand/rechnen.ts'
import { toHtml } from '@scripts/leitstand/seite.ts'
import { toText } from '@scripts/leitstand/text.ts'
import { file, NOW, runOf, updated, workshop } from './leitstand.testutil.ts'
import { at, BUILD, BUILD_KEY, building, processIn, shot } from './prozess.testutil.ts'

const summary = { updated }
const ENTRY = { id: 'review', title: 'Review', branch: 'fork/reviews', file: 'a/review.json' }
/** Der Stand mit einer Datei des Reviews, wie sie auf seinem Branch steht. */
function see(review: object, more: object = {}) {
  const run = runOf({ title: 'Kasse', summary, packages: [{ id: 'offline' }], departments: [ENTRY], ...more })
  const departments = run.departments.map((entry) =>
    readDepartment(entry, () => JSON.stringify({ updated, state: 'arbeitet', ...review }))
  )
  return overview(run, departments, { now: NOW })
}
/** Seite, Bericht und Text; alle drei sagen dasselbe. */
const everywhere = (state: ReturnType<typeof overview>) => [
  toHtml(state),
  toHtml(state, { print: true }),
  toText(state)
]

describe('Ein Befund, der nicht ganz zu lesen ist', () => {
  it.each([
    ['einer Zahl als Kennung', { id: 7 }],
    ['ohne Kennung', {}],
    ['einer leeren Kennung', { id: '' }]
  ])('zählt mit seiner Schwere auch mit %s und hält sein Paket auf', (_, id) => {
    const state = see({
      findings: [{ ...id, package: 'offline', severity: 'P0', title: 'Kasse steht', owner: 'review' }]
    })
    expect(state.summary.status).toBe('Hakt')
    expect(state.packages[0]?.hold).toBe('Kasse steht (P0, Review)')
    for (const shown of everywhere(state)) expect(shown).toContain('Kasse steht')
  })

  it.each<[string, object]>([
    ['kein Objekt', { findings: ['P0: Kasse steht'] }],
    ['keine Liste', { findings: { K1: { severity: 'P0' } } }],
    ['eine Schwere, die kein Text ist', { findings: [{ id: 'K1', severity: 0 }] }],
    ['ein falscher Name der Liste', { befunde: [{ id: 'K1', severity: 'P0' }] }],
    ['ein falscher Name der Schwere', { findings: [{ id: 'K1', schwere: 'P0' }] }]
  ])('steht offen auf Seite, im Bericht und im Text: %s', (_, review) => {
    const state = see(review)
    expect(state.summary.status).toBe('Hakt')
    for (const shown of everywhere(state)) expect(shown).toContain('Nicht jeder Befund ist ganz zu lesen (Review)')
  })

  it('steht auch bei einem falschen Namen in lauf.json offen da', () => {
    const state = see({}, { befunde: [{ id: 'K1', severity: 'P0' }] })
    expect([state.summary.status, state.summary.stuckPrinted[0]]).toEqual([
      'Hakt',
      expect.stringContaining('(Delivery Manager)')
    ])
  })

  it('gilt mit einem unbekannten Wort als Schwere oben als schwer', () => {
    const state = see({ findings: [{ id: 'K1', severity: 'p0', title: 'Kasse steht' }] })
    expect(state.summary.stuck).toEqual([
      'Von einem offenen Befund ist die Schwere nicht zu lesen; er gilt als schwer.'
    ])
  })

  it('macht aus lesbaren Befunden keinen Alarm', () => {
    const findings = [
      { id: 'K1', severity: 'P2', title: 'Klein', owner: 'review', package: 'offline' },
      { id: 'K2', state: 'in Arbeit' }
    ]
    expect(see({ findings }).summary).toMatchObject({ status: 'Läuft', stuck: [] })
  })
})

it('maskiert Befundtitel, Fragen und Hinweise in der Kurzfassung auf Seite und Bericht', () => {
  const evil = '<img src=x onerror=alert(1)>'
  const state = see(
    { findings: [{ id: 'K1', package: 'offline', severity: 'P0', title: `Befund ${evil}`, owner: 'review' }] },
    { questions: [{ id: 'f', text: `Frage ${evil}?`, short: `Kurz ${evil}`, blocks: `Halt ${evil}` }] }
  )
  expect(state.summary.stuck[0]).toContain(evil)
  for (const html of [toHtml(state), toHtml(state, { print: true })]) {
    const brief = /<section class="brief"[\s\S]*?<\/section>/.exec(html)?.[0] ?? ''
    for (const word of ['Befund', 'Kurz', 'Halt']) expect(brief).toContain(`${word} &lt;img src=x`)
    expect(html).not.toContain('<img')
  }
})

describe('Der Prozess ohne jede Quelle', () => {
  const lead = [
    shot(0, {}),
    shot(1, { departments: [{ id: 'bau', title: 'Bau', ...BUILD }], packages: [building('offline')] })
  ]
  const seen = (content: object | string | null): Process =>
    processIn({ now: at(2), lead, files: { [BUILD_KEY]: [{ at: at(1), content }] } })
  const metric = (process: Process, id: string) => process.metrics.find((one) => one.id === id)
  const line = (process: Process, label: string) =>
    processLines(viewOf(process)).find((one) => one.startsWith(`- ${label}`))

  it('nennt keine Null zu schweren Befunden, Fragen und Prüfung, solange eine Datei fehlt', () => {
    const process = seen(null)
    for (const id of ['severe', 'user', 'review', 'recheck'])
      expect(metric(process, id)).toMatchObject({ word: 'noch keine Aussage', doubt: 'missing-source' })
    expect(line(process, 'Alter schwerer Befunde')).toBe(
      '- Alter schwerer Befunde: noch keine Aussage (nicht jede Laufdatei ist ganz zu lesen). keine zu sehen'
    )
    expect(process.health.open).toContain('severe')
    expect(processLines(viewOf(process))).toContain('- Zurück in die Behebung: keine Runde zu sehen')
    expect(viewOf(process, { print: true }).loop).toBe('Zurück in die Behebung: keine Runde zu sehen')
  })

  it('nennt die Null wieder, sobald jede Datei zu lesen ist', () => {
    const process = seen({ updated: at(1) })
    expect(metric(process, 'severe')).toMatchObject({ word: 'läuft', empty: true })
    expect(viewOf(process).loop).toBe('Bisher musste nichts zurück in die Behebung')
  })

  it('zweifelt nur an den Befunden, wenn nur einer davon nicht zu lesen ist', () => {
    const process = seen({ updated: at(1), findings: ['P0'] })
    expect(metric(process, 'severe')?.doubt).toBe('missing-source')
    expect(metric(process, 'user')?.doubt).toBeUndefined()
  })

  it('hält eine Meldung aus der Zukunft nicht für frisch, eine Uhr, die wenig vorgeht, schon', () => {
    const process = seen({ updated: at(20) })
    expect(metric(process, 'departments')).toMatchObject({ word: 'noch keine Aussage', doubt: 'future-report' })
    expect(line(process, 'Fachbereiche')).toContain('Uhrzeit in der Zukunft: Bau')
    expect(viewOf(process).sentence).toContain('Letzte Meldung in der Zukunft: Bau.')
    expect(metric(seen({ updated: at(2.2) }), 'departments')?.word).toBe('läuft')
  })
})

it('meldet auch in „Auffällig“ eine Uhrzeit aus der Zukunft, bei Fachbereich und Kurzfassung', () => {
  const late = '2026-01-06T12:00:00Z'
  const run = runOf({ title: 'Kasse', summary: { updated: late } })
  const state = overview(run, [file('bau', { updated: late })], { now: NOW })
  expect(state.warnings).toEqual([
    'bau: nennt als letzten Stand eine Uhrzeit in der Zukunft; ob noch jemand arbeitet, ist nicht zu sehen',
    'Die Kurzfassung nennt eine Uhrzeit in der Zukunft; wie alt sie ist, ist nicht zu sehen'
  ])
  expect(state.warningsPrinted).toHaveLength(1)
})

describe('Kontingent und vereinbarte Grenzen', () => {
  const RESETS = '2026-01-08T12:00:00Z'
  const point = (time: string, used: number, more: object = {}) => ({
    ...{ account: 'Claude', minutes: 10080, at: `2026-01-05T${time}:00Z`, used, resets: RESETS },
    ...more
  })
  const quota = (points: object[], more: object = {}, now = NOW) =>
    overview(runOf({ title: 'Kasse', summary, quota: { version: 1, measurements: points }, ...more }), [], { now })
  /** Ein Ereignis, wie `list_events` es liefert, mit so viel Prozent der Woche. */
  const week = (used: number) => ({
    type: 'rate_limit_event',
    created_at: '2026-01-05T11:00:00Z',
    rate_limit_info: { unifiedWindows: { seven_day: { utilization: used / 100, resetsAt: Date.parse(RESETS) / 1000 } } }
  })
  const plain = (texts: readonly string[]) => texts.map((one) => one.replaceAll('\u00A0', ' '))

  it.each([['10:01'], ['09:59']])(
    'bleibt leer, bis es sich zurücksetzt, auch mit der letzten Messung um %s',
    (time) => {
      const state = quota([point(time, 100)], { quotaLimit: 85 })
      expect(state.summary.status).toBe('Hakt')
      expect(plain(state.summary.stuck)[0]).toBe(
        'Dein Kontingent „Claude, 7 Tage“ ist leer, zurückgesetzt wird es erst am 8.1. um 12:00 UTC. Die vereinbarte Grenze von 85 % der Woche ist erreicht: Es beginnt nichts Neues, Begonnenes wird fertig.'
      )
    }
  )

  it('hebt „leer“ erst mit dem Zurücksetzen auf, ohne bekannten Zeitpunkt nach der ganzen Länge des Fensters', () => {
    const status = (points: object[], now: string) => quota(points, { staleHours: 999 }, Date.parse(now)).summary.status
    expect(status([point('10:00', 100)], '2026-01-08T11:59:00Z')).toBe('Hakt')
    expect(status([point('10:00', 100)], '2026-01-08T12:00:00Z')).toBe('Läuft')
    expect(status([point('10:00', 100, { resets: null })], '2026-01-12T09:59:00Z')).toBe('Hakt')
    expect(status([point('10:00', 100, { resets: null })], '2026-01-12T10:00:00Z')).toBe('Läuft')
  })

  it('macht auch aus „reicht nicht“ kein Grün, nur weil niemand mehr misst', () => {
    const points = [point('06:00', 20), point('09:00', 60)]
    const state = quota(points)
    expect(state.summary.status).toBe('Hakt')
    expect(plain(state.summary.stuck)[0]).toBe(
      'Dein Kontingent „Claude, 7 Tage“ reichte bei der letzten Messung um 09:00 UTC nicht, eine neuere fehlt, zurückgesetzt wird es erst am 8.1. um 12:00 UTC.'
    )
  })

  it.each([[NOW], [Date.parse('2026-01-06T12:00:00Z')]])(
    'sagt ab der Grenze überall, dass nichts Neues beginnt, auch bei alter Messung (%i)',
    (now) => {
      const state = quota([point('12:00', 92)], { quotaLimit: 85 }, now)
      expect(state.summary.status).toBe('Hakt')
      for (const shown of everywhere(state))
        expect(shown.replaceAll('\u00A0', ' ')).toContain(
          'Die vereinbarte Grenze von 85 % der Woche ist erreicht: Es beginnt nichts Neues, Begonnenes wird fertig.'
        )
    }
  )

  it('nennt die Vorgabe nicht vereinbart, wenn niemand eine Grenze eingetragen hat', () => {
    const reached =
      'Die übliche Grenze von 85 % der Woche (Vorgabe, nicht vereinbart) ist erreicht: Es beginnt nichts Neues, Begonnenes wird fertig.'
    const ahead = 'Die übliche Grenze von 85 % der Woche (Vorgabe, nicht vereinbart) ist voraussichtlich vor'
    for (const [points, said] of [
      [[point('12:00', 92)], reached],
      [[point('07:00', 10), point('12:00', 16)], ahead]
    ] as const)
      for (const shown of plain(everywhere(quota([...points])))) {
        expect(shown).toContain(said)
        expect(shown).not.toContain('vereinbarte Grenze')
      }
  })

  it('nimmt die Grenze aus lauf.json und nur für die Woche', () => {
    expect(quota([point('12:00', 84)]).summary.stuck).toEqual([])
    expect(quota([point('12:00', 85)]).summary.stuck).toHaveLength(1)
    expect(quota([point('12:00', 92)], { quotaLimit: 95 }).summary.stuck).toEqual([])
    expect(quota([point('12:00', 60)], { quotaLimit: 60 }).summary.stuck).toHaveLength(1)
    expect(quota([point('12:00', 92, { minutes: 300 })]).summary.stuck).toEqual([])
  })

  it.each<[string, number, number, string]>([
    ['sicher', 10, 16, 'ist voraussichtlich vor dem Zurücksetzen erreicht, frühestens am 7.1. um 12:55 UTC'],
    [
      'nur beim schnelleren Tempo',
      10,
      14,
      'kann schon vor dem Zurücksetzen erreicht sein, frühestens am 8.1. um 10:30 UTC'
    ]
  ])('warnt, wenn die Prognose sie vor dem Zurücksetzen erreicht: %s', (_, first, last, sentence) => {
    const state = quota([point('07:00', first), point('12:00', last)], { quotaLimit: 85 })
    const text = `Kontingent „Claude, 7 Tage“: Die vereinbarte Grenze von 85 % der Woche ${sentence}. Ab dann beginnt nichts Neues.`
    expect(plain(state.warningsPrinted)).toContain(text)
    for (const shown of everywhere(state)) expect(shown.replaceAll('\u00A0', ' ')).toContain(text)
  })

  it.each([
    ['12:00', ''],
    ['12:02', ', die letzte Messung ist von 10:01 UTC']
  ])('warnt weiter, wenn niemand mehr misst, und nennt dann die Messung: %s', (time, measured) => {
    const points = [point('12:00', 10, { at: '2026-01-02T12:00:00Z' }), point('10:01', 51)]
    const state = quota(points, { quotaLimit: 85 }, Date.parse(`2026-01-05T${time}:00Z`))
    const text = `Kontingent „Claude, 7 Tage“: Die vereinbarte Grenze von 85 % der Woche ist voraussichtlich vor dem Zurücksetzen erreicht, frühestens am 7.1. um 17:51 UTC${measured}. Ab dann beginnt nichts Neues.`
    expect(plain(state.warningsPrinted)).toEqual([text])
    for (const shown of everywhere(state)) expect(shown.replaceAll('\u00A0', ' ')).toContain(text)
  })

  it.each([[RESETS], [null]])('nennt eine gesetzte Grenze nach dem Zurücksetzen ungeprüft (%s)', (resets) => {
    const old = point('10:00', 92, { resets })
    const warned = (points: object[], more: object, now: string) =>
      plain(quota(points, more, Date.parse(now)).warningsPrinted).filter((one) => one.includes('Grenze'))
    const text =
      'Die Grenze des Kontingents „Claude, 7 Tage“ ist nicht geprüft: Seit dem Zurücksetzen fehlt eine Messung'
    expect(warned([old], { quotaLimit: 85 }, '2026-01-12T10:00:00Z')).toEqual([text])
    expect(warned([old], { quotaLimit: 85 }, '2026-01-08T11:59:00Z')).toEqual([])
    expect(warned([old], {}, '2026-01-12T10:00:00Z')).toEqual([])
    const other = point('10:00', 5, { account: 'Codex', at: '2026-01-12T09:59:00Z', resets: '2026-01-19T00:00:00Z' })
    expect(warned([old, other], { quotaLimit: 85 }, '2026-01-12T10:00:00Z')).toEqual([text])
  })

  it('warnt nicht, wenn sie bis zum Zurücksetzen nicht erreicht wird, nennt sie aber', () => {
    const state = quota([point('07:00', 10), point('12:00', 11)])
    expect(state.warnings).toEqual([])
    expect(plain([toText(state)])[0]).toContain('Ab 85 % der Woche beginnt nichts Neues.')
  })

  it.each([
    [74, undefined],
    [
      75,
      'Drei Viertel der vereinbarten Kosten sind erreicht, 75,00 $ von 100,00 $: Es beginnt nichts Neues, Begonnenes wird fertig.'
    ],
    [100, 'Die vereinbarten Kosten sind erreicht, 100,00 $ von 100,00 $: Alles hält an, bis du im Chat entscheidest.']
  ])('hält die vereinbarten Kosten nach: %i $', (usd, sentence) => {
    const costs = [{ session: 'a', at: updated, usd }]
    const state = overview(runOf({ title: 'K', summary, costLimit: 100, quota: { version: 1, costs } }), [], {
      now: NOW
    })
    expect(plain(state.summary.stuck)).toEqual(sentence ? [sentence] : [])
    expect(state.summary.stuckPrinted.join(' ')).not.toContain(' du ')
    expect(
      overview(runOf({ title: 'K', summary, costLimit: 100, cost: { usd } }), [], { now: NOW }).summary.status
    ).toBe(sentence ? 'Hakt' : 'Läuft')
  })

  it('nennt eine vereinbarte Grenze ohne Messung ungeprüft', () => {
    const state = overview(runOf({ title: 'K', summary, costLimit: 100, quotaLimit: 85 }), [], { now: NOW })
    expect(state.warningsPrinted).toEqual([
      'Die Grenze des Kontingents ist nicht geprüft: Zur Woche fehlt eine Messung',
      'Die Grenze der Kosten ist nicht geprüft: Es sind keine Kosten eingetragen'
    ])
  })

  it('setzt beide Grenzen mit „vorhaben“, weist Unsinn ab und sagt sie beim Eintragen', async () => {
    const { call, read, root } = workshop({ title: 'K', summary })
    expect((await call(['vorhaben', '--wochengrenze', '70', '--kostengrenze', '400'])).exitCode).toBe(0)
    expect(read()).toMatchObject({ quotaLimit: 70, costLimit: 400 })
    expect((await call(['vorhaben', '--wochengrenze', '101'])).err).toContain('Prozent von 1 bis 100')
    expect((await call(['vorhaben', '--kostengrenze', '0'])).err).toContain('Zahl über 0')
    expect(read()).toMatchObject({ quotaLimit: 70, costLimit: 400 })
    await writeFile(join(root, 'e.json'), JSON.stringify(week(75)))
    const agreed = 'Die vereinbarte Grenze von 70 % der Woche ist erreicht: Es beginnt nichts Neues'
    expect(plain([(await call(['kontingent', 'e.json'])).out])[0]).toContain(agreed)
  })

  it('nennt beim Eintragen ohne gesetzte Grenze die Vorgabe', async () => {
    const { call, root } = workshop({ title: 'K', summary })
    await writeFile(join(root, 'e.json'), JSON.stringify(week(90)))
    const usual = 'Die übliche Grenze von 85 % der Woche (Vorgabe, nicht vereinbart) ist erreicht'
    expect(plain([(await call(['kontingent', 'e.json'])).out])[0]).toContain(usual)
  })
})
