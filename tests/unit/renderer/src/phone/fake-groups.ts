/** Eigene Gruppen der Chats aus Sicht der Handyseite. Teil von `fake-computer.ts`. */
import type { RemoteRow } from '@src/shared/remote'
import type { RemoteGroup, RemoteGroupOrder } from '@src/shared/remote/groups'

export function fakeGroups(rows: RemoteRow[], allowed: () => boolean) {
  /** Jede neue heißt nach ihrer Stelle. */
  const groups: RemoteGroup[] = []
  function put(ids: readonly string[], group: string | undefined): void {
    for (const row of rows.filter(({ id }) => ids.includes(id))) {
      delete row.group
      if (group !== undefined) row.group = group
    }
  }
  function answer(order: RemoteGroupOrder): Response {
    if (!allowed()) return new Response('', { status: 403 })
    const reason = 'name' in order && unfit(order.name)
    if (reason) return Response.json({ reason })
    regroup(order)
    return Response.json({})
  }
  function unfit(wanted: string): 'empty' | 'taken' | false {
    if (!wanted.trim()) return 'empty'
    return groups.some(({ name }) => name === wanted) && 'taken'
  }
  function regroup(order: RemoteGroupOrder): void {
    if (order.do === 'put') return put(order.sessions, order.group)
    if (order.do === 'create') {
      const id = `g${groups.length + 1}`
      groups.push({ id, name: order.name })
      return put(order.sessions ?? [], id)
    }
    const at = groups.findIndex(({ id }) => id === order.group)
    if (order.do === 'rename') groups[at]!.name = order.name
    else groups.splice(at, 1)
  }
  return { groups, order: answer }
}
