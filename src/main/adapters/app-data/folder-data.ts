/** Port `FolderData` über die Dateien im Nutzerdatenordner (ADR 0048). */
import { existsSync } from 'node:fs'
import { readdir, readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import type { AbsolutePath } from '../../../shared/brands'
import { movedPath, type FolderMove } from '../../../shared/moved-path'
import { folderKey, type PathPlatform } from '../../../shared/path-containment'
import { asObject, isRecord } from '../../../shared/util/as-object'
import { APP_FILES, type AppData, type AppFile } from '../../ports/app-data'
import type { FolderData } from '../../ports/folder-data'
import type { Logger } from '../../ports/logger'
import { sha256OfText } from '../node-hash'
import { costBookFile } from './cost-book-file'
import { carried, type Carrier } from './folder-carry'
import { isOwned, keyMatcher, ownKeyPath, pathMatcher, tupleOf, type Matcher } from './folder-match'
import { EXTENSION_RULE, FOLDER_RULES, type Place, type Rule } from './folder-rules'
import { FOLDER_TEXTS, STAYS_BEHIND, textsIn, type Count } from './folder-texts'
import { inboxProfileFiles } from './inbox-profile'

type AppKey = keyof typeof APP_FILES

type FileFor = (...parts: string[]) => AbsolutePath

/** Eine Datei mit ihren Behältern; `count`, wenn sie Texte des Nutzers hält. */
interface Ruled {
  /** Fehlt bei Dateien von Erweiterungen. */
  key?: AppKey
  name: AppFile
  places: readonly Place[]
  count?: Count | undefined
}

const countOf = (key: AppKey): Count | undefined => {
  const count = FOLDER_TEXTS[key]
  return typeof count === 'function' ? count : undefined
}

/** Der Behälter ohne die Einträge der Ordner; derselbe, wenn keiner dabei war. */
function without(container: unknown, place: Place, matcher: Matcher): unknown {
  const { empties } = place
  const owned = (entry: unknown): boolean => isOwned(entry, place, matcher)
  if (Array.isArray(container)) return container.some(owned) ? container.filter((entry) => !owned(entry)) : container
  if (!isRecord(container)) return container
  const gone = new Set(Object.keys(container).filter((key) => matcher.isKey(key) || owned(container[key])))
  if (gone.size === 0) return container
  const entries = Object.entries(container)
  return Object.fromEntries(
    empties
      ? entries.map(([key, entry]) => [key, gone.has(key) ? null : entry])
      : entries.filter(([key]) => !gone.has(key))
  )
}

/** Ändert den Behälter unter diesem Weg, ohne etwas anderes in der Datei zu ändern. */
function changedAt(
  value: unknown,
  [step, ...rest]: readonly string[],
  change: (container: unknown) => unknown
): unknown {
  if (step === undefined) return change(value)
  if (!isRecord(value) || !Object.hasOwn(value, step)) return value
  const inner = changedAt(value[step], rest, change)
  return inner === value[step] ? value : { ...value, [step]: inner }
}

/** Jeder Pfad in der Datei, der zu den Ordnern gehört: Auch zu ihm kann es Dateien geben, die nur sein Hash nennt. */
function pathsIn(value: unknown, isPath: Matcher['isPath'], found: Set<string>): void {
  if (typeof value === 'string') {
    if (isPath(value)) found.add(value)
  } else if (Array.isArray(value)) for (const entry of value) pathsIn(entry, isPath, found)
  else if (isRecord(value))
    for (const [key, entry] of Object.entries(value)) {
      const text = ownKeyPath(key).path
      if (isPath(text)) found.add(text)
      for (const part of tupleOf(key)) pathsIn(part, isPath, found)
      pathsIn(entry, isPath, found)
    }
}

/** Die Schreibweisen, unter denen ein Speicher den Ordner gehasht haben kann. */
const spellings = (path: string, platform: PathPlatform): string[] =>
  platform === 'win32'
    ? [path, path.replaceAll('/', '\\'), path.replaceAll('\\', '/'), folderKey(path, platform)]
    : [path, folderKey(path, platform)]

/** Die Dateien und Ordner, deren Name der Hash der Umgebung ist. */
function filesOf(hash: string): string[][] {
  return [
    ['markdown-history', hash],
    ['studio-captures', hash],
    ['agent-inbox', `${hash}.jsonl`],
    // Journal und Kennzeichen gehen zusammen: Eines ohne das andere gilt als beschädigt.
    ...['claims', 'publication', 'checkpoint'].flatMap((kind) => [
      [`inbox-${kind}`, 'agent-inbox', `${hash}.jsonl`],
      ['inbox-identities', `${kind}-${hash}`]
    ]),
    ['autopilot-locks', `${hash}.lock`]
  ]
}

/** Was nur die Kennung der Inbox nennt. */
const inboxFiles = (id: string): string[][] => [...inboxProfileFiles(id).map((name) => [name]), ['inbox-owners', id]]

export function jsonFolderData(
  data: Pick<AppData, 'readChecked' | 'update'>,
  file: FileFor,
  log: Pick<Logger, 'error'>,
  platform: PathPlatform
): FolderData {
  const names = (folder: AbsolutePath): Promise<string[]> => readdir(folder).catch(() => [])

  /** Ändert die Datei nur, wenn sich etwas ergibt. Eine unlesbare bleibt, wie sie ist, und gilt als gescheitert. */
  function change(name: AppFile, next: (current: unknown) => unknown): void {
    let read = false
    data.update(
      name,
      (current) => {
        read = true
        const changed = next(current)
        if (changed === current || current === undefined) return undefined
        return JSON.stringify(changed) === JSON.stringify(current) ? undefined : changed
      },
      { onCorrupt: 'preserve' }
    )
    if (!read) throw new Error(`${name}: nicht lesbar`)
  }

  async function ruled(): Promise<Ruled[]> {
    const all: [AppKey | undefined, AppFile, Rule][] = (Object.keys(FOLDER_RULES) as AppKey[]).map((key) => [
      key,
      APP_FILES[key],
      FOLDER_RULES[key]
    ])
    for (const id of await names(file('extension-data')))
      all.push(
        [undefined, `extension-data/${id}/data.json`, EXTENSION_RULE],
        [undefined, `extension-data/${id}/settings.json`, EXTENSION_RULE]
      )
    return all.flatMap(([key, name, rule]) =>
      'kept' in rule ? [] : [{ ...(key && { key, count: countOf(key) }), name, places: rule }]
    )
  }

  /** Die Bindungen der Inbox an diese Ordner und die Kennungen der Inboxen, die es nur für sie gibt. */
  async function inboxes(isPath: Matcher['isPath']) {
    const bindings: string[] = []
    const ids = new Set<string>()
    for (const name of await names(file('inbox-roots'))) {
      const stored = await readFile(file('inbox-roots', name), 'utf8')
        .then((text): unknown => JSON.parse(text))
        .catch(() => undefined)
      const { id, root, context } = asObject(stored)
      const own = typeof root === 'string' && isPath(root)
      if (own || (typeof context === 'string' && isPath(context))) bindings.push(name)
      // Die Kennung wird Teil eines Dateinamens: nur eine, die Minimap selbst vergeben haben kann.
      if (own && typeof id === 'string' && /^[\w-]{1,128}$/.test(id)) ids.add(id)
    }
    return { bindings, ids }
  }

  function forgetImports(isPath: Matcher['isPath']): void {
    const path = file('outside-file-sync', 'imports.sqlite')
    if (!existsSync(path)) return
    const db = new DatabaseSync(path)
    try {
      db.exec('PRAGMA busy_timeout=2500')
      for (const table of ['runs', 'items', 'profiles'])
        for (const { env } of db.prepare(`SELECT DISTINCT env FROM ${table}`).all())
          if (typeof env === 'string' && env !== '' && isPath(env))
            db.prepare(`DELETE FROM ${table} WHERE env=?`).run(env)
    } finally {
      db.close()
    }
  }

  return {
    async unsaved(folders) {
      const matcher = keyMatcher(pathMatcher(folders, platform), new Set())
      try {
        return textsIn((name) => data.readChecked(name), matcher)
      } catch (error) {
        log.error('folder-data.unsaved', error)
        return { reason: 'unreadable' }
      }
    },
    async plan(folders) {
      const isPath = pathMatcher(folders, platform)
      const rules = await ruled()
      const paths = new Set<string>(folders)
      for (const folder of folders) for (const name of await names(folder)) paths.add(join(folder, name))
      for (const { name } of rules) {
        const read = data.readChecked(name)
        if (read.ok) pathsIn(read.value, isPath, paths)
      }
      const hashes = new Set([...paths].flatMap((path) => spellings(path, platform)).map(sha256OfText))
      const { bindings, ids } = await inboxes(isPath)
      const matcher = keyMatcher(isPath, hashes)

      function carrierTo(to: readonly AbsolutePath[]): Carrier {
        const move: FolderMove = { from: folders, to }
        const moved = new Map<string, string>()
        for (const path of paths) {
          const target = movedPath(path, move, platform)
          if (target === undefined) continue
          const after = spellings(target, platform)
          for (const [index, spelled] of spellings(path, platform).entries())
            moved.set(sha256OfText(spelled), sha256OfText(after[index] ?? target))
        }
        return { path: (text) => movedPath(text, move, platform), hash: (key) => moved.get(key) }
      }

      return async (to) => {
        const carrier = to && carrierTo(to)
        const failed: string[] = []
        const step = async (name: string, run: () => unknown): Promise<void> => {
          try {
            await run()
          } catch (error) {
            failed.push(name)
            log.error('folder-data.forget', error)
          }
        }
        /** Alt und neu wechseln in einem Schreiben: Scheitert es, steht der alte Eintrag noch da. */
        const clear = ({ key, name, places, count }: Ruled): void => {
          let left = 0
          const blocked = () => void left++
          const next = (container: unknown, place: Place): unknown =>
            carrier && count
              ? carried(container, place, { matcher, carrier, count, blocked })
              : without(container, place, matcher)
          change(name, (current) =>
            carrier && key && STAYS_BEHIND.has(key)
              ? current
              : places.reduce((value, place) => changedAt(value, place.at, (inner) => next(inner, place)), current)
          )
          if (left > 0) throw new Error(`${name}: occupied (${left})`)
        }
        for (const rule of rules) await step(rule.name, () => clear(rule))
        await step(APP_FILES.inboxBackground, () => {
          change(APP_FILES.inboxBackground, (current) =>
            Object.fromEntries(Object.entries(asObject(current)).filter(([id]) => !ids.has(id)))
          )
        })
        const costBooks = new Set([...paths].map((path) => costBookFile(path, platform)))
        const own = [
          ...[...hashes].flatMap(filesOf),
          ...[...costBooks].map((name) => [name]),
          ...[...ids].flatMap(inboxFiles)
        ]
        for (const parts of [...own, ...bindings.map((name) => ['inbox-roots', name])])
          await step(parts.join('/'), () => rm(file(...parts), { recursive: true, force: true }))
        await step('outside-file-sync/imports.sqlite', () => forgetImports(isPath))
        return { failed }
      }
    }
  }
}
