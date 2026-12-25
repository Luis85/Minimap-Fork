// Die Sätze der Kurzfassung mit Zahlen: aus Vorlagen, nie von Hand.
import { describe, expect, it } from 'vitest'
import { quotaBrief } from '@scripts/leitstand/kontingent-text.ts'
import { handNumbers } from '@scripts/leitstand/kurzfassung.ts'
import { quotaForecast } from '@scripts/leitstand/prognose.ts'
import { overview } from '@scripts/leitstand/rechnen.ts'
import { NOW, runOf, updated, workshop } from './leitstand.testutil.ts'

const whereOf = (milestones: object[], where: string[] = []) =>
  overview(runOf({ title: 'Kasse', summary: { updated, where }, strands: [{ title: 'S', milestones }] }), [], {
    now: NOW
  }).summary.where

describe('Fortschritt und Übertragenes', () => {
  it('stehen vor den Worten der Leitung', () => {
    const milestones = [
      { title: 'A', total: 2, built: 2, proven: 1 },
      { title: 'B', total: 1500 }
    ]
    expect(whereOf(milestones, ['Der Bon kommt als Nächstes.'])).toEqual([
      '2 von 1.502 Tickets sind gebaut, das sind 0\u00A0%, 1 davon belegt. Fertig gebaut ist 1 von 2 Meilensteinen.',
      'Im Hauptprojekt ist noch nichts angekommen.',
      'Der Bon kommt als Nächstes.'
    ])
  })

  it.each([
    [{ total: 40 }, ['Noch ist keines von 40 Tickets gebaut.']],
    [
      { total: 1, built: 1 },
      [
        '1 von 1 Ticket ist gebaut, das sind 100\u00A0%, belegt ist noch keines.',
        'Im Hauptprojekt ist noch nichts angekommen.'
      ]
    ],
    [
      { total: 4, delivered: 1 },
      ['1 von 4 Tickets ist gebaut, das sind 25\u00A0%, 1 davon belegt.', 'Im Hauptprojekt ist 1 Ticket angekommen.']
    ],
    [{ total: 0 }, []]
  ])('richten sich nach den Zahlen %j', (counts, sentences) => {
    expect(whereOf([{ title: 'A', ...counts }])).toEqual(sentences)
  })
})

it('nennt 100 % erst, wenn alles gebaut ist, und zählt auch Meilensteine ohne Tickets', () => {
  const [sentence] = whereOf([{ title: 'A', total: 1000, built: 999, proven: 0 }, { title: 'Später' }])
  expect(sentence).toBe(
    '999 von 1.000 Tickets sind gebaut, das sind 99\u00A0%, belegt ist noch keines. Von 2 Meilensteinen ist noch keiner fertig gebaut.'
  )
})

describe('Der Satz zum Kontingent', () => {
  const RESETS = '2026-01-05T18:00:00Z'
  const brief = (first: number, last: number, more: object[] = [], now = NOW) => {
    const one = (at: string, used: number) => ({ account: 'Claude', minutes: 10080, at, used, resets: RESETS })
    const measurements = [one('2026-01-05T08:00:00Z', first), one('2026-01-05T12:00:00Z', last), ...more]
    return quotaBrief(
      quotaForecast({ measurements } as Parameters<typeof quotaForecast>[0], { now, built: [] }),
      now
    )?.replaceAll('\u00A0', ' ')
  }

  it.each([
    [20, 40, 'sind 40 % verbraucht; bis zum Zurücksetzen um 18:00 UTC reicht es voraussichtlich.'],
    [20, 52, 'sind 52 % verbraucht; bis zum Zurücksetzen um 18:00 UTC kann es knapp werden.'],
    [20, 80, 'sind 80 % verbraucht; bis zum Zurücksetzen um 18:00 UTC reicht es voraussichtlich nicht.'],
    [20, 100, 'ist nichts mehr übrig, zurückgesetzt wird um 18:00 UTC.']
  ])('sagt bei %i und %i %%, ob es reicht', (first, last, sentence) => {
    expect(brief(first, last)).toBe(`Vom Kontingent „Claude, 7 Tage“ ${sentence}`)
  })

  it('sagt bei einer alten Messung, dass eine neuere fehlt', () => {
    expect(brief(20, 40, [], Date.parse('2026-01-05T16:00:00Z'))).toContain(
      'waren um 12:00 UTC 40 % verbraucht, eine neuere Messung fehlt.'
    )
  })

  it('nimmt von mehreren Fenstern das, das am ehesten leer ist', () => {
    const codex = { account: 'Codex', minutes: 300, at: '2026-01-05T12:00:00Z', used: 90, resets: RESETS }
    expect(brief(20, 40, [codex])).toBe('Vom Kontingent „Codex, 5 Stunden“ sind 90 % verbraucht, Stand 12:00 UTC.')
    expect(brief(20, 80, [codex])).toContain('„Claude, 7 Tage“')
  })
})

describe('Zahlen von Hand', () => {
  const found = (sentence: string, computes = { tickets: true, quota: true }) =>
    handNumbers(runOf({ title: 'Kasse', summary: { headline: sentence } }), computes).map(
      (line) => /: „(.*)“/u.exec(line)?.[1]
    )

  it.each([
    ['Der erste von sechs Meilensteinen ist gebaut.', ['sechs Meilensteinen']],
    ['Alle 45 offenen Tickets warten auf Ticket 15.', ['45 offenen Tickets']],
    ['Es sind 17 von 99 Tickets.', ['99 Tickets']],
    ['1.017 Tickets und 56 % der Woche', ['1.017 Tickets', '56 %']],
    ['Einundzwanzig Tickets', ['Einundzwanzig Tickets']]
  ])('meldet in „%s“ genau %j', (sentence, said) => expect(found(sentence)).toEqual(said))

  it.each([
    'Der erste Meilenstein ist gebaut.',
    'Dein Urteil in Ticket 15 fehlt.',
    'Umbau (#369) und Rahmen laufen, die Tickets warten.',
    'Zwei Drucker fehlen, 3 Leute helfen.',
    'Um 18:00 UTC geht es weiter.'
  ])('lässt „%s“ in Ruhe', (sentence) => expect(found(sentence)).toEqual([]))

  it('meldet nur, was das Werkzeug hier wirklich rechnet', () => {
    expect(found('Drei Tickets, 5 %.', { tickets: false, quota: false })).toEqual([])
    expect(found('Drei Tickets, 5 %.', { tickets: false, quota: true })).toEqual(['5 %'])
  })

  it('steht in `pruefen` und `bauen`, mit dem Feld, aber nicht auf der Seite', async () => {
    const costs = [{ session: 'a', at: updated, usd: 5 }]
    const { call } = workshop({
      title: 'Kasse',
      summary: { updated, where: ['Drei Tickets sind fertig.'], stuck: ['Es kostet 300 $.'] },
      strands: [{ title: 'S', total: 4, built: 3 }],
      cost: { usd: 300 },
      quota: { version: 1, costs }
    })
    const { out, exitCode } = await call(['pruefen'])
    expect(exitCode).toBe(0)
    expect(out.split('\n')).toEqual([
      'Kurzfassung, wo: „Drei Tickets“ rechnet das Werkzeug selbst, von Hand veraltet es. Sag es ohne Zahl',
      'Kurzfassung, hakt: „300 $“ rechnet das Werkzeug selbst, von Hand veraltet es. Sag es ohne Zahl',
      'Von Hand geführte Kosten zählen nicht, es gelten die gemessenen'
    ])
    expect((await call(['bauen', 'seite'])).out).toContain('Auffällig: Kurzfassung, wo:')
    expect((await call(['zeigen'])).out).not.toContain('von Hand')
  })
})
