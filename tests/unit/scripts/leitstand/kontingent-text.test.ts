// Die Sätze zum Kontingent: aus Vorlagen, mit und ohne Anrede, gleich auf jedem Rechner.
import { execFileSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'
import type { Measurement } from '@scripts/leitstand/kontingent.ts'
import {
  accountNote,
  costSentence,
  noticeSentence,
  quotaTexts,
  stuckSentences
} from '@scripts/leitstand/kontingent-text.ts'
import { quotaForecast } from '@scripts/leitstand/prognose.ts'

const DAY = '2026-01-05T'
const NOW = Date.parse(`${DAY}12:00:00Z`)
const point = (time: string, used: number, part: Partial<Measurement> = {}): Measurement => ({
  account: 'Claude',
  minutes: 10080,
  at: `${DAY}${time}:00Z`,
  used,
  resets: '2026-01-06T18:00:00Z',
  ...part
})
const texts = (measurements: Measurement[], built: string[] = [], open?: number, now = NOW) => {
  const [state] = quotaForecast({ measurements }, { now, built, ...(open !== undefined && { open }) })
  if (!state) throw new Error('kein Fenster')
  const said = quotaTexts(state, now)
  // Die Reichweite in einem Zug: erst je Ticket, dann für alle offenen.
  return { state, ...said, reach: [said.reach, said.need].filter(Boolean).join(' ') || undefined }
}
/** Feste Leerzeichen lesen sich im Test wie andere. */
const plain = (text: string | undefined) => text?.replaceAll('\u00A0', ' ')
const today = { resets: `${DAY}18:00:00Z` }

describe('Prognose als Satz', () => {
  it('nennt Stand, Prognose, Tempo und Grundlage', () => {
    const all = texts([point('08:00', 20, today), point('12:00', 40, today)])
    expect(plain(all.title)).toBe('Claude, 7 Tage')
    expect(plain(all.figures)).toBe('40 % verbraucht, 60 % übrig, Stand 12:00 UTC. Zurückgesetzt wird um 18:00 UTC.')
    expect(plain(all.forecast)).toBe('Beim Zurücksetzen sind voraussichtlich 68 bis 72 % verbraucht.')
    expect(plain(all.basis)).toBe(
      'Grundlage: 2 Messungen von 08:00 bis 12:00 UTC, 4,7 bis 5,3 Prozentpunkte je Stunde. Für die letzten zwei Stunden allein reichen die Messungen nicht. Unsicher: Gemessen sind erst 4 Stunden, hochgerechnet wird über 6.'
    )
    expect(plain(all.reach)).toBe(
      'Wie viele Tickets der Rest trägt, lässt sich ab 5 gebauten Tickets im gemessenen Zeitraum schätzen, bisher sind es 0.'
    )
  })

  it('nennt beide Tempos und den Tag, wo es nicht heute ist', () => {
    const all = texts([point('06:00', 20), point('10:00', 22), point('12:00', 32)])
    expect(plain(all.figures)).toContain('Zurückgesetzt wird am 6.1. um 18:00 UTC.')
    expect(plain(all.basis)).toBe(
      'Grundlage: 3 Messungen von 06:00 bis 12:00 UTC, 1,8 bis 2,2 Prozentpunkte je Stunde, in den letzten zwei Stunden (ab 10:00 UTC) 4,5 bis 5,5. Unsicher: Gemessen sind erst 6 Stunden, hochgerechnet wird über 30.'
    )
  })

  it('sagt, wann es leer ist und wann es leer sein kann', () => {
    const out = texts([point('08:00', 40, today), point('12:00', 80, today)])
    expect(plain(out.forecast)).toBe(
      'Voraussichtlich leer zwischen 13:54 und 14:07 UTC, also vor dem Zurücksetzen um 18:00 UTC.'
    )
    const may = texts([point('08:00', 16, today), point('12:00', 50, today)])
    expect(plain(may.forecast)).toBe(
      'Es kann knapp werden: frühestens um 17:39 UTC leer, beim langsameren Tempo sind beim Zurücksetzen 99 % verbraucht.'
    )
    expect(plain(texts([point('12:00', 100, today)]).forecast)).toBe('Leer bis zum Zurücksetzen um 18:00 UTC.')
    expect(plain(texts([point('12:00', 100, { ...today, overage: true })]).forecast)).toBe(
      'Leer bis zum Zurücksetzen um 18:00 UTC. Es läuft über zusätzlich gekauftes Kontingent weiter.'
    )
    expect(plain(texts([point('12:00', 100, { resets: null })]).forecast)).toBe('Leer.')
  })

  it('stellt nicht als Zukunft dar, was seit der letzten Messung schon geschehen sein kann', () => {
    const measurements = [point('10:00', 50, today), point('12:00', 95, today)]
    const at = (time: string) => {
      const now = Date.parse(`${DAY}${time}:00Z`)
      const { state, forecast } = texts(measurements, [], undefined, now)
      return [plain(forecast), plain(stuckSentences([state], now, 'neutral')[0])]
    }
    expect(at('13:50')).toEqual([
      'Voraussichtlich schon leer, seit spätestens 12:15 UTC. Die letzte Messung ist von 12:00 UTC.',
      'Das Kontingent „Claude, 7 Tage“ ist beim gemessenen Tempo schon leer, zurückgesetzt wird es erst um 18:00 UTC.'
    ])
    expect(at('12:13')).toEqual([
      'Voraussichtlich schon jetzt oder spätestens um 12:15 UTC leer. Die letzte Messung ist von 12:00 UTC.',
      'Das Kontingent „Claude, 7 Tage“ ist beim gemessenen Tempo spätestens um 12:15 UTC leer, zurückgesetzt wird es erst um 18:00 UTC.'
    ])
    const may = texts(
      [point('10:00', 97, today), point('12:00', 98, today)],
      [],
      undefined,
      Date.parse(`${DAY}13:55:00Z`)
    )
    expect(plain(may.forecast)).toBe(
      'Es kann knapp werden: beim schnelleren Tempo schon leer, beim langsameren Tempo sind beim Zurücksetzen 98 % verbraucht. Die letzte Messung ist von 12:00 UTC.'
    )
  })

  it('warnt auch unter „Wo es hakt“, wenn eine halbe Stunde über Stunden hochgerechnet ist', () => {
    const { state } = texts([point('11:30', 40), point('12:00', 45)])
    expect(plain(stuckSentences([state], NOW, 'du')[0])).toBe(
      'Dein Kontingent „Claude, 7 Tage“ ist beim gemessenen Tempo zwischen 16:32 und 18:57 UTC leer, zurückgesetzt wird es erst am 6.1. um 18:00 UTC. Unsicher: Gemessen sind erst 0,5 Stunden, hochgerechnet wird über 6,9.'
    )
  })

  it('sagt „ausgeschöpft“ statt „leer“, wenn der Anbieter vor 100 % ablehnt', () => {
    const { state, forecast } = texts([point('12:00', 99, { ...today, limited: true })])
    expect(plain(forecast)).toBe('Ausgeschöpft, der Anbieter lehnt ab bis zum Zurücksetzen um 18:00 UTC.')
    expect(plain(stuckSentences([state], NOW, 'du')[0])).toContain('ist ausgeschöpft, zurückgesetzt')
  })

  it.each<[string, Measurement[], string, string]>([
    [
      'zwei Abos',
      [
        point('09:00', 20),
        point('10:00', 70, { resets: '2026-01-08T09:00:00Z' }),
        point('11:00', 71, { resets: '2026-01-08T09:00:00Z' }),
        point('12:00', 40)
      ],
      '12:00',
      'Keine Prognose, die Messungen nennen abwechselnd verschiedene Zurücksetzen. Vermutlich stehen zwei Abos unter einem Namen.'
    ],
    ['eine', [point('12:00', 40)], '12:00', 'Noch keine Prognose, eine Messung um 12:00 UTC.'],
    [
      'zu kurz',
      [point('11:40', 40), point('12:00', 41)],
      '12:00',
      'Noch keine Prognose, die 2 Messungen liegen weniger als 30 Minuten auseinander.'
    ],
    [
      'veraltet',
      [point('08:00', 40)],
      '12:00',
      'Keine Prognose, die letzte Messung um 08:00 UTC ist älter als zwei Stunden.'
    ],
    [
      'abgelaufen',
      [point('10:00', 40, { resets: `${DAY}11:00:00Z` })],
      '12:00',
      'Keine Prognose, seit dem Zurücksetzen um 11:00 UTC gibt es keine Messung.'
    ],
    [
      'ohne Zurücksetzen',
      [point('10:00', 40, { resets: null }), point('12:00', 50, { resets: null })],
      '12:00',
      'Keine Prognose, die Quelle nennt kein Zurücksetzen.'
    ],
    [
      'nach einem Rückgang',
      [point('10:00', 40), point('12:00', 10)],
      '12:00',
      'Noch keine Prognose, eine Messung um 12:00 UTC. Der Wert ist zwischendurch gefallen; gerechnet wird ab 12:00 UTC.'
    ]
  ])('sagt, warum es keine gibt: %s', (_, measurements, now, sentence) => {
    expect(plain(texts(measurements, [], undefined, Date.parse(`${DAY}${now}:00Z`)).forecast)).toBe(sentence)
  })
  it('sagt bei veralteten Messungen, dass die Zahlen alt sind', () => {
    const now = Date.parse('2026-01-06T09:00:00Z')
    expect(plain(texts([point('08:00', 40)], [], undefined, now).figures)).toBe(
      'Am 5.1. um 08:00 UTC waren 40 % verbraucht und 60 % übrig.'
    )
  })
})

describe('Reichweite als Satz', () => {
  const built = ['09:00', '09:10', '09:20', '09:30', '09:40'].map((time) => `${DAY}${time}:00Z`)
  it('nennt sich grobe Schätzung, mit Tickets und vollen Kontingenten', () => {
    expect(plain(texts([point('08:00', 20), point('12:00', 40)], built, 1500).reach)).toBe(
      'Grobe Schätzung aus 5 gebauten Tickets: 3,8 bis 4,2 Prozentpunkte je Ticket, samt allem, was sonst auf dem Konto lief. Bei gleichem Verbrauch trägt der Rest noch 14 bis 15 Tickets. Für die 1.500 offenen Tickets braucht es grob 57 bis 63 volle Kontingente.'
    )
    expect(plain(texts([point('08:00', 20), point('12:00', 21)], built, 1).reach)).toBe(
      'Grobe Schätzung aus 5 gebauten Tickets: 0 bis 0,4 Prozentpunkte je Ticket, samt allem, was sonst auf dem Konto lief. Bei gleichem Verbrauch trägt der Rest noch mindestens 196 Tickets. Für das eine offene Ticket braucht es grob höchstens 0,1 volle Kontingente.'
    )
  })
  it('rundet nach außen, statt „0 Prozentpunkte je Ticket“ zu behaupten', () => {
    const many = Array.from({ length: 30 }, () => `${DAY}09:00:00Z`)
    expect(plain(texts([point('08:00', 20), point('12:00', 20)], many).reach)).toContain(
      '0 bis 0,1 Prozentpunkte je Ticket'
    )
    expect(plain(texts([point('08:00', 20), point('12:00', 20)], built, 500).reach)).toContain(
      'höchstens 1 volles Kontingent'
    )
  })
  it('schweigt, wo schon die Prognose den Grund nennt, und wenn nichts offen ist', () => {
    expect(texts([point('12:00', 40)], built, 3).reach).toBeUndefined()
    expect(texts([point('08:00', 20), point('12:00', 40)], built, 0).reach).not.toContain('offen')
  })
})

describe('Was daneben steht', () => {
  const all = [
    ...[point('08:00', 40, today), point('12:00', 80, today)],
    point('12:00', 100, { account: 'Codex' }),
    point('12:00', 1, { minutes: 300 })
  ]
  const states = quotaForecast({ measurements: all }, { now: NOW, built: [] })

  it('meldet nur Kontingente, die nicht reichen, mit und ohne Anrede', () => {
    expect(stuckSentences(states, NOW, 'du').map(plain)).toEqual([
      'Dein Kontingent „Claude, 7 Tage“ ist beim gemessenen Tempo zwischen 13:54 und 14:07 UTC leer, zurückgesetzt wird es erst um 18:00 UTC.',
      'Dein Kontingent „Codex, 7 Tage“ ist leer, zurückgesetzt wird es erst am 6.1. um 18:00 UTC.'
    ])
    expect(stuckSentences(states, NOW, 'neutral')[0]).toMatch(/^Das Kontingent/u)
  })

  it('sagt, dass das Kontingent für das ganze Konto gilt', () => {
    expect(accountNote('du')).toBe(
      'Dein Kontingent gilt für das ganze Konto: Auch was du außerhalb dieses Vorhabens tust, zählt mit.'
    )
    expect(accountNote('neutral')).toBe(
      'Das Kontingent gilt für das ganze Konto: Auch Arbeit außerhalb dieses Vorhabens zählt mit.'
    )
  })

  it('nennt die Kosten als Listenpreis', () => {
    const costs = [
      { session: 'a', at: `${DAY}10:00:00Z`, usd: 1000.1 },
      { session: 'b', at: `${DAY}11:00:00Z`, usd: 0.2 }
    ]
    expect(plain(costSentence(costs, NOW))).toBe(
      '1.000,30 $ in 2 Sitzungen, Stand 11:00 UTC. Das ist der Wert nach Preisliste, keine Rechnung.'
    )
    expect(plain(costSentence(costs.slice(0, 1), NOW))).toBe(
      '1.000,10 $ in einer Sitzung, Stand 10:00 UTC. Das ist der Wert nach Preisliste, keine Rechnung.'
    )
    expect(costSentence([], NOW)).toBeUndefined()
    expect(costSentence(costs, Date.parse(`${DAY}10:30:00Z`))).toBe(costSentence(costs.slice(0, 1), NOW))
  })

  it('macht aus jedem Hinweis des Lesers einen Satz', () => {
    expect(noticeSentence({ source: 'a.json', reason: 'unknown-window', detail: 'ten_day', count: 2 })).toBe(
      'a.json: Fenster unbekannt (ten_day), 2-mal'
    )
    expect(noticeSentence({ source: 'a.json', reason: 'not-available', count: 1 })).toBe(
      'a.json: In der Cloud nennt get_usage kein Kontingent; nimm list_events mit kinds ["rate_limit_event"]'
    )
  })
})

it('rechnet und schreibt in jeder Zeitzone und Sprache dasselbe', () => {
  const module = (name: string) => JSON.stringify(new URL(`../../../../scripts/leitstand/${name}`, import.meta.url))
  const measurements = [point('08:00', 40), point('09:00', 42), point('11:00', 60), point('11:50', 71)]
  const program = `
    const { quotaForecast } = await import(${module('prognose.ts')})
    const text = await import(${module('kontingent-text.ts')})
    const states = quotaForecast(${JSON.stringify({ measurements })}, { now: ${NOW}, built: [], open: 1234 })
    const costs = [{ session: 'a', at: '${DAY}10:00:00Z', usd: 1234.5 }]
    console.log(new Date(${NOW}).getHours() + '\\n' + JSON.stringify([states, states.map((one) => text.quotaTexts(one, ${NOW})),
      text.stuckSentences(states, ${NOW}, 'du'), text.costSentence(costs, ${NOW})]))`
  const run = (TZ: string, language: string) => {
    const env = { ...process.env, TZ, LANG: language, LC_ALL: language, NODE_OPTIONS: '' }
    const out = execFileSync(process.execPath, ['--input-type=module', '-e', program], { encoding: 'utf8', env })
    const [hour, result] = out.split('\n')
    return { hour, result }
  }
  const [berlin, kiritimati, again] = [
    run('Europe/Berlin', 'de_DE.UTF-8'),
    run('Pacific/Kiritimati', 'ar_EG.UTF-8'),
    run('Europe/Berlin', 'de_DE.UTF-8')
  ]
  expect(kiritimati.hour).not.toBe(berlin.hour)
  expect(kiritimati.result).toBe(berlin.result)
  expect(again).toEqual(berlin)
  expect(berlin.result).toContain('1.234,50')
})
