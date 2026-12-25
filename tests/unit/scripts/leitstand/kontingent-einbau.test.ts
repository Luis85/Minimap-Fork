// Der Befehl `kontingent` und was Seite, PDF und Text aus den Messungen machen.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { overview } from '@scripts/leitstand/rechnen.ts'
import { toHtml } from '@scripts/leitstand/seite.ts'
import { toText } from '@scripts/leitstand/text.ts'
import { file, NOW, runOf, updated, workshop } from './leitstand.testutil.ts'

const RESETS = '2026-01-05T18:00:00Z'
const event = (at: string, used: number) => ({
  type: 'rate_limit_event',
  created_at: at,
  rate_limit_info: { unifiedWindows: { seven_day: { utilization: used / 100, resetsAt: Date.parse(RESETS) / 1000 } } }
})
const session = (id: string, usd: number) => ({
  id,
  updated_at: '2026-01-05T11:00:00Z',
  external_metadata: { usage: { cost_usd: usd } }
})
const EVENTS = { data: [event('2026-01-05T08:00:00Z', 20), event('2026-01-05T11:00:00Z', 50)], has_more: true }
const RUN = {
  title: 'Kasse',
  cost: { usd: 99 },
  departments: [{ id: 'bau', title: 'Bau', updated, session: 'https://claude.ai/code/session_eins?x=1' }]
}

function shop(run: object = RUN) {
  const place = workshop(run)
  const put = (name: string, value: unknown) => writeFileSync(join(place.root, name), JSON.stringify(value))
  return { ...place, put }
}

describe('Der Befehl kontingent', () => {
  it('trägt Messungen und Kosten je Fachbereich ein und ersetzt die von Hand geführte Zahl', async () => {
    const { call, put, read } = shop()
    put('ereignisse.json', EVENTS)
    put('sitzungen.json', [session('session_eins', 12.5), session('session_zwei', 3)])
    const { out, err, exitCode } = await call(['kontingent', 'ereignisse.json', 'sitzungen.json'])
    expect([err, exitCode]).toEqual(['', 0])
    expect(out).toContain('Gelesen: 2 Messungen, 2 Sitzungen mit Kosten.')
    expect(out).toContain('Claude, 7\u00A0Tage: 50\u00A0% verbraucht')
    expect(out).toContain('Kosten je Fachbereich: Bau 12,50 $.')
    expect(out).toContain('Ohne Fachbereich: eine Sitzung (3 $).')
    expect(out).toContain('Von Hand geführte Kosten (99 $) entfernt')
    expect(out).toContain('ereignisse.json: Es gibt ältere Ereignisse.')
    const written = read()
    expect(written.cost).toBeUndefined()
    expect(written.quota.measurements).toHaveLength(2)
    expect(written.quota.costs.map((one: { department?: string }) => one.department).toSorted()).toEqual([
      'bau',
      undefined
    ])
    expect(JSON.stringify(written.quota)).not.toContain('session_')
  })

  it('ändert beim zweiten Mal nichts und behält den Fachbereich, wenn er eine neue Sitzung beginnt', async () => {
    const { call, put, text, read } = shop()
    put('alles.json', [EVENTS, session('session_eins', 12.5)])
    await call(['kontingent', 'alles.json'])
    const once = text()
    await call(['kontingent', 'alles.json'])
    expect(text()).toBe(once)
    await call(['fachbereich', 'bau', '--sitzung', 'https://claude.ai/code/session_neu'])
    put('neu.json', [session('session_eins', 14), session('session_neu', 1)])
    expect((await call(['kontingent', 'neu.json'])).out).toContain('Kosten je Fachbereich: Bau 15 $.')
    expect(read().quota.costs).toHaveLength(2)
  })

  it('sagt in der Cloud mit einem Satz, dass get_usage kein Kontingent nennt, ohne Fehler', async () => {
    const { call, put, text } = shop()
    const before = text()
    put('usage.json', { type: 'control_response', response: { response: { rate_limits_available: false } } })
    const { err, exitCode } = await call(['kontingent', 'usage.json'])
    expect(exitCode).toBe(0)
    expect(err).toContain('In der Cloud nennt get_usage kein Kontingent')
    expect(text()).toBe(before)
  })

  it('nimmt für get_usage den Zeitpunkt aus --jetzt und den Namen aus --abo', async () => {
    const { call, put, read } = shop()
    const limits = { five_hour: { utilization: 25, resets_at: '2026-01-05T09:00:00Z' } }
    put('usage.json', {
      type: 'control_response',
      response: {
        request_id: 'quota',
        subtype: 'success',
        response: { rate_limits_available: true, rate_limits: limits }
      }
    })
    await call(['kontingent', 'usage.json', '--jetzt', '2026-01-05T07:00:00Z', '--abo', 'Zweites Abo'])
    expect(read().quota.measurements).toMatchObject([{ account: 'Zweites Abo', at: '2026-01-05T07:00:00Z' }])
  })

  it('erkennt eine Seite ohne Treffer, wie list_events sie liefert, und sagt, wie es weitergeht', async () => {
    const { call, put, text } = shop()
    const before = text()
    put('leer.json', { ccr: { has_more: true, first_id: 'a1', last_id: 'b2' } })
    const { out, err, exitCode } = await call(['kontingent', 'leer.json'])
    expect([err, exitCode]).toEqual(['leer.json: auf dieser Seite steht kein passendes Ereignis', 1])
    expect(out).toContain('hol sie mit before_id gleich first_id')
    expect(text()).toBe(before)
  })

  it('ordnet Kosten auch bei einem Schrägstrich am Ende der Adresse zu und nennt, wessen Kosten fehlen', async () => {
    const departments = [
      { id: 'bau', title: 'Bau', updated, session: 'https://claude.ai/code/session_eins/?x=1' },
      { id: 'review', title: 'Review', updated }
    ]
    const { call, put } = shop({ ...RUN, departments })
    put('sitzung.json', session('session_eins', 12.5))
    const { out } = await call(['kontingent', 'sitzung.json'])
    expect(out).toContain('Kosten je Fachbereich: Bau 12,50 $.')
    expect(out).toContain('Noch ohne Kosten, die Summe ist darum zu klein: Review.')
  })

  it.each([
    ['einer Abfrage mit Schrägstrichen', 'session_eins?von=/liste/'],
    ['einem Anker', 'session_eins/#a/b'],
    ['mehreren Schrägstrichen am Ende', 'session_eins//'],
    // Wer an jedem Schrägstrich neu zu suchen beginnt, braucht hierfür viele Sekunden.
    ['endlos vielen Schrägstrichen', `${'/'.repeat(200_000)}session_eins`]
  ])('erkennt die Sitzung auch in einer Adresse mit %s', async (_, address) => {
    const departments = [{ id: 'bau', title: 'Bau', updated, session: `https://claude.ai/code/${address}` }]
    const { call, put } = shop({ ...RUN, departments })
    put('sitzung.json', session('session_eins', 12.5))
    expect((await call(['kontingent', 'sitzung.json'])).out).toContain('Kosten je Fachbereich: Bau 12,50 $.')
  })

  it('schreibt nichts und endet mit Exit 1, wenn keine Datei etwas nennt; ein falscher Aufruf mit 2', async () => {
    const { call, put, text } = shop()
    const before = text()
    put('leer.json', { hallo: 1 })
    expect(await call(['kontingent', 'leer.json'])).toMatchObject({
      exitCode: 1,
      err: expect.stringContaining('Form unbekannt')
    })
    expect((await call(['kontingent'])).exitCode).toBe(2)
    expect((await call(['kontingent', 'leer.json', '--abo', 'ich@example.org'])).exitCode).toBe(2)
    expect((await call(['kontingent', 'fehlt.json'])).exitCode).toBe(1)
    expect(text()).toBe(before)
  })

  it('nennt gebaute Tickets, deren Merge-Zeit fehlt', async () => {
    const strands = [{ title: 'S', total: 5, built: 3 }]
    const { call, put } = shop({ ...RUN, strands, builtAt: { 'k/01': '2026-01-05T09:00:00Z' } })
    put('ereignisse.json', EVENTS)
    expect((await call(['kontingent', 'ereignisse.json'])).out).toContain('Zu 2 gebauten Tickets fehlt die Merge-Zeit')
  })
})

describe('Das Kontingent auf Seite, PDF und im Text', () => {
  const measured = (at: string, used: number) => ({ account: 'Claude', minutes: 10080, at, used, resets: RESETS })
  const quotaOf = (first: number, last: number) => ({
    version: 1,
    measurements: [measured('2026-01-05T08:00:00Z', first), measured('2026-01-05T12:00:00Z', last)]
  })
  const see = (part: object, now = NOW) => overview(runOf({ title: 'Kasse', ...part }), [file('bau', {})], { now })

  it('fehlt ohne Messungen ganz', () => {
    const state = see({ strands: [{ title: 'S', total: 3 }] })
    expect(toHtml(state).split('<main>')[1]).not.toContain('Kontingent')
    expect(toText(state)).not.toContain('Kontingent')
  })

  it('steht gleich nach den Gesamtzahlen: Balken, Zahlen als Text, Grundlage und der Hinweis zum Konto', () => {
    const state = see({ quota: quotaOf(20, 40), strands: [{ title: 'Strang', total: 9, built: 0 }] })
    const html = toHtml(state)
    const places = ['class="sum"', '<h3>Kontingent</h3>', '<h3>Strang</h3>'].map((part) => html.indexOf(part))
    expect(places).toEqual(places.toSorted((a, b) => a - b))
    expect(places[0]).toBeGreaterThan(0)
    expect(html).toContain('<i class="u" style="left:0%;width:40%"></i>')
    expect(html).toContain(
      'aria-label="Claude, 7\u00A0Tage: 40 % verbraucht, beim Zurücksetzen voraussichtlich 68 bis 72 %"'
    )
    expect(html).toContain('Grundlage: 2 Messungen')
    expect(html).toContain('Dein Kontingent gilt für das ganze Konto')
    const print = toHtml(state, { print: true })
    expect(print).toContain('Das Kontingent gilt für das ganze Konto')
    expect(print).not.toContain('Dein Kontingent')
    expect(toText(state)).toMatch(/## Kontingent\n- Claude, 7.Tage: 40.% verbraucht/u)
  })

  it('erklärt unter dem Balken nur, was darin vorkommt', () => {
    const one = { version: 1, measurements: [measured('2026-01-05T11:30:00Z', 40)] }
    const html = toHtml(see({ quota: one }))
    expect(html).toContain('Noch keine Prognose, eine Messung um 11:30')
    expect(html).toContain('</i>bleibt übrig')
    expect(html).not.toContain('kann noch dazukommen')
  })

  it('zeigt eine alte Messung als alt und rechnet sie nicht weiter', () => {
    const html = toHtml(see({ quota: quotaOf(20, 40) }, Date.parse('2026-01-05T15:00:00Z')))
    expect(html).toContain('class="gauge old"')
    expect(html).toContain('</i>alter Stand')
    expect(html).toContain('eine neuere Messung fehlt')
    expect(html).not.toContain('class="s"')
  })

  it('stellt ein Kontingent, das nicht reicht, von selbst unter „Wo es hakt“, neben die Sätze der Leitung', () => {
    const state = see({ quota: quotaOf(20, 80), summary: { updated, stuck: ['Der Drucker fehlt.'] } })
    expect(state.summary.stuck).toHaveLength(2)
    expect(state.summary.stuck[0]).toBe('Der Drucker fehlt.')
    expect(state.summary.stuck[1]).toMatch(/^Dein Kontingent „Claude, 7.Tage“ ist beim gemessenen Tempo zwischen/u)
    expect(state.summary.stuckPrinted[1]).toMatch(/^Das Kontingent/u)
    expect(toHtml(state, { print: true })).not.toContain('Dein Kontingent')
    expect(see({ quota: quotaOf(20, 40) }).summary.stuck).toEqual([])
  })

  it('zeigt gemessene Kosten statt der von Hand geführten und je Fachbereich den Anteil', () => {
    const costs = [
      { session: 'a', at: '2026-01-05T11:00:00Z', usd: 10.1, department: 'bau' },
      { session: 'b', at: '2026-01-05T11:00:00Z', usd: 0.2 },
      { session: 'c', at: '2026-01-05T13:00:00Z', usd: 50, department: 'bau' }
    ]
    const state = see({ cost: { usd: 99 }, quota: { version: 1, costs } })
    const html = toHtml(state)
    expect(html).toContain(
      '<b>10,30 $</b><span>Verbrauch zu Listenpreisen</span><small>aus 2 Sitzungen, keine Rechnung'
    )
    expect(html).toContain('<small>Verbrauch zu Listenpreisen: 10,10 $</small>')
    expect(html).not.toContain('99')
    expect(toText(state)).toContain('10,30\u00A0$ in 2 Sitzungen')
  })

  it('behauptet ohne Merge-Zeiten nicht, es sei nichts gebaut', () => {
    const part = { quota: quotaOf(20, 40), strands: [{ title: 'S', total: 9, built: 6 }] }
    expect(toText(see(part))).not.toContain('bisher sind es 0')
    const builtAt = Object.fromEntries([1, 2, 3, 4, 5, 6].map((n) => [`k/0${n}`, `2026-01-05T09:0${n}:00Z`]))
    expect(toText(see({ ...part, builtAt }))).toContain('Grobe Schätzung aus 6 gebauten Tickets')
    expect(toText(see({ ...part, builtAt }))).toContain('Für die 3 offenen Tickets')
  })
})
