/**
 * Die Listen der MCP-Server von Ollama an ihrer alten Stelle in `settings.json` (app-rahmen/133): Sie gelten, solange ihr
 * Schritt des Umzugs nicht lief. Dieselbe Regel wie in `./moves.ts`: Steht ein Ordner in zwei Schreibweisen darin
 * (Windows), werden daraus eine, und was in der neuen Ablage schon steht, geht vor (E325).
 *
 * Lässt sich `settings.json` gerade nicht lesen, gilt der zuletzt gelesene Stand, und schreiben darf niemand
 * (`isLocked`): Die neue Liste gälte nur, bis die alte wieder lesbar ist. Las dieser Lauf sie noch nie, ist sie unlesbar
 * (`isUnread`), nicht leer.
 */
import * as v from 'valibot'
import type { AbsolutePath } from '../../shared/brands'
import { sameJson } from '../../shared/interactions/canonical-json'
import { mergedServers, plainMcpServerList, type McpServer } from '../../shared/local-agent/mcp-servers'
import { folderKey, type PathPlatform } from '../../shared/path-containment'
import { asObject } from '../../shared/util/as-object'
import type { SettingsSource } from '../ports/settings-store'
import type { CoreSettingsLayer } from './moves'
import { ALL, FOLDERS } from './plaintext-servers'

type Content = Readonly<Record<string, unknown>>
export type Target = 'app' | 'folders'

/** Die Fassungen in der Folge der Schritte aus `MOVES`; ausgeliefert sind sie so fest wie jene. */
export const STEPS = { app: 4, folders: 5 } as const

/** Der neue Schlüssel jeder Liste; der alte steht in `./plaintext-servers.ts`. */
export const KEY = { app: 'core.ollamaMcpServers', folders: 'core.ollamaFolderMcpServers' } as const

const oldKey = (target: Target) => (target === 'app' ? ALL : FOLDERS)

/** Eine Liste, wie sie bis app-rahmen/133 aussah; passt etwas nicht ganz, keine: Es könnte gerade etwas verbieten. */
function plainList(raw: unknown): McpServer[] | undefined {
  const read = v.safeParse(plainMcpServerList, raw)
  return read.success && sameJson(read.output, raw) ? read.output : undefined
}

/** Alle Listen eines Orts als eine; ein Name gilt einmal, der erste zählt. Passt eine nicht, passt keine. */
function oneList(raws: readonly unknown[]): McpServer[] | undefined {
  const lists = raws.map(plainList)
  if (!lists.every((list) => list !== undefined)) return undefined
  return plainList(lists.reduce<McpServer[]>((all, list) => mergedServers(all, list), []))
}

export function createOldServerLists({
  layer,
  source,
  paths
}: {
  layer: Pick<CoreSettingsLayer, 'stateOf' | 'hasOwn' | 'withhold'>
  source: SettingsSource
  paths: PathPlatform
}) {
  /** `settings.json`, wie dieser Lauf sie zuletzt las oder schrieb. */
  let seen: Content | undefined
  const idOf = (folder: string) => folderKey(folder, paths)

  /** Zählt die alte Stelle noch? Nur, wenn feststeht, dass der Schritt nicht lief. */
  const isOpen = (target: Target): boolean =>
    layer.stateOf(STEPS[target], target) === 'open' && !(target === 'app' && layer.hasOwn(KEY.app))

  function isLocked(target: Target): boolean {
    const stored = source.stored()
    return 'reason' in stored && stored.reason === 'io' && isOpen(target)
  }

  /** Der alte Inhalt; `undefined`, wenn er nichts über `target` sagt. Ging er kaputt, gilt es streng, nicht als leer. */
  function contentFor(target: Target): Content | undefined {
    const stored = source.stored()
    if (!('reason' in stored)) seen = stored.values ?? {}
    const isBusy = 'reason' in stored && stored.reason === 'io'
    const content = 'reason' in stored && !isBusy ? undefined : seen
    const isLost = 'reason' in stored ? !isBusy : stored.replaced === true
    if (content?.[oldKey(target)] !== undefined) return content
    if (isLost) layer.withhold([KEY[target]])
    return undefined
  }

  /** Der alte Inhalt, wenn die Listen von `target` noch dort liegen. */
  const at = (target: Target): Content | undefined => (isOpen(target) ? contentFor(target) : undefined)

  return {
    at,
    isLocked,
    isUnread: (target: Target): boolean => isLocked(target) && seen === undefined,

    /** Der alte Inhalt, wenn die Liste dieses Orts (`null`: alle Ordner) noch dort liegt und nicht schon neu gewählt ist. */
    atPlace(folder: AbsolutePath | null): Content | undefined {
      if (folder === null) return at('app')
      return layer.hasOwn(KEY.folders, folder) ? undefined : at('folders')
    },

    /** Die alten Listen eines Ziels, im Klartext und je Ort eine; `undefined` für eine, die nicht passt. */
    lists(content: Content, target: Target): (readonly [AbsolutePath | null, McpServer[] | undefined])[] {
      if (target === 'app') return [[null, oneList([content[ALL]])]]
      const byId = new Map<string, { folder: AbsolutePath; raws: unknown[] }>()
      for (const [name, raw] of Object.entries(asObject(content[FOLDERS]))) {
        const folder = name as AbsolutePath
        if (name === '' || name.startsWith('$') || layer.hasOwn(KEY.folders, folder)) continue
        const known = byId.get(idOf(name)) ?? { folder, raws: [] }
        known.raws.push(raw)
        byId.set(idOf(name), known)
      }
      return [...byId.values()].map(({ folder, raws }) => [folder, oneList(raws)] as const)
    },

    /** Schreibt eine Liste an die alte Stelle, statt jeder anderen Schreibweise ihres Ordners. */
    put(content: Content, folder: AbsolutePath | null, list: readonly McpServer[]) {
      const others = Object.entries(asObject(content[FOLDERS])).filter(
        ([name]) => folder === null || idOf(name) !== idOf(folder)
      )
      const [key, value] = folder === null ? [ALL, list] : [FOLDERS, { ...Object.fromEntries(others), [folder]: list }]
      const failed = source.put(key, value)
      if (!failed) seen = { ...content, [key]: value }
      return failed
    }
  }
}
