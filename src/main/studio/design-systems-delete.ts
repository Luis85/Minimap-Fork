/**
 * Ein Designsystem löschen (design-systems/12, D13, D15, D28, D34). Nur im
 * Hauptprozess und in dieser Reihenfolge, jeder Schritt gegen den gelesenen
 * Stand (`expect`):
 * 1. jeden verknüpften Prototyp auf das gewählte Designsystem umhängen, ohne
 *    Hash, damit er „Designsystem geändert“ zeigt (D28), oder lösen („Keins“);
 * 2. die bekannten Dateien im Ordner entfernen (`DESIGN.md`, `tokens.css`,
 *    `preview.html`, `link.json`), dann den Ordner, wenn er leer ist. Eine
 *    verknüpfte `DESIGN.md` an ihrem Ort bleibt (D13): Gelöscht wird nur der
 *    Verweis, und einem Verweis im Ordner folgt das Löschen nie;
 * 3. die Datei des Designsystems unter `prototypes/` entfernen.
 * Die Session bleibt unberührt; nur ihre Zuordnung vergisst der Aufrufer (D34).
 * Vor dem ersten Schreiben prüft es alle Stände; lehnt danach ein Schritt ab,
 * hält es an und meldet den Grund. Schon umgehängte Prototypen bleiben
 * umgehängt, das ist ein gültiger Stand. Den Standard löscht es nie.
 */
import { childEntry, type AbsolutePath, type EntryPath } from '../../shared/brands'
import type { DeleteDesignSystemResult } from '../../shared/contract/studio-design-systems'
import { DESIGN_FILE, LINK_FILE, PREVIEW_FILE, TOKENS_FILE } from '../../shared/studio/design-system'
import { designSystemRecordOf, isDesignSystemRecord } from '../../shared/studio/design-system-link'
import type { EnvironmentFiles } from '../ports/environment-files'
import { chooseDesignSystem } from './design-system-prototype'
import { readDesignSettings } from './design-systems-default'
import { DESIGN_SYSTEMS_FOLDER } from './design-systems-read'
import { prototypeEntry, readPrototypes } from './read'
import { removePrototype } from './write'

/** Die Dateien, die Minimap im Ordner eines Designsystems kennt; alles andere bleibt. */
const KNOWN_FILES = [DESIGN_FILE, TOKENS_FILE, PREVIEW_FILE, LINK_FILE] as const

const isKnown = (name: string): boolean => (KNOWN_FILES as readonly string[]).includes(name)

/** So oft räumt das Löschen bekannte Dateien ab, die ein gleichzeitiger Leser wieder anlegte. */
const MAX_PASSES = 3

/** So groß darf eine bekannte Datei werden, damit ihr Stand sich lesen lässt (wie beim Duplizieren). */
const MAX_FILE_BYTES = 4_000_000

/** Eine Datei unter `prototypes/` und der gelesene Stand, gegen den geschrieben wird. */
interface PrototypeAt {
  prototype: string
  version: string
}

interface DeleteDesignSystemRequest {
  id: string
  /** Die Datei des Designsystems; `null`, wenn es keine hat. */
  record: PrototypeAt | null
  /** Worauf die Prototypen umgehängt werden; `null`: „Keins“. */
  target: string | null
  /** Genau die verknüpften Prototypen. */
  prototypes: readonly PrototypeAt[]
}

interface DeleteSteps {
  /** Nach dem Umhängen eines Prototyps: sein Token-Block folgt gleich (D23, D28). */
  relinked(prototype: string): Promise<void>
  /** Nach dem Entfernen der Datei des Designsystems: nur die lokale Zuordnung fällt weg (D34). */
  forget(record: string): void
}

type Refusal = Exclude<DeleteDesignSystemResult, { ok: true }>

async function versionOf(files: EnvironmentFiles, environment: AbsolutePath, id: string): Promise<string | undefined> {
  const entry = prototypeEntry(id)
  const read = entry ? await files.readText(environment, entry) : undefined
  return read && !('reason' in read) ? read.version : undefined
}

/** Stimmen die genannten Prototypen und die Datei des Designsystems mit dem, was jetzt da ist? */
async function check(
  files: EnvironmentFiles,
  environment: AbsolutePath,
  request: DeleteDesignSystemRequest
): Promise<Refusal | undefined> {
  const prototypes = await readPrototypes(files, environment)
  const linked = prototypes.filter((p) => !isDesignSystemRecord(p) && p.designSystem?.id === request.id)
  const named = new Set(request.prototypes.map(({ prototype }) => prototype))
  if (named.size !== request.prototypes.length || linked.length !== named.size) return { reason: 'changed' }
  if (linked.some(({ id }) => !named.has(id))) return { reason: 'changed' }
  if ((designSystemRecordOf(prototypes, request.id)?.id ?? null) !== (request.record?.prototype ?? null))
    return { reason: 'changed' }
  for (const { prototype, version } of [...request.prototypes, ...(request.record ? [request.record] : [])]) {
    if ((await versionOf(files, environment, prototype)) !== version) return { reason: 'changed' }
  }
  return undefined
}

/** Entfernt eine bekannte Datei: einen Verweis als Verweis, eine Datei nur mit ihrem gelesenen Stand. */
async function removeKnown(
  files: EnvironmentFiles,
  environment: AbsolutePath,
  entry: EntryPath
): Promise<Refusal | undefined> {
  const kind = await files.kind(environment, entry, { follow: false })
  if (typeof kind === 'object') return kind.reason === 'missing' ? undefined : kind
  if (kind === 'link') {
    const removed = await files.remove(environment, entry)
    return removed === 'removed' ? undefined : removed
  }
  if (kind !== 'file') return { reason: 'not-a-file' }
  const read = await files.readText(environment, entry, { maxBytes: MAX_FILE_BYTES })
  if ('reason' in read) return read.reason === 'missing' ? undefined : read
  const removed = await files.remove(environment, entry, { expect: { version: read.version } })
  return removed === 'removed' ? undefined : removed
}

/**
 * Die bekannten Dateien, dann der Ordner, wenn nichts anderes darin liegt.
 * Legt ein Leser, der vor dem Entfernen der `DESIGN.md` las, gerade noch eine
 * bekannte Datei an (die `tokens.css`), räumt ein weiterer Durchgang sie ab;
 * neue Leser schreiben ohne Quelle keine mehr (`writeTokens`).
 */
async function removeFolder(
  files: EnvironmentFiles,
  environment: AbsolutePath,
  folder: EntryPath
): Promise<Refusal | undefined> {
  for (let pass = 0; pass < MAX_PASSES; pass++) {
    for (const name of KNOWN_FILES) {
      const refused = await removeKnown(files, environment, childEntry(folder, name)!)
      if (refused) return refused
    }
    const left = await files.list(environment, folder)
    if ('reason' in left) return left
    if (left.some(({ name }) => !isKnown(name))) return undefined
    if (left.length > 0) continue
    // Der Port löscht einen Ordner nur mit `recursive`, einen leeren nicht anders; er war eben leer.
    const removed = await files.remove(environment, folder, { recursive: true })
    return removed === 'removed' ? undefined : removed
  }
  return { reason: 'changed' }
}

/** Hängt jeden Prototyp um; hält beim ersten abgelehnten an und gibt dessen Grund. */
async function relinkAll(
  files: EnvironmentFiles,
  environment: AbsolutePath,
  { prototypes, target }: DeleteDesignSystemRequest,
  steps: DeleteSteps
): Promise<Refusal | undefined> {
  for (const { prototype, version } of prototypes) {
    const written = await chooseDesignSystem(files, environment, prototype, version, target)
    if ('reason' in written) return written
    await steps.relinked(prototype)
  }
  return undefined
}

/** Der Ordner des Designsystems, oder warum es sich nicht löschen lässt: es selbst als Ziel, der Standard, schon weg. */
async function folderToDelete(
  files: EnvironmentFiles,
  environment: AbsolutePath,
  { id, target }: DeleteDesignSystemRequest
): Promise<{ entry: EntryPath } | Refusal> {
  if (target === id) return { reason: 'invalid-fields' }
  if ((await readDesignSettings(files, environment)).default === id) return { reason: 'is-default' }
  const entry = childEntry(DESIGN_SYSTEMS_FOLDER, id)
  if (!entry || (await files.kind(environment, entry, { follow: false })) !== 'folder') return { reason: 'gone' }
  return { entry }
}

export async function deleteDesignSystem(
  files: EnvironmentFiles,
  environment: AbsolutePath,
  request: DeleteDesignSystemRequest,
  steps: DeleteSteps
): Promise<DeleteDesignSystemResult> {
  const { record } = request
  const folder = await folderToDelete(files, environment, request)
  if ('reason' in folder) return folder
  const refused = await check(files, environment, request)
  if (refused) return refused
  const relinked = await relinkAll(files, environment, request, steps)
  if (relinked) return relinked
  const kept = await removeFolder(files, environment, folder.entry)
  if (kept) return kept
  if (!record) return { ok: true }
  const removed = await removePrototype(files, environment, record.prototype, record.version)
  if ('reason' in removed) return removed
  steps.forget(record.prototype)
  return { ok: true }
}
