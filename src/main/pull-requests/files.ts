import { childEntry, ROOT_ENTRY, type AbsolutePath } from '../../shared/brands'
import { parseWorktreeList } from '../../shared/git/worktree-output'
import { parseRecord } from '../../shared/pull-request-record'
import type { PrResult, PullRequest } from '../../shared/pull-requests'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { Git } from '../ports/git'
import { recordMemory, type ReadRecord, type RecordMemory } from './record-memory'
import { writeRecord } from './records'

const directory = childEntry(ROOT_ENTRY, '.minimap', 'pull-requests')
type Files = Pick<EnvironmentFiles, 'readText' | 'list' | 'makeFolder' | 'writeText' | 'hash'>
export interface Catalog {
  records: Map<string, ReadRecord>
  branches: Map<string, AbsolutePath>
  conflicts: Set<string>
  /** IDs mit einer Kopie in mehr als einer Arbeitskopie. */
  copied: Set<string>
  /** IDs aus den Dateinamen, deren Datensatz sich in einer Arbeitskopie nicht lesen ließ. */
  unreadable: Set<string>
  invalid: number
}

export async function checkouts(root: AbsolutePath, git: Git) {
  const [raw, known] = await Promise.all([git.workflow.listWorktrees(root), git.nativeFolders.list(root)])
  const available = 'value' in known ? known.value.map((f) => f.path) : [root]
  const entries = 'value' in raw ? parseWorktreeList(raw.value) : undefined
  const branches = new Map<string, AbsolutePath>()
  for (const entry of entries ?? []) {
    const path = available.find((p) => p.replaceAll('\\', '/') === entry.path.replaceAll('\\', '/'))
    if (path && entry.branch && !entry.prunable && !entry.bare) branches.set(entry.branch, path)
  }
  return branches
}

/** `differing`: IDs, deren Kopien voneinander abweichen; das zählt nur, wenn der Branch selbst keine hat. */
function addSource(catalog: Catalog, differing: Set<string>, next: ReadRecord) {
  const { id, branch } = next.item
  const prior = catalog.records.get(id)
  if (prior) catalog.copied.add(id)
  const here = branch ? catalog.branches.get(branch) : undefined
  next.item.worktree = here ?? null
  if (prior && prior.item.branch !== branch) {
    catalog.conflicts.add(id)
    return
  }
  if (!prior || here === next.root) {
    catalog.records.set(id, next)

    return
  }
  if (prior.version !== next.version) differing.add(id)
}

/** Die Datensätze eines Ordners, deren Kennung `wanted` nimmt; `unread`: Mindestens einer ließ sich nicht lesen. */
export async function recordsIn(
  memory: RecordMemory,
  root: AbsolutePath,
  wanted?: (id: string) => boolean
): Promise<{ items: PullRequest[]; unread: boolean }> {
  const found = await memory.read(root, directory, wanted)
  if ('reason' in found) return { items: [], unread: found.reason !== 'missing' }
  const items = found.flatMap(({ record }) => record?.item ?? [])
  return { items, unread: items.length < found.length }
}

async function collect(memory: RecordMemory, root: AbsolutePath, catalog: Catalog, differing: Set<string>) {
  const found = await memory.read(root, directory)
  if ('reason' in found) {
    if (found.reason !== 'missing') catalog.invalid++
    return
  }
  for (const { id, record } of found) {
    if (record) addSource(catalog, differing, record)
    else {
      catalog.invalid++
      catalog.unreadable.add(id)
    }
  }
}

export async function scan(memory: RecordMemory, root: AbsolutePath, git: Git): Promise<Catalog> {
  const branches = await checkouts(root, git)
  const catalog: Catalog = {
    ...{ records: new Map(), branches, invalid: 0 },
    ...{ conflicts: new Set(), copied: new Set(), unreadable: new Set() }
  }
  // Erst die geöffnete Arbeitskopie, dann weitere bestätigte Quellen. Keine Pfade aus den Metadaten.
  const differing = new Set<string>()
  await collect(memory, root, catalog, differing)
  const others = [...new Set(branches.values())].filter((path) => path !== root)
  for (let i = 0; i < others.length; i += 4)
    await Promise.all(others.slice(i, i + 4).map((other) => collect(memory, other, catalog, differing)))
  memory.tidy()
  // Erst jetzt steht fest, ob die Arbeitskopie des Branches dabei war: Ihre Fassung gilt, gleich wann sie gelesen wurde.
  for (const id of differing) {
    const { item, root: holder } = catalog.records.get(id)!
    if (holder !== catalog.branches.get(item.branch ?? '')) catalog.conflicts.add(id)
  }
  // Die lesbare Kopie kann älter sein und etwa eine Kopplung nicht kennen: Sie gilt nicht.
  for (const id of catalog.unreadable) if (catalog.records.has(id)) catalog.conflicts.add(id)
  return catalog
}

function failure(reason: string): PrResult<PullRequest> {
  return { reason: reason === 'exists' || reason === 'changed' ? 'stale' : 'unavailable' }
}
export async function persist(
  files: Files,
  root: AbsolutePath,
  item: PullRequest,
  original?: ReadRecord
): Promise<PrResult<PullRequest>> {
  const path = original?.path ?? childEntry(directory, item.id + '.md')
  const text = writeRecord(item, original)
  // Eine Akte, die sich nicht wieder läse, verschwände aus der Liste, etwa mit einem Kopf über der Grenze.
  if (!path || !parseRecord(text)) return { reason: 'invalid' }
  if (!original) {
    const made = await files.makeFolder(root, directory, { parents: true })
    if (typeof made !== 'string') return { reason: 'unavailable' }
  }
  const result = await files.writeText(root, path, text, original ? { version: original.version } : 'absent')
  if ('reason' in result) return failure(result.reason)
  return { value: item }
}

/** Lokale, konfliktfreie PR-Dateien für die Projektkarte. Keine Projektbindung, kein Netz. */
export async function projectPullRequests(files: Pick<Files, 'readText' | 'list'>, root: AbsolutePath, git: Git) {
  const catalog = await scan(recordMemory(files), root, git)
  return [...catalog.records.values()].filter(({ item }) => !catalog.conflicts.has(item.id)).map(({ item }) => item)
}
