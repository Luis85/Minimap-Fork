// `npm run ueberblick -- epic`: Karten der Epics und der Bericht je Zielgruppe, ohne Git und GitHub.
import { describe, expect, it } from 'vitest'
import { defaultConfig } from '@src/shared/workflow/config'
import type { Ticket } from '@src/shared/workflow/model'
import { ueberblick } from '../../../scripts/ueberblick/befehl.ts'
import { leseRoadmap } from '../../../scripts/ueberblick/dokumente.ts'
import { epicBerichtText, epicListe } from '../../../scripts/ueberblick/epic-text.ts'
import {
  ZIELGRUPPEN,
  epicBericht,
  istZielgruppe,
  kartenBefunde,
  leseKarte,
  lueckenBefunde
} from '../../../scripts/ueberblick/epics.ts'
import { type Bestand, type Merge, nachEpic } from '../../../scripts/ueberblick/stand.ts'

const karte = leseKarte(
  'docs/ueberblick/epics/start.md',
  '---\nowner: "Product Manager"\n---\n\n# Start\n\n**Nutzen:** Man kommt\nan.\n\n**Für wen:** Neue.\n\n**Gehört nicht dazu:** Suche.\n\n**Gut, wenn:** Es läuft.\n'
)
const titel = { inbox: 'Inbox', clarify: 'Clarify', ready: 'Ready', build: 'Build', verify: 'Verify', closed: 'Closed' }
const epic = (id: string, name: string) => ({ id, title: name, description: '', features: [] })
const ticket = (feature: string, status: string, stage = '', type = 'task') => ({
  path: `.scratch/${feature}/issues/01-${type}.md` as Ticket['path'],
  feature,
  number: '01',
  title: `${type} in ${feature}`,
  type,
  status,
  stage,
  archivedFrom: ''
})
const merge = (pr: number, bereich: string, nurDoku: boolean, nurNotizen = nurDoku): Merge => ({
  pr,
  titel: `Merge ${pr}`,
  tag: '2026-12-20',
  bereiche: [bereich],
  nurDoku,
  nurNotizen,
  worum: '',
  vorhaben: ''
})
const bestand: Bestand = {
  config: { ...defaultConfig(titel, '', '', ''), epics: [epic('start', 'Start'), epic('leer', 'Leer')] },
  bereiche: [
    { id: 'paket', title: 'Paket', epic: 'start', sunset: false },
    { id: 'hilfe', title: 'Hilfe', epic: 'start', sunset: false },
    { id: 'lose', title: 'Lose', epic: 'weg', sunset: false }
  ],
  tickets: [
    ticket('paket', 'ready-for-agent'),
    ticket('paket', 'needs-triage', '', 'bug'),
    ticket('hilfe', 'ready-for-agent', 'verify', 'bug'),
    ticket('hilfe', 'needs-info'),
    ticket('lose', 'needs-triage', '', 'bug')
  ],
  merges: [merge(4, 'paket', true, false), merge(3, 'paket', false), merge(2, 'hilfe', true), merge(1, 'lose', false)],
  offen: [
    { pr: 9, titel: 'Neun', stufe: 'design', entwurf: true, labels: ['blocked'], bereiche: ['paket'], vorhaben: '' }
  ],
  roadmap: leseRoadmap(
    '## Jetzt\n\n### Release\n\n**Warum:** Los.\n\n**Fertig, wenn:** Es ist da.\n\n**Gehört dazu:** `hilfe`\n\n### Suche\n\n**Warum:** Finden.\n\n**Gehört dazu:** `lose`\n'
  )
}
const bericht = epicBericht(bestand, [karte], 'start')!
const text = (gruppe: (typeof ZIELGRUPPEN)[number]) => epicBerichtText(bericht, gruppe, '2026-12-14').join('\n')

describe('Karten', () => {
  it('liest Rolle und Felder, die ID kommt aus dem Dateinamen', () => {
    expect(karte).toMatchObject({
      epic: 'start',
      owner: 'Product Manager',
      nutzen: 'Man kommt an.',
      gutWenn: 'Es läuft.'
    })
  })

  it('meldet fehlende Felder und ein unbekanntes Epic als Fehler', () => {
    expect(kartenBefunde([karte], new Set(['start']))).toEqual([])
    const befunde = kartenBefunde([leseKarte('x/fremd.md', '# Leer\n')], new Set(['start']))
    expect(befunde.map(({ art }) => art)).toEqual(Array(6).fill('fehler'))
    expect(befunde[0]?.text).toBe('unbekanntes Epic fremd')
  })

  it('nennt Epics ohne Karte und Features ohne Epic nur als Hinweis', () => {
    expect(lueckenBefunde([karte], bestand)).toEqual([
      { datei: 'docs/ueberblick/epics/leer.md', art: 'veraltet', text: 'Karte des Epics fehlt' },
      { datei: '.scratch/lose/spec.md', art: 'veraltet', text: 'Feature ohne Epic' }
    ])
  })
})

describe('Bericht', () => {
  it('nimmt nur, was zum Epic gehört, auch Vorhaben, die nur ein Feature nennen', () => {
    expect(bericht).toMatchObject({
      vorhaben: [{ titel: 'Release' }],
      merges: [{ pr: 4 }, { pr: 3 }, { pr: 2 }],
      blockiert: [{ pr: 9 }],
      offeneBugs: [{ feature: 'paket' }]
    })
    expect(epicBericht(bestand, [karte], 'weg')).toBeUndefined()
    expect(epicBericht(bestand, [karte], '')).toBeUndefined()
  })

  it('gibt jeder Zielgruppe ihre eigenen Fakten', () => {
    expect(text('auftraggeber')).toContain('- Jetzt: Release · Es ist da.')
    expect(text('auftraggeber')).toContain('- Gebaut, nicht abgenommen: 1\n- Mit Rückfrage: 1')
    expect(text('auftraggeber')).toContain('- #9 Neun · design · blockiert')
    expect(text('anwender')).toContain('Merge 3')
    expect(text('anwender')).toContain('- **Merge 4** (#4, 2026-12-20)')
    expect(text('anwender')).not.toContain('Merge 2')
    expect(text('technik')).not.toContain('Merge 4')
    expect(text('anwender')).toContain('erst mit einem Release')
    expect(text('team')).toContain('## Bereit zum Bauen\n\n- Paket: 1')
    expect(text('technik')).toContain('- bug in paket · .scratch/paket/issues/01-bug.md')
    expect(text('technik')).not.toContain('bug in lose')
  })

  it('sagt, wenn nichts da ist, statt einen Abschnitt wegzulassen', () => {
    const leer = epicBericht(bestand, [], 'leer')!
    const alles = ZIELGRUPPEN.flatMap((gruppe) => epicBerichtText(leer, gruppe, '2026-12-14')).join('\n')
    for (const satz of ['noch keine Karte', 'Kein Vorhaben nennt', 'Nichts, was sich am Produkt', 'Keine als Bug'])
      expect(alles).toContain(satz)
  })
})

it('listet jedes Epic mit seinem Verantwortlichen, auch die Features ohne Epic', () => {
  const liste = epicListe(nachEpic(bestand), [karte]).join('\n')
  expect(liste).toContain('| Start | `start` | Product Manager |')
  expect(liste).toContain('| Leer | `leer` | niemand | keine Tickets |')
  expect(liste).toContain('| Ohne Epic |  | niemand | 1 nicht eingeordnet |')
})

it('lehnt eine unbekannte Zielgruppe und zu viele Angaben ab', async () => {
  expect(istZielgruppe('presse')).toBe(false)
  for (const args of [
    ['epic', 'start', '--fuer', 'presse'],
    ['epic', 'start', 'zuviel']
  ])
    expect(await ueberblick(args, process.cwd())).toMatchObject({ exitCode: 2, out: '' })
})
