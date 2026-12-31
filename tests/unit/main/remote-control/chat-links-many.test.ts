/** Ein Aufruf mit vielen Zielen (remote-control/536): Ergebnis je Ziel, eine Rückfrage, einmal lesen. */
import { describe, expect, it, vi } from 'vitest'
import type { LinkRef } from '@src/shared/sessions/chat-links'
import { linkedChat, target } from './chat-links.testutil'

const ticket: LinkRef = { kind: 'ticket', id: 'chat/01' }
const other: LinkRef = { kind: 'ticket', id: 'chat/02' }
const feature: LinkRef = { kind: 'feature', id: 'chat' }
const pull: LinkRef = { kind: 'pull-request', id: '372' }
const context: LinkRef = { kind: 'work-context', id: 'k1' }
const numbers = (count: number, from = 1) =>
  Array.from({ length: count }, (_, at): LinkRef => ({ kind: 'ticket', id: `chat/${from + at + 100}` }))

describe('Viele Ziele in einem Aufruf', () => {
  it('verknüpft und löst gemischt und sagt es je Ziel; ein Fehler hält die anderen nicht auf', async () => {
    const { ask, at, session } = await linkedChat()
    await ask({ link: [ticket, pull] })
    const unknown: LinkRef = { kind: 'ticket', id: 'fremd/01' }
    const answer = await ask({ link: [other, feature, unknown, pull], unlink: [ticket, { kind: 'epic', id: 'handy' }] })
    expect(answer).toMatchObject({
      value: {
        links: [other, feature, pull],
        results: [
          { ...other, outcome: 'linked' },
          { ...feature, outcome: 'linked' },
          { ...unknown, reason: 'not-found' },
          { ...pull, outcome: 'unchanged' },
          { ...ticket, outcome: 'unlinked' },
          { kind: 'epic', id: 'handy', outcome: 'unchanged' }
        ]
      }
    })
    expect([at(ticket), at(other)]).toEqual([[], [session]])
  })

  it('nennt ein doppeltes Ziel einmal und ändert nichts an einem, das beides soll', async () => {
    const { ask } = await linkedChat()
    const spelled: LinkRef = { kind: 'pull-request', id: '#372' }
    expect(await ask({ link: [ticket, ticket, pull], unlink: [spelled] })).toMatchObject({
      value: {
        links: [ticket],
        results: [
          { ...ticket, outcome: 'linked' },
          { ...pull, reason: 'both' }
        ]
      }
    })
  })

  it('hält auch in einer Liste nur einen Arbeitsstand und ersetzt ihn nur ausdrücklich', async () => {
    const { ask } = await linkedChat()
    const next: LinkRef = { kind: 'work-context', id: 'k2' }
    expect(await ask({ link: [context, next] })).toMatchObject({
      value: { links: [context], results: [{ outcome: 'linked' }, { reason: 'occupied' }] }
    })
    expect(await ask({ link: [next, ticket] })).toMatchObject({
      value: { links: [ticket, context], wouldReplace: [context], results: [{ reason: 'occupied' }, {}] }
    })
    expect(await ask({ link: [next], replace: true })).toMatchObject({ value: { links: [ticket, next] } })
  })

  it('nimmt höchstens 200 je Chat', async () => {
    const { ask } = await linkedChat(
      'ask-first',
      numbers(202).map(({ kind, id }) => target(kind, id))
    )
    expect(await ask({ link: numbers(200) })).toMatchObject({ value: { links: { length: 200 } } })
    const [next, last] = numbers(2, 201)
    expect(await ask({ link: next })).toEqual({ reason: 'too-many' })
    expect(await ask({ link: [next!, last!], unlink: numbers(1) })).toMatchObject({
      value: {
        links: { length: 200 },
        results: [{ outcome: 'linked' }, { reason: 'too-many' }, { outcome: 'unlinked' }]
      }
    })
  })

  it('liest die Ziele für hundert nicht öfter als für eines', async () => {
    const wanted = numbers(100)
    const { ask, of, item, links } = await linkedChat(
      'ask-first',
      wanted.map(({ kind, id }) => target(kind, id))
    )
    const { places } = links
    const reads = [vi.spyOn(places, 'targets'), vi.spyOn(places, 'link'), vi.spyOn(places, 'unlink')]
    const source = vi.spyOn(places, 'sourceOf')
    await ask({ link: wanted })
    expect(reads.map((one) => one.mock.calls.length)).toEqual([3, 1, 0])
    reads.forEach((one) => one.mockClear())
    expect(await of(item)).toHaveLength(100)
    expect(reads.map((one) => one.mock.calls.length)).toEqual([1, 0, 0])
    expect(source).not.toHaveBeenCalled()
  })
})

describe('Woran der Chat arbeitet', () => {
  it('ist nur, was der Agent so nennt; aus „verknüpft“ wird es auf Wunsch', async () => {
    const { ask, links, session } = await linkedChat()
    const linkedOnly = () => links.state.targets.map(({ onlyLinked }) => onlyLinked).slice(0, 2)
    await ask({ link: [ticket, { ...other, working: true }] })
    expect(linkedOnly()).toEqual([[session], undefined])
    expect(await ask()).toMatchObject({ value: { links: [ticket, { ...other, working: true }] } })
    expect(await ask()).not.toHaveProperty('value.links.0.working')
    expect(await ask({ link: { ...ticket, working: true } })).toMatchObject({
      value: { links: [{ ...ticket, working: true }, other] }
    })
    // Ein zweites Verknüpfen ohne das Wort nimmt es nicht zurück.
    await ask({ link: ticket })
    expect(linkedOnly()).toEqual([undefined, undefined])
  })
})

describe('Eine Rückfrage für alles, was dem Menschen gehört', () => {
  it('nennt die Zahl und je Ziel eine Zeile; was frei ist, geschieht vorher', async () => {
    const { ask, human, decide, at, session } = await linkedChat()
    await human(ticket)
    await human(other)
    const answer = ask({ link: [feature], unlink: [ticket, other] })
    await vi.waitFor(() => expect(at(feature)).toEqual([session]))
    expect(await decide('approve')).toBe(
      '2 Verknüpfungen lösen?\nTicket chat/01: Titel chat/01\nTicket chat/02: Titel chat/02'
    )
    expect(await answer).toMatchObject({
      value: {
        links: [feature],
        changed: ['chat/01.md', 'chat/02.md'],
        results: [{ outcome: 'linked' }, { outcome: 'unlinked' }, { outcome: 'unlinked' }]
      }
    })
  })

  it('lässt nach einem Nein alle stehen und behält, was frei war', async () => {
    const { ask, human, decide } = await linkedChat()
    await human(ticket)
    await human(other)
    const answer = ask({ link: [pull], unlink: [ticket, other] })
    await decide('deny')
    expect(await answer).toMatchObject({
      value: {
        links: [ticket, other, pull],
        results: [{ outcome: 'linked' }, { reason: 'declined' }, { reason: 'declined' }]
      }
    })
  })

  it('macht aus einem Titel mit Umbruch keine zweite Zeile', async () => {
    const { ask, human, decide, links } = await linkedChat()
    links.state.targets = links.state.targets.map((one) =>
      one.id === 'chat/01' ? { ...one, title: `Eins\nTicket chat/09 ${'x'.repeat(400)}` } : one
    )
    await human(ticket)
    await human(other)
    const answer = ask({ unlink: [ticket, other] })
    const lines = (await decide('deny')).split('\n')
    expect(lines).toHaveLength(3)
    expect(lines[1]!.length).toBeLessThanOrEqual(240)
    await answer
  })
})
