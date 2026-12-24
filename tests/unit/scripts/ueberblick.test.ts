// `npm run ueberblick` (projektkarte/10, 11): Auswertung ohne Git und GitHub, dazu die eingecheckten Dokumente.
import { describe, expect, it } from 'vitest'
import { defaultConfig } from '@src/shared/workflow/config'
import type { Ticket } from '@src/shared/workflow/model'
import { neuText, roadmapText, wartetText } from '../../../scripts/ueberblick/ausgabe.ts'
import { dokumentFehler, ueberblick } from '../../../scripts/ueberblick/befehl.ts'
import {
  geaenderteQuellen,
  leseRoadmap,
  leseThema,
  roadmapBefunde,
  themaBefunde
} from '../../../scripts/ueberblick/dokumente.ts'
import { bereicheAus, mergeAus, worumAus } from '../../../scripts/ueberblick/lesen.ts'
import { type Bestand, type OffenerPr, nachEpic, nachVorhaben, wartet } from '../../../scripts/ueberblick/stand.ts'
import { plusTage, tageDer, wocheVon } from '../../../scripts/ueberblick/zeit.ts'

const roadmap = `# Roadmap

## Jetzt

### Release

**Warum:** Fremde sollen
es ausprobieren.

**Fertig, wenn:** Es läuft.

**Entschieden:** 2026-12-24

**Gehört dazu:** \`epic:start\`, #7

### Suche

**Warum:** Man findet nichts.
**Fertig, wenn:** Man findet es.
**Gehört dazu:** \`suche\`

## Nicht

### Editor

**Warum:** Gibt es schon.
`

const titel = { inbox: 'Inbox', clarify: 'Clarify', ready: 'Ready', build: 'Build', verify: 'Verify', closed: 'Closed' }
const config = {
  ...defaultConfig(titel, '', '', ''),
  epics: [{ id: 'start', title: 'Start', description: '', features: ['paket', 'doku'] }]
}
const ticket = (feature: string, status: string, stage = '') => ({
  path: `.scratch/${feature}/issues/01-x.md` as Ticket['path'],
  feature,
  title: `Frage zu ${feature}`,
  status,
  stage
})
const pr = (nummer: number, bereiche: string[], stufe = 'in-development', labels: string[] = []): OffenerPr => ({
  pr: nummer,
  titel: `PR ${nummer}`,
  stufe,
  entwurf: true,
  labels,
  bereiche
})
const bestand: Bestand = {
  config,
  bereiche: [
    { id: 'doku', title: 'Doku', epic: 'start' },
    { id: 'paket', title: 'Paket', epic: 'start' },
    { id: 'suche', title: 'Suche', epic: '' }
  ],
  tickets: [
    ticket('doku', 'resolved'),
    ticket('paket', 'ready-for-agent', 'verify'),
    ticket('suche', 'needs-info'),
    ticket('fremd', 'needs-info')
  ],
  merges: [
    { pr: 3, titel: 'Paket', tag: '2026-12-20', bereiche: ['paket', 'suche'], worum: 'Es gibt ein Paket.' },
    { pr: 2, titel: 'Pflege', tag: '2026-12-19', bereiche: [], worum: '' }
  ],
  offen: [pr(9, ['suche'], 'in-review'), pr(8, ['paket'], 'design', ['blocked']), pr(7, [])],
  roadmap: leseRoadmap(roadmap)
}

describe('Roadmap', () => {
  it('liest Vorhaben mit Abschnitt, Feldern und Verweisen', () => {
    expect(leseRoadmap(roadmap)).toEqual([
      {
        titel: 'Release',
        horizont: 'Jetzt',
        warum: 'Fremde sollen es ausprobieren.',
        fertigWenn: 'Es läuft.',
        entschieden: '2026-12-24',
        verweise: [
          { art: 'epic', id: 'start' },
          { art: 'pr', id: 7 }
        ]
      },
      expect.objectContaining({ titel: 'Suche', entschieden: '', fertigWenn: 'Man findet es.' }),
      expect.objectContaining({ titel: 'Editor', horizont: 'Nicht', verweise: [] })
    ])
  })

  it('nennt ein Vorhaben ohne Entscheidung einen Vorschlag', () => {
    const text = roadmapText(nachVorhaben(bestand), '2026-12-10').join('\n')
    expect(text).toContain('### Suche (Vorschlag)')
    expect(text).toContain('### Release\n')
    expect(text).toContain('- Editor: Gibt es schon.')
    expect(text).toContain('- Tickets: 1 gebaut, nicht abgenommen · 1 abgenommen\n- Bei dir: 1 abnehmen')
  })

  it('meldet unbekannte Verweise, fremde Abschnitte und ein falsches Datum', () => {
    const kaputt = `${roadmap.replace('2026-12-24', 'bald')}\n## Bald\n`
    const befunde = roadmapBefunde(kaputt, { epics: new Set(), bereiche: new Set(), gibtEs: () => true })
    expect(befunde.map(({ text }) => text)).toEqual([
      expect.stringContaining('unbekannter Abschnitt „Bald“'),
      'Release: „Entschieden“ ist kein Datum: bald',
      'Release: unbekanntes Epic start',
      'Suche: unbekannter Bereich suche'
    ])
  })
})

describe('Stand', () => {
  it('rechnet einem Vorhaben die Bereiche seiner Epics und seine Pull Requests zu', () => {
    const [release, suche] = nachVorhaben(bestand)
    expect(release).toMatchObject({
      merges: [{ pr: 3 }],
      offen: [{ pr: 8 }, { pr: 7 }],
      spalten: [
        { rolle: 'abnahme', anzahl: 1 },
        { rolle: 'fertig', anzahl: 1 }
      ]
    })
    // PR 3 berührt auch „suche“, zählt aber nur in seinem ersten Bereich.
    expect(suche).toMatchObject({ merges: [], offen: [{ pr: 9 }] })
  })

  it('zählt jeden Pull Request bei den Epics genau einmal', () => {
    const gruppen = nachEpic(bestand)
    expect(gruppen.map(({ titel: name, merges, offen }) => [name, merges.length, offen.length])).toEqual([
      ['Start', 1, 1],
      ['Ohne Epic', 1, 2]
    ])
    expect(neuText(gruppen).join('\n')).toContain('- **Paket** (#3, 2026-12-20): Es gibt ein Paket.')
  })

  it('nennt, was auf den Nutzer wartet', () => {
    const wartendes = wartet(bestand)
    expect(wartendes).toMatchObject({
      vorschlaege: [{ titel: 'Suche' }, { titel: 'Editor' }],
      imReview: [{ pr: 9 }],
      blockiert: [{ pr: 8 }],
      rueckfragen: [{ feature: 'suche' }],
      weitereRueckfragen: 1,
      abnahme: [{ bereich: 'paket', anzahl: 1 }]
    })
    expect(wartetText(wartendes).join('\n')).toContain('1 Ticket in 1 Bereich, am meisten: paket 1.')
  })
})

describe('Lesen', () => {
  it('erkennt Merges und zusammengefasste Commits, sonst nichts', () => {
    const worum = new Map([[5, 'Kurz.']])
    const pfade = '\x1f\n\n.scratch/b/issues/01.md\n.scratch/b/spec.md\n.scratch/a/spec.md\nsrc/x.ts\n'
    expect(mergeAus(`2026-12-24\nMerge pull request #5 from x/y\n\nTitel\n${pfade}`, '.scratch', worum)).toEqual({
      pr: 5,
      titel: 'Titel',
      tag: '2026-12-24',
      bereiche: ['b', 'a'],
      worum: 'Kurz.'
    })
    expect(mergeAus('2026-12-24\nKurz gefasst (#6)\n\x1f', '.scratch', worum)).toMatchObject({
      pr: 6,
      titel: 'Kurz gefasst'
    })
    expect(mergeAus('2026-12-24\nTippfehler\n\x1f', '.scratch', worum)).toBeUndefined()
  })

  it('ordnet gleich oft genannte Bereiche nach Namen', () => {
    expect(bereicheAus(['.scratch/b/x', '.scratch/a/x', 'docs/c/x'], '.scratch')).toEqual(['a', 'b'])
  })

  it('nimmt den ersten Absatz aus „Worum es geht“', () => {
    expect(worumAus('## Worum es geht\n\nEins\nzwei.\n\nDrei.\n\n## Tickets\n')).toBe('Eins zwei.')
    expect(worumAus('## Tickets\n')).toBe('')
  })
})

describe('Themen', () => {
  const thema = leseThema('t.md', '---\ntitle: "T"\nrevision: abc\nsources:\n  - docs/a.md\n  - src/x\n---\n')

  it('findet geänderte Quellen, auch in einem Ordner', () => {
    expect(geaenderteQuellen(thema, new Set(['src/x/tief/y.ts', 'docs/a.md.bak']))).toEqual(['src/x'])
  })

  it('meldet fehlende Angaben und Quellen', () => {
    const bestandOhne = { epics: new Set<string>(), bereiche: new Set<string>(), gibtEs: () => false }
    expect(themaBefunde(thema, bestandOhne)).toHaveLength(2)
    expect(themaBefunde(leseThema('t.md', ''), bestandOhne)).toHaveLength(3)
  })
})

it('rechnet Kalenderwochen über den Jahreswechsel', () => {
  expect(['2026-12-24', '2027-01-01', '2025-12-29'].map(wocheVon)).toEqual(['2026-W52', '2026-W53', '2026-W01'])
  expect(tageDer('2026-W51')).toEqual({ von: '2026-12-14', bis: '2026-12-20' })
  expect([tageDer('2025-W53'), tageDer('W1')]).toEqual([undefined, undefined])
  expect(plusTage('2026-03-01', -1)).toBe('2026-02-28')
})

it('erklärt einen falschen Aufruf', async () => {
  for (const args of [['quatsch'], ['--nix'], ['neu', 'zuviel']])
    expect(await ueberblick(args, process.cwd())).toMatchObject({ exitCode: 2, out: '' })
})

it('hält die Dokumente unter docs/ueberblick/ gültig', async () => {
  expect(await dokumentFehler(process.cwd())).toEqual([])
})
