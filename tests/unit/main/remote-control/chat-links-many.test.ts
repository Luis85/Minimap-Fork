/** Ein Aufruf mit vielen Zielen (remote-control/536): Ergebnis je Ziel, eine Rückfrage, einmal lesen. */
import { describe, expect, it, vi } from 'vitest'
import type { LinkRef } from '@src/shared/sessions/chat-links'
import { linkedChat, target } from './chat-links.testutil'

const ticket: LinkRef = { kind: 'ticket', id: 'chat/01' }
const other: LinkRef = { kind: 'ticket', id: 'chat/02' }
const feature: LinkRef = { kind: 'feature', id: 'chat' }
const pull: LinkRef = { kind: 'pull-request', id: '372' }
const context: LinkRef = { kind: 'work-context', id: 'k1' }
const next: LinkRef = { kind: 'work-context', id: 'k2' }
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
    const [one, last] = numbers(2, 201)
    expect(await ask({ link: one })).toEqual({ reason: 'too-many' })
    expect(await ask({ link: [one!, last!], unlink: numbers(1) })).toMatchObject({
      value: {
        links: { length: 200 },
        results: [{ outcome: 'linked' }, { reason: 'too-many' }, { outcome: 'unlinked' }]
      }
    })
  })

  it('hält die Grenze auch bei zwei Aufrufen zugleich', async () => {
    const { ask } = await linkedChat(
      'ask-first',
      numbers(400).map(({ kind, id }) => target(kind, id))
    )
    const answers = await Promise.all([ask({ link: numbers(200) }), ask({ link: numbers(200, 201) })])
    const results = answers.flatMap((one) => ('value' in one ? (one.value.results ?? []) : []))
    expect(results.filter((one) => 'reason' in one && one.reason === 'too-many')).toHaveLength(200)
    expect(await ask()).toMatchObject({ value: { links: { length: 200 } } })
  })

  it('liest für viele Chats die Sessionliste einmal', async () => {
    const { ofEach, item, sessions } = await linkedChat()
    const list = vi.spyOn(sessions.overview, 'list')
    expect(await ofEach([item, item, item])).toHaveLength(3)
    expect(list).toHaveBeenCalledOnce()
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

  it('löst einen Arbeitsstand des Menschen nicht nebenbei: Der neue wartet mit auf das Ja', async () => {
    const { ask, human, decide, asked, at, session } = await linkedChat()
    await human(context)
    const swap = { link: [next, feature], unlink: [context] }
    const refused = ask(swap)
    await vi.waitFor(() => expect(asked()).toHaveLength(1))
    expect([at(context), at(next), at(feature)]).toEqual([[session], [], [session]])
    expect(await decide('deny')).toBe('Arbeitsstand: Titel k2 statt Arbeitsstand: Titel k1 verknüpfen?')
    expect(await refused).toMatchObject({
      value: { links: [feature, context], results: [{ reason: 'declined' }, {}, { reason: 'declined' }] }
    })
    expect(at(context)).toEqual([session])
  })

  it('ersetzt ihn nach dem Ja und sagt es je Ziel', async () => {
    const { ask, human, decide } = await linkedChat()
    await human(context)
    const allowed = ask({ link: [next], unlink: [context] })
    await decide('approve')
    expect(await allowed).toMatchObject({
      value: { links: [next], results: [{ outcome: 'linked' }, { outcome: 'unlinked' }] }
    })
  })

  it('tauscht einen eigenen Arbeitsstand ohne Frage', async () => {
    const { ask, asked } = await linkedChat()
    await ask({ link: context })
    expect(await ask({ link: [next], unlink: [context] })).toMatchObject({
      value: { links: [next], results: [{ outcome: 'linked' }, { outcome: 'unlinked' }] }
    })
    expect(asked()).toEqual([])
  })

  it('löst den alten nicht, wenn sich der neue nicht speichern lässt; was damit nichts zu tun hat, geht', async () => {
    const { ask, human, decide, links, at, session } = await linkedChat()
    await human(context)
    await human(ticket)
    const link = vi.spyOn(links.places, 'link').mockResolvedValue(['unavailable'])
    const swap = ask({ link: [next], unlink: [context, ticket] })
    await decide('approve')
    expect(await swap).toMatchObject({
      value: {
        links: [context],
        results: [{ reason: 'unavailable' }, { reason: 'unavailable' }, { outcome: 'unlinked' }]
      }
    })
    expect(link).toHaveBeenCalledOnce()
    expect([at(context), at(ticket)]).toEqual([[session], []])
  })

  it('löst den alten nicht, wenn für den neuen inzwischen kein Platz mehr ist', async () => {
    const { ask, human, decide, asked, links, at, session } = await linkedChat()
    await human(context)
    const swap = ask({ link: [next], unlink: [context] })
    await vi.waitFor(() => expect(asked()).toHaveLength(1))
    links.state.targets = [...links.state.targets, target('work-context', 'k3', { sessions: [session] })]
    await decide('approve')
    expect(await swap).toMatchObject({ value: { results: [{ reason: 'occupied' }, { reason: 'occupied' }] } })
    expect(at(context)).toEqual([session])
  })

  it('behält auch einen eigenen, solange der Mensch den neuen nicht erlaubt', async () => {
    const { ask, decide, links, at, session } = await linkedChat()
    await ask({ link: context })
    links.state.targets = links.state.targets.map((one) => (one.id === 'k2' ? { ...one, read: true } : one))
    const swap = ask({ link: [next], unlink: [context] })
    await decide('deny')
    expect(await swap).toMatchObject({ value: { results: [{ reason: 'declined' }, { reason: 'declined' }] } })
    expect(at(context)).toEqual([session])
  })

  it('löst auch keinen, den der Mensch erst nach dem Lesen verknüpfte', async () => {
    const { ask, human, links, at, session } = await linkedChat()
    const { targets } = links.places
    vi.spyOn(links.places, 'targets').mockImplementationOnce(async (...order) => {
      const read = await targets(...order)
      await human(context)
      return read
    })
    expect(await ask({ link: [{ kind: 'work-context', id: 'k2' }] })).toMatchObject({
      value: { links: [context], results: [{ reason: 'occupied' }] }
    })
    expect(at(context)).toEqual([session])
  })

  it('sagt in jeder Zeile einer gemischten Frage, was geschieht', async () => {
    const { ask, human, decide, links } = await linkedChat()
    links.state.targets = links.state.targets.map((one) => (one.id === 'k2' ? { ...one, read: true } : one))
    await human(ticket)
    const reading = ask({ link: [next], unlink: [ticket] })
    expect(await decide('deny')).toBe(
      '2 Verknüpfungen ändern?\n' +
        'Verknüpfen, statt nur zu lesen: Arbeitsstand: Titel k2\nLösen: Ticket chat/01: Titel chat/01'
    )
    await reading
  })

  it('nennt beim Ersetzen beide', async () => {
    const { ask, human, decide } = await linkedChat()
    await human(ticket)
    await human(context)
    const swap = ask({ link: [{ kind: 'work-context', id: 'k2' }], unlink: [ticket], replace: true })
    expect((await decide('deny')).split('\n')[1]).toBe('Ersetzen: Arbeitsstand: Titel k1 durch Arbeitsstand: Titel k2')
    await swap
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
