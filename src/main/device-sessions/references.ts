/**
 * Wohin Verweise in Texten eines Projekts führen (remote-control/143, 275): die eine Stelle für Berichte und Chats. Was es
 * im Projekt nicht gibt, bleibt Text.
 */
import { childEntry, ROOT_ENTRY, type AbsolutePath } from '../../shared/brands'
import type { ReportLink } from '../../shared/interactions/report-links'
import type { RemotePageLink, RemotePageLinks } from '../../shared/remote/page-link'
import type { RemotePull } from '../../shared/remote/pulls'
import { shortMemory } from '../../shared/util/short-memory'
import { ISSUE_FILE } from '../../shared/workflow/markdown'
import type { RemoteSources } from './sources'
import type { RemoteTarget } from './visible-sessions'

type Project = RemoteTarget['environment']
type Files = Pick<RemoteSources['files'], 'list'>
interface TicketRef {
  area: string
  number: string
}
interface ReferenceParts {
  files: Files
  /** Die Pull Requests, die das Backlog dieses Projekts kennt. */
  pullsIn: (project: Project) => Promise<ReadonlyMap<string, RemotePull>>
  repositoryOf: RemoteSources['repositoryOf']
  now: () => number
}

/** So lange gilt, welche Tickets ein Bereich hat: Während eine Antwort wächst, liest das Handy sie immer wieder. */
const FRESH_MS = 5_000

async function namesIn(files: Files, root: AbsolutePath, area: string): Promise<string[]> {
  const folder = childEntry(ROOT_ENTRY, '.scratch', area, 'issues')
  const entries = folder ? await files.list(root, folder) : []
  return 'reason' in entries
    ? []
    : entries.flatMap(({ name, kind }) => (kind === 'file' && ISSUE_FILE.test(name) ? [name] : []))
}

export function projectReferences({ files, pullsIn, repositoryOf, now }: ReferenceParts) {
  const listed = shortMemory<string[]>(() => FRESH_MS, now)

  /** Die Datei eines Tickets im ersten dieser Ordner, der es hat. */
  async function ticketAt(
    folders: Iterable<AbsolutePath>,
    { area, number }: TicketRef,
    names = (root: AbsolutePath) => namesIn(files, root, area)
  ) {
    for (const root of folders) {
      const name = (await names(root)).find((one) => Number.parseInt(one) === Number(number))
      const entry = name && childEntry(ROOT_ENTRY, '.scratch', area, 'issues', name)
      if (entry) return { root, entry, id: `${area}/${name.split('-')[0]}` }
    }
    return undefined
  }

  /**
   * Was es von den genannten Stellen gibt. `folders`: zuerst der Ordner des Chats, dann das Projekt. `area`: der Bereich,
   * den ein „Ticket 143“ ohne eigenen meint.
   */
  async function linksOf(
    named: ReadonlyMap<string, ReportLink>,
    project: Project,
    folders: Iterable<AbsolutePath>,
    area?: string
  ): Promise<RemotePageLinks> {
    const all = [...named.values()]
    const [pulls, home] = await Promise.all([
      all.some((link) => 'pull' in link) ? pullsIn(project) : undefined,
      all.some((link) => 'pull' in link && link.repository) ? repositoryOf?.(project.path) : undefined
    ])
    const rows = [...(pulls?.values() ?? [])]
    async function targetOf(link: ReportLink): Promise<RemotePageLink | undefined> {
      if ('pull' in link) {
        if (link.repository && link.repository.toLowerCase() !== home?.toLowerCase()) return undefined
        const pull = rows.find(({ number }) => number === link.pull)
        return pull && { kind: 'pull', pull }
      }
      const within = link.area ?? area
      if (within === undefined) return undefined
      const found = await ticketAt(folders, { area: within, number: link.number }, (root) =>
        listed(`${root}\0${within}`, () => namesIn(files, root, within))
      )
      return found && { kind: 'ticket', ticket: found.id }
    }
    const links = await Promise.all([...named].map(async ([text, link]) => [text, await targetOf(link)] as const))
    return Object.fromEntries(links.flatMap(([text, link]) => (link ? [[text, link]] : [])))
  }
  return { ticketAt, linksOf }
}
export type ProjectReferences = ReturnType<typeof projectReferences>
