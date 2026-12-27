// `npm run support`: Format von feedback.md und FAQ und die Regeln darauf, ohne Dateien und Netz.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { alsMarkdown } from '../../../scripts/support/ausgabe.ts'
import { leseSupport } from '../../../scripts/support/lesen.ts'
import {
  type SupportAngaben,
  antwortenAus,
  faqAus,
  meldungenAus,
  problemeAus,
  supportLageAus,
  unlesbareIn
} from '../../../scripts/support/meldungen.ts'

const FEEDBACK = `# Feedback

## Meldungen

| Kennung | Eingang | Art | Kurz | Quelle | Stand |
| --- | --- | --- | --- | --- | --- |
| FB-001 | 2026-12-24 | Problem | Vorlage a \\| b fehlt | #374 | beantwortet |
| FB-002 | 2026-12-26 | Frage | Läuft es weiter? | Chat | neu |
| FB-003 | 2026-12-25 | Beschwerde | Text weg | #104 | neu |

## Nutzerprobleme

### NP-001 · Vorlage gilt nicht

- **Wirkung:** kostet Zeit
- **Meldungen:** FB-001
- **Stand:** gemeldet

### NP-002 · Text geht verloren

- **Wirkung:** verliert Arbeit
- **Meldungen:** FB-003
- **Stand:** neu
`
const angaben = (mehr: Partial<SupportAngaben> = {}): SupportAngaben => ({
  ...{ jetzt: '2026-12-26T12:00:00Z', meldungen: meldungenAus(FEEDBACK), probleme: problemeAus(FEEDBACK) },
  ...{ antworten: [], unlesbar: [], issues: [], faq: [], toteBelege: [] },
  ...mehr
})

describe('Rückmeldungen', () => {
  it('liest Tabelle und Nutzerprobleme', () => {
    expect(meldungenAus(FEEDBACK)[0]).toEqual({
      ...{ id: 'FB-001', eingang: '2026-12-24', art: 'Problem', kurz: 'Vorlage a \\| b fehlt' },
      ...{ quelle: '#374', stand: 'beantwortet' }
    })
    expect(problemeAus(FEEDBACK)).toMatchObject([
      { id: 'NP-001', wirkung: 'kostet Zeit', meldungen: ['FB-001'], stand: 'gemeldet' },
      { id: 'NP-002', wirkung: 'verliert Arbeit', meldungen: ['FB-003'], stand: 'neu' }
    ])
  })
  it('stellt voran, wer am längsten wartet und wessen Arbeit verloren geht', () => {
    const lage = supportLageAus(angaben())
    expect(lage.offen.map(({ id }) => id)).toEqual(['FB-003', 'FB-002'])
    expect(lage.probleme.map(({ id }) => id)).toEqual(['NP-002', 'NP-001'])
    expect(lage.fehler).toEqual([])
  })
  it('nennt Issues nur, solange keine Meldung sie führt', () => {
    const issue = (nummer: number) => ({ nummer, titel: 'T', seit: '2026-12-26' })
    const { neueIssues } = supportLageAus(angaben({ issues: [issue(374), issue(37)] }))
    expect(neueIssues.map(({ nummer }) => nummer)).toEqual([37])
  })
  it('erinnert an eine Antwort des Produktmanagements, bis der Nutzer sie kennt', () => {
    const text = '| NP-001 | angenommen | kommt als Nächstes |\n| NP-002 | noch offen | |\nNP-001 nur genannt\n'
    const antworten = antwortenAus(text)
    expect(antworten).toEqual([{ id: 'NP-001', antwort: 'angenommen', grund: 'kommt als Nächstes' }])
    expect(supportLageAus(angaben({ antworten })).zurueckmelden).toEqual(antworten)
    const probleme = problemeAus(FEEDBACK).map((problem) => ({ ...problem, stand: 'beantwortet' }))
    expect(supportLageAus(angaben({ antworten, probleme })).zurueckmelden).toEqual([])
  })
  it('nennt entworfene Antworten und Meldungen ohne Nutzerproblem', () => {
    const [erste, zweite] = meldungenAus(FEEDBACK)
    const lage = supportLageAus(
      angaben({ meldungen: [erste!, { ...zweite!, stand: 'Antwort entworfen' }], probleme: [] })
    )
    expect(lage).toMatchObject({ freigeben: ['FB-002'], ohneProblem: ['FB-001'] })
  })
  it('meldet, was nach einer Kennung aussieht und nicht passt', () => {
    const text = '### NP-3: Titel\n### NP-004 · Gut\n| FB-x | 2026 |\n| FB-005 | a |\n'
    expect(unlesbareIn(text)).toEqual(['### NP-3: Titel', '| FB-x | 2026 |'])
  })
  it('nennt falsche Wörter, doppelte Kennungen und Verweise ins Leere', () => {
    const [erste] = meldungenAus(FEEDBACK)
    const { fehler } = supportLageAus(
      angaben({
        meldungen: [erste!, { ...erste!, art: 'Bug' }],
        probleme: [{ id: 'NP-009', titel: 'T', wirkung: 'schlimm', meldungen: ['FB-404'], stand: 'neu' }],
        toteBelege: ['weg.md']
      })
    )
    expect(fehler).toEqual([
      'FB-001 gibt es mehrfach',
      'FB-001: Art „Bug“, erlaubt sind Frage, Problem, Beschwerde, Wunsch, Lob',
      'NP-009: Wirkung „schlimm“, erlaubt sind verliert Arbeit, blockiert, kostet Zeit, stört',
      'NP-009: FB-404 gibt es nicht',
      'FAQ: Beleg weg.md gibt es nicht'
    ])
  })
  it('nennt eine Quelle, die nicht antwortete, statt sie für leer zu halten', () => {
    const { issues: _issues, faq: _faq, ...ohne } = angaben()
    expect(alsMarkdown(supportLageAus(ohne))).toContain('- Issues auf GitHub\n- FAQ (`docs/faq.md`)')
  })
})

describe('FAQ', () => {
  it('verlangt eine neue Prüfung nach 60 Tagen oder ohne Datum', () => {
    const faq = faqAus('### Alt?\n\nJa.\n\n_Geprüft: 2026-10-01 · Beleg: [A](a.md)_\n\n### Ohne?\n\nJa.\n')
    expect(faq[0]).toEqual({ frage: 'Alt?', geprueft: '2026-10-01', belege: ['a.md'] })
    expect(supportLageAus(angaben({ faq })).faq).toEqual({ eintraege: 2, pruefen: ['Alt?', 'Ohne?'] })
  })
  it('nennt im Projekt zu jeder Antwort Prüfung und Beleg', () => {
    const eintraege = faqAus(readFileSync('docs/faq.md', 'utf8'))
    expect(eintraege.length).toBeGreaterThan(0)
    expect(eintraege.filter(({ geprueft, belege }) => !geprueft || belege.length === 0)).toEqual([])
  })
})

describe('Lesen', () => {
  const ordner: string[] = []
  const worktree = (dateien: Record<string, string>): string => {
    const root = mkdtempSync(join(tmpdir(), 'support-'))
    ordner.push(root)
    for (const [pfad, inhalt] of Object.entries(dateien)) {
      mkdirSync(join(root, dirname(pfad)), { recursive: true })
      writeFileSync(join(root, pfad), inhalt)
    }
    return root
  }
  afterEach(() => {
    for (const root of ordner.splice(0)) rmSync(root, { recursive: true, force: true })
  })
  const jetzt = new Date('2026-12-26T12:00:00Z')

  it('findet Meldungen und Antworten auch in anderen Worktrees und lässt Bots und Pull Requests weg', async () => {
    const hier = worktree({ 'docs/faq.md': '### Da?\n\nJa.\n\n_Geprüft: 2026-12-26 · Beleg: [A](weg.md)_\n' })
    const dort = worktree({
      '.scratch/support/koordination/feedback.md': FEEDBACK,
      '.scratch/dateien/koordination/projektleitung.md': '| NP-001 | verschoben | später |\n'
    })
    const issue = { number: 5, title: 'T', created_at: '2026-12-26T10:00:00Z', user: { type: 'User' } }
    const issues = [issue, { ...issue, number: 6, user: { type: 'Bot' } }, { ...issue, number: 7, pull_request: {} }]
    const lage = await leseSupport(jetzt, hier, (file) =>
      Promise.resolve(file === 'git' ? `worktree ${hier}\n\nworktree ${dort}\n` : JSON.stringify(issues))
    )
    expect(lage.meldungen).toHaveLength(3)
    expect(lage.antworten).toEqual([{ id: 'NP-001', antwort: 'verschoben', grund: 'später' }])
    expect(lage.issues).toEqual([{ nummer: 5, titel: 'T', seit: '2026-12-26' }])
    expect(lage.toteBelege).toEqual(['weg.md'])
  })
  it('kommt ohne Git, GitHub und Dateien aus und nennt die Lücken', async () => {
    const lage = await leseSupport(jetzt, worktree({}), () => Promise.reject(new Error('fehlt')))
    expect(lage).toMatchObject({ meldungen: [], toteBelege: [] })
    expect(supportLageAus(lage).luecken).toEqual(['Issues auf GitHub', 'FAQ (`docs/faq.md`)'])
  })
})
