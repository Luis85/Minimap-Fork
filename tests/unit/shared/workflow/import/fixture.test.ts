/**
 * Der Import-Plan für die erfundene Quelle unter
 * `fixtures/workflow-board/import/quelle/` (siehe README dort).
 */
import { describe, expect, it } from 'vitest'
import { planImport } from '@src/shared/workflow/import/plan'
import type { ImportPlan } from '@src/shared/workflow/import/plan-model'
import { defaultImportMapping, surveyImport, ticketStatusCounts } from '@src/shared/workflow/import/survey'
import { labels, noExisting } from './files.testutil'

// Über Vite eingelesen, weil shared keine Node-Module importiert; `.obsidian/` trifft das Muster nicht.
const raw = import.meta.glob<string>('@fixtures/workflow-board/import/quelle/**/*.md', {
  query: '?raw',
  import: 'default',
  eager: true
})
const files = Object.entries(raw).map(([path, text]) => ({ path: path.split('/import/quelle/')[1] ?? path, text }))

const survey = surveyImport(files)
const mapping = defaultImportMapping(survey)
const result = planImport({ files, mapping, existing: noExisting, labels }) as ImportPlan

const titles = (title: string) =>
  result.features
    .find((one) => one.title === title)
    ?.tickets.map(({ number, title, partOf }) => [number, title, partOf])

describe('Fixture: Stadtbibliothek', () => {
  it('liest alle Markdown-Dateien ohne `.obsidian/`', () => {
    expect(files).toHaveLength(34)
    expect(files.some(({ path }) => path.startsWith('.obsidian'))).toBe(false)
  })

  it('zählt Typen und Ticket-Status mit Vorbelegung', () => {
    expect(survey.withoutType).toBe(4)
    expect(Object.fromEntries(survey.types.map(({ value, count }) => [value, count]))).toEqual({
      PBI: 8,
      Feature: 5,
      UserStory: 3,
      Bug: 2,
      'Domain Card': 2,
      Documentation: 2,
      Epic: 2,
      Issue: 2,
      FEATURE: 1,
      Story: 1,
      Task: 1,
      epic: 1
    })
    expect(mapping.types).toMatchObject({
      Epic: { level: 'epic' },
      epic: { level: 'epic' },
      FEATURE: { level: 'feature' },
      UserStory: { level: 'ticket', ticketType: 'task' },
      Issue: { level: 'ticket', ticketType: 'bug' },
      'Domain Card': { level: 'skip' },
      Documentation: { level: 'skip' }
    })
    expect(Object.fromEntries(ticketStatusCounts(survey, mapping).map(({ value, count }) => [value, count]))).toEqual({
      New: 4,
      'In Progress': 3,
      '': 2,
      Done: 2,
      Closed: 1,
      'In Review': 1,
      'In Test': 1,
      Ready: 1,
      Rejected: 1,
      Resolved: 1
    })
    expect(mapping.statuses).toMatchObject({ '': 'needs-triage', 'In Test': 'ready-for-human', Removed: 'wontfix' })
  })

  it('die Summe der Zähler ist die Zahl der Dateien', () => {
    expect(result.counts).toEqual({
      epic: 3,
      feature: 6,
      ticket: 11,
      'without-feature': 2,
      'parent-not-found': 3,
      'duplicate-name': 1,
      skipped: 8,
      'already-imported': 0
    })
    expect(Object.values(result.counts).reduce((a, b) => a + b, 0)).toBe(files.length)
  })

  it('Epics, Features und ihre Epics', () => {
    expect(result.epics.map(({ id, title }) => [id, title])).toEqual([
      ['ausleihe-digital', 'Ausleihe digital'],
      ['bestand-und-katalog', 'Bestand und Katalog'],
      ['veranstaltungen', 'Veranstaltungen']
    ])
    expect(result.features.map(({ folder, epic, sunset }) => [folder, epic, sunset])).toEqual([
      ['kinderecke', undefined, false],
      ['lesungen-planen', 'veranstaltungen', false],
      ['mahnwesen-alt', 'ausleihe-digital', true],
      ['medienrueckgabe-automat', 'bestand-und-katalog', false],
      ['online-verlaengerung', 'ausleihe-digital', false],
      ['vormerkungen', 'ausleihe-digital', false],
      ['ohne-feature', undefined, false]
    ])
  })

  it('vierte und fünfte Stufe im Feature des obersten Ticket-Vorfahren', () => {
    expect(titles('Online-Verlängerung')).toEqual([
      ['01', 'PBI-102 Verlängerungsfrist anzeigen', undefined],
      ['02', 'PBI-101 Verlängerung im Konto', undefined],
      ['03', 'UserStory Erinnerung per Mail', '02'],
      ['04', 'UserStory Push-Hinweis', '02']
    ])
    expect(titles('Vormerkungen')).toEqual([
      ['01', 'Story Vormerkung per App', undefined],
      ['02', 'PBI-110 Vormerkung abbrechen', undefined],
      ['03', 'Story Warteliste', undefined]
    ])
  })

  it('Tickets ohne Feature, nicht gefundene Elternteile und doppelte Namen mit Dateiliste', () => {
    expect(titles('Ohne Feature')?.map(([, title]) => title)).toEqual([
      'Bug Waise',
      'Issue Ohne Zuhause',
      'PBI-120 Lesesaal buchen',
      'PBI-130 Spielecke',
      'Rückgabe-Station'
    ])
    const paths = (outcome: string) => result.outcomes.filter((one) => one.outcome === outcome).map(({ path }) => path)
    expect(paths('parent-not-found')).toEqual([
      'Backlog/PBI-120 Lesesaal buchen.md',
      'Backlog/PBI-130 Spielecke.md',
      'Fehler/Issue Ohne Zuhause.md'
    ])
    expect(paths('duplicate-name')).toEqual(['Backlog/Notizen.md'])
  })

  it('Quell-ID, Text und übrige Frontmatter eines Tickets', () => {
    const tickets = result.features.flatMap((one) => one.tickets)
    const pbi = tickets.find(({ title }) => title === 'PBI-101 Verlängerung im Konto')
    expect(pbi).toMatchObject({ sourceId: 'PBI-101', status: 'claimed', ticketType: 'task' })
    expect(pbi?.body).toContain('## Akzeptanzkriterien\n\n- [ ] Der Knopf fehlt')
    expect(pbi?.origin).toEqual([
      { key: 'type', value: 'PBI' },
      { key: 'pbl-id', value: 'PBI-101' },
      { key: 'parent', value: '[[Online-Verlängerung]]' },
      { key: 'status', value: 'In Progress' },
      { key: 'order', value: '2' },
      { key: 'moscow', value: 'Must' },
      { key: 'assignee', value: '[[Erika Beispiel]]' },
      { key: 'created', value: '2026-10-01' },
      { key: 'tags', value: 'konto, verlaengerung' }
    ])
    expect(tickets.find(({ title }) => title.startsWith('PBI-102'))?.sourceId).toBe('007')
    expect(tickets.find(({ title }) => title.startsWith('PBI-110'))?.sourceId).toBe('110')
  })
})
