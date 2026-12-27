import { childEntry, ROOT_ENTRY, type AbsolutePath, type EntryPath } from '../../shared/brands'
import type { Refused } from '../../shared/file-problem'
import { splitHead } from '../../shared/frontmatter'
import { parseWorktreeList } from '../../shared/git/worktree-output'
import { parseRecord, recordHead, type RecordContent } from '../../shared/pull-request-record'
import type { PrDamage, PrResult, PullRequest } from '../../shared/pull-requests'
import { keepYamlComments } from '../../shared/yaml-comments'
import { canRewriteYaml } from '../../shared/yaml-write'
import { agentView } from '../ports/data-folder'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { Git } from '../ports/git'
import type { RepositoryView } from '../ports/repository-view'
import { identityAt } from './damaged-identity'
import { writeRecord } from './records'
import { unreadFile, unreadRecord, type Unread } from './unread'

const directory = childEntry(ROOT_ENTRY, '.minimap', 'pull-requests')
type Files = Pick<
  EnvironmentFiles,
  'readText' | 'readBytes' | 'list' | 'makeFolder' | 'writeText' | 'hash' | 'dataFolder' | 'guarded'
>
interface Source extends RecordContent {
  root: AbsolutePath
  path: EntryPath
  version: string
}
/** Eine beschädigte Datei, wie sie in einem Ordner liegt; `item.damage` nennt den Grund. */
export interface DamagedFile {
  item: PullRequest
  root: AbsolutePath
  path: EntryPath
}
/** Eine Kopie, die sich nicht als Datensatz lesen ließ; `path` fehlt zu einem Namen, den Minimap nicht öffnet. */
interface Broken extends Unread {
  root: AbsolutePath
  path: EntryPath | undefined
  version?: undefined
}
type Copy = Source | Broken
type UnreadFiles = Map<string, Pick<Broken, 'item' | 'root'>>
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
  unread: UnreadFiles
  /** Dasselbe für Dateien, die eine Akte sein können, es aber nicht sagen: Sie zählen nur, solange keine Kopie es sagt. */
  unsure: UnreadFiles
  /** Jede beschädigte Datei aus jeder Arbeitskopie, auch wenn eine andere Kopie gilt (`second-record.ts`). */
  damaged: DamagedFile[]
  /** Datensätze, die wegen einer nicht lesbaren Datei gesperrt sind, und Ordner, die sich nicht öffnen ließen; keine Konflikte. */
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

/** Die Kopien eines Laufs, je ID; `hidden` wie bei `worktreesOf`. */
interface Reading {
  catalog: Catalog
  copies: Map<string, Copy[]>
  hidden: Set<string>
  /** Die Sicht eines anderen als des Besitzers (git/14): Ein Datensatz zählt auch an seinem Ort im Hauptordner. */
  view?: RepositoryView | undefined
}
const isReadable = (copy: Copy): copy is Source => copy.version !== undefined

/**
 * Welche von mehreren Kopien gilt (native-pull-requests/33): die im Ordner, der den Branch ausgecheckt hat; liegt dort
 * keine oder ist er nirgends ausgecheckt, die im geöffneten Ordner. Sonst gilt nur, worin alle gleich sind; `undefined`:
 * Minimap weiß es nicht, auch wenn es den Ordner des Branches nicht lesen kann. `named`: die Branches, die sie nennen.
 * Die maßgebliche kann auch eine sein, die sich nicht lesen ließ; woanders sperrt eine solche nichts (M2-86).
 */
function leading(copies: readonly Copy[], named: readonly string[], { catalog, hidden }: Reading): Copy | undefined {
  const { branches, opened } = catalog
  const [first, ...rest] = copies
  const homes = new Set(named.map((branch) => branches.get(branch)))
  const atHome = copies.filter(({ root }) => homes.has(root))
  const inOpened = named.some((branch) => hidden.has(branch)) ? undefined : copies.find(({ root }) => root === opened)
  const leader = atHome.length ? (named.length === 1 ? atHome[0] : undefined) : inOpened
  return leader ?? (rest.every(({ version }) => version === first?.version) ? first : undefined)
}

/** Jeder Branch, den die Kopien nennen; eine, die sich nicht lesen ließ, nur, wenn er in ihr sicher dasteht. */
async function namedBy(files: Files, copies: readonly Copy[]): Promise<string[]> {
  const seen = agentView(files)
  const branches = await Promise.all(
    copies.map(async (copy) => {
      if (isReadable(copy)) return copy.item.branch
      return copy.path && (await identityAt(seen, copy.root, copy.path))?.branch
    })
  )
  return [...new Set(branches.flatMap((branch) => branch ?? []))]
}

/** Die unlesbare Kopie, die für alle steht: zuerst eine, die sicher eine Akte ist, in der Reihenfolge von `settle`. */
function brokenOf(copies: readonly Copy[]): Broken | undefined {
  const broken = copies.filter((copy) => !isReadable(copy))
  return broken.find(({ sure }) => sure) ?? broken[0]
}

/** Der Schaden einer Datei, mit ihrem Ordner, wenn es nicht der geöffnete ist. */
const damageAt = ({ item, root }: Copy, opened: AbsolutePath): PrDamage => ({
  ...item.damage!,
  ...(root !== opened && { folder: root })
})

/** Trägt eine Akte ein, zu der es keine lesbare Kopie gibt: als Schaden oder als Datei, die vielleicht keine ist. */
function settleUnread({ unread, unsure, opened }: Catalog, id: string, broken: Broken) {
  const { item, root, sure } = broken
  const files = sure ? unread : unsure
  files.set(id, { item: { ...item, damage: damageAt(broken, opened) }, root })
}

/** Warum die gezeigte Kopie gesperrt ist: wegen einer, die sich nicht lesen ließ, oder wegen der nächsten, die anders ist. */
function lockOf(shown: Source, broken: Broken | undefined, copies: readonly Copy[], opened: AbsolutePath): PrDamage {
  const { path, root, version } = shown
  const at = root !== opened && { shown: root }
  if (broken) {
    const { unread: _unread, ...damage } = damageAt(broken, opened)
    return { ...damage, ...at }
  }
  const second = copies.find((copy) => copy.version !== version)!
  return { kind: 'copies', file: path, folder: second.root, ...at }
}

/** Sperrt die gezeigte Kopie; `leader`: die maßgebliche, wenn sie sich nicht lesen ließ. */
function lock(catalog: Catalog, shown: Source, copies: readonly Copy[], leader: Broken | undefined) {
  const { item } = shown
  catalog.conflicts.add(item.id)
  const broken = brokenOf(copies)
  if (broken) catalog.invalid++
  // Zu reparieren ist zuerst die maßgebliche Datei, sonst die gezeigte. Erst danach steht fest, ob zwei Fassungen bleiben.
  if (leader || !item.damage) item.damage = lockOf(shown, leader ?? broken, copies, catalog.opened)
}

/** Trägt die geltende Kopie ein, sonst die erste lesbare, gesperrt und mit Datei und Ordner der, an der es liegt. */
function settleReadable(catalog: Catalog, copies: readonly Copy[], leader: Copy | undefined) {
  const { records, branches, opened } = catalog
  // `leading` nennt eine der Kopien; ist sie lesbar, steht sie hier vorn.
  const source = [...(leader ? [leader] : []), ...copies].find(isReadable)!
  const { item } = source
  item.worktree = (item.branch && branches.get(item.branch)) || null
  if (item.damage) item.damage = damageAt(source, opened)
  records.set(item.id, source)
  if (source !== leader) lock(catalog, source, copies, leader && brokenOf([leader]))
}

/** Ordnet je ID die Kopien ein; die Arbeitskopien liest `scan` zugleich, und welche zuerst antwortet, darf nicht zählen. */
async function settle(files: Files, reading: Reading) {
  const { catalog, copies } = reading
  const { copied, opened } = catalog
  for (const [id, found] of copies) {
    found.sort((a, b) => Number(b.root === opened) - Number(a.root === opened) || (a.root < b.root ? -1 : 1))
    if (found.length > 1) copied.add(id)
    if (found.some(isReadable)) settleReadable(catalog, found, leading(found, await namedBy(files, found), reading))
    else settleUnread(catalog, id, brokenOf(found)!)
  }
}

/**
 * Der Text einer Datei des Ordners; ein Datensatz geht auch in Prompts, darum liegt Minimaps Datenordner für ihn außerhalb
 * (agenten-zugriff/65); ein Name, den Minimap nicht öffnet, und ein Ordner sind kein Weg an der Liste vorbei.
 */
function readFile(
  files: Pick<Files, 'readText' | 'dataFolder' | 'guarded'>,
  root: AbsolutePath,
  path: EntryPath | undefined,
  kind: string
) {
  if (!path) return { reason: 'failed' as const }
  return kind === 'file'
    ? agentView(files).readText(root, path, { maxBytes: 1024 * 1024 })
    : { reason: 'not-a-file' as const }
}

/** Der Datensatz einer Datei oder der Eintrag, wenn sie sich nicht als einer lesen ließ; `undefined`: Sie ist keiner. */
async function readSource(
  files: Pick<Files, 'readText' | 'dataFolder' | 'guarded'>,
  root: AbsolutePath,
  { name, kind }: { name: string; kind: string }
): Promise<Source | { unread: Unread } | undefined> {
  const path = childEntry(directory, name)
  const place = { id: name.slice(0, -'.md'.length), file: path ?? `${directory}/${name}` }
  const read = await readFile(files, root, path, kind)
  if ('reason' in read) return asUnread(unreadFile(read.reason, place))
  const content = parseRecord(read.text)
  if (!path || content?.item.id !== place.id) return asUnread(unreadRecord(read.text, place))
  if (content.damage) content.item.damage = { ...content.damage, file: path }
  return { ...content, root, path, version: read.version }
}
const asUnread = (unread: Unread | undefined) => unread && { unread }

/** Die Datensätze eines Ordners, deren Kennung `wanted` nimmt; `unread`: Mindestens einer ließ sich nicht lesen. */
export async function recordsIn(
  files: Pick<Files, 'list' | 'readText' | 'dataFolder' | 'guarded'>,
  root: AbsolutePath,
  wanted: (id: string) => boolean = () => true
): Promise<{ items: PullRequest[]; unread: boolean }> {
  const list = await agentView(files).list(root, directory)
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

/** Merkt sich eine beschädigte Datei; einen Namen, den Minimap nicht öffnet, kann es auch danach nicht lesen. */
function noteDamage({ damaged }: Catalog, { item, root, path }: Source | Broken) {
  if (item.damage && path) damaged.push({ item, root, path })
}

async function collect(files: Files, root: AbsolutePath, reading: Reading) {
  const { catalog, copies } = reading
  const list = await agentView(files).list(root, directory)
  if ('reason' in list) {
    if (list.reason !== 'missing') catalog.invalid++
    return
  }
  for (const file of list) {
    if (!file.name.endsWith('.md') || (await reading.view?.shutEntry(`${directory}/${file.name}`))) continue
    const source = await readSource(files, root, file)
    if (!source) continue
    const copy = 'item' in source ? source : { ...source.unread, root, path: childEntry(directory, file.name) }
    noteDamage(catalog, copy)
    copies.set(copy.item.id, [...(copies.get(copy.item.id) ?? []), copy])
  }
}

export async function scan(files: Files, root: AbsolutePath, git: Git, view?: RepositoryView): Promise<Catalog> {
  const { branches, hidden } = await worktreesOf(root, git)
  const catalog: Catalog = {
    ...{ opened: root, records: new Map(), branches, invalid: 0 },
    ...{ conflicts: new Set(), copied: new Set(), unread: new Map(), unsure: new Map() },
    damaged: []
  }
  // Erst die geöffnete Arbeitskopie, dann weitere bestätigte Quellen. Keine Pfade aus den Metadaten.
  const reading: Reading = { catalog, copies: new Map(), hidden, view }
  await collect(files, root, reading)
  const others = [...new Set(branches.values())].filter((path) => path !== root)
  for (let i = 0; i < others.length; i += 4)
    await Promise.all(others.slice(i, i + 4).map((other) => collect(files, other, reading)))
  await settle(files, reading)
  // Je Datensatz einmal, auch wenn seine Datei in jeder Arbeitskopie liegt.
  catalog.invalid += catalog.unread.size + catalog.unsure.size
  return catalog
}

function failure(reason: string): PrResult<PullRequest> {
  return { reason: reason === 'exists' || reason === 'changed' ? 'stale' : 'unavailable' }
}

/** So viele Zeichen kommen höchstens in den Kopf, wenn ein Pull Request gekoppelt wird: Repository, Adresse, Labels. */
export const LINK_ROOM = 4096

/**
 * Der geschriebene Text mit Kommentaren und Zahlenschreibweisen aus dem Kopf der gelesenen Akte;
 * `undefined`, wenn das nicht ginge, ohne etwas zu verändern.
 */
function withSource(
  text: string,
  { yaml: old }: RecordContent,
  movedNumberKey: (field: string) => void
): string | undefined {
  const parts = splitHead(text)
  const head =
    parts && keepYamlComments({ old, next: `${parts.yaml}\n`, read: recordHead, preserveNumbers: true, movedNumberKey })
  return head === undefined ? undefined : `---\n${head}---\n${parts!.body}`
}

/**
 * Der Text der Akte zu diesem Stand, oder warum niemand sie so schreiben darf. Wer davor bei der Plattform oder an
 * Tickets etwas ändert, fragt zuerst. `room`: So viele Zeichen müssen im Kopf noch Platz haben.
 */
export function recordText(
  item: PullRequest,
  original?: RecordContent,
  room = 0
): { text: string } | (Refused<'damaged' | 'invalid'> & { field?: string }) {
  // Fremde Felder schreibt `writeRecord` neu; tief verschachtelt hielte oder würfe das.
  if (original && !canRewriteYaml(original.meta)) return { reason: 'invalid' }
  // Was der Leser nicht ganz versteht, überschreibt niemand: Der Rest des Kopfs ginge verloren.
  if (original?.damage) return { reason: 'damaged' }
  const written = writeRecord(item, original)
  let field: string | undefined
  const text = original
    ? withSource(written, original, (name) => {
        field = name
      })
    : written
  if (field !== undefined) return { reason: 'damaged', field }
  // Mit einem NUL gälte die Datei als binär: Die Akte stünde nur noch als nicht lesbarer Eintrag in der Liste.
  if (text === undefined || text.includes('\0')) return { reason: 'invalid' }
  // Auch ein beschädigter Kopf lässt sich noch anzeigen. Das Ergebnis muss sich wieder schreiben lassen.
  const probe = room ? text.replace('---\n', `---\n#${' '.repeat(room)}\n`) : text
  const checked = parseRecord(probe)
  return checked && !checked.damage ? { text } : { reason: 'invalid' }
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
