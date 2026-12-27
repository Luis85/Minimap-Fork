/**
 * Was in einem Worktree gilt (app-rahmen/133, E324): Ohne eigenen Eintrag für eine Einstellung je Ordner im Profil gilt
 * der des Hauptordners. Ob er dazugehört, sagt Git von beiden Seiten (`WorktreeLinks`); lässt es sich nicht feststellen
 * oder ist der Wert des Hauptordners unlesbar, gilt der strengste. Was der Hauptordner verbietet, lockert ein eigener
 * Eintrag nicht. Rein bis auf den Port.
 */
import { folderKey, type PathPlatform } from '../../shared/path-containment'
import type { SettingDefinition } from '../../shared/setting-definitions/definition'
import { readSetting, type SettingReading, type StoredSetting } from '../../shared/setting-definitions/read'
import { stricterLimits, type RunLimits } from '../../shared/sessions/harness-rules'
import { asObject } from '../../shared/util/as-object'
import type { WorktreeLink, WorktreeLinks } from '../ports/project-places'

type Plain = Exclude<SettingDefinition, { kind: 'secret' }>
type Entries = Readonly<Record<string, unknown>>

/** Gilt ohne Port: Kein Ordner ist ein Worktree, und niemand erbt. */
export const noWorktrees: WorktreeLinks = {
  linkOf: () => ({ kind: 'own' }),
  worktreesOf: () => [],
  realPath: (path) => path
}

/**
 * Das Wort, das in einer Liste mit Namen etwas verbietet, je Einstellung. Andere Werte erteilen nur: Eine Stufe oder ein
 * Server im Hauptordner engt den Worktree nicht ein.
 */
const FORBIDDING: Readonly<Record<string, string>> = {
  'core.markdownImageAccess': 'block',
  'core.agentApiAccess': 'off'
}

/** `own` mit allem, was `main` für `key` verbietet. */
function narrowedBy(key: string, own: unknown, main: unknown): unknown {
  if (key === 'core.harnessFolderLimits') {
    // Beide Werte sind von readSetting geprüft. Ein gesperrter Stand sperrt auch im Worktree.
    return own && main ? stricterLimits(own as RunLimits, main as RunLimits) : null
  }
  const forbidding = FORBIDDING[key]
  if (forbidding === undefined) return own
  const forbidden = Object.entries(asObject(main)).filter(([, value]) => value === forbidding)
  return forbidden.length > 0 ? { ...asObject(own), ...Object.fromEntries(forbidden) } : own
}

/** Der geltende Wert in einem Ordner; `main` liest den Eintrag des Hauptordners zum selben Ordner. */
export function readingInFolder(
  key: string,
  definition: Plain,
  own: StoredSetting,
  link: WorktreeLink,
  main: (counterpart: string) => StoredSetting
): SettingReading {
  const mine = readSetting(definition, own)
  if (link.kind === 'own') return mine
  if (link.kind === 'unknown') return readSetting(definition, 'unreadable')
  const inherited = readSetting(definition, main(link.counterpart))
  if (own === 'missing' || inherited.invalid) return inherited
  return mine.invalid ? mine : { ...mine, value: narrowedBy(key, mine.value, inherited.value) }
}

/**
 * Die Einträge je Ordner, wie sie gelten: dazu jeder Worktree eines Ordners mit Eintrag, der selbst keinen hat, enger, wo
 * der Hauptordner verbietet, und ohne Ordner, deren Zugehörigkeit nicht feststeht. `unreadable`: Ordner, deren Eintrag
 * sich nicht lesen lässt; ihre Worktrees bekommen nichts.
 */
export function withWorktrees<T extends Entries[string]>(
  key: string,
  own: Readonly<Record<string, T>>,
  unreadable: readonly string[],
  links: WorktreeLinks,
  paths: PathPlatform
): Record<string, T> {
  const id = (folder: string) => folderKey(links.realPath(folder), paths)
  const byId = new Map(Object.entries(own).map(([folder, value]) => [id(folder), value]))
  const broken = new Set(unreadable.map(id))

  function applied(folder: string, value: T): [string, T][] {
    const link = links.linkOf(folder)
    if (link.kind === 'own') return [[folder, value]]
    if (link.kind === 'unknown' || broken.has(id(link.counterpart))) return []
    return [[folder, narrowedBy(key, value, byId.get(id(link.counterpart))) as T]]
  }
  const inherited = Object.entries(own).flatMap(([main, value]) =>
    links
      .worktreesOf(main)
      .filter((folder) => !byId.has(id(folder)) && !broken.has(id(folder)))
      .map((folder) => [folder, value] as const)
  )
  return Object.fromEntries([...inherited, ...Object.entries(own).flatMap(([folder, value]) => applied(folder, value))])
}

/**
 * Die Hauptordner der Worktrees in `own`, die weder dort noch in `unreadable` stehen. Zählt ein fehlender Eintrag als
 * unlesbar, sind auch sie es: Vielleicht verboten sie etwas, das der Worktree erlaubt.
 */
export function mainsWithoutEntry(
  own: Readonly<Record<string, unknown>>,
  unreadable: readonly string[],
  links: WorktreeLinks,
  paths: PathPlatform
): string[] {
  const id = (folder: string) => folderKey(links.realPath(folder), paths)
  const known = new Set([...Object.keys(own), ...unreadable].map(id))
  const mains = Object.keys(own).flatMap((folder) => {
    const link = links.linkOf(folder)
    return link.kind === 'worktree' && !known.has(id(link.counterpart)) ? [link.counterpart] : []
  })
  return [...new Set(mains)]
}

/**
 * Die Ordner, in denen ein Wert steht oder zu erben wäre und trotzdem nichts gilt: Ihre Zugehörigkeit steht nicht fest,
 * oder der Eintrag ihres Hauptordners ist unlesbar. Das Fenster nennt sie, sonst sähe der eigene Eintrag dort leer aus.
 */
export function withoutEffect(
  own: Readonly<Record<string, unknown>>,
  unreadable: readonly string[],
  links: WorktreeLinks,
  paths: PathPlatform
): string[] {
  const id = (folder: string) => folderKey(links.realPath(folder), paths)
  const broken = new Set(unreadable.map(id))
  const isCut = (folder: string): boolean => {
    const link = links.linkOf(folder)
    return link.kind === 'unknown' || (link.kind === 'worktree' && broken.has(id(link.counterpart)))
  }
  const listed = new Set([...Object.keys(own).map(id), ...broken])
  const heirs = unreadable.flatMap((main) => links.worktreesOf(main)).filter((folder) => !listed.has(id(folder)))
  return [...Object.keys(own).filter(isCut), ...heirs]
}

/** Wie lange die Liste der Worktrees eines Ordners gilt: Das Tor fragt bei jedem Aufruf, neue entstehen selten. */
const LIST_MS = 2_000

/** Dieselben Antworten mit einem kurzen Gedächtnis für `worktreesOf`; die Zugehörigkeit eines Ordners kommt immer frisch. */
export function rememberingWorktrees(links: WorktreeLinks, now: () => number = Date.now): WorktreeLinks {
  const lists = new Map<string, { at: number; folders: readonly string[] }>()
  return {
    linkOf: (path) => links.linkOf(path),
    realPath: (path) => links.realPath(path),
    worktreesOf(main) {
      const known = lists.get(main)
      if (known && Math.abs(now() - known.at) < LIST_MS) return known.folders
      const folders = links.worktreesOf(main)
      lists.set(main, { at: now(), folders })
      return folders
    }
  }
}
