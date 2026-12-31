/** Die Tickets der Pull Requests am nachgestellten Rechner (`fake-computer.ts`): lesen, verknüpfen und lösen (532, 530). */
import type { RemotePullAnswer } from '@src/shared/remote/pulls'
import type { PullTicketsRefusal, RemotePullTicketsOrder } from '@src/shared/remote/pull-tickets'

/** `views`: was der Rechner je Pull Request ohne die Plattform nennt; dort stehen danach auch die Tickets. */
export function fakeTickets(views: Map<string, RemotePullAnswer>, allowed: () => boolean) {
  /** Text je Ticket, nach dem Pfad im Projekt; ohne Eintrag ist es nicht (mehr) verknüpft. */
  const texts = new Map<string, { title: string; text: string }>()
  /** Antworten auf das Verknüpfen der Reihe nach; ohne Eintrag gelingt es. */
  const refusals: (PullTicketsRefusal | 'lost')[] = []

  function link({ pull, link: added, unlink }: RemotePullTicketsOrder): Response {
    if (!allowed()) return new Response('', { status: 403 })
    const reason = refusals.shift()
    if (reason === 'lost') throw new TypeError('Failed to fetch')
    const answer = views.get(pull)
    if (reason || !answer || !('view' in answer)) return Response.json({ reason: reason ?? 'gone' })
    const kept = answer.view.tickets.items.filter(({ path }) => !unlink.includes(path ?? ''))
    const items = [...kept, ...added.map((path) => ({ name: texts.get(path)?.title ?? path, state: 'Offen', path }))]
    const total = items.length
    const progress = { built: items.filter((item) => 'built' in item).length, total }
    const row = { ...answer.row, progress }
    if (!total) delete (row as Partial<typeof row>).progress
    views.set(pull, { ...answer, row, view: { ...answer.view, tickets: { items, total } } })
    return Response.json({ total })
  }
  /** `rest`: Pull Request und Pfad, wie in der Adresse. */
  function read(rest: string): Response {
    const ticket = texts.get(decodeURIComponent(rest.slice(rest.indexOf('/') + 1)))
    return ticket ? Response.json(ticket) : new Response('', { status: 404 })
  }
  return { texts, refusals, link, read }
}
