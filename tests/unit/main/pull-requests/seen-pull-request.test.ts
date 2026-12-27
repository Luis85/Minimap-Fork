/** Was ein anderer als der Besitzer von einem Pull Request sieht (git/14): Nur das Gesperrte fehlt, alles Offene bleibt. */
import { describe, expect, it, vi } from 'vitest'
import { inspectionSeen, pullRequestSeen } from '@src/main/pull-requests/seen-pull-request'
import type { RepositoryView } from '@src/main/ports/repository-view'
import type { PrInspection, PullRequest } from '@src/shared/pull-requests'
import { BASE, HEAD, recorded } from '@tests/support/pull-request-operations'

const SHUT = 'daten/issues/01-geheim.md'
const OPEN = '.scratch/export/issues/01-csv.md'
const shut = vi.fn(async (path: string) => path.startsWith('daten/') || path.startsWith('../'))
const checkout = { shut, open: async <T>(files: readonly T[]) => [...files] }
const view: RepositoryView = {
  whole: false,
  ...checkout,
  shutEntry: shut,
  shutFolder: async (folder) => folder.startsWith('/projekt/daten'),
  naming: async () => () => false,
  at: async () => checkout
}
const seen = (more: Partial<PullRequest>) => pullRequestSeen(recorded('pr', more).pr, view)

describe('Beschreibung und Blocker', () => {
  it.each([
    `- \`${SHUT}\``,
    `- \`${SHUT}\` · Titel`,
    `- [Titel](${SHUT})`,
    `- [Titel](../../${SHUT})`,
    `- **${SHUT}**`,
    `- Ticket:${SHUT}`,
    `- /projekt/${SHUT}`,
    `- https://github.com/a/b/blob/feature/x/${SHUT}#L3`,
    '- [Titel](daten/issues/01-geheim(alt).md)'
  ])('streicht die Zeile %s und keine daneben', async (row) => {
    const open = `Text\n\n## Tickets\n\n- \`${OPEN}\` · CSV\n- [CSV](../../${OPEN})`
    expect((await seen({ description: `${open}\n${row}\n\nEnde` })).description).toBe(`${open}\n\nEnde`)
  })

  it('lässt Verweise auf Pull Requests und offene Tickets stehen', async () => {
    const blockers = ['#7', 'acme/shop#7', 'pr-eins', 'export/01', OPEN]
    expect(await seen({ blockers: [...blockers, SHUT, `wartet auf ${SHUT}`] })).toMatchObject({ blockers })
  })

  it('fragt nach jedem Pfad einmal, auch bei vielen Schrägstrichen ohne Ende', async () => {
    shut.mockClear()
    await seen({ tickets: [OPEN], description: `- \`${OPEN}\`\n`.repeat(50) + `/${'a/'.repeat(50_000)}issues/x.md` })
    expect(shut).toHaveBeenCalledTimes(1)
  })
})

describe('Notizen', () => {
  const note = async (more: Partial<PullRequest['notes'][number]>) => {
    const { notes } = await seen({ notes: [{ text: 'Offen', head: HEAD, createdAt: 1, resolved: false, ...more }] })
    return notes[0]!
  }

  it.each([
    ['eine Zeile', '+++ b/src/csv.ts · 5\n+neu'],
    ['über zwei Abschnitte', '+++ b/src/csv.ts · 4\n@@ -1 +1 @@\n-alt\n+neu\n@@ -9 +9 @@\n mitte'],
    ['ein Name in Anführungszeichen', '+++ "b/src/\\303\\234bung.ts" · 5\n+neu']
  ])('behält das Zitat aus einer offenen Datei: %s', async (_name, excerpt) => {
    expect(await note({ excerpt })).toMatchObject({ excerpt })
  })

  it.each([
    ['gesperrte Datei', '+++ b/daten/x.md · 5\n+neu'],
    ['gesperrte Datei in Anführungszeichen', '+++ "b/daten/\\303\\234.md" · 5\n+neu'],
    ['ohne Datei, wie bei einer Liste von GitHub', ' · 5\n+neu'],
    ['gelöschte Datei', '+++ /dev/null · 5\n-alt'],
    ['Auswahl ab der Mitte des Namens', '+++ b/sr · 4\nc/x.ts\n@@ -1 +1 @@\n+neu'],
    ['Mitte des Namens nach einem Strich', '+++ b/mein · 4\n-geheim.md\n@@ -1 +1 @@\n+neu'],
    ['Auswahl aus dem Kopf der nächsten Datei', '+++ b/src/csv.ts · 7\n b/daten/x.md'],
    ['Zeile mit einem Pfad aus einem Diff', '+++ b/src/csv.ts · 5\n+a/daten/x.md'],
    ['Auswahl bis in die nächste Datei', '+++ b/src/csv.ts · 5\n+neu\ndiff --git a/x b/x\n--- a/x\n+++ b/x']
  ])('lässt es weg, wenn die Datei zu oder unklar ist: %s', async (_name, excerpt) => {
    const found = await note({ excerpt })
    expect(found).not.toHaveProperty('excerpt')
    expect(found.text).toBe('Offen')
  })

  it('streicht Ticket und Wortlaut des Kriteriums, nicht den Befund; ein offenes Ticket bleibt', async () => {
    const text = (path: string) => `Produkt · Frage\n${path}\nWortlaut\nStand · ${HEAD}\nBefund`
    expect((await note({ verdict: 'question', text: text(SHUT) })).text).toBe(
      `Produkt · Frage\nStand · ${HEAD}\nBefund`
    )
    expect((await note({ verdict: 'question', text: text(OPEN) })).text).toBe(text(OPEN))
  })

  it('jede Notiz bleibt an ihrer Stelle, denn Antworten zählen danach', async () => {
    const plain = { head: HEAD, createdAt: 1, resolved: false }
    const { notes } = await seen({
      notes: [
        { ...plain, text: SHUT },
        { ...plain, text: 'Zwei' }
      ]
    })
    expect(notes.map(({ text }) => text)).toEqual(['', 'Zwei'])
  })
})

describe('Texte der Plattform', () => {
  const FILE = 'daten/geheim.md'
  const empty: PrInspection = { head: HEAD, base: BASE, dirty: false, diff: '', commits: [], checks: [], comments: [] }
  const inspected = (more: Partial<PrInspection>) => inspectionSeen({ ...empty, ...more }, recorded('pr').pr, view)
  const discussion = { repository: 'a/b', number: 1, login: 'Ada', head: HEAD, description: '', threads: [] }

  it('streicht aus Kommentaren nur die Zeilen mit einem gesperrten Pfad, und beide Listen bleiben gleich lang', async () => {
    const bodies = [`Gut\n${FILE}:3 passt nicht\nEnde`, 'src/csv.ts passt']
    const found = await inspected({
      messages: bodies.map((body) => ({ author: 'Ada', body })),
      comments: bodies.map((body) => `Ada · ${body}`)
    })
    expect(found.messages?.map(({ body }) => body)).toEqual(['Gut\nEnde', 'src/csv.ts passt'])
    expect(found.comments).toEqual(['Ada · Gut\nEnde', 'Ada · src/csv.ts passt'])
  })

  it('lässt Commits und Threads weg, die in der ersten Zeile so etwas nennen, sonst nur die Zeile', async () => {
    const texts = [`1 ${FILE} ergänzt`, `2 Text\n\nsiehe ${FILE}\nEnde`, '3 src/csv.ts']
    const found = await inspected({
      commits: texts,
      discussion: { ...discussion, threads: texts.map((title, index) => ({ id: index + 1, title })) }
    })
    expect(found.commits).toEqual(['2 Text\n\nEnde', '3 src/csv.ts'])
    expect(found.discussion?.threads).toEqual([
      { id: 2, title: '2 Text\n\nEnde' },
      { id: 3, title: '3 src/csv.ts' }
    ])
  })

  it('auch Titel und Beschreibung nennen keine gesperrte Datei, die kein Ticket ist', async () => {
    expect(await seen({ title: `${FILE} umbauen`, description: `Eins\n${FILE}\nZwei` })).toMatchObject({
      title: '',
      description: 'Eins\nZwei'
    })
    expect(await seen({ title: 'src/csv.ts umbauen' })).toMatchObject({ title: 'src/csv.ts umbauen' })
    expect(await inspected({ description: `Eins\n${FILE}` })).toMatchObject({ description: 'Eins' })
  })
})
