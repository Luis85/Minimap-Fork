/**
 * Der Arbeitsstand eines Projekts zum Zeigen und zum Ändern (performance/18): Akten der Arbeitskopien, Branches und der
 * eigene Stand in einem. Wer nur zeigt, liest mit anderen zusammen und aus dem Gemerkten; wer ändert, sieht selbst nach.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { PrResult } from '../../shared/pull-requests'
import { withBranches } from './branches'
import { scan } from './files'
import type { createLive } from './live'
import type { Seen } from './reading'
import { recordMemory, type RecordMemory } from './record-memory'
import { lockedBranches } from './second-record'
import { loadState, snapshot } from './state'
import type { PrParts, Workspace } from './workspace'

export function workspaceReader(parts: PrParts, live: ReturnType<typeof createLive>) {
  const { files, prProfile } = parts
  const remote = parts.ports.pullRequestGit
  const memory = recordMemory(files, parts.recordFolders)
  /** Was gerade je Aufrufer gelesen wird: Wer mit derselben Sicht fragt, wartet darauf. */
  const underway = new Map<string, ReturnType<typeof read>>()

  /** Die Akten aller Arbeitskopien, in der Aufzeichnung unter ihrem Namen. */
  function collected(root: AbsolutePath, memory: RecordMemory, seen?: Seen) {
    const work = () => scan(files, root, parts.git, { memory, view: seen?.view })
    return parts.log?.during ? parts.log.during('pull-requests.records', work) : work()
  }

  /** `records`: woher die Akten kommen. Wer schreibt oder eben schrieb, sieht selbst nach. */
  async function read(
    root: AbsolutePath,
    project: string,
    seen?: Seen,
    records: RecordMemory = memory
  ): Promise<PrResult<Workspace>> {
    const state = loadState(prProfile, project)
    if (!state) return { reason: 'unavailable' }
    live.apply(project, state)
    const [catalog, branches, platform] = await Promise.all([
      collected(root, records, seen),
      remote.branches?.(root),
      remote.platform?.(root)
    ])
    // Nur was in den Arbeitskopien liegt, zählt für die Fassung: Neues aus Git macht keine offene Ansicht veraltet.
    const listed = [...catalog.records.values()].sort((a, b) => a.item.id.localeCompare(b.item.id))
    const unread = [...catalog.unread.values()].map(({ item }) => item).sort((a, b) => a.id.localeCompare(b.id))
    const fingerprint = JSON.stringify([
      project,
      state.revision,
      listed.map((r) => [r.item.id, r.version, r.item.worktree, r.item.damage]),
      unread
    ])
    const revision = Number.parseInt(files.hash.sha256OfText(fingerprint).slice(0, 12), 16)
    const { items, unassigned } = withBranches(state, catalog, branches, unread)
    // Was gesperrt ist und seinen Grund nicht selbst nennt, etwa ein Datensatz in zwei Branches.
    const contrary = [...catalog.conflicts].filter((id) => !catalog.records.get(id)?.item.damage)
    const locked = await lockedBranches(files, catalog)
    const shown = {
      ...snapshot(state, items, catalog.invalid + contrary.length, revision),
      ...(platform && { platform }),
      ...(locked.length > 0 && { lockedBranches: locked })
    }
    for (const item of items) if (catalog.conflicts.has(item.id)) delete item.scheduledTickets
    return { value: { root, project, state, catalog, view: shown, unassigned } }
  }

  function outdated(): void {
    underway.clear()
    memory.forget()
  }

  /** Nennt die Liste der Zugangsdaten am Ende anderes als am Anfang, ist auch ein laufendes Lesen veraltet. */
  async function readAllowed(root: AbsolutePath, project: string, seen?: Seen): ReturnType<typeof read> {
    for (;;) {
      const before = files.dataFolder?.credentialsNow()
      const found = await read(root, project, seen, memory.held)
      if (before === files.dataFolder?.credentialsNow()) return found
    }
  }

  function readOnce(root: AbsolutePath, project: string, seen?: Seen): ReturnType<typeof read> {
    const key = JSON.stringify([root, project, seen?.viewer])
    const running = underway.get(key)
    if (running) return running
    const work = readAllowed(root, project, seen).finally(() => {
      if (underway.get(key) === work) underway.delete(key)
    })
    underway.set(key, work)
    return work
  }

  return {
    /** Sieht selbst nach, für alles, was danach schreibt. */
    fresh: (root: AbsolutePath, project: string, seen?: Seen) => read(root, project, seen),
    /** Zum Zeigen: gemeinsam mit anderen derselben Sicht und aus dem Gemerkten. */
    shown: readOnce,
    /** Von außen kam Neues (`live.ts`), die Akten blieben: Der Nächste hängt sich an kein laufendes Lesen mehr. */
    restart: () => underway.clear(),
    /** Minimap schrieb eben selbst: Der Nächste liest auch die Akten neu. */
    outdated
  }
}
