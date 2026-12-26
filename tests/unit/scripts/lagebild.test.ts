// `npm run lagebild`: Regeln, Kanal und Ausgabe ohne Git und GitHub.
import { describe, expect, it } from 'vitest'
import { alsHtml, alsMarkdown } from '../../../scripts/lagebild/ausgabe.ts'
import { kanalAus, neuesteJeKanal } from '../../../scripts/lagebild/kanal.ts'
import { type Fakten, type Lauf, type Pr, lageAus, wegNachMain } from '../../../scripts/lagebild/lage.ts'
import { laufAus, prAus } from '../../../scripts/lagebild/lesen.ts'

const jetzt = '2026-12-26T15:00:00Z'
const pr = (nummer: number, zweig: string, basis: string, mehr: Partial<Pr> = {}): Pr => ({
  ...{ nummer, zweig, basis, titel: `Titel ${nummer}`, stufe: 'design', rot: [], geaendert: jetzt },
  ...mehr
})
const lauf = (mehr: Partial<Lauf> = {}): Lauf => ({
  ...{ zweig: 'main', ereignis: 'push', ergebnis: 'gruen', commit: 'abcdef1234567890' },
  ...{ beginn: '2026-12-26T10:00:00Z', ende: '2026-12-26T10:10:00Z' },
  ...mehr
})
const texte = (fakten: Partial<Fakten>): string[] =>
  lageAus({ jetzt, ...fakten }).signale.map(({ rang, text }) => `${rang}: ${text}`)

describe('Weg nach main', () => {
  const prs = [pr(1, 'a', 'main'), pr(2, 'b', 'a'), pr(3, 'c', 'b'), pr(4, 'd', 'a')]

  it('nennt den Pull Request, auf den die meisten warten', () => {
    expect(wegNachMain(prs[2]!, prs).map(({ nummer }) => nummer)).toEqual([2, 1])
    expect(lageAus({ jetzt, prs }).engpass).toMatchObject({ nummer: 1, dahinter: 3, offen: 4 })
    expect(texte({ prs })).toEqual(['hoch: 3 von 4 offenen Pull Requests kommen erst nach #1 nach main'])
  })
  it('endet, wenn zwei Zweige aufeinander zeigen', () => {
    const kreis = [pr(1, 'a', 'b'), pr(2, 'b', 'a')]
    expect(wegNachMain(kreis[0]!, kreis).map(({ nummer }) => nummer)).toEqual([2])
  })
  it('kennt ohne Kette keinen Engpass', () => {
    expect(lageAus({ jetzt, prs: [pr(1, 'a', 'main')] }).engpass).toBeUndefined()
  })
})

describe('Auffälligkeiten', () => {
  it('meldet ein rotes main zuerst und nimmt den jüngsten abgeschlossenen Lauf', () => {
    const laeufe = [
      lauf({ beginn: '2026-12-26T12:00:00Z', ergebnis: 'offen' }),
      lauf({ beginn: '2026-12-26T11:00:00Z', ergebnis: 'rot' }),
      lauf()
    ]
    expect(texte({ laeufe, speicherFreiMb: 500 })).toEqual([
      'kritisch: main ist rot seit `abcdef1234`',
      'mittel: Nur 500 MB Speicher frei, keine schweren Läufe starten'
    ])
  })
  it('meldet rote Pull Requests nur im Bau und in der Prüfung', () => {
    const prs = [
      pr(1, 'a', 'main', { stufe: 'in-development', rot: ['Unit'] }),
      pr(2, 'b', 'main', { stufe: 'ideation', rot: ['Unit'] })
    ]
    expect(texte({ prs })).toEqual(['hoch: #1 ist rot: Unit'])
  })
  it('meldet Fragen und eine Session ohne neuen Stand', () => {
    const kanal = { bereich: 'rc', name: 'umsetzung', inArbeit: '121', reihenfolge: [] }
    expect(texte({ kanaele: [{ ...kanal, fragen: ['A?'], geaendert: '2026-12-26T12:00:00Z' }] })).toEqual([
      'hoch: rc/umsetzung: 1 offene Frage(n) an den Nutzer',
      'mittel: rc/umsetzung: seit 3 Stunden kein neuer Stand zu 121'
    ])
    expect(texte({ kanaele: [{ ...kanal, fragen: [], geaendert: '2026-12-26T14:00:00Z' }] })).toEqual([])
  })
  it('meldet Nachtlauf, Stillstand auf main und liegende Pull Requests', () => {
    expect(
      texte({
        nachtlauf: [
          { nummer: 2, titel: 'b', seit: '2026-12-20T01:00:00Z' },
          { nummer: 1, titel: 'a', seit: '2026-12-19T01:00:00Z' }
        ],
        letzterMerge: '2026-12-22T15:00:00Z',
        prs: [pr(1, 'a', 'main', { geaendert: '2026-12-01T00:00:00Z' })]
      })
    ).toEqual([
      'mittel: 2 Meldungen des Nachtlaufs offen, die älteste vom 2026-12-19',
      'mittel: Seit 4 Tagen kein Merge nach main',
      'mittel: 1 Pull Requests ohne Änderung seit zwei Wochen'
    ])
  })
  it('nennt jede Quelle, die nicht antwortete', () => {
    expect(lageAus({ jetzt }).luecken).toHaveLength(7)
    expect(lageAus({ jetzt, prs: [], nachtlauf: [] }).luecken).not.toContain('Pull Requests')
  })
})

describe('Kanal', () => {
  const text = `# Umsetzung

**In Arbeit:** 121

## Reihenfolge für die Umsetzung

| Nr. | Ticket | Freigabe |
| --- | --- | --- |
| 1 | rc/121: App | freigegeben |
| – | rc/126: Abnahme | Mensch |
| 2 | rc/122: Zurück | freigegeben |

## Fragen an den Nutzer

1. Erste Frage?
- Zweite Frage?

## Regeln

- Keine Frage
`
  it('liest Arbeit, Reihenfolge und Fragen', () => {
    expect(kanalAus('rc', 'umsetzung', text, jetzt)).toMatchObject({
      inArbeit: '121',
      reihenfolge: ['rc/121: App', 'rc/122: Zurück'],
      fragen: ['Erste Frage?', 'Zweite Frage?']
    })
  })
  it.each(['nichts', 'Keine.', '–', ''])('versteht „%s“ als keine Arbeit', (wert) => {
    expect(kanalAus('rc', 'x', `**In Arbeit:** ${wert}\n\n## Fragen an den Nutzer\n\nKeine.\n`, jetzt)).toMatchObject({
      inArbeit: '',
      fragen: []
    })
  })
  it('nimmt aus mehreren Worktrees die jüngste Datei', () => {
    const alt = kanalAus('rc', 'umsetzung', '**In Arbeit:** 1', '2026-12-25T00:00:00Z')
    const neu = kanalAus('rc', 'umsetzung', '**In Arbeit:** 2', '2026-12-26T00:00:00Z')
    expect(neuesteJeKanal([neu, alt]).map(({ inArbeit }) => inArbeit)).toEqual(['2'])
  })
})

describe('GitHub', () => {
  it('liest Stufe und rote Prüfungen beider Arten', () => {
    const roh = { number: 1, title: 't', headRefName: 'a', baseRefName: 'main', updatedAt: jetzt }
    const statusCheckRollup = [
      { name: 'Unit', conclusion: 'FAILURE' },
      { context: 'extern', state: 'FAILURE' },
      { name: 'Build', conclusion: 'SUCCESS' }
    ]
    expect(prAus({ ...roh, labels: [{ name: 'claimed' }, { name: 'stage:design' }], statusCheckRollup })).toMatchObject(
      {
        stufe: 'design',
        rot: ['Unit', 'extern']
      }
    )
    expect(prAus({ ...roh, labels: [], statusCheckRollup: null })).toMatchObject({ stufe: 'ohne Stufe', rot: [] })
  })
  it.each([
    ['completed', 'success', 'gruen'],
    ['completed', 'failure', 'rot'],
    ['completed', 'timed_out', 'rot'],
    ['completed', 'cancelled', 'sonst'],
    ['in_progress', '', 'offen']
  ])('ordnet %s und „%s“ als %s ein', (status, conclusion, ergebnis) => {
    const roh = { headBranch: 'main', headSha: 'a', event: 'push', createdAt: jetzt, updatedAt: jetzt }
    expect(laufAus({ ...roh, status, conclusion }).ergebnis).toBe(ergebnis)
  })
})

describe('Ausgabe', () => {
  const lage = lageAus({ jetzt, prs: [pr(1, 'a', 'main'), pr(2, 'b', 'a', { titel: 'x' })], laeufe: [lauf()] })

  it('zeigt Auffälliges zuerst und lässt leere Teile weg', () => {
    const text = alsMarkdown(lage)
    expect(text.indexOf('## Auffällig')).toBeLessThan(text.indexOf('## Lieferung'))
    expect(text).toContain('main: grün (abcdef1234)')
    expect(text).not.toContain('## Tickets')
    expect(text).toContain('## Nicht gelesen')
  })
  it('maskiert fremden Text in der HTML-Seite', () => {
    const fremd = lageAus({
      jetzt,
      prs: [pr(1, 'a', 'main', { titel: '<img src=x onerror="alert(1)">' }), pr(2, 'b', 'a')]
    })
    const seite = alsHtml(fremd)
    expect(seite).not.toContain('<img')
    expect(seite).toContain('&lt;img src=x onerror=&quot;alert(1)&quot;&gt;')
    expect(seite).toContain("default-src 'none'")
  })
})
