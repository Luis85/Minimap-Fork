import { childEntry, ROOT_ENTRY, type AbsolutePath, type EntryPath } from '../../shared/brands'
import type { Refused } from '../../shared/file-problem'
import { parseWorktreeList } from '../../shared/git/worktree-output'
import { parseRecord, type RecordContent } from '../../shared/pull-request-record'
import type { PrResult, PullRequest } from '../../shared/pull-requests'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { Git } from '../ports/git'
import { writeRecord } from './records'
import { unreadFile, unreadRecord } from './unread'

const directory = childEntry(ROOT_ENTRY, '.minimap', 'pull-requests')
type Files = Pick<EnvironmentFiles, 'readText' | 'list' | 'makeFolder' | 'writeText' | 'hash'>
interface Source extends RecordContent {
  root: AbsolutePath
  path: EntryPath
  version: string
}
export interface Catalog {
  records: Map<string, Source>
  branches: Map<string, AbsolutePath>
  /** IDs, bei denen Minimap nicht weiß, welche Kopie gilt; `damage` am Eintrag nennt Art und Ordner. */
  conflicts: Set<string>
  /** IDs mit einer Kopie in mehr als einer Arbeitskopie. */
  copied: Set<string>
  /** Der geöffnete Ordner. */
  opened: AbsolutePath
  /** Je ID aus dem Dateinamen der Eintrag zu einer Datei, die sich in keiner Arbeitskopie als Datensatz lesen ließ. */
  unread: Map<string, { item: PullRequest; root: AbsolutePath }>
  /** Datensätze mit einer Datei, die sich nicht lesen ließ, und Ordner, die sich nicht öffnen ließen; keine Konflikte. */
  invalid: number
}

/** Je Branch sein Ordner; `hidden`: Branches, deren Ordner es gibt, aber hier nicht zu lesen ist. */
async function worktreesOf(root: AbsolutePath, git: Git) {
  const [raw, known] = await Promise.all([git.workflow.listWorktrees(root), git.nativeFolders.list(root)])
  const available = 'value' in known ? known.value.map((f) => f.path) : [root]
  const entries = 'value' in raw ? parseWorktreeList(raw.value) : undefined
  const branches = new Map<string, AbsolutePath>()
  const hidden = new Set<string>()
  for (const { path: folder, branch, prunable, bare } of entries ?? []) {
    if (!branch || prunable || bare) continue
    const path = available.find((p) => p.replaceAll('\\', '/') === folder.replaceAll('\\', '/'))
    if (path) branches.set(branch, path)
    else hidden.add(branch)
  }
  return { branches, hidden }
}
export const checkouts = async (root: AbsolutePath, git: Git) => (await worktreesOf(root, git)).branches

/** Die lesbaren Kopien eines Laufs, je ID; `hidden` wie bei `worktreesOf`. */
interface Reading {
  catalog: Catalog
  copies: Map<string, Source[]>
  hidden: Set<string>
}

/**
 * Welche von mehreren Kopien gilt (native-pull-requests/33): die im Ordner, der den Branch ausgecheckt hat; liegt dort
 * keine oder ist er nirgends ausgecheckt, die im geöffneten Ordner. Sonst gilt nur, worin alle gleich sind; `undefined`:
 * Minimap weiß es nicht, auch wenn es den Ordner des Branches nicht lesen kann.
 */
function leading(copies: readonly Source[], { catalog, hidden }: Reading): Source | undefined {
  const { branches, opened } = catalog
  const [first, ...rest] = copies
  const named = [...new Set(copies.flatMap(({ item }) => item.branch ?? []))]
  const homes = new Set(named.map((branch) => branches.get(branch)))
  const atHome = copies.filter(({ root }) => homes.has(root))
  const inOpened = named.some((branch) => hidden.has(branch)) ? undefined : copies.find(({ root }) => root === opened)
  const leader = atHome.length ? (named.length === 1 ? atHome[0] : undefined) : inOpened
  return leader ?? (rest.every(({ version }) => version === first?.version) ? first : undefined)
}

/** Trägt je ID die geltende Kopie ein, sonst die erste, gesperrt und mit dem Ordner der nächsten, die anders ist. */
function settle(reading: Reading) {
  const { catalog, copies } = reading
  const { records, branches, conflicts, copied, opened } = catalog
  for (const [id, found] of copies) {
    found.sort((a, b) => Number(b.root === opened) - Number(a.root === opened) || (a.root < b.root ? -1 : 1))
    if (found.length > 1) copied.add(id)
    const leader = leading(found, reading)
    const source = leader ?? found[0]!
    const { item, root, path } = source
    item.worktree = (item.branch && branches.get(item.branch)) || null
    if (item.damage && root !== opened) item.damage = { ...item.damage, folder: root }
    records.set(id, source)
    if (leader) continue
    conflicts.add(id)
    const second = found.find(({ version }) => version !== source.version)!
    item.damage ??= { kind: 'copies', file: path, folder: second.root, ...(root !== opened && { shown: root }) }
  }
}

/** Der Text einer Datei des Ordners; ein Name, den Minimap nicht öffnet, und ein Ordner sind kein Weg an der Liste vorbei. */
function readFile(files: Pick<Files, 'readText'>, root: AbsolutePath, path: EntryPath | undefined, kind: string) {
  if (!path) return { reason: 'failed' as const }
  return kind === 'file' ? files.readText(root, path, { maxBytes: 1024 * 1024 }) : { reason: 'not-a-file' as const }
}

/** Der Datensatz einer Datei oder der Eintrag, wenn sie sich nicht als einer lesen ließ; `undefined`: Sie ist keiner. */
async function readSource(
  files: Pick<Files, 'readText'>,
  root: AbsolutePath,
  { name, kind }: { name: string; kind: string }
): Promise<Source | { unread: PullRequest } | undefined> {
  const path = childEntry(directory, name)
  const place = { id: name.slice(0, -'.md'.length), file: path ?? `${directory}/${name}` }
  const read = await readFile(files, root, path, kind)
  if ('reason' in read) return asUnread(unreadFile(read.reason, place))
  const content = parseRecord(read.text)
  if (!path || content?.item.id !== place.id) return asUnread(unreadRecord(read.text, place))
  if (content.damage) content.item.damage = { ...content.damage, file: path }
  return { ...content, root, path, version: read.version }
}
const asUnread = (unread: PullRequest | undefined) => unread && { unread }

/** Die Datensätze eines Ordners, deren Kennung `wanted` nimmt; `unread`: Mindestens einer ließ sich nicht lesen. */
export async function recordsIn(
  files: Pick<Files, 'list' | 'readText'>,
  root: AbsolutePath,
  wanted: (id: string) => boolean = () => true
): Promise<{ items: PullRequest[]; unread: boolean }> {
  const list = await files.list(root, directory)
  if ('reason' in list) return { items: [], unread: list.reason !== 'missing' }
  const items: PullRequest[] = []
  let unread = false
  for (const file of list) {
    if (file.kind !== 'file' || !file.name.endsWith('.md') || !wanted(file.name.slice(0, -3))) continue
    const source = await readSource(files, root, file)
    if (source && 'item' in source) items.push(source.item)
    else if (source) unread = true
  }
  return { items, unread }
}

async function collect(files: Files, root: AbsolutePath, { catalog, copies }: Reading) {
  const list = await files.list(root, directory)
  if ('reason' in list) {
    if (list.reason !== 'missing') catalog.invalid++
    return
  }
  for (const file of list) {
    if (!file.name.endsWith('.md')) continue
    const source = await readSource(files, root, file)
    if (source && 'item' in source) copies.set(source.item.id, [...(copies.get(source.item.id) ?? []), source])
    else if (source) addUnread(catalog, source.unread, root)
  }
}

/**
 * Von mehreren Kopien, die sich nicht lesen ließen, gilt die im geöffneten Ordner, sonst die erste nach dem Pfad: Die
 * übrigen Arbeitskopien liest `scan` zugleich, und der Stand darf nicht davon abhängen, welche zuerst antwortet.
 */
function addUnread({ unread, opened }: Catalog, item: PullRequest, root: AbsolutePath) {
  const prior = unread.get(item.id)?.root
  if (prior === undefined || (prior !== opened && root < prior)) unread.set(item.id, { item, root })
}

/** Ließ sich eine zweite Kopie nicht lesen, gilt die lesbare nicht: Sie kann älter sein und etwa eine Kopplung nicht kennen. */
function joinUnread({ records, unread, conflicts, opened }: Catalog) {
  for (const [id, { item }] of unread) {
    const readable = records.get(id)
    if (!readable) continue
    const { unread: _unread, ...damage } = item.damage!
    // Der Schaden geht vor: Erst mit der reparierten Datei steht fest, ob zwei Fassungen bleiben.
    if (!readable.item.damage || readable.item.damage.kind === 'copies')
      readable.item.damage = { ...damage, ...(readable.root !== opened && { shown: readable.root }) }
    conflicts.add(id)
    unread.delete(id)
  }
}

export async function scan(files: Files, root: AbsolutePath, git: Git): Promise<Catalog> {
  const { branches, hidden } = await worktreesOf(root, git)
  const catalog: Catalog = {
    ...{ opened: root, records: new Map(), branches, invalid: 0 },
    ...{ conflicts: new Set(), copied: new Set(), unread: new Map() }
  }
  // Erst die geöffnete Arbeitskopie, dann weitere bestätigte Quellen. Keine Pfade aus den Metadaten.
  const reading: Reading = { catalog, copies: new Map(), hidden }
  await collect(files, root, reading)
  const others = [...new Set(branches.values())].filter((path) => path !== root)
  for (let i = 0; i < others.length; i += 4)
    await Promise.all(others.slice(i, i + 4).map((other) => collect(files, other, reading)))
  settle(reading)
  for (const { item, root: folder } of catalog.unread.values())
    if (item.damage && folder !== root) item.damage = { ...item.damage, folder }
  // Je Datensatz einmal, auch wenn seine Datei in jeder Arbeitskopie liegt.
  catalog.invalid += catalog.unread.size
  joinUnread(catalog)
  return catalog
}

function failure(reason: string): PrResult<PullRequest> {
  return { reason: reason === 'exists' || reason === 'changed' ? 'stale' : 'unavailable' }
}

/** So viele Zeichen kommen höchstens in den Kopf, wenn ein Pull Request gekoppelt wird: Repository, Adresse, Labels. */
export const LINK_ROOM = 4096

/**
 * Der Text der Akte zu diesem Stand, oder warum niemand sie so schreiben darf. Wer davor bei der Plattform oder an
 * Tickets etwas ändert, fragt zuerst. `room`: So viele Zeichen müssen im Kopf noch Platz haben.
 */
export function recordText(
  item: PullRequest,
  original?: RecordContent,
  room = 0
): { text: string } | Refused<'damaged' | 'invalid'> {
  // Was der Leser nicht ganz versteht, überschreibt niemand: Der Rest des Kopfs ginge verloren.
  if (original?.damage) return { reason: 'damaged' }
  const text = writeRecord(item, original)
  // Mit einem NUL gälte die Datei als binär, und die Akte verschwände aus der Liste.
  if (text.includes('\0')) return { reason: 'invalid' }
  // Eine Akte, die sich nicht wieder läse, verschwände aus der Liste, etwa mit einem Kopf über der Grenze.
  const probe = room ? text.replace('---\n', `---\n#${' '.repeat(room)}\n`) : text
  return parseRecord(probe) ? { text } : { reason: 'invalid' }
}

export async function persist(
  files: Files,
  root: AbsolutePath,
  item: PullRequest,
  original?: Source
): Promise<PrResult<PullRequest>> {
  const path = original?.path ?? childEntry(directory, item.id + '.md')
  const next = recordText(item, original)
  if ('reason' in next) return next
  if (!path) return { reason: 'invalid' }
  if (!original) {
    const made = await files.makeFolder(root, directory, { parents: true })
    if (typeof made !== 'string') return { reason: 'unavailable' }
  }
  const result = await files.writeText(root, path, next.text, original ? { version: original.version } : 'absent')
  if ('reason' in result) return failure(result.reason)
  return { value: item }
}

/** Lokale, konfliktfreie PR-Dateien für die Projektkarte. Keine Projektbindung, kein Netz. */
export async function projectPullRequests(files: Files, root: AbsolutePath, git: Git) {
  const catalog = await scan(files, root, git)
  return [...catalog.records.values()].filter(({ item }) => !catalog.conflicts.has(item.id)).map(({ item }) => item)
}
