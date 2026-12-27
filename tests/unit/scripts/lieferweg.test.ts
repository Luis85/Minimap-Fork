// `npm run lieferweg`: Regeln, Lesen der Antworten von GitHub und Ausgabe, ohne Git und Netz.
import { describe, expect, it } from 'vitest'
import { alsMarkdown } from '../../../scripts/lieferweg/ausgabe.ts'
import { aufrufAus } from '../../../scripts/lieferweg/aufruf.ts'
import { aenderungenVerlangtVon, leseAngaben, lieferPrAus, pruefungenAus } from '../../../scripts/lieferweg/lesen.ts'
import {
  type Angaben,
  type LieferPr,
  type Pruefung,
  daneben,
  lieferwegAus,
  ticketAus
} from '../../../scripts/lieferweg/weg.ts'

const pr = (nummer: number, zweig: string, basis: string, mehr: Partial<LieferPr> = {}): LieferPr => ({
  ...{ nummer, zweig, basis, titel: `Titel ${nummer}`, stufe: 'in-review', rot: [], geaendert: '2026-12-26T15:00:00Z' },
  ...{ kopf: 'abcdef1234567890', entwurf: false, marken: ['done'] },
  ...mehr
})
const gruen: Pruefung[] = [{ name: 'CI grün', ergebnis: 'gruen' }]
const angaben = (mehr: Partial<Angaben> = {}, selbst = pr(1, 'a', 'main')): Angaben => ({
  ...{ pr: selbst, prs: [selbst], pruefungen: gruen, aenderungenVerlangt: [], hinterBasis: 0 },
  ...{
    konflikte: [],
    tickets: [{ id: 'kasse/01', offeneKriterien: 0, fertig: true }],
    ueberschneidungen: [],
    enthaltenIn: []
  },
  ...mehr
})
const huerden = (mehr: Partial<Angaben>, selbst?: LieferPr): string[] =>
  lieferwegAus(angaben(mehr, selbst)).huerden.map(({ amZug, text }) => `${amZug}: ${text}`)

describe('Hürden auf dem Weg nach main', () => {
  it('kennt keine, wenn alles belegt ist, und nennt dann die Entscheidung über den Merge', () => {
    const weg = lieferwegAus(angaben())
    expect(weg.huerden).toEqual([])
    expect(weg.luecken).toEqual([])
    expect(alsMarkdown(weg)).toContain('**Bereit für die Entscheidung über den Merge.**')
  })
  it('nennt die Pull Requests davor, den nächsten an main zuerst', () => {
    const prs = [pr(3, 'c', 'b'), pr(2, 'b', 'a'), pr(1, 'a', 'main')]
    expect(huerden({ prs }, prs[0])).toEqual([
      'anderer Pull Request: #1 zuerst: Titel 1',
      'anderer Pull Request: #2 zuerst: Titel 2'
    ])
  })
  it('ordnet: zuerst fremde Blocker, dann der Inhalt, dann der Nachweis', () => {
    const selbst = pr(1, 'a', 'main', { entwurf: true, marken: ['blocked'] })
    const mehr: Partial<Angaben> = {
      tickets: [
        { id: 'kasse/04', offeneKriterien: 2, fertig: false },
        { id: 'kasse/05', offeneKriterien: 0, fertig: true }
      ],
      konflikte: ['package.json'],
      hinterBasis: 7,
      aenderungenVerlangt: ['ada'],
      pruefungen: [
        { name: 'Unit', ergebnis: 'rot' },
        { name: 'E2E', ergebnis: 'offen' }
      ]
    }
    expect(huerden(mehr, selbst)).toEqual([
      'Nutzer: als blockiert markiert, Blocker klären',
      'Umsetzung: 1 von 2 Tickets sind nicht in der Prüfspalte (2 offene Kriterien): kasse/04',
      'Umsetzung: Konflikt mit `main` in package.json',
      'Umsetzung: Änderungen verlangt von ada',
      'Umsetzung: rot: Unit; was danach kommt, lief nicht, weitere Fehler sind möglich',
      'CI: läuft noch: E2E',
      'Nutzer: noch Entwurf: `prepare-pr-review` bereitet vor, bereit setzt der Nutzer; erst dann läuft die volle CI (`CI grün`)',
      'Prüfung: unabhängiger Nachweis fehlt (`prove-pr-done`, Label `done`), dazu „Von Hand prüfen“ aus der Beschreibung'
    ])
  })
  it('nennt ein Sammeltor nur, wenn sonst nichts rot ist', () => {
    const tor: Pruefung = { name: 'Entwurf grün', ergebnis: 'rot' }
    expect(huerden({ pruefungen: [tor, { name: 'Unit', ergebnis: 'rot' }] })[0]).toContain('rot: Unit;')
    expect(huerden({ pruefungen: [tor] })[0]).toContain('rot: Entwurf grün;')
  })
  it('verlangt die Übergabe, bevor der Nachweis zählt', () => {
    expect(huerden({}, pr(1, 'a', 'main', { stufe: 'in-development' }))).toEqual([
      'Umsetzung: Übergabe zum Review fehlt (`prepare-pr-review`, Stufe `in-review`)'
    ])
  })
  it('nennt den Abstand zur Basis nur ohne Konflikt', () => {
    expect(huerden({ hinterBasis: 7 })).toEqual(['Umsetzung: 7 Commits hinter `main`'])
  })
  it('lässt `Entwurf grün` und einen abgebrochenen Lauf nicht als Tor gelten', () => {
    const pruefungen: Pruefung[] = [
      { name: 'Entwurf grün', ergebnis: 'gruen' },
      { name: 'CI grün', ergebnis: 'sonst' }
    ]
    expect(huerden({ pruefungen })).toEqual(['CI: `CI grün` fehlt auf dem letzten Commit'])
  })
  it('behandelt nicht Gelesenes als Lücke und nie als bereit', () => {
    const { konflikte: _konflikte, tickets: _tickets, ...rest } = angaben()
    const weg = lieferwegAus(rest)
    expect(weg.luecken).toEqual(['Konflikte mit der Basis', 'Tickets des Pull Requests'])
    expect(alsMarkdown(weg)).toContain('**Keine Hürde gefunden, aber nicht alles gelesen.**')
    expect(alsMarkdown(weg)).not.toContain('Bereit')
  })
})

describe('Nachbarn', () => {
  const prs = [pr(1, 'a', 'main'), pr(2, 'b', 'a'), pr(3, 'c', 'b'), pr(4, 'd', 'main')]

  it('verlangt einen Merge-Commit, wenn andere darauf aufbauen, und nennt nur die direkten', () => {
    const weg = lieferwegAus(angaben({ prs }, prs[0]))
    expect(weg.dahinter).toEqual([2])
    expect(weg.mergeArt).toContain('kein Squash')
    expect(alsMarkdown(weg)).toContain('Danach auf `main` umstellen und prüfen: #2')
  })
  it('vergleicht Dateien nur mit Pull Requests, die weder davor noch dahinter liegen', () => {
    expect(daneben(prs[1]!, prs).map(({ nummer }) => nummer)).toEqual([4])
  })
  it('verlangt ihn auch für einen Branch ohne Pull Request, der die Commits enthält', () => {
    const weg = lieferwegAus(angaben({ enthaltenIn: ['feature/x'] }))
    expect(weg.mergeArt).toContain('kein Squash')
    expect(alsMarkdown(weg)).toContain('- Diese Branches enthalten die Commits schon: feature/x')
  })
  it('zeigt die größten Überschneidungen zuerst und trennt Konflikt von gemeinsamer Datei', () => {
    const ueberschneidungen = [
      { nummer: 7, dateien: ['a.ts'] },
      { nummer: 8, dateien: ['a.ts'], konflikte: [] },
      { nummer: 9, dateien: ['a.ts', 'b.ts'], konflikte: ['b.ts'] }
    ]
    expect(alsMarkdown(lieferwegAus(angaben({ ueberschneidungen })))).toContain(
      '- #9: Konflikt in b.ts\n- #7: a.ts (Zusammenführen nicht probiert)\n- #8: a.ts, ohne Konflikt'
    )
  })
})

describe('Tickets', () => {
  const pfad = '.scratch/kasse/issues/04-bon-drucken.md'

  it('zählt offene Kriterien nur im Auftrag, nicht in den Kommentaren', () => {
    const text = '**Status:** ready-for-agent\n\n- [x] eins\n- [ ] zwei\n\n## Comments\n\n- [ ] Notiz\n'
    expect(ticketAus(pfad, text)).toEqual({ id: 'kasse/04', offeneKriterien: 1, fertig: false })
  })
  it.each(['---\nstage: verify\n---\n', '**Status:** resolved\n', '**Status:** wontfix\n'])('fertig ist %j', (text) => {
    expect(ticketAus(pfad, text).fertig).toBe(true)
  })
})

describe('Antworten von GitHub', () => {
  it('nimmt Commit, Entwurf und Stufe', () => {
    const roh = {
      ...{ number: 7, title: 'T', body: null, draft: true, updated_at: '2026-12-26T15:00:00Z' },
      ...{ head: { ref: 'a', sha: 'ff' }, base: { ref: 'main' }, labels: [{ name: 'stage:design' }] }
    }
    expect(lieferPrAus(roh)).toMatchObject({ nummer: 7, kopf: 'ff', entwurf: true, stufe: 'design', basis: 'main' })
  })
  it('zählt je Prüfung den jüngsten Lauf und lässt Übersprungenes weg', () => {
    const lauf = (name: string, conclusion: string | null, started_at: string) => ({
      ...{ name, conclusion, started_at },
      status: conclusion === null ? 'in_progress' : 'completed'
    })
    expect(
      pruefungenAus([
        lauf('Unit', 'failure', '2026-12-26T10:00:00Z'),
        lauf('Unit', 'success', '2026-12-26T11:00:00Z'),
        lauf('E2E', null, '2026-12-26T11:00:00Z'),
        lauf('Mac', 'skipped', '2026-12-26T11:00:00Z'),
        lauf('Tor', 'cancelled', '2026-12-26T11:00:00Z')
      ])
    ).toEqual([
      { name: 'Unit', ergebnis: 'gruen' },
      { name: 'E2E', ergebnis: 'offen' },
      { name: 'Tor', ergebnis: 'sonst' }
    ])
  })
  it('nimmt je Person das letzte Urteil; ein Kommentar hebt es nicht auf', () => {
    const review = (login: string, state: string) => ({ user: { login }, state })
    expect(
      aenderungenVerlangtVon([
        review('ada', 'CHANGES_REQUESTED'),
        review('ada', 'COMMENTED'),
        review('ben', 'CHANGES_REQUESTED'),
        review('ben', 'APPROVED')
      ])
    ).toEqual(['ada'])
  })
})

describe('Lesen', () => {
  const roh = (number: number, zweig: string, sha: string, body: string | null = null) => ({
    ...{ number, title: 'T', body, draft: false, updated_at: '2026-12-26T15:00:00Z' },
    ...{ head: { ref: zweig, sha }, base: { ref: 'main' }, labels: [] }
  })
  const ticket = '.scratch/kasse/issues/04-bon.md'
  /** Was Git und GitHub antworten; der erste Eintrag, dessen Text im Aufruf vorkommt, gilt. */
  const ANTWORTEN: readonly (readonly [teil: string, antwort: string | Error])[] = [
    ['pulls?state=open', JSON.stringify([roh(1, 'a', 'aa'), roh(2, 'b', 'bb')])],
    ['git/ref', '{"object":{"sha":"mm"}}'],
    ['check-runs', '{"check_runs":[]}'],
    ['/reviews', '[]'],
    ['rev-list', '3\n'],
    ['diff --name-only mm...', `${ticket}\nsrc/x.ts\n`],
    ['for-each-ref', 'HEAD\na\nfeature/x\n'],
    ['git show', '- [ ] eins\n'],
    ['aa bb', Object.assign(new Error('Konflikt'), { code: 1, stdout: 'baum\nsrc/x.ts\nandere.ts\n' })]
  ]
  const lauf =
    (ohne: readonly string[] = []) =>
    (file: string, args: readonly string[]): Promise<string> => {
      const aufruf = [file, ...args].join(' ')
      const fehlt = ohne.some((teil) => aufruf.includes(teil)) ? new Error('fehlt') : undefined
      const antwort = fehlt ?? ANTWORTEN.find(([teil]) => aufruf.includes(teil))?.[1] ?? ''
      return antwort instanceof Error ? Promise.reject(antwort) : Promise.resolve(antwort)
    }

  it('sammelt Tickets, Abstand, Nachbarn und Konflikte', async () => {
    expect(await leseAngaben(1, 'o/r', lauf())).toMatchObject({
      hinterBasis: 3,
      konflikte: [],
      tickets: [{ id: 'kasse/04', offeneKriterien: 1, fertig: false }],
      enthaltenIn: ['feature/x'],
      ueberschneidungen: [{ nummer: 2, dateien: [ticket, 'src/x.ts'], konflikte: ['src/x.ts'] }]
    })
  })
  it('lässt weg, was nicht zu lesen war, statt es für leer zu halten', async () => {
    const angaben = await leseAngaben(1, 'o/r', lauf(['diff', 'merge-tree', 'check-runs']))
    expect(lieferwegAus(angaben!).luecken).toEqual([
      'Prüfungen der CI',
      'Konflikte mit der Basis',
      'Tickets des Pull Requests',
      'Überschneidung mit anderen Pull Requests'
    ])
  })
  it('kennt nur offene Pull Requests', async () => {
    expect(await leseAngaben(9, 'o/r', lauf())).toBeUndefined()
  })
  it.each([
    [['391'], { nummer: 391, json: false }],
    [['#391', '--json'], { nummer: 391, json: true }],
    [['https://github.com/o/r/pull/7/files'], { nummer: 7, json: false, repo: 'o/r' }],
    [['7', '--repo', 'o/r/../x'], undefined],
    [['abc'], undefined],
    [[], undefined]
  ])('versteht %j', (args, erwartet) => {
    expect(aufrufAus(args)).toEqual(erwartet)
  })
})
