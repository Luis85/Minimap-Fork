/**
 * Liest die Designsysteme aus dem Ordner des Fensters (design-systems/03, D2,
 * D13, D20, D22, S8): je Ordner `ds-<id>` unter
 * `.minimap/studio/design-systems/` die eigene `DESIGN.md` oder über
 * `link.json` eine an ihrem Ort im Projekt. Ein Ordner, der ausfällt,
 * verhindert die übrigen nicht. Ein Worktree der Session ändert weder Liste
 * noch Tokens; er meldet nur, dass er abweicht („Im Worktree geändert“).
 */
import { basename, join } from 'node:path'
import { childEntry, ROOT_ENTRY, type AbsolutePath, type EntryPath } from '../../shared/brands'
import { DESIGN_FILE, LINK_FILE, PREVIEW_FILE, TOKENS_FILE, worktreeDiffers } from '../../shared/studio/design-system'
import { readLinkText } from '../../shared/studio/design-system-files'
import type { DesignSystemEntry, DesignSystemReason } from '../../shared/studio/design-systems-model'
import { tokensCss } from '../../shared/studio/design-tokens'
import { isStudioId } from '../../shared/studio/ids'
import type { EnvironmentFiles } from '../ports/environment-files'
import { readDesignText } from './design-system-text'
import { STUDIO_FOLDER } from './read'

/** Der Ordner der Designsysteme, relativ zur Umgebung. */
export const DESIGN_SYSTEMS_FOLDER = childEntry(STUDIO_FOLDER, 'design-systems')

/** So viele Designsysteme liest das Studio höchstens. */
const MAX_SYSTEMS = 200
/** So groß darf eine `DESIGN.md` werden. */
export const MAX_DESIGN_BYTES = 512_000

/**
 * Der Arbeitsordner der Session eines Designsystems, wenn sie in einem
 * Worktree arbeitet (S12); sonst `undefined`. Kommt mit der Zuordnung aus
 * Ticket 04.
 */
export type WorktreeOf = (environment: AbsolutePath, designSystemId: string) => Promise<AbsolutePath | undefined>

/** Die erzeugte `tokens.css` eines Designsystems (`id`) mit gültigen Tokens. */
interface GeneratedTokens {
  id: string
  entry: EntryPath
  text: string
}

/** Ein gelesenes Designsystem samt der erzeugten `tokens.css`, wenn seine Tokens gelten. */
interface SystemRead {
  entry: DesignSystemEntry
  tokens?: GeneratedTokens
  /** Dateien außerhalb seines Ordners, die das Studio beobachtet: die verknüpfte und die im Worktree. */
  watched: string[]
}

/** Wo die `DESIGN.md` eines Ordners liegt, oder warum keine. */
type DesignSource = { entry: EntryPath; linkedFile?: string } | { invalid: DesignSystemReason; linkedFile?: string }

export async function designSource(
  files: EnvironmentFiles,
  environment: AbsolutePath,
  folder: EntryPath
): Promise<DesignSource> {
  const own = childEntry(folder, DESIGN_FILE)
  if ((await files.kind(environment, own)) === 'file') return { entry: own }
  const link = await files.readText(environment, childEntry(folder, LINK_FILE), { maxBytes: 8_000 })
  if ('reason' in link) return { invalid: link.reason === 'missing' ? 'missing-design' : 'invalid-link' }
  const read = readLinkText(link.text)
  if ('reason' in read) return { invalid: 'invalid-link' }
  if (read.kind === 'newer') {
    const shown = read.value.path
    return { invalid: 'newer-version', ...(shown !== undefined && { linkedFile: shown }) }
  }
  const linkedFile = read.value.path
  const entry = childEntry(ROOT_ENTRY, ...linkedFile.split('/'))
  return entry ? { entry, linkedFile } : { invalid: 'invalid-link', linkedFile }
}

const readReason = (reason: string): DesignSystemReason =>
  reason === 'missing' ? 'link-missing' : reason === 'outside' ? 'invalid-link' : 'unreadable'

/**
 * Ohne `DESIGN.md` im Ordner des Fensters bleibt es „fehlt“ (D22: der Ordner
 * des Fensters gilt). Legt die Session sie im Worktree an, meldet es den
 * Worktree und beobachtet die Datei dort.
 */
async function onlyInWorktree(
  files: EnvironmentFiles,
  environment: AbsolutePath,
  worktreeOf: WorktreeOf,
  entry: DesignSystemEntry & { folder: EntryPath }
): Promise<SystemRead> {
  const worktree = await worktreeOf(environment, entry.id)
  if (!worktree) return { entry, watched: [] }
  const design = childEntry(entry.folder, DESIGN_FILE)
  const there = (await files.kind(worktree, design)) === 'file'
  return { entry: { ...entry, ...(there && { worktree: basename(worktree) }) }, watched: [join(worktree, design)] }
}

async function readSystem(
  files: EnvironmentFiles,
  environment: AbsolutePath,
  hash: (text: string) => string,
  worktreeOf: WorktreeOf,
  id: string
): Promise<SystemRead> {
  const folder = childEntry(DESIGN_SYSTEMS_FOLDER, id)!
  const hasPreview = (await files.kind(environment, childEntry(folder, PREVIEW_FILE))) === 'file'
  const base = { id, folder, hasPreview }
  const source = await designSource(files, environment, folder)
  if ('invalid' in source) {
    if (source.invalid !== 'missing-design') return { entry: { ...base, ...source }, watched: [] }
    return onlyInWorktree(files, environment, worktreeOf, { ...base, ...source })
  }
  const linked = source.linkedFile === undefined ? {} : { linkedFile: source.linkedFile }
  const watched = source.linkedFile === undefined ? [] : [join(environment, source.entry)]
  const read = await files.readText(environment, source.entry, { maxBytes: MAX_DESIGN_BYTES })
  if ('reason' in read) {
    const invalid = source.linkedFile === undefined ? 'unreadable' : readReason(read.reason)
    return { entry: { ...base, ...linked, invalid }, watched }
  }
  const worktree = await worktreeOf(environment, id)
  if (worktree) watched.push(join(worktree, source.entry))
  const there = worktree && (await files.readText(worktree, source.entry, { maxBytes: MAX_DESIGN_BYTES }))
  const differs = there && !('reason' in there) && worktreeDiffers(read.text, there.text)
  const designBytes = Buffer.byteLength(read.text, 'utf8')
  const shared = {
    ...base,
    ...linked,
    designBytes,
    ...(differs && worktree && { worktree: basename(worktree) })
  }
  const design = readDesignText(read.text)
  if ('reason' in design) {
    return { entry: { ...shared, ...(design.name && { name: design.name }), invalid: design.reason }, watched }
  }
  return {
    entry: { ...shared, name: design.tokens.name, guidanceHash: hash(design.guidance) },
    tokens: { id, entry: childEntry(folder, TOKENS_FILE), text: tokensCss(design.tokens) },
    watched
  }
}

/** Die Ordner `ds-<id>`, nach Namen sortiert; fehlt der Ordner, keine. */
async function systemIds(files: EnvironmentFiles, environment: AbsolutePath): Promise<string[]> {
  const listed = await files.list(environment, DESIGN_SYSTEMS_FOLDER)
  if ('reason' in listed) return []
  return listed
    .filter(({ kind, name }) => kind === 'folder' && isStudioId('ds', name))
    .map(({ name }) => name)
    .sort()
    .slice(0, MAX_SYSTEMS)
}

interface DesignSystemsRead {
  systems: DesignSystemEntry[]
  /** Die `tokens.css`, wie sie aus gültigen Tokens entsteht (D10); derselbe Text steht im Token-Block (D16). */
  tokens: GeneratedTokens[]
  /** Volle Pfade außerhalb der Ordner, die das Studio beobachtet. */
  watched: string[]
}

interface ReadParts {
  files: EnvironmentFiles
  worktreeOf: WorktreeOf
}

/** Alle Designsysteme im Ordner des Fensters. */
export async function readDesignSystems(
  { files, worktreeOf }: ReadParts,
  environment: AbsolutePath
): Promise<DesignSystemsRead> {
  const hash = files.hash.sha256OfText
  const read: SystemRead[] = []
  for (const id of await systemIds(files, environment))
    read.push(await readSystem(files, environment, hash, worktreeOf, id))
  return {
    systems: read.map(({ entry }) => entry),
    tokens: read.flatMap(({ tokens }) => (tokens ? [tokens] : [])),
    watched: [...new Set(read.flatMap(({ watched }) => watched))]
  }
}

/**
 * Ein Designsystem im Ordner des Fensters, ohne seinen Worktree (D22, D33):
 * Ordner, Datei und `guidanceHash`, wenn es den Ordner `ds-<id>` gibt.
 */
export async function readDesignSystem(
  files: EnvironmentFiles,
  environment: AbsolutePath,
  id: string
): Promise<DesignSystemEntry | undefined> {
  if (!isStudioId('ds', id)) return undefined
  const folder = childEntry(DESIGN_SYSTEMS_FOLDER, id)
  if (!folder || (await files.kind(environment, folder)) !== 'folder') return undefined
  const read = await readSystem(files, environment, files.hash.sha256OfText, async () => undefined, id)
  return read.entry
}

/** Liegt im Ordner `ds-<id>` noch eine `DESIGN.md` oder ein `link.json`? */
async function hasSource(files: EnvironmentFiles, environment: AbsolutePath, id: string): Promise<boolean> {
  const folder = childEntry(DESIGN_SYSTEMS_FOLDER, id)
  if (!folder) return false
  for (const name of [DESIGN_FILE, LINK_FILE])
    if ((await files.kind(environment, childEntry(folder, name)!, { follow: false })) === 'file') return true
  return false
}

/**
 * Schreibt jede `tokens.css`, deren Text sich ändert, gegen den gelesenen
 * Stand (`expect`). Gleicher Text schreibt nichts, darum löst das eigene
 * Schreiben keine Schleife aus. Ungültige Tokens kommen hier nicht an: Ihre
 * letzte gute Datei bleibt (D20). Was scheitert, versucht die nächste Änderung.
 */
export async function writeTokens(
  files: EnvironmentFiles,
  environment: AbsolutePath,
  tokens: readonly GeneratedTokens[]
): Promise<number> {
  let written = 0
  for (const { id, entry, text } of tokens) {
    const current = await files.readText(environment, entry)
    if (!('reason' in current) && current.text === text) continue
    if ('reason' in current && current.reason !== 'missing') continue
    // Neu nur, solange die Quelle noch da ist: Sonst legte ein Lesen während des Löschens den Ordner wieder an.
    if ('reason' in current && !(await hasSource(files, environment, id))) continue
    const expect = 'reason' in current ? ('absent' as const) : { version: current.version }
    const result = await files.update(environment, entry, () => text, { expect })
    if (!('reason' in result) && result.written) written++
  }
  return written
}
