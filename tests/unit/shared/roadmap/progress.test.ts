/** Der Fortschritt eines Vorhabens (remote-control/570): aus dem Umfang seines Release, sonst aus seinen Bereichen. */
import { describe, expect, it } from 'vitest'
import { readRelease } from '@src/shared/releases/read'
import { undertakingProgress, type CountedTicket, type ProgressBoard } from '@src/shared/roadmap/progress'
import type { Reference } from '@src/shared/roadmap/parser'
import { defaultConfig } from '@src/shared/workflow/config'
import type { Ticket } from '@src/shared/workflow/model'

const titles = {
  inbox: 'Inbox',
  clarify: 'Clarify',
  ready: 'Ready',
  build: 'Build',
  verify: 'Verify',
  closed: 'Closed'
}
const ticket = (feature: string, number: string, status: string, more: Partial<CountedTicket> = {}): CountedTicket => ({
  path: `.scratch/${feature}/issues/${number}-x.md` as Ticket['path'],
  ...{ feature, number, status, stage: '', type: 'task', archivedFrom: '' },
  ...more
})
const board: ProgressBoard = {
  config: {
    ...defaultConfig(titles, '', '', ''),
    epics: [{ id: 'start', title: 'Start', description: '', features: [] }]
  },
  areas: [
    { id: 'paket', epic: 'start', sunset: false },
    { id: 'suche', epic: '', sunset: false },
    { id: 'alt', epic: '', sunset: true }
  ],
  tickets: [
    ticket('paket', '01', 'resolved'),
    ticket('paket', '02', 'ready-for-agent', { stage: 'verify' }),
    ticket('paket', '03', 'wontfix'),
    ticket('suche', '01', 'needs-info', { type: 'bug' }),
    ticket('alt', '01', 'resolved')
  ]
}
const plan = (head: string) => readRelease('0.1.0.md', `---\nschema_version: 1\nversion: "0.1.0"\n${head}---\n`)
const scope =
  'status: "in-progress"\nscope:\n  - ticket: "paket/01"\n  - epic: "start"\n  - ticket: "alt/01"\n  - ticket: "fehlt/09"\n'
const from = (release: string, ...references: Reference[]) => ({ release, references })
const area = (id: string): Reference => ({ kind: 'area', id })

describe('Ohne Release', () => {
  it('zählt alle Tickets der Epics und Bereiche, auch alte, je Spalte mit ihrer Bedeutung', () => {
    expect(undertakingProgress(from('', { kind: 'epic', id: 'start' }, area('suche')), board)).toEqual({
      basis: 'references',
      total: 4,
      columns: [
        { title: 'Inbox', role: 'triage', count: 1 },
        { title: 'Clarify', role: 'clarify', count: 1 },
        { title: 'Verify', role: 'review', count: 1 },
        { title: 'Closed', role: 'done', count: 1 }
      ]
    })
  })

  it('nimmt `without` aus und zählt mit `bugs` nur Fehler', () => {
    expect(undertakingProgress(from('', { kind: 'bugs' }), board)).toMatchObject({ total: 1 })
    expect(undertakingProgress(from('', { kind: 'all' }, { kind: 'without', id: 'paket' }), board)).toMatchObject({
      total: 2
    })
  })

  it('hat ohne Verweis auf Tickets keine Zahlen; ein Bereich ohne Tickets hat die Zahl null', () => {
    expect(undertakingProgress(from('', { kind: 'pull-request', number: 7 }), board)).toEqual({ basis: 'none' })
    expect(undertakingProgress(from('', area('leer')), board)).toEqual({ basis: 'references', total: 0, columns: [] })
  })
})

describe('Mit Release', () => {
  it('zählt den Umfang statt der Bereiche und nennt Verworfenes und nicht Gefundenes', () => {
    expect(undertakingProgress(from('0.1.0', area('suche')), board, plan(scope))).toEqual({
      basis: 'release',
      done: 1,
      total: 2,
      // Das abgelehnte und das im eingestellten Bereich.
      discarded: 2,
      missing: 1,
      partly: false,
      columns: [
        { title: 'Verify', role: 'review', count: 1 },
        { title: 'Closed', role: 'done', count: 1 }
      ]
    })
  })

  it('zählt beide Prüfspalten und lässt ein offen archiviertes Ticket aus', () => {
    const columns = board.config.columns.flatMap((column) =>
      column.id === 'verify' ? [column, { ...column, id: 'accept', title: 'Abnahme' }] : [column]
    )
    const tickets = [
      ticket('paket', '01', 'ready-for-agent', { stage: 'verify' }),
      ticket('paket', '02', 'ready-for-agent', { stage: 'accept' }),
      ticket('paket', '03', 'archived', { stage: 'accept', archivedFrom: 'ready-for-agent' })
    ]
    const progress = undertakingProgress(
      from('0.1.0'),
      { ...board, config: { ...board.config, columns }, tickets },
      plan(scope)
    )
    expect(progress).toMatchObject({
      total: 2,
      discarded: 1,
      columns: [
        { title: 'Verify', role: 'review', count: 1 },
        { title: 'Abnahme', role: 'review', count: 1 }
      ]
    })
  })

  it('nennt nach dem Veröffentlichen die feste Zahl der Auslieferung', () => {
    const released = plan('status: "released"\nrelease_date: 2027-01-02\nshipped:\n  - "paket/01"\n  - "fehlt/09"\n')
    expect(undertakingProgress(from('0.1.0'), board, released)).toMatchObject({
      basis: 'shipped',
      shipped: 2,
      partly: false
    })
  })

  it('sagt, wenn ein Teil der Plandatei nicht gilt', () => {
    const broken = plan('scope:\n  - ticket: "paket/01"\n  - quatsch: 1\n')
    expect(undertakingProgress(from('0.1.0'), board, broken)).toMatchObject({
      basis: 'release',
      total: 1,
      partly: true
    })
  })

  it.each([
    ['bald', undefined, 'invalid-version'],
    ['0.1.0', plan('status: "cancelled"\n'), 'cancelled'],
    ['0.1.0', undefined, 'missing'],
    ['0.1.0', { state: 'missing' } as const, 'missing'],
    ['0.1.0', { state: 'unreadable' } as const, 'unreadable'],
    ['0.1.0', readRelease('0.1.0.md', 'kein Frontmatter'), 'unreadable']
  ])('weicht bei „%s“ mit %o nicht auf die Bereiche aus: %s', (release, planned, reason) => {
    expect(undertakingProgress(from(release, area('suche')), board, planned)).toEqual({
      basis: 'release-unavailable',
      reason
    })
  })
})
