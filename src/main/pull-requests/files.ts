import { childEntry, type AbsolutePath, type EntryPath } from '../../shared/brands'
import type { Refused } from '../../shared/file-problem'
import { splitHead } from '../../shared/frontmatter'
import { isSafeRefName } from '../../shared/git/ref-name'
import { parseRecord, recordHead, type RecordContent } from '../../shared/pull-request-record'
import type { PrDamage, PrResult, PullRequest } from '../../shared/pull-requests'
import { keepYamlComments } from '../../shared/yaml-comments'
import { canRewriteYaml } from '../../shared/yaml-write'
import { agentView } from '../ports/data-folder'
import type { EnvironmentFiles } from '../ports/environment-files'
import type { Git } from '../ports/git'
import { WHOLE_REPOSITORY, type RepositoryView } from '../ports/repository-view'
import { worktreesOf } from './checkout-folders'
import { identityAt } from './damaged-identity'
import { writeRecord } from './records'
import { unreadFile, type Unread } from './unread'
import { directory, recordPlace, recordSource } from './record-source'

type ByteReader = Pick<EnvironmentFiles, 'readBytes' | 'dataFolder' | 'guarded'>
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
  /** Die Sicht des Aufrufers gilt auch beim Nachlesen eines Branches. */
  view?: RepositoryView | undefined
  /** Die Branches aller Kopien einer lesbaren Akte, auch wenn zurzeit eine davon den Vorrang hat. */
  branchesById: Map<string, readonly string[]>
  /** Eindeutige erreichbare Checkout-Ziele, je Branch höchstens eines. */
  branches: Map<string, AbsolutePath>
  /** Nur Hauptprozess: Git nennt mehrere Arbeitsordner für diesen Branch, auch wenn dort noch keine Akte liegt. */
  duplicateCheckouts: Set<string>
  /** IDs, bei denen Minimap nicht weiß, welche Kopie gilt; `damage` am Eintrag nennt Art und Ordner. */
  conflicts: Set<string>
  /** Die ungelösten Kopienkonflikte je genanntem Branch (M2-90). */
  copyConflicts: Map<string, PrDamage>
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

export const checkouts = async (root: AbsolutePath, git: Git) => (await worktreesOf(root, git)).branches

/** Die Kopien eines Laufs, je ID; `hidden` wie bei `worktreesOf`. */
interface Reading {
  catalog: Catalog
  copies: Map<string, Copy[]>
  confirmed: Map<string, Set<AbsolutePath>>
  hidden: Set<string>
}
const isReadable = (copy: Copy): copy is Source => copy.version !== undefined

interface Selection {
  leader?: Copy | undefined
  /** Gleichrangige sichtbare Kopien ohne eindeutiges Schreibziel, auch bei gleichem Inhalt. */
  tied?: readonly Copy[]
}

/**
 * Maßgeblich ist die Kopie am ausgecheckten Branch, sonst die geöffnete, sonst gleiche Fassungen (/33).
 * Ohne Zugriff oder bei mehreren gleichrangigen Checkouts bleibt die Wahl offen (M2-90, M2-91).
 */
function leading(
  copies: readonly Copy[],
  named: readonly string[],
  { catalog, confirmed, hidden }: Reading
): Selection {
  if (named.some((branch) => hidden.has(branch))) return {}
  const homes = new Set(named.flatMap((branch) => [...(confirmed.get(branch) ?? [])]))
  const atHome = copies.filter(({ root }) => homes.has(root))
  if (named.length === 1 && atHome.length > 1) return { tied: atHome }
  const leader = atHome.length
    ? named.length === 1
      ? atHome[0]
      : undefined
    : copies.find(({ root }) => root === catalog.opened)
  if (leader) return { leader }
  const [first, ...rest] = copies
  if (rest.some(({ version }) => version !== first?.version)) return {}
  const tied = new Set<Copy>()
  for (const paths of confirmed.values()) {
    if (paths.size < 2) continue
    const group = copies.filter(({ root }) => paths.has(root))
    if (group.length > 1) for (const copy of group) tied.add(copy)
  }
  return tied.size ? { tied: copies.filter((copy) => tied.has(copy)) } : { leader: first }
}

/** Der Eintrag muss an beiden Orten offen sein: im Hauptordner und im gelesenen Checkout (git/14). */
async function scopeAt({ view, opened }: Catalog, root: AbsolutePath) {
  if (!view || view.whole) return WHOLE_REPOSITORY
  if (root === opened) return { closed: view.closed, shut: view.shutEntry }
  const checkout = await view.at(root)
  return (
    checkout && {
      closed: checkout.closed,
      shut: async (entry: string) => (await view.shutEntry(entry)) || checkout.shut(entry)
    }
  )
}

/** Die Identität aus der Akte, solange auch ihr wirklicher Ort für den Aufrufer offen ist. */
export async function identityOf(files: ByteReader, catalog: Catalog, root: AbsolutePath, path: EntryPath) {
  const scope = await scopeAt(catalog, root)
  if (!scope || (await scope.shut(path))) return
  const allowed = agentView(files)
  const reader = scope.closed ? allowed.guarded?.(scope.closed) : allowed
  return reader && identityAt(reader, root, path)
}

/** Jeder Branch, den die Kopien nennen; eine, die sich nicht lesen ließ, nur, wenn er in ihr sicher dasteht. */
async function namedBy(files: Files, catalog: Catalog, copies: readonly Copy[]): Promise<string[]> {
  const branches = await Promise.all(
    copies.map(async (copy) => {
      if (isReadable(copy)) return copy.item.branch
      return copy.path && (await identityOf(files, catalog, copy.root, copy.path))?.branch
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
function lockOf(
  shown: Source,
  broken: Broken | undefined,
  copies: readonly Copy[],
  opened: AbsolutePath,
  tied: Selection['tied']
): PrDamage {
  const { path, root, version } = shown
  const at = root !== opened && { shown: root }
  if (broken) {
    const { unread: _unread, ...damage } = damageAt(broken, opened)
    return { ...damage, ...at }
  }
  const second = tied?.find((copy) => copy.root !== root) ?? copies.find((copy) => copy.version !== version)
  return { kind: 'copies', file: path, ...(second && { folder: second.root }), ...at }
}

/** Sperrt die gezeigte Kopie; `leader`: die maßgebliche, wenn sie sich nicht lesen ließ. */
function lock(catalog: Catalog, shown: Source, copies: readonly Copy[], { leader, tied }: Selection) {
  const { item } = shown
  catalog.conflicts.add(item.id)
  const broken = brokenOf(copies)
  if (broken) catalog.invalid++
  // Zu reparieren ist zuerst die maßgebliche Datei, sonst die gezeigte. Erst danach steht fest, ob zwei Fassungen bleiben.
  const foremost = leader && !isReadable(leader) ? leader : undefined
  if (foremost || !item.damage) item.damage = lockOf(shown, foremost ?? broken, copies, catalog.opened, tied)
}

/** Trägt die geltende Kopie ein, sonst die erste lesbare, gesperrt und mit Datei und Ordner der, an der es liegt. */
function settleReadable(catalog: Catalog, copies: readonly Copy[], named: readonly string[], selection: Selection) {
  const { records, branches, opened } = catalog
  const { leader, tied } = selection
  // `leading` nennt eine der Kopien; ist sie lesbar, steht sie hier vorn.
  const source = [...(leader ? [leader] : []), ...copies].find(isReadable)!
  const { item } = source
  item.worktree = (item.branch && branches.get(item.branch)) || null
  if (item.damage) item.damage = damageAt(source, opened)
  records.set(item.id, source)
  if (source === leader) return
  lock(catalog, source, copies, selection)
  // Der konkrete Schaden hat in der Anzeige Vorrang. Er gibt keinen anderen beteiligten Branch frei.
  const conflict = item.damage?.kind === 'copies' ? item.damage : lockOf(source, undefined, copies, opened, tied)
  rememberBranches(catalog.copyConflicts, named, conflict)
}

/** Nennt dieselbe Datei, auch wenn mehrere Akten für einen Branch streiten. */
function rememberBranches(index: Catalog['copyConflicts'], names: readonly string[], damage: PrDamage) {
  for (const branch of names) {
    const known = index.get(branch)
    if (isSafeRefName(branch) && (!known || damage.file < known.file)) index.set(branch, damage)
  }
}

/** Ordnet je ID die Kopien ein; die Arbeitskopien liest `scan` zugleich, und welche zuerst antwortet, darf nicht zählen. */
async function settle(files: Files, reading: Reading) {
  const { catalog, copies } = reading
  const { copied, opened } = catalog
  for (const [id, found] of copies) {
    found.sort((a, b) => Number(b.root === opened) - Number(a.root === opened) || (a.root < b.root ? -1 : 1))
    if (found.length > 1) copied.add(id)
    if (found.some(isReadable)) {
      const named = await namedBy(files, catalog, found)
      catalog.branchesById.set(id, named)
      settleReadable(catalog, found, named, leading(found, named, reading))
    } else settleUnread(catalog, id, brokenOf(found)!)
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
  const location = recordPlace(name)
  const read = await readFile(files, root, location.path, kind)
  if ('reason' in read) {
    const unread = unreadFile(read.reason, location.place)
    return unread && { unread }
  }
  const source = recordSource(location, read.text)
  return source && 'item' in source ? { ...source, root, version: read.version } : source
}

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

/** Geschlossene Arbeitskopien liefern keine Akten und zählen für die Auswahl wie unbekannte (git/14). */
async function readerAt(files: Files, root: AbsolutePath, reading: Reading) {
  const scope = await scopeAt(reading.catalog, root)
  const reader = scope?.closed ? files.guarded?.(scope.closed) : files
  if (scope && reader) return { reader, scope }
  hideBranches(root, reading)
}

/** Wo sich der Bestand nicht prüfen ließ, darf keine andere Kopie an seine Stelle treten. */
function hideBranches(root: AbsolutePath, { catalog, confirmed, hidden }: Reading) {
  for (const [branch, paths] of confirmed) {
    if (!paths.has(root)) continue
    catalog.branches.delete(branch)
    hidden.add(branch)
  }
}

async function collect(files: Files, root: AbsolutePath, reading: Reading) {
  const access = await readerAt(files, root, reading)
  if (!access) return
  const { reader, scope } = access
  const { catalog, copies } = reading
  const list = await agentView(reader).list(root, directory)
  if ('reason' in list) {
    if (list.reason !== 'missing') {
      catalog.invalid++
      hideBranches(root, reading)
    }
    return
  }
  for (const file of list) {
    if (!file.name.endsWith('.md') || (await scope.shut(`${directory}/${file.name}`))) continue
    const source = await readSource(reader, root, file)
    if (!source) continue
    const copy = 'item' in source ? source : { ...source.unread, root, path: childEntry(directory, file.name) }
    noteDamage(catalog, copy)
    copies.set(copy.item.id, [...(copies.get(copy.item.id) ?? []), copy])
  }
}

export async function scan(files: Files, root: AbsolutePath, git: Git, view?: RepositoryView): Promise<Catalog> {
  const { branches, confirmed, duplicateCheckouts, hidden } = await worktreesOf(root, git)
  const catalog: Catalog = {
    ...{ opened: root, records: new Map(), branches, duplicateCheckouts, invalid: 0, view },
    ...{ conflicts: new Set(), copyConflicts: new Map(), copied: new Set(), unread: new Map(), unsure: new Map() },
    branchesById: new Map(),
    damaged: []
  }
  // Erst die geöffnete Arbeitskopie, dann weitere bestätigte Quellen. Keine Pfade aus den Metadaten.
  const reading: Reading = { catalog, copies: new Map(), confirmed, hidden }
  await collect(files, root, reading)
  const others = [...new Set([...confirmed.values()].flatMap((paths) => [...paths]))].filter((path) => path !== root)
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
  files: Files & Pick<EnvironmentFiles, 'createExclusive'>,
  root: AbsolutePath,
  item: PullRequest,
  original?: Source,
  personal?: {
    beforeWrite(): Promise<'busy' | 'stale' | undefined>
    published(version: string): void
  }
): Promise<PrResult<PullRequest>> {
  const beforeWrite = personal?.beforeWrite
  if (original?.item.damage?.kind === 'copies') return { reason: 'copies' }
  const path = original?.path ?? childEntry(directory, item.id + '.md')
  const next = recordText(item, original)
  if ('reason' in next) return next
  if (!path) return { reason: 'invalid' }
  if (!original) {
    const denied = beforeWrite && (await beforeWrite())
    if (denied) return { reason: denied }
    const made = await files.makeFolder(root, directory, { parents: true })
    if (typeof made !== 'string') return { reason: 'unavailable' }
  }
  let denied = beforeWrite && (await beforeWrite())
  if (denied) return { reason: denied }
  // Bei der persönlichen Anlage darf auch während der Dateivorbereitung der Checkout wechseln.
  // Deshalb erst nach einem letzten Veto über den reservierten Ordner veröffentlichen.
  const canPublish = async () => {
    denied = await beforeWrite?.()
    return !denied
  }
  const result =
    beforeWrite && !original
      ? await files.createExclusive(root, path, next.text, canPublish)
      : await files.writeText(root, path, next.text, original ? { version: original.version } : 'absent')
  if (denied) return { reason: denied }
  if ('reason' in result) return failure(result.reason)
  personal?.published(result.version)
  return { value: item }
}

/** Lokale, konfliktfreie PR-Dateien für die Projektkarte. Keine Projektbindung, kein Netz. */
export async function projectPullRequests(files: Files, root: AbsolutePath, git: Git) {
  const catalog = await scan(files, root, git)
  return [...catalog.records.values()].filter(({ item }) => !catalog.conflicts.has(item.id)).map(({ item }) => item)
}
