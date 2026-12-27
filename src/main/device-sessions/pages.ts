/**
 * Berichte auf dem Handy (remote-control/143): die Seiten der offenen Projekte und wohin ihre Verweise führen. Der Kern
 * kennt nur die Fähigkeit `agent-pages`. Das Handy bekommt keine Pfade des Rechners, und ein Verweis öffnet nur, was es
 * im Projekt der Seite gibt.
 */
import { childEntry, ROOT_ENTRY, type AbsolutePath, type SessionId } from '../../shared/brands'
import type { PageGlance } from '../../shared/capabilities/agent-pages'
import type { ReportFrame } from '../../shared/interactions/quick/report'
import { linksIn, type ReportLink } from '../../shared/interactions/report-links'
import type { RemotePageRow } from '../../shared/remote/page-row'
import type { RemotePageDone, RemotePageLink, RemotePageTicket } from '../../shared/remote/pages'
import type { RemotePull } from '../../shared/remote/pulls'
import { ISSUE_FILE } from '../../shared/workflow/markdown'
import type { Disposable } from '../ports/disposable'
import type { RemotePageRead, RemotePages } from '../ports/remote-control'
import { readDocument } from './documents'
import type { projectIds } from './phone-ids'
import type { AgentPages, RemoteSources } from './sources'
import type { remoteSessions } from './visible-sessions'

type Project = ReturnType<ReturnType<typeof remoteSessions>['openProjects']>[number]
interface PagesParts {
  source: () => AgentPages | undefined
  files: RemoteSources['files']
  events: RemoteSources['events']
  remote: Pick<ReturnType<typeof remoteSessions>, 'openProjects' | 'isOpen'>
  projects: Pick<ReturnType<typeof projectIds>, 'idOf' | 'projectOf'>
  /** Die Pull Requests, die das Backlog dieses Projekts kennt. */
  pullsIn: (project: Pick<Project, 'path' | 'name'>) => Promise<ReadonlyMap<string, RemotePull>>
  /** Die Chats, die mit diesem Ticket verknüpft sind, wie das Handy sie kennt; `ticket`: Bereich und Nummer wie in der Datei. */
  linkedTo: (root: AbsolutePath, ticket: string) => Promise<string[]>
  /** Ob die Freigabe noch läuft. */
  current: () => boolean
  now: () => number
}
/** Eine Seite eines Chats, wann sie entstand und wann sein Agent sie speicherte. */
export interface ChatPage extends Pick<PageGlance, 'createdAt' | 'savedAt'> {
  page: RemotePageRow
}

const unavailable = { reason: 'unavailable' } as const
const PAGE_EVENTS: readonly string[] = [
  ...['interactions.changed', 'interactions.access-changed'],
  ...['environment.opened', 'environment.closed']
]

export function remotePages({ source, files, events, remote, projects, pullsIn, linkedTo, current, now }: PagesParts) {
  const rowOf = ({ id, title, purpose, changedAt, revised }: PageGlance, project: string): RemotePageRow => ({
    ...{ id, title, purpose, project },
    changedMs: Math.max(0, now() - changedAt),
    ...(revised && { revised: true as const })
  })
  const listed = async (root: AbsolutePath) => {
    const answer = await source()
      ?.list({ root })
      .catch(() => unavailable)
    return answer && 'value' in answer && current() && remote.isOpen(root) ? answer.value : undefined
  }

  async function list(): ReturnType<RemotePages['list']> {
    const read = await Promise.all(
      (current() ? remote.openProjects() : []).map(async (project) => ({ project, value: await listed(project.path) }))
    )
    const pages = read.flatMap(({ project: { name }, value }) => (value?.pages ?? []).map((page) => ({ page, name })))
    return {
      rows: pages
        .sort((one, other) => other.page.changedAt - one.page.changedAt)
        .map(({ page, name }) => rowOf(page, name)),
      projects: read.flatMap(({ project: { path, name }, value }) => {
        const id = projects.idOf(path)
        return value && id !== undefined ? [{ id, name, access: value.access }] : []
      })
    }
  }

  /** Die Seite mit dem Projekt, in dem sie liegt; nur aus einem offenen. */
  async function find(id: string) {
    for (const project of current() ? remote.openProjects() : []) {
      const answer = await source()
        ?.read({ root: project.path, id })
        .catch(() => unavailable)
      if (!answer) return unavailable
      if (!current() || !remote.isOpen(project.path)) continue
      if ('value' in answer) return { project, ...answer.value }
      if (answer.reason !== 'missing') return unavailable
    }
    return undefined
  }

  /** Die Datei eines Tickets, zuerst im Arbeitsordner des Laufs, der die Seite anlegte, dann im Projekt. */
  async function ticketAt(folders: Iterable<AbsolutePath>, { area, number }: { area: string; number: string }) {
    const folder = childEntry(ROOT_ENTRY, '.scratch', area, 'issues')
    if (!folder) return undefined
    for (const root of folders) {
      const entries = await files.list(root, folder)
      const file = ('reason' in entries ? [] : entries).find(
        ({ name, kind }) => kind === 'file' && ISSUE_FILE.test(name) && Number.parseInt(name) === Number(number)
      )
      const entry = file && childEntry(folder, file.name)
      if (entry) return { root, entry, ticket: `${area}/${number}`, id: `${area}/${file.name.split('-')[0]}` }
    }
    return undefined
  }

  /** Was es davon im Projekt gibt; alles andere bleibt Text. */
  async function linksOf(report: ReportFrame, project: Project, folder: AbsolutePath) {
    const named = [...linksIn(report)]
    const pulls = named.some(([, link]) => 'pull' in link) ? [...(await pullsIn(project)).values()] : []
    const folders = new Set([folder, project.path])
    const targetOf = async (link: ReportLink): Promise<RemotePageLink | undefined> => {
      if ('pull' in link) {
        const pull = pulls.find(({ number }) => number === link.pull)
        return pull && { kind: 'pull', pull }
      }
      const found = await ticketAt(folders, link)
      return found && { kind: 'ticket', ticket: found.ticket }
    }
    const links = await Promise.all(named.map(async ([text, link]) => [text, await targetOf(link)] as const))
    return Object.fromEntries(links.flatMap(([text, link]) => (link ? [[text, link]] : [])))
  }

  return {
    list,
    async read(id: string): Promise<RemotePageRead | undefined> {
      const found = await find(id)
      if (!found || 'reason' in found) return found
      const { project, page, folder, report, drawn } = found
      const links = report ? await linksOf(report, project, folder) : {}
      // Die Verweise zu suchen dauert: Danach muss das Projekt noch offen sein.
      if (!current() || !remote.isOpen(project.path)) return undefined
      return { row: rowOf(page, project.name), ...(report && { report }), ...(drawn && { drawn }), links }
    },
    /** Nur aus einem offenen Projekt; was veröffentlicht ist, weiß die Erweiterung. */
    async file(id: string, version: number, file: string) {
      const found = await find(id)
      if (!found || 'reason' in found) return undefined
      const { path } = found.project
      const read = await source()
        ?.file({ root: path, id, version, file })
        .catch(() => unavailable)
      return read && 'value' in read && current() && remote.isOpen(path) ? read.value : undefined
    },
    /** Nur ein Ticket, das diese Seite nennt. */
    async ticket(id: string, ticket: string): Promise<RemotePageTicket | undefined> {
      const found = await find(id)
      if (!found || 'reason' in found || !found.report) return undefined
      const { project, folder, report } = found
      const link = [...linksIn(report).values()].find((one) => 'area' in one && `${one.area}/${one.number}` === ticket)
      const file = link && 'area' in link && (await ticketAt(new Set([folder, project.path]), link))
      const read = file && (await readDocument(files, file, ticket))
      if (!read) return undefined
      const sessions = await linkedTo(project.path, file.id).catch(() => [])
      return current() && remote.isOpen(project.path) ? { ticket, ...read, sessions } : undefined
    },
    async allow({ project, on }, authorized): Promise<RemotePageDone> {
      const root = projects.projectOf(project)?.path
      if (!root || !authorized()) return { reason: 'missing' }
      const done = await source()
        ?.allow({ root, on })
        .catch(() => ({ reason: 'unsaved' }) as const)
      return !done ? unavailable : 'reason' in done ? { reason: done.reason } : {}
    },
    /** Was der Agent dieses Chats angelegt hat, die zuletzt geänderten zuerst. */
    async ofChat({ path, name }: Pick<Project, 'path' | 'name'>, session: SessionId): Promise<ChatPage[]> {
      const { pages = [] } = (await listed(path)) ?? {}
      return pages
        .filter((page) => page.session === session)
        .sort((one, other) => other.changedAt - one.changedAt)
        .map((page) => ({ createdAt: page.createdAt, savedAt: page.savedAt, page: rowOf(page, name) }))
    },
    /** Neue Seiten, und ein Projekt geht auf oder zu: Nur ein offenes zeigt seine Seiten, auch nach einem Neustart. */
    onChanged(changed: () => void): Disposable {
      const dispose = events?.every(({ name }) => {
        if (PAGE_EVENTS.includes(name)) changed()
      })
      return { dispose: () => dispose?.() }
    }
  } satisfies RemotePages & Record<string, unknown>
}
