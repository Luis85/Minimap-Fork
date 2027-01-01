// `npm run architektur`: Lesen des Abschnitts „Zielarchitektur“, was fällig ist und Ausgabe, ohne Git.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, it, onTestFinished } from 'vitest'
import { readBpmn } from '@src/shared/workflows/bpmn'
import { validateWorkflow } from '@src/shared/workflows/validation'
import { alsMarkdown } from '../../../scripts/architektur/ausgabe.ts'
import { kennzahlenAlsMarkdown, kennzahlenAus, merkzeile, werteAus } from '../../../scripts/architektur/kennzahlen.ts'
import { leseArchitektur } from '../../../scripts/architektur/lesen.ts'
import { messeKennzahlen } from '../../../scripts/architektur/messen.ts'
import { abschnittAus, lageAus, ticketsIn, type ArchitekturAngaben } from '../../../scripts/architektur/stand.ts'

const DOKUMENT = `# Architektur

## Zielarchitektur

<!-- zielarchitektur: stand=abcdef1 datum=2026-12-20 -->

### Ebene 1: Umfeld

- Anbieter sind austauschbar ([ADR 0020](adr/0020.md); prüft: Vertragstests).
- Der Ordner (samt Doku) gehört dem Nutzer (Nutzer, 24.12.2026; prüft: niemand).

### Ebene 2: Prozesse

- Rückfragen gehen nur über Pipes (prüft: für die Rückfrage \`a.test.ts\`, sonst niemand).

### Weg dorthin

| Ziel | Heute | Stand | Ticket |
| --- | --- | --- | --- |
| Kasse als Port | \`a \\| b\` | im Bau | kasse/01, 02 |
| Lager als Port | direkt | geplant | lager/07 bis 09 |
| Verläufe | JSON | geplant | kein Ticket |
| Ein Server | da | steht | kein Ticket |

### Offen

| Frage | Empfehlung | Entscheidet |
| --- | --- | --- |
| Wann [Node](x.md)? | später | Nutzer |

## Kernteile

- Gehört nicht dazu (prüft: niemand).
`
const abschnitt = abschnittAus(DOKUMENT) ?? { ziele: [], regeln: [], fragen: [] }
const ticket = (id: string, fertig: boolean) => [id, { id, fertig, offeneKriterien: 0 }] as const
const angaben = (mehr: Partial<ArchitekturAngaben> = {}): ArchitekturAngaben => ({
  ...{ jetzt: '2026-12-22T10:00:00Z', abschnitt, seither: 3, vorgeschlageneAdrs: [] },
  bericht: { pfad: 'docs/review/b.md', datum: '2026-12-21', plan: true },
  tickets: new Map([
    ticket('kasse/01', true),
    ticket('kasse/02', true),
    ticket('lager/07', true),
    ticket('lager/08', false)
  ]),
  ...mehr
})

describe('Abschnitt', () => {
  it('trennt Regeln mit und ohne Prüfung und endet vor dem nächsten Teil', () => {
    expect(abschnitt.regeln).toEqual([
      { ebene: 'Ebene 1: Umfeld', text: 'Anbieter sind austauschbar', ungeprueft: false },
      { ebene: 'Ebene 1: Umfeld', text: 'Der Ordner (samt Doku) gehört dem Nutzer', ungeprueft: true },
      { ebene: 'Ebene 2: Prozesse', text: 'Rückfragen gehen nur über Pipes', ungeprueft: true }
    ])
  })
  it('liest Ziele, Fragen und den geprüften Stand', () => {
    expect(abschnitt).toMatchObject({ commit: 'abcdef1', datum: '2026-12-20' })
    expect(abschnitt.ziele[0]).toEqual({ ziel: 'Kasse als Port', stand: 'im Bau', tickets: ['kasse/01', 'kasse/02'] })
    expect(abschnitt.fragen).toEqual([{ frage: 'Wann Node?', entscheidet: 'Nutzer' }])
  })
  it('fehlt, wenn das Dokument kein Ziel beschreibt', () => {
    expect(abschnittAus('# Architektur\n\n## Kernteile\n')).toBeUndefined()
  })
  it('löst Reihen von Tickets auf', () => {
    expect(ticketsIn('app-rahmen/117 bis 119, 123 und erweiterungen/52 gebaut; kern/08')).toEqual([
      ...['app-rahmen/117', 'app-rahmen/118', 'app-rahmen/119', 'app-rahmen/123'],
      ...['erweiterungen/52', 'kern/08']
    ])
    expect(ticketsIn('kein Ticket')).toEqual([])
  })
})

describe('Lage', () => {
  it('ordnet Ziele nach ihren Tickets und lässt Erreichtes weg', () => {
    expect(lageAus(angaben())).toMatchObject({
      ...{ faellig: [], regeln: 3 },
      fertigGebaut: ['Kasse als Port (im Bau)'],
      ohneTicket: ['Verläufe (geplant)'],
      inArbeit: ['Lager als Port (geplant): 1 von 3 Tickets gebaut'],
      luecken: ['Ticket lager/09: keine Datei']
    })
  })
  it('nennt nach einer Woche Abschnitt und Prüfung fällig', () => {
    expect(lageAus(angaben({ jetzt: '2026-12-28T00:00:00Z' })).faellig).toEqual([
      'Abschnitt auffrischen: zuletzt am 2026-12-20 geprüft, seither 3 Commits.',
      'Konformitätsprüfung: die letzte ist 7 Tage alt (docs/review/b.md).'
    ])
  })
  it('nennt den Abschnitt nach vielen Commits schon früher fällig, ohne neue Commits nie', () => {
    expect(lageAus(angaben({ seither: 500 })).faellig).toHaveLength(1)
    expect(lageAus(angaben({ jetzt: '2026-12-27T00:00:00Z', seither: 0 })).faellig).toEqual([])
  })
  it('verlangt Bericht, Verbesserungsplan und geprüften Stand', () => {
    expect(lageAus(angaben({ bericht: null })).faellig).toEqual(['Konformitätsprüfung: Es gibt noch keine.'])
    const ohnePlan = { pfad: 'docs/review/b.md', datum: '2026-12-21', plan: false }
    expect(lageAus(angaben({ bericht: ohnePlan })).faellig).toEqual(['Verbesserungsplan: docs/review/b.md hat keinen.'])
    const { ziele, regeln, fragen } = abschnitt
    expect(lageAus(angaben({ abschnitt: { ziele, regeln, fragen } })).faellig).toEqual([
      'Abschnitt auffrischen: Er nennt keinen geprüften Stand.'
    ])
  })
  it('sagt zuerst, was fällig ist, und kürzt lange Regeln', () => {
    const lang = { ebene: 'Ebene 1', text: 'x'.repeat(300), ungeprueft: true }
    const text = alsMarkdown(lageAus(angaben({ bericht: null, abschnitt: { ...abschnitt, regeln: [lang] } })))
    expect(text).toMatch(/^# Zielarchitektur\n\n\*\*Fällig: 1\.\*\* 1 Regeln, davon 1 ohne vollständige Prüfung\./)
    expect(text).toContain(`- ${'x'.repeat(160)} …`)
    expect(alsMarkdown(lageAus(angaben()))).toContain('**Nichts fällig.**')
  })
})

describe('Lesen', () => {
  it('nimmt den jüngsten Bericht, offene ADRs und genannte Tickets; ein unbekannter Commit ist eine Lücke', async () => {
    const root = mkdtempSync(join(tmpdir(), 'minimap-architektur-'))
    onTestFinished(() => rmSync(root, { recursive: true, force: true }))
    const dateien: Record<string, string> = {
      'docs/architecture.md': DOKUMENT,
      'docs/review/architektur-soll-ist-2026-12-01.md': '## Verbesserungsplan\n',
      'docs/review/architektur-soll-ist-2026-12-19.md': '# Architektur\n',
      'docs/adr/0001-offen.md': '# Offen\n\n24. Dezember 2026 · Vorgeschlagen.\n',
      'docs/adr/0002-gilt.md': '# Gilt\n\n24. Dezember 2026 · Angenommen, vorher Vorgeschlagen.\n',
      '.scratch/kasse/issues/01-port.md': '---\nstage: verify\n---\n'
    }
    for (const [pfad, text] of Object.entries(dateien)) {
      mkdirSync(dirname(join(root, pfad)), { recursive: true })
      writeFileSync(join(root, pfad), text)
    }
    const gelesen = await leseArchitektur(new Date('2026-12-22'), root, () => Promise.reject(new Error('unbekannt')))
    expect(gelesen).toMatchObject({
      bericht: { pfad: 'docs/review/architektur-soll-ist-2026-12-19.md', datum: '2026-12-19', plan: false },
      vorgeschlageneAdrs: ['docs/adr/0001-offen.md']
    })
    expect(gelesen?.tickets.get('kasse/01')?.fertig).toBe(true)
    expect(gelesen && lageAus(gelesen).luecken[0]).toBe('Commits seit abcdef1: in diesem Klon unbekannt')
  })
})

describe('Kennzahlen', () => {
  const paar = (path_a: string, path_b: string, shared_revisions: number) => ({
    ...{ path_a, path_b, shared_revisions, degree: 0.345 }
  })
  const roh = {
    ...{ version: '3.54.0', health_score: { score: 88.4, grade: 'A' } },
    vital_signs: {
      ...{ duplication_pct: 0.2, circular_dep_count: 0, functions_over_60_loc_per_k: 18.4, coupling_high_pct: 4.7 }
    },
    hotspots: [
      { path: 'tests/unit/kasse.test.ts', score: 20, commits: 90 },
      { path: 'src/main/kasse/a.ts', score: 5, commits: 7 },
      { path: 'src/main/lager/b.ts', score: 9, commits: 3 }
    ],
    hotspot_summary: { since: '6 months', shallow_clone: false },
    change_coupling: {
      since: '12 months',
      pairs: [
        paar('src/main/kasse/a.ts', 'src/main/lager/b.ts', 6),
        paar('src/main/kasse/a.ts', 'src/main/kasse/c.ts', 50),
        paar('src/shared/i18n/de/x.ts', 'src/shared/i18n/en/x.ts', 40),
        paar('src/main/kasse/a.ts', 'tests/unit/kasse.test.ts', 30),
        paar('src/main/kasse/a.ts', 'src/shared/kasse/d.ts', 9)
      ]
    }
  }
  const commit = 'c'.repeat(40)
  const lies = (bericht: object = roh) => {
    const gelesen = kennzahlenAus(JSON.stringify(bericht), commit)
    if (!gelesen) throw new Error('nicht lesbar')
    return gelesen
  }
  it('nennen nur Quellen und nur Paare aus verschiedenen Ordnern, das häufigste zuerst', () => {
    const { hotspots, gemeinsam, werte } = lies()
    expect(hotspots.map(({ pfad }) => pfad)).toEqual(['src/main/lager/b.ts', 'src/main/kasse/a.ts'])
    expect(gemeinsam.map(({ b, commits }) => [b, commits])).toEqual([
      ['src/shared/kasse/d.ts', 9],
      ['src/main/lager/b.ts', 6]
    ])
    expect(werte).toMatchObject({ note: 88.4, gemeinsam: 2, commit })
  })
  it('lassen sich aus einem Bericht wieder lesen; eine kaputte Zeile zählt als keine', () => {
    const { werte } = lies()
    expect(werteAus(`# Bericht\n\n${merkzeile(werte)}\n`)).toEqual(werte)
    expect(werteAus('<!-- kennzahlen: {"note":1} -->')).toBeUndefined()
    expect(werteAus('<!-- kennzahlen: {kaputt} -->')).toBeUndefined()
    expect(werteAus('# Bericht')).toBeUndefined()
  })
  it('stehen neben dem letzten Stand und warnen, wenn der Vergleich hinkt', () => {
    const jetzt = lies()
    const erster = kennzahlenAlsMarkdown(jetzt, undefined)
    expect(erster).toContain('das ist der erste Stand')
    expect(erster).toContain('| 88,4 | – |')
    expect(erster).toContain('(6 Monate)')
    expect(erster.endsWith(merkzeile(jetzt.werte))).toBe(true)
    const vorher = { ...jetzt.werte, note: 90, fallow: '3.0.0' }
    const flach = lies({ ...roh, hotspot_summary: { since: '6 months', shallow_clone: true } })
    const naechster = kennzahlenAlsMarkdown(flach, vorher)
    expect(naechster).toContain('| 88,4 | 90 |')
    expect(naechster).toContain('nur bedingt vergleichbar')
    expect(naechster).toContain('nicht die ganze Historie')
  })
  it('fehlen, wenn fallow scheitert oder anders berichtet', async () => {
    const antwortet = (json: string) => (file: string) => Promise.resolve(file === 'git' ? `${commit}\n` : json)
    expect((await messeKennzahlen(antwortet(JSON.stringify(roh))))?.werte.commit).toBe(commit)
    expect(await messeKennzahlen(antwortet('{"version":"9"}'))).toBeUndefined()
    expect(await messeKennzahlen(() => Promise.reject(new Error('aus')))).toBeUndefined()
  })
})

describe('Workflow architektur-konformitaet', () => {
  it('ist gültig und läuft im selben Takt wie der Befehl', () => {
    const gelesen = readBpmn(readFileSync('.minimap/workflows/architektur-konformitaet.bpmn', 'utf8'))
    if ('reason' in gelesen) throw new Error(gelesen.reason)
    expect(validateWorkflow(gelesen.definition).findings).toEqual([])
    const start = gelesen.definition.nodes.find(({ kind }) => kind === 'start')
    expect(start?.settings?.['trigger']).toMatchObject({ kind: 'schedule', minutes: 7 * 24 * 60 })
  })
})
