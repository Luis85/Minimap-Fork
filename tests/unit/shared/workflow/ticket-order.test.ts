/** Das Format der Folge einzelner Tickets und was beim Ordnen herausfällt (workflow-board/101, ADR 0074). */
import * as fc from 'fast-check'
import { describe, expect, it } from 'vitest'
import type { WorkflowSnapshot } from '@src/shared/workflow/model'
import {
  orderedForBoard,
  orderRank,
  parseTicketOrder,
  ticketOrderText,
  withOthersKept
} from '@src/shared/workflow/ticket-order'
import { ticket as buildTicket } from '../../builders'

const text = (value: unknown) => JSON.stringify(value)

describe('Lesen', () => {
  it('nimmt die Tickets in ihrer Folge, jedes einmal an seiner ersten Stelle', () => {
    expect(parseTicketOrder(text({ version: 1, tickets: ['b/02', 'a/01', 'b/2', 'a/10'] }))).toEqual({
      tickets: ['b/02', 'a/01', 'a/10']
    })
  })

  it('überspringt Zeilen, die kein Ticket nennen, und behält die übrigen', () => {
    const tickets = ['a/01', '', 'a', 'a/', '/01', 'a/b/01', 'a/x1', 7, null, { ticket: 'a/03' }, 'mit Leer/02']
    expect(parseTicketOrder(text({ version: 1, tickets }))).toEqual({ tickets: ['a/01', 'mit Leer/02'] })
  })

  it('kommt mit BOM, CRLF, ohne Endzeile und ohne `version` zurecht', () => {
    const file = '\uFEFF{\r\n  "tickets": [\r\n    "a/01"\r\n  ]\r\n}'
    expect(parseTicketOrder(file)).toEqual({ tickets: ['a/01'] })
  })

  it.each([
    ['kaputtes JSON', '{ "version": 1, "tickets": [', 'invalid'],
    ['eine leere Datei', '', 'invalid'],
    ['Konfliktmarken', '<<<<<<< HEAD\n{}\n=======\n', 'invalid'],
    ['eine Liste statt eines Objekts', '["a/01"]', 'invalid'],
    ['keine Liste `tickets`', '{ "version": 1 }', 'invalid'],
    ['eine unsinnige Fassung', '{ "version": "1", "tickets": [] }', 'invalid'],
    ['eine neuere Fassung', '{ "version": 2, "tickets": { "a/01": 1 } }', 'version']
  ])('nennt für %s das Problem', (_name, file, problem) => {
    expect(parseTicketOrder(file)).toEqual({ problem })
  })
})

describe('Schreiben', () => {
  it('setzt je Zeile ein Ticket und endet mit einem Zeilenende', () => {
    expect(ticketOrderText(['b/02', 'a/01'])).toBe(
      '{\n  "version": 1,\n  "tickets": [\n    "b/02",\n    "a/01"\n  ]\n}\n'
    )
  })

  it('behält unbekannte Schlüssel, Zeilenenden und BOM der Datei', () => {
    const before = '\uFEFF{\r\n  "tickets": ["a/01"],\r\n  "notiz": "bleibt",\r\n  "__proto__": 1\r\n}'
    const after = ticketOrderText(['a/02'], before)
    expect(after.startsWith('\uFEFF{\r\n')).toBe(true)
    expect(after.replaceAll('\r\n', '')).not.toContain('\n')
    expect(after).toContain('"notiz": "bleibt"')
    expect(after).toContain('"__proto__": 1')
    expect(parseTicketOrder(after)).toEqual({ tickets: ['a/02'] })
  })

  it('geschrieben und gelesen ergibt dieselbe Folge', async () => {
    const area = fc.stringMatching(/^[a-zäß][a-z0-9 ._-]{0,8}$/)
    const entry = fc.tuple(area, fc.integer({ min: 1, max: 999 })).map(([name, number]) => `${name}/${number}`)
    await fc.assert(
      fc.property(fc.uniqueArray(entry, { maxLength: 20 }), (tickets) => {
        expect(parseTicketOrder(ticketOrderText(tickets))).toEqual({ tickets })
      }),
      { seed: 101, numRuns: 200 }
    )
  })

  it('jeder Text ergibt eine Folge oder ein Problem', async () => {
    const part = fc.constantFrom(
      '{',
      '}',
      '[',
      ']',
      '"version"',
      ':',
      '1',
      '2',
      ',',
      '"tickets"',
      '"a/01"',
      'null',
      '\n'
    )
    await fc.assert(
      fc.property(fc.array(part, { maxLength: 14 }), (parts) => {
        const read = parseTicketOrder(parts.join(''))
        expect('problem' in read || Array.isArray(read.tickets)).toBe(true)
      }),
      { seed: 101, numRuns: 500 }
    )
  })
})

it('der Rang zählt `07` und `7` als dasselbe Ticket, Unicode-Formen ebenso; Ungeordnetes steht gleichauf dahinter', () => {
  const rank = orderRank(['bereich/07', 'u\u0308ber/1'])
  expect(rank({ feature: 'bereich', number: '7' })).toBe(0)
  expect(rank({ feature: '\u00fcber', number: '01' })).toBe(1)
  expect(rank({ feature: 'bereich', number: '08' })).toBe(2)
  expect(rank({ feature: 'toString', number: '01' })).toBe(2)
})

describe('Was beim Ordnen in die Datei kommt', () => {
  const ticket = (id: string, fields: Parameters<typeof buildTicket>[0] = {}) => {
    const [feature = '', number = ''] = id.split('/')
    return buildTicket({ path: `.scratch/${feature}/issues/${number}-t.md`, feature, number, ...fields })
  }
  const board = (fields: Partial<WorkflowSnapshot>): WorkflowSnapshot => ({
    ...{ root: '.scratch', features: [], tickets: [], unreadable: [] },
    ...fields
  })

  it('nicht: erledigte, archivierte und fehlende, auch nach dem Umbenennen eines Bereichs', () => {
    const tickets = [
      ticket('neu/01'),
      ticket('a/02', { status: 'resolved' }),
      ticket('a/03', { status: 'archived' }),
      ticket('a/04', { status: 'needs-info' })
    ]
    const wanted = ['alt/01', 'a/04', 'a/02', 'a/03', 'a/99', 'neu/01', 'a/4']
    expect(orderedForBoard(wanted, board({ tickets }))).toEqual({
      kept: ['a/04', 'neu/01'],
      dropped: ['alt/01', 'a/02', 'a/03', 'a/99']
    })
  })

  it('ein Ticket, das nur in seinem Worktree erledigt ist, bleibt, bis es der Hauptordner sagt', () => {
    const tickets = [ticket('a/01', { status: 'resolved', worktree: '/wt' })]
    expect(orderedForBoard(['a/01'], board({ tickets })).kept).toEqual(['a/01'])
    const merged = board({ tickets, doneInMain: [tickets[0]!.path] })
    expect(orderedForBoard(['a/01'], merged).dropped).toEqual(['a/01'])
  })

  it('teilen sich zwei Tickets eine Nummer, genügt ein offenes', () => {
    const tickets = [ticket('a/01', { status: 'resolved' }), ticket('a/01', { path: '.scratch/a/issues/01-b.md' })]
    expect(orderedForBoard(['a/01'], board({ tickets })).kept).toEqual(['a/01'])
  })

  it.each([
    ['die Datei des Tickets unlesbar ist', { unreadable: ['.scratch/a/issues/01-t.md'] }, true],
    ['das Board unlesbar ist', { problem: 'unreadable' as const }, true],
    ['das Board nicht alle Tickets dieses Bereichs zeigt', { truncated: { features: false, ticketsOf: ['a'] } }, true],
    [
      'das Board nicht alle Tickets eines Bereichs in anderer Unicode-Form zeigt',
      { truncated: { features: false, ticketsOf: ['\u00fcber'] } },
      true,
      'u\u0308ber/01'
    ],
    ['das Board nicht alle Bereiche zeigt', { truncated: { features: true, ticketsOf: [] } }, true],
    ['ein Worktree nicht ganz lesbar war', { worktreesUnread: true }, true],
    ['die Worktrees unbekannt sind', {}, false]
  ] as [string, Partial<WorkflowSnapshot>, boolean, string?][])(
    'nichts geht verloren, solange %s',
    (_name, fields, complete, entry = 'a/01') => {
      expect(orderedForBoard([entry], board(fields), complete)).toEqual({ kept: [entry], dropped: [] })
    }
  )

  it('was nur dem Ordnenden verborgen ist, bleibt; was er neu errät, zählt als fehlend', () => {
    const wanted = ['a/01', 'zu/1', 'zu/02', 'weg/01']
    const own = { kept: ['a/01'] }
    const whole = { kept: ['a/01', 'zu/01', 'zu/02'] }
    expect(withOthersKept(wanted, ['zu/01', 'weg/01'], own, whole)).toEqual({
      kept: ['a/01', 'zu/1'],
      dropped: ['zu/02', 'weg/01']
    })
  })
})
