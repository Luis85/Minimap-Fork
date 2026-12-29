/**
 * Die Werte der Einstellungsschicht in Dateien (app-rahmen/118):
 *
 * - `app`: `setting-values.json` im Profil, je voller Schlüssel ein Wert.
 * - `local`: `folder-settings.json` im Profil, je Ordner (`folderKey`) dasselbe.
 * - Projekt: `.minimap/extension-settings/<besitzer>.json`, der Name ohne Besitzer. Es ist die Form, in der Erweiterungen
 *   ihre Werte je Ordner schon speichern (`src/main/settings/extensions.ts`); in den Ordner schreibt nur der Kern
 *   (`shared/extension-api/guards.ts`).
 *
 * Erweiterungen (erweiterungen/52, `extensionSettingValues`) haben für alle Ordner eine eigene Datei,
 * `extension-data/<id>/settings.json` unter `settings`, der Name ohne Besitzer; was nur der Besitzer setzt (Rechte und
 * Verweise auf Geheimnisse), steht darin getrennt unter `$owned`. In `folder-settings.json` steht vor einem solchen
 * Schlüssel `owned/`, und `project/` vor dem Namensraum, wenn die Erweiterung aus einem Projektordner kommt: Sie kann
 * heißen wie eine installierte, und keine der beiden soll die Werte der anderen lesen.
 *
 * Bekommt eine Einstellung erst in einer neuen Fassung Rechte, steht ihr alter Wert am Ort ohne Rechte. Ihn setzte
 * vielleicht der Haupt-Teil, also gilt er nicht; vielleicht schaltete aber der Nutzer damit etwas ab, also zählt er auch
 * nicht als nie gewählt. Er ist unlesbar (`unreadable`), und es gilt der strengste, bis der Besitzer neu wählt.
 *
 * Eigene Angaben neben den Werten beginnen mit `$` und sind darum nie ein Schlüssel.
 */
import { childEntry, ROOT_ENTRY, type AbsolutePath } from '../../../shared/brands'
import type { CredentialFiles } from '../../../shared/credential-files'
import { folderKey, type PathPlatform } from '../../../shared/path-containment'
import { CREDENTIAL_FILES_KEY, credentialFilesIn } from '../../../shared/setting-definitions/credential-files'
import { settingKeyParts } from '../../../shared/setting-definitions/key'
import { asObject, isRecord } from '../../../shared/util/as-object'
import { APP_FILES, type AppData, type AppFile } from '../../ports/app-data'
import { agentView } from '../../ports/data-folder'
import type { EnvironmentFiles, FileReason } from '../../ports/environment-files'
import type {
  MovedFolders,
  MovedValues,
  ProfilePlace,
  ProjectPlace,
  ProjectRefusal,
  SettingValues,
  StoredFolders,
  StoredSettings
} from '../../ports/setting-values'
import { writeFailure, type StoredFailure } from '../../ports/stored-content'
import { ownPart } from './extension-profile'
import { createAppData } from './index'

/** Diese Datei trat an die Stelle einer kaputten. */
const REPLACED = '$replaced'

/** Die Fassungen der Schritte des Umzugs, die schon liefen. */
const MOVED = '$moved'

/** Der Ordner, wie er geschrieben wurde; steht nur da, wo der Schlüssel (`folderKey`, unter Windows klein) anders ist. */
const SPELLING = '$folder'

/** Die Fassung einer Datei im Projekt; ohne Angabe 1. Im Profil führt sie `AppData`. */
const VERSION = '$version'
const PROJECT_VERSION = 1

const FOLDER = childEntry(ROOT_ENTRY, '.minimap', 'extension-settings')

const withoutMarks = (stored: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(stored).filter(([name]) => !name.startsWith('$')))

const isReplaced = (stored: Record<string, unknown>): boolean => stored[REPLACED] === true

function movedIn(stored: Record<string, unknown>): number[] {
  const steps = stored[MOVED]
  return Array.isArray(steps) ? steps.filter((step) => typeof step === 'number') : []
}

/** `file`: die ganze Datei, wenn `content` nur der Eintrag eines Ordners ist; ihre Angaben gelten auch für ihn. */
function storedSettings(content: Record<string, unknown>, file = content): StoredSettings {
  const moved = movedIn(file)
  const isMarked = isReplaced(file) || isReplaced(content)
  return {
    values: withoutMarks(content),
    ...(isMarked && { replaced: true as const }),
    ...(moved.length > 0 && { moved })
  }
}

const mark = (isMarked: boolean) => (isMarked ? { [REPLACED]: true } : {})

const isCorruptAt = (data: Pick<AppData, 'read'>, file: AppFile): boolean => {
  const before = data.read(file)
  return !before.ok && before.reason === 'corrupt'
}

/**
 * Was `shape` aus der Datei macht, dasselbe Objekt, solange sie sich nicht geändert hat: Rechte und die Liste der
 * Zugangsdaten fragt der Kern je Datei, die ein Agent oder das Handy liest (remote-control/373).
 */
function whileUnchanged<T>(
  data: Pick<AppData, 'read' | 'stampOf'>,
  file: AppFile,
  shape: (stored: ReturnType<AppData['read']>) => T
): () => T {
  let last: { stamp: string; value: T } | undefined
  return () => {
    // Vor dem Lesen: Ändert jemand sie währenddessen, passt der Stempel beim nächsten Mal nicht mehr.
    const stamp = data.stampOf?.(file)
    if (stamp !== undefined && last?.stamp === stamp) return last.value
    const stored = data.read(file)
    const value = shape(stored)
    last = stamp !== undefined && stored.ok ? { stamp, value } : undefined
    return value
  }
}

function profileValues(data: Pick<AppData, 'read' | 'update' | 'stampOf'>, paths: PathPlatform) {
  const spelled = (folder: AbsolutePath) => (folderKey(folder, paths) === folder ? {} : { [SPELLING]: folder })
  const file = ({ storage }: ProfilePlace) => (storage === 'app' ? APP_FILES.settingValues : APP_FILES.folderSettings)

  const forAll = whileUnchanged(data, APP_FILES.settingValues, (stored): StoredSettings =>
    stored.ok ? storedSettings(stored.value ?? {}) : { reason: stored.reason }
  )

  function read(place: ProfilePlace): StoredSettings {
    if (place.storage === 'app') return forAll()
    const stored = data.read(file(place))
    if (!stored.ok) return { reason: stored.reason }
    const all = stored.value ?? {}
    const own = all[folderKey(place.folder, paths)]
    if (own !== undefined && !isRecord(own)) return { reason: 'corrupt' }
    return storedSettings(own ?? {}, all)
  }

  function write(place: ProfilePlace, key: string, value: unknown) {
    const reason = writeFailure(
      data.update(
        file(place),
        (current) => {
          // Erst hier, unter der Sperre: Vorher könnte ein zweiter Prozess die Datei noch ersetzen.
          const all: Record<string, unknown> = { ...asObject(current), ...mark(isCorruptAt(data, file(place))) }
          if (place.storage === 'app') return { ...all, [key]: value }
          const folder = folderKey(place.folder, paths)
          const own = all[folder]
          const wasBroken = own !== undefined && !isRecord(own)
          return { ...all, [folder]: { ...asObject(own), ...mark(wasBroken), ...spelled(place.folder), [key]: value } }
        },
        { onCorrupt: 'copy' }
      )
    )
    return reason && { reason }
  }

  function readFolders(): StoredFolders {
    const stored = data.read(APP_FILES.folderSettings)
    if (!stored.ok) return { reason: stored.reason }
    const all = stored.value ?? {}
    const replaced = isReplaced(all)
    const folders = Object.entries(withoutMarks(all)).map(([key, own]): [AbsolutePath, StoredSettings] => {
      if (!isRecord(own)) return [key as AbsolutePath, { reason: 'corrupt' }]
      const spelling = own[SPELLING]
      return [(typeof spelling === 'string' ? spelling : key) as AbsolutePath, storedSettings(own, all)] // prettier-ignore
    })
    const moved = movedIn(all)
    return { folders: new Map(folders), ...(replaced && { replaced }), ...(moved.length > 0 && { moved }) }
  }

  /** `all` mit dem, was je Ordner noch fehlt. Ein kaputter oder ersetzter Eintrag bleibt, wie er ist. */
  function withFolders(all: Record<string, unknown>, { folders }: MovedFolders): Record<string, unknown> {
    const added = [...folders].flatMap(([folder, values]) => {
      const own = all[folderKey(folder, paths)]
      if (own !== undefined && (!isRecord(own) || isReplaced(own))) return []
      return [[folderKey(folder, paths), { ...values, ...spelled(folder), ...own }] as const]
    })
    return { ...all, ...Object.fromEntries(added) }
  }

  function move(step: MovedValues | MovedFolders): ReturnType<SettingValues['move']> {
    let refused: 'moved' | 'replaced' | undefined
    const change = (current: unknown) => {
      const all = asObject(current)
      const steps = movedIn(all)
      refused = isReplaced(all) ? 'replaced' : steps.includes(step.version) ? 'moved' : undefined
      if (refused) return undefined
      const next = 'folders' in step ? withFolders(all, step) : { ...step.values, ...all }
      return { ...next, [MOVED]: [...steps, step.version] }
    }
    const target = 'folders' in step ? APP_FILES.folderSettings : APP_FILES.settingValues
    const reason = writeFailure(data.update(target, change, { onCorrupt: 'preserve' })) ?? refused
    return reason && { reason }
  }

  return { read, readFolders, write, move }
}

/** Der Inhalt einer Datei im Projekt, oder warum sie nicht gilt. */
function parsed(text: string): { content: Record<string, unknown> } | { reason: 'corrupt' | 'unsupported-version' } {
  let content: unknown
  try {
    content = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch {
    return { reason: 'corrupt' }
  }
  if (!isRecord(content)) return { reason: 'corrupt' }
  const version = content[VERSION] ?? PROJECT_VERSION
  if (typeof version !== 'number') return { reason: 'corrupt' }
  return version > PROJECT_VERSION ? { reason: 'unsupported-version' } : { content }
}

const CORRUPT: ReadonlySet<FileReason> = new Set(['not-text', 'too-large'])
const storedReason = (reason: FileReason): StoredFailure => (CORRUPT.has(reason) ? 'corrupt' : 'io')

type ProjectFiles = Pick<EnvironmentFiles, 'readText' | 'update' | 'makeFolder' | 'dataFolder' | 'guarded'>

/** Der Besitzer erfährt `io`, jeder andere, dass der Ort für ihn nicht offen steht. */
const projectReason = ({ viewer }: ProjectPlace, reason: FileReason): StoredFailure | ProjectRefusal =>
  viewer && reason === 'outside' ? reason : storedReason(reason)

function projectValues(given: ProjectFiles) {
  /** Lösen, Fragen und Handeln in einem: Zwischen einer Frage davor und dem Zugriff ließe sich ein Verweis tauschen (M2-68). */
  const filesFor = ({ viewer }: ProjectPlace) => (viewer ? agentView(given, viewer) : given)
  const entryOf = ({ owner }: ProjectPlace) => childEntry(FOLDER, `${owner}.json`)

  async function readProject(place: ProjectPlace): ReturnType<SettingValues['readProject']> {
    const entry = entryOf(place)
    if (!entry) return { reason: 'io' }
    const read = await filesFor(place).readText(place.folder, entry)
    if ('reason' in read)
      return read.reason === 'missing' ? { values: {} } : { reason: projectReason(place, read.reason) }
    const file = parsed(read.text)
    if ('reason' in file) return file
    const named = Object.entries(withoutMarks(file.content)).map(([name, value]) => [`${place.owner}.${name}`, value])
    return { values: Object.fromEntries(named) as Record<string, unknown> }
  }

  async function writeProject(place: ProjectPlace, key: string, value: unknown) {
    const entry = entryOf(place)
    const name = settingKeyParts(key)?.name
    if (!entry || name === undefined) return { reason: 'io' } as const
    const files = filesFor(place)
    let refused: StoredFailure | undefined
    const change = (text: string | undefined): string | undefined => {
      const file = text === undefined ? { content: {} } : parsed(text)
      refused = 'reason' in file ? file.reason : undefined
      return 'reason' in file ? undefined : `${JSON.stringify({ ...file.content, [name]: value }, null, 2)}\n`
    }
    const write = () => files.update(place.folder, entry, change, { create: true })
    let written = await write()
    if ('reason' in written && written.reason === 'missing') {
      await files.makeFolder(place.folder, FOLDER, { parents: true })
      written = await write()
    }
    const reason = refused ?? ('reason' in written ? projectReason(place, written.reason) : undefined)
    return reason && { reason }
  }

  return { readProject, writeProject }
}

export function jsonSettingValues(
  data: Pick<AppData, 'read' | 'update' | 'stampOf'>,
  files: ProjectFiles,
  paths: PathPlatform
): SettingValues {
  return { ...profileValues(data, paths), ...projectValues(files) }
}

/** Der Teil der Datei für alle Ordner, den nur der Besitzer setzt. */
const OWNED = '$owned'

/** Vor den Schlüsseln je Ordner, die nur der Besitzer setzt; kein Schlüssel beginnt so. */
const OWNED_KEY = 'owned/'

/** Vor den Schlüsseln je Ordner einer Erweiterung aus einem Projektordner; kein Schlüssel beginnt so. */
const FROM_PROJECT = 'project/'

type Values = Readonly<Record<string, unknown>>

/** Wessen Werte: `isOwned` nennt die Schlüssel, die nur der Besitzer setzt, `fromProject` eine Erweiterung aus einem Projektordner. */
interface ExtensionValueOwner {
  readonly id: string
  readonly isOwned: (key: string) => boolean
  readonly fromProject: boolean
}

/** Beide Orte einer Ablage als eine; `plain` hält, was auch die Erweiterung selbst setzen durfte. */
function joined(plain: Values, owned: Values, isOwned: ExtensionValueOwner['isOwned']) {
  const values = Object.fromEntries([
    ...Object.entries(plain).filter(([key]) => !isOwned(key)),
    ...Object.entries(owned).filter(([key]) => isOwned(key))
  ])
  return withUnreadable({ values }, Object.keys(plain).filter(isOwned))
}

/** `stored`, in dem `keys` als unlesbar gelten, wo es selbst keinen Wert hat. */
function withUnreadable<S extends Exclude<StoredSettings, { reason: unknown }>>(stored: S, keys: readonly string[]): S {
  const missing = keys.filter((key) => !Object.hasOwn(stored.values, key))
  return missing.length === 0 ? stored : { ...stored, unreadable: [...(stored.unreadable ?? []), ...missing] }
}

/** Die Datei einer Erweiterung für alle Ordner. Ihre Werte tragen darin nur den Namen aus dem Manifest. */
function appValues(data: Pick<AppData, 'read' | 'update'>, { id, isOwned }: ExtensionValueOwner) {
  const file: AppFile = `extension-data/${id}/settings.json`
  const full = (part: Values): Values =>
    Object.fromEntries(Object.entries(part).map(([name, value]) => [`${id}.${name}`, value]))

  function read(): StoredSettings {
    const stored = data.read(file)
    if (!stored.ok) return { reason: stored.reason }
    const part = ownPart(stored.value, 'settings')
    const owned = part[OWNED]
    // Ein kaputter Teil gilt wie eine ersetzte Datei: Was dort fehlt, ist unlesbar, nicht nie gewählt.
    const isReplacedPart = isReplaced(part) || (owned !== undefined && !isRecord(owned))
    return {
      ...joined(full(withoutMarks(part)), full(asObject(owned)), isOwned),
      ...(isReplacedPart && { replaced: true as const })
    }
  }

  /** Die Schlüssel mit Rechten, zu denen hier ein Wert ohne Rechte steht; `unknown`, wenn die Datei es nicht sagt. */
  function leftBehind(): readonly string[] | 'unknown' {
    const stored = data.read(file)
    if (!stored.ok) return 'unknown'
    const part = ownPart(stored.value, 'settings')
    return isReplaced(part) ? 'unknown' : Object.keys(full(withoutMarks(part))).filter(isOwned)
  }

  function write(key: string, value: unknown) {
    const name = key.slice(id.length + 1)
    const change = (current: unknown) => {
      const part = ownPart(current, 'settings')
      const owned = part[OWNED]
      const wasBroken = isCorruptAt(data, file) || (owned !== undefined && !isRecord(owned))
      const next = isOwned(key) ? { [OWNED]: { ...asObject(owned), [name]: value } } : { [name]: value }
      return { settings: { ...part, ...mark(wasBroken), ...next } }
    }
    const reason = writeFailure(data.update(file, change, { onCorrupt: 'copy' }))
    return reason && { reason }
  }

  return { read, leftBehind, write }
}

/** Die Werte je Ordner im Profil, jeder unter dem Schlüssel, der sagt, wer ihn setzt und woher die Erweiterung kommt. */
function folderValues(
  base: SettingValues,
  { id, isOwned, fromProject }: ExtensionValueOwner
): Pick<SettingValues, 'read' | 'readFolders' | 'write'> {
  const origin = fromProject ? FROM_PROJECT : ''
  const under = (values: Values, prefix: string): Values =>
    Object.fromEntries(
      Object.entries(values).flatMap(([key, value]) =>
        key.startsWith(`${prefix}${id}.`) ? [[key.slice(prefix.length), value] as const] : []
      )
    )
  const own = (stored: StoredSettings): StoredSettings =>
    'reason' in stored
      ? stored
      : { ...stored, ...joined(under(stored.values, origin), under(stored.values, `${OWNED_KEY}${origin}`), isOwned) }

  return {
    read: (place) => own(base.read(place)),
    readFolders() {
      const all = base.readFolders()
      if ('reason' in all) return all
      return { ...all, folders: new Map([...all.folders].map(([folder, stored]) => [folder, own(stored)])) }
    },
    write: (place, key, value) => base.write(place, `${isOwned(key) ? OWNED_KEY : ''}${origin}${key}`, value)
  }
}

/** Die Ablagen je Erweiterung; `base` sind die der Schicht. */
export function extensionSettingValues(data: Pick<AppData, 'read' | 'update'>, base: SettingValues) {
  return (owner: ExtensionValueOwner): SettingValues => {
    const app = appValues(data, owner)
    const local = folderValues(base, owner)

    /** Mit Rechten gilt für eine Erweiterung aus einem Projekt auch `scope: 'app'` je Ordner; ihr alter Wert blieb in `app`. */
    function withLeftBehind(stored: StoredSettings): StoredSettings {
      if (!owner.fromProject || 'reason' in stored) return stored
      const left = app.leftBehind()
      return left === 'unknown' ? { ...stored, replaced: true } : withUnreadable(stored, left)
    }
    return {
      read: (place) => (place.storage === 'app' ? app.read() : withLeftBehind(local.read(place))),
      write: (place, key, value) => (place.storage === 'app' ? app.write(key, value) : local.write(place, key, value)),
      readFolders: () => local.readFolders(),
      // Erweiterungen haben keine alten Schlüssel, die umziehen.
      move: () => ({ reason: 'moved' }),
      readProject: (place) => base.readProject(place),
      writeProject: (place, key, value) => base.writeProject(place, key, value)
    }
  }
}

/**
 * Die Liste „Dateien mit Zugangsdaten“ eines Profils (agenten-zugriff/73), bei jeder Frage neu gelesen, wenn sich die Datei geändert hat: So gilt eine
 * Änderung ab der nächsten, auch aus einem zweiten Minimap mit demselben Profil und in den Prozessen ohne
 * Einstellungsschicht (der Server „folder“, das Startprogramm der Inbox). Was sich nicht lesen lässt, ist die Vorgabe.
 * `pathOf`: die Dateien des Profils, wie `createAppData` sie nimmt.
 */
export function credentialFilesAt(pathOf: (file: AppFile) => string): () => CredentialFiles {
  const data = createAppData(pathOf)
  return whileUnchanged(data, APP_FILES.settingValues, (stored) => {
    if (!stored.ok) return credentialFilesIn('unreadable')
    const all = stored.value ?? {}
    if (!Object.hasOwn(all, CREDENTIAL_FILES_KEY)) return credentialFilesIn('missing')
    return credentialFilesIn({ value: all[CREDENTIAL_FILES_KEY] })
  })
}
