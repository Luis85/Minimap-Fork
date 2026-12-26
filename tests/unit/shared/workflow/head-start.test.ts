import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import { stringify } from 'yaml'
import { DEFAULT_AUTOPILOT } from '@src/shared/autopilot/config'
import { autopilotQueue } from '@src/shared/autopilot/queue'
import { entryPath } from '@src/shared/brands'
import { applyTicketChange, type Change } from '@src/shared/workflow/apply-change'
import { defaultConfig } from '@src/shared/workflow/config'
import { featureInfo, readTicket } from '@src/shared/workflow/markdown'
import type { Ticket } from '@src/shared/workflow/model'
import { feature } from '../../builders'

/**
 * Alle Felder eines Kopfs kommen aus demselben Leser (workflow-board/92): Ein Ticket, dessen Status Minimap liest, dessen
 * Blocker oder Typ aber nicht, startete der Autopilot sonst, obwohl es blockiert ist.
 */

const config = defaultConfig(
  { inbox: 'E', clarify: 'K', ready: 'B', build: 'A', verify: 'N', closed: 'G' },
  'P',
  'F',
  'B'
)
const read = (number: string, head: string, body = '\n- [x] a\n'): Ticket =>
  readTicket(entryPath(`.scratch/f/issues/${number}-t.md`), `---\n${head}\n---\n# ${number}: T\n${body}`, 'h')!
const blocker = read('02', 'status: ready-for-human')

/** Was der Wächter holt, wenn das Feature „Autopilot“ trägt. */
const pickable = (head: string, spec = 'autopilot: true'): string[] =>
  autopilotQueue({
    workflow: config,
    autopilot: DEFAULT_AUTOPILOT,
    features: [feature({ id: 'f', ...featureInfo('f', `---\n${spec}\n---\n`) })],
    tickets: [read('01', head), blocker],
    worktrees: [],
    sessions: []
  }).pickable.map(({ ticket }) => ticket.number)

/** Warum sich das Ticket nicht schließen und in der Prüfspalte nicht annehmen lässt. */
function refusals(head: string): unknown[] {
  const change = (kind: 'resolve' | 'review') => {
    const ticket = read('01', head)
    const facts = { boardTickets: [ticket, blocker], boardDoneInMain: [], featureSunset: false }
    const what: Change =
      kind === 'resolve' ? { kind } : { kind, action: { kind: 'accept' }, date: '2026-12-26', notes: [] }
    const inReview = kind === 'review' ? { ...ticket, stage: 'verify' } : ticket
    const result = applyTicketChange(inReview, ticket.markdown, what, facts, config, 'de')
    return 'refused' in result ? result.refused : 'geschrieben'
  }
  return [change('resolve'), change('review')]
}

const blocked: [string, string][] = [
  ['Klammern', '{ status: ready-for-agent, blocked_by: ["02"] }'],
  ['Klammern, Nummer ohne Anführungszeichen', '{ status: ready-for-agent, blocked_by: [02] }'],
  ['Klammern über mehrere Zeilen', '{\n  status: ready-for-agent,\n  blocked_by: [\n    02\n  ]\n}'],
  ['eingerückt', '  status: ready-for-agent\n  blocked_by: ["02"]'],
  ['Namen in Anführungszeichen', '"status": ready-for-agent\n"blocked_by": ["02"]'],
  ['Schlüssel hinter ?', '? status\n: ready-for-agent\n? blocked_by\n: - 02'],
  ['Liste mit Kommentarzeile davor', 'status: ready-for-agent\nblocked_by:\n  # K\n  - 02'],
  ['Liste über mehrere Zeilen', 'status: ready-for-agent\nblocked_by: [\n  02\n]'],
  ['Blocktext', 'status: ready-for-agent\nblocked_by: >-\n  02'],
  ['ein anderes Feature', '{ status: ready-for-agent, blocked_by: [g/07] }']
]

/** Köpfe, in denen sich ein Feld, an dem der Start hängt, nicht sicher lesen lässt. */
const unread: [string, string][] = [
  ['ein Verweis', 'status: ready-for-agent\nliste: &b ["02"]\nblocked_by: *b'],
  ['ein doppeltes Feld im eingerückten Kopf', '  status: ready-for-agent\n  type: task\n  type: grilling'],
  ['ein Fehler im Kopf', 'status: ready-for-agent\n  blocked_by: ["02"'],
  ['ein Abschnitt als Abhängigkeit', '{ status: ready-for-agent, blocked_by: { a: "02" } }'],
  ['eine Liste mit einem Abschnitt', '{ status: ready-for-agent, blocked_by: [{ a: "02" }] }'],
  ['eine Liste mit einem leeren Eintrag', '{ status: ready-for-agent, blocked_by: [~] }'],
  ['ein Abschnitt als Typ', 'status: ready-for-agent\ntype:\n  a: grilling'],
  ['eine Liste als Typ', '{ status: ready-for-agent, type: [grilling] }'],
  ['eine Liste aus Zeilen als Typ', 'status: ready-for-agent\ntype:\n  - grilling'],
  ['ein Abschnitt als Spalte', 'status: ready-for-agent\nstage:\n  a: verify'],
  ['ein Abschnitt als Sessions', 'status: ready-for-agent\nsessions:\n  a: eins'],
  ['eingemischte Felder', 'status: ready-for-agent\n<<: { type: grilling }'],
  ['zu lang für den Leser', `{ status: ready-for-agent, blocked_by: ["02"], x: "${'y'.repeat(70_000)}" }`]
]

describe('Kein Ticket startet oder schließt an einem Feld vorbei, das es zurückhält', () => {
  it('ohne Blocker und mit erlaubtem Typ startet es, in jeder Form', () => {
    for (const head of [
      'status: ready-for-agent',
      '{ status: ready-for-agent }',
      '{ status: ready-for-agent, type: bug, blocked_by: [] }',
      '  status: ready-for-agent\n  type: task # K',
      '"status": ready-for-agent\ntitle: >-\n  A'
    ])
      expect(pickable(head)).toEqual(['01'])
  })

  it.each(blocked)('blockiert: %s', (_name, head) => {
    expect(pickable(head)).toEqual([])
    expect(refusals(head)).toEqual(['blocked', 'blocked'])
  })

  it.each(unread)('nicht sicher zu lesen: %s', (_name, head) => {
    expect(pickable(head)).toEqual([])
    expect(refusals(head)).toEqual(['blocked', 'blocked'])
  })

  it.each([
    ['Klammern', '{ status: ready-for-agent, type: grilling }'],
    ['eingerückt', '  status: ready-for-agent\n  type: grilling'],
    ['Blocktext', 'status: ready-for-agent\ntype: >-\n  grilling'],
    ['Wert darunter', 'status: ready-for-agent\ntype:\n  grilling']
  ])('Typ, den er nicht starten darf: %s', (_name, head) => {
    expect(read('01', head).type).toBe('grilling')
    expect(pickable(head)).toEqual([])
  })

  it('ein Feature, dessen Kopf sich nicht sicher lesen lässt, ist nicht markiert', () => {
    const head = 'status: ready-for-agent'
    expect(pickable(head, '{ autopilot: true }')).toEqual(['01'])
    expect(pickable(head, 'autopilot: true\nstatus: &s sunset\nx: *s')).toEqual([])
    expect(pickable(head, 'autopilot: true\nstatus:\n  a: sunset')).toEqual([])
  })

  it('zufällige Köpfe: nie ein blockiertes oder eines von verbotenem Typ', async () => {
    const flow = (data: object): string => JSON.stringify(data)
    const forms: ((data: object) => string)[] = [
      flow,
      (data) => stringify(data, { collectionStyle: 'flow' }),
      (data) => stringify(data).trimEnd(),
      (data) => stringify(data).trimEnd().replace(/^/gm, '  '),
      (data) => stringify(data, { defaultKeyType: 'QUOTE_DOUBLE', defaultStringType: 'BLOCK_FOLDED' }).trimEnd(),
      (data) => stringify(data, { defaultStringType: 'QUOTE_SINGLE' }).trimEnd().replace(/$/gm, ' # K')
    ]
    await fc.assert(
      fc.property(
        fc.record({
          type: fc.constantFrom('task', 'bug', 'grilling', 'research', 'prototype'),
          blocked_by: fc.constantFrom([], ['02'], [2], ['g/07', '02'], '02'),
          title: fc.string()
        }),
        fc.shuffledSubarray(['type', 'blocked_by', 'title'] as const),
        fc.constantFrom(...forms),
        (values, keys, form) => {
          const data = { status: 'ready-for-agent', ...Object.fromEntries(keys.map((key) => [key, values[key]])) }
          const isFree =
            (!keys.includes('type') || ['task', 'bug'].includes(values.type)) &&
            (!keys.includes('blocked_by') || !values.blocked_by.length)
          if (!isFree) expect(pickable(form(data))).toEqual([])
        }
      ),
      { numRuns: 300, seed: 92 }
    )
  })
})

describe('Alle Felder des Kopfs kommen aus demselben Leser', () => {
  it('am Ticket', () => {
    const head =
      '{ title: "Ein\\nTitel", description: "Zeile 1\\nZeile 2", type: BUG, studio: shop, blocked_by: [2, g/7], ' +
      'references: [a.md, 7] }'
    expect(read('01', head)).toMatchObject({
      title: 'Ein Titel',
      description: 'Zeile 1\nZeile 2',
      type: 'bug',
      studio: 'shop',
      blockedBy: ['02', 'g/07'],
      references: ['a.md', '7']
    })
  })

  it('am Feature', () => {
    const head = '{ ideas: [ideen/01, ideen/02], studio: "shop:kasse", imported_bucket: without-feature }'
    expect(featureInfo('f', `---\n${head}\n---\n`)).toMatchObject({
      ideas: ['ideen/01', 'ideen/02'],
      studio: 'shop:kasse',
      withoutFeature: true
    })
  })

  it('ein Kommentar hinter Titel und Beschreibung bleibt sichtbar wie am Feature', () => {
    expect(read('01', 'title: Absturz # 3\ndescription: Text # 4')).toMatchObject({
      title: 'Absturz # 3',
      description: 'Text # 4'
    })
  })
})
