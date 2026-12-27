/**
 * Die Werte der Einstellungsschicht in Dateien (app-rahmen/118):
 *
 * - `app`: `setting-values.json` im Profil, je voller Schlüssel ein Wert.
 * - `local`: `folder-settings.json` im Profil, je Ordner (`folderKey`) dasselbe.
 * - Projekt: `.minimap/extension-settings/<besitzer>.json`, der Name ohne Besitzer. Es ist die Form, in der Erweiterungen
 *   ihre Werte je Ordner schon speichern (`ipc/routes/extension-api-store.ts`); in den Ordner schreibt nur der Kern
 *   (`shared/extension-api/guards.ts`).
 *
 * Eigene Angaben neben den Werten beginnen mit `$` und sind darum nie ein Schlüssel.
 */
import { childEntry, ROOT_ENTRY, type AbsolutePath } from '../../../shared/brands'
import { folderKey, type PathPlatform } from '../../../shared/path-containment'
import { settingKeyParts } from '../../../shared/setting-definitions/key'
import { asObject, isRecord } from '../../../shared/util/as-object'
import { APP_FILES, type AppData } from '../../ports/app-data'
import type { EnvironmentFiles, FileReason } from '../../ports/environment-files'
import type {
  MovedFolders,
  MovedValues,
  ProfilePlace,
  ProjectPlace,
  SettingValues,
  StoredFolders,
  StoredSettings
} from '../../ports/setting-values'
import { writeFailure, type StoredFailure } from '../../ports/stored-content'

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

function profileValues(data: Pick<AppData, 'read' | 'update'>, paths: PathPlatform) {
  const spelled = (folder: AbsolutePath) => (folderKey(folder, paths) === folder ? {} : { [SPELLING]: folder })
  const file = ({ storage }: ProfilePlace) => (storage === 'app' ? APP_FILES.settingValues : APP_FILES.folderSettings)

  function read(place: ProfilePlace): StoredSettings {
    const stored = data.read(file(place))
    if (!stored.ok) return { reason: stored.reason }
    const all = stored.value ?? {}
    if (place.storage === 'app') return storedSettings(all)
    const own = all[folderKey(place.folder, paths)]
    if (own !== undefined && !isRecord(own)) return { reason: 'corrupt' }
    return storedSettings(own ?? {}, all)
  }

  function write(place: ProfilePlace, key: string, value: unknown) {
    const isCorrupt = () => {
      const before = data.read(file(place))
      return !before.ok && before.reason === 'corrupt'
    }
    const reason = writeFailure(
      data.update(
        file(place),
        (current) => {
          // Erst hier, unter der Sperre: Vorher könnte ein zweiter Prozess die Datei noch ersetzen.
          const all: Record<string, unknown> = { ...asObject(current), ...mark(isCorrupt()) }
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

function projectValues(files: Pick<EnvironmentFiles, 'readText' | 'update' | 'makeFolder'>) {
  const entryOf = ({ owner }: ProjectPlace) => childEntry(FOLDER, `${owner}.json`)

  async function readProject(place: ProjectPlace): Promise<StoredSettings> {
    const entry = entryOf(place)
    if (!entry) return { reason: 'io' }
    const read = await files.readText(place.folder, entry)
    if ('reason' in read) return read.reason === 'missing' ? { values: {} } : { reason: storedReason(read.reason) }
    const file = parsed(read.text)
    if ('reason' in file) return file
    const named = Object.entries(withoutMarks(file.content)).map(([name, value]) => [`${place.owner}.${name}`, value])
    return { values: Object.fromEntries(named) as Record<string, unknown> }
  }

  async function writeProject(place: ProjectPlace, key: string, value: unknown) {
    const entry = entryOf(place)
    const name = settingKeyParts(key)?.name
    if (!entry || name === undefined) return { reason: 'io' } as const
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
    const reason = refused ?? ('reason' in written ? storedReason(written.reason) : undefined)
    return reason && { reason }
  }

  return { readProject, writeProject }
}

export function jsonSettingValues(
  data: Pick<AppData, 'read' | 'update'>,
  files: Pick<EnvironmentFiles, 'readText' | 'update' | 'makeFolder'>,
  paths: PathPlatform
): SettingValues {
  return { ...profileValues(data, paths), ...projectValues(files) }
}
