/** Berichte aus Sicht der Handyseite: beantwortet ihre Adressen wie der Rechner. Teil von `fake-computer.ts`. */
import { vi } from 'vitest'
import type { ReportFrame } from '@src/shared/interactions/quick/report'
import { idIn, remoteItems, remotePaths } from '@src/shared/remote'
import type { RemotePageRow } from '@src/shared/remote/page-row'
import type {
  RemotePage,
  RemotePageDone,
  RemotePageList,
  RemotePageOrder,
  RemotePageTicket
} from '@src/shared/remote/pages'

export function fakePages() {
  const list: RemotePageList = { rows: [], projects: [] }
  const opened = new Map<string, RemotePage>()
  /** Je `<Bericht>/<Bereich>/<Nummer>`. */
  const tickets = new Map<string, RemotePageTicket>()
  const allow = vi.fn<(order: RemotePageOrder) => RemotePageDone>(({ project, on }) => {
    for (const one of list.projects) if (one.id === project) one.access = on ? 'on' : 'off'
    return {}
  })
  const found = (answer: object | undefined) => (answer ? Response.json(answer) : new Response('', { status: 404 }))

  return {
    list,
    opened,
    tickets,
    allow,
    add(
      row: Pick<RemotePageRow, 'id' | 'title'> & Partial<RemotePageRow>,
      report: Partial<ReportFrame> = {},
      links: RemotePage['links'] = {}
    ): RemotePageRow {
      const full = { purpose: 'report' as const, project: 'minimap', changedMs: 60_000, ...row }
      list.rows.push(full)
      opened.set(full.id, {
        row: full,
        report: { title: full.title, revision: 'r1', findings: [], ...report },
        links
      })
      return full
    },
    /** `undefined`: keine ihrer Adressen. */
    read(path: string): Response | undefined {
      if (path === remotePaths.pages) return Response.json(list)
      const ticket = idIn(remoteItems.pageTicket, path)
      if (ticket !== undefined) return found(tickets.get(ticket))
      const page = idIn(remoteItems.page, path)
      return page === undefined ? undefined : found(opened.get(page))
    },
    receive(path: string, body: unknown): Response | undefined {
      return path === remotePaths.pages ? Response.json(allow(body as RemotePageOrder)) : undefined
    }
  }
}
