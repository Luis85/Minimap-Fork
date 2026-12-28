/**
 * Berichte auf dem Handy (remote-control/143): die Seiten der offenen Projekte und wohin ihre Verweise führen. Der Kern
 * kennt nur die Fähigkeit `agent-pages`. Das Handy bekommt keine Pfade des Rechners, und ein Verweis öffnet nur, was es
 * im Projekt der Seite gibt.
 */
import type { AbsolutePath, SessionId } from '../../shared/brands'
import type { PageGlance, PageRemains } from '../../shared/capabilities/agent-pages'
import { linksIn } from '../../shared/interactions/report-links'
import type { RemotePageRow } from '../../shared/remote/page-row'
import type { RemotePageDone, RemotePageTicket } from '../../shared/remote/pages'
import type { Disposable } from '../ports/disposable'
import type { RemotePageRead, RemotePages } from '../ports/remote-control'
import { readDocument } from './documents'
import type { projectIds } from './phone-ids'
import type { ProjectReferences } from './references'
import type { AgentPages, RemoteSources } from './sources'
import type { remoteSessions } from './visible-sessions'

type Project = ReturnType<ReturnType<typeof remoteSessions>['openProjects']>[number]
interface PagesParts {
  source: () => AgentPages | undefined
  files: RemoteSources['files']
  events: RemoteSources['events']
  remote: Pick<ReturnType<typeof remoteSessions>, 'openProjects' | 'isOpen'>
  projects: Pick<ReturnType<typeof projectIds>, 'idOf' | 'projectOf'>
  references: ProjectReferences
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

export function remotePages({
  source,
  files,
  events,
  remote,
  projects,
  references,
  linkedTo,
  current,
  now
}: PagesParts) {
  const rowOf = ({ id, title, purpose, changedAt, revised }: PageGlance, project: string): RemotePageRow => ({
    ...{ id, title, purpose, project },
    changedMs: Math.max(0, now() - changedAt),
    ...(revised && { revised: true as const })
  })
  const goneRow = ({ id, purpose, savedAt }: PageRemains, project: string): RemotePageRow => ({
    ...{ id, title: '', purpose, project },
    changedMs: Math.max(0, now() - (savedAt.at(-1) ?? 0)),
    gone: true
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
    const retention = read.find(({ value }) => value?.retention)?.value?.retention
    return {
      ...(retention && { retention }),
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

  return {
    list,
    async read(id: string): Promise<RemotePageRead | undefined> {
      const found = await find(id)
      if (!found || 'reason' in found) return found
      const { project, page, folder, report, drawn } = found
      const links = report ? await references.linksOf(linksIn(report), project, new Set([folder, project.path])) : {}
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
      const [area, number] = ticket.split('/')
      const named = [...linksIn(report).values()].some(
        (one) => !('pull' in one) && one.area === area && Number(one.number) === Number(number)
      )
      const folders = new Set([folder, project.path])
      const file = named && area && number && (await references.ticketAt(folders, { area, number }))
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
    /** Was der Agent dieses Chats angelegt hat, die zuletzt geänderten zuerst; danach, was die Frist entfernt hat (`gone`). */
    async ofChat({ path, name }: Pick<Project, 'path' | 'name'>, session: SessionId): Promise<ChatPage[]> {
      const { pages = [], gone = [] } = (await listed(path)) ?? {}
      const removed = gone.filter((page) => page.session === session)
      const kept = pages
        .filter((page) => page.session === session)
        .sort((one, other) => other.changedAt - one.changedAt)
        .map((page) => ({ createdAt: page.createdAt, savedAt: page.savedAt, page: rowOf(page, name) }))
      // Ohne `savedAt`: Am Ende eines Auftrags steht nur, was sich öffnen lässt.
      return [
        ...kept,
        ...removed.map((page) => ({ createdAt: page.createdAt, savedAt: [], page: goneRow(page, name) }))
      ]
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
