/**
 * Der Umzug alter Schlüssel aus `settings.json` in die Einstellungsschicht (app-rahmen/120, E106, A28): eine Liste von
 * Schritten, je Gruppe von Schlüsseln einer mit eigener Fassung. Jeder läuft einmal je Profil, unabhängig von den
 * übrigen; welche liefen, steht in der Datei der Schicht. Die alte Datei bleibt unverändert liegen, dazu eine Kopie der
 * Werte des Schritts von vorher. Eine ältere App liest darum weiter die Werte von vor dem Umzug; was sie danach ändert, kommt nicht
 * mehr herüber.
 *
 * Schritt 2 und 3 bringen Werte mit Rechten (app-rahmen/133): Lässt sich die alte Datei nicht lesen, gilt bis dahin der
 * strengste Wert, nie die Vorgabe. Die MCP-Server von Ollama ziehen in eigenen Schritten um, weil ihre Variablen in den
 * Schlüsselbund gehen (`./server-lists.ts`).
 *
 * Ein neuer Schritt: ans Ende von `MOVES`, mit der nächsten Fassung. Einen Schritt, der ausgeliefert ist, nie ändern
 * (`docs/howto/gespeicherte-einstellung.md`).
 */
import { covers, type AccessLevel } from '../../shared/agent-api/access'
import type { AbsolutePath } from '../../shared/brands'
import { folderKey, type PathPlatform } from '../../shared/path-containment'
import { USER_EXTENSIONS } from '../../shared/plugins/order'
import { coreSettings } from '../../shared/setting-definitions/core'
import type { SettingDefinition, SettingDefinitions } from '../../shared/setting-definitions/definition'
import type { DefinitionKey } from '../../shared/setting-definitions/key'
import { readSetting } from '../../shared/setting-definitions/read'
import { readSettings, type SettingKey } from '../../shared/settings'
import { isRecord } from '../../shared/util/as-object'
import type { SettingsSource } from '../ports/settings-store'
import type { createSettingsLayer } from './layer'
import { fittingOnly, withoutPlaintexts } from './plaintext-servers'

export type CoreSettings = typeof coreSettings
/** Die Schicht mit den Definitionen des Kerns, wie der Zusammenbau sie anlegt. */
export type CoreSettingsLayer = ReturnType<typeof createSettingsLayer<CoreSettings>>

type Old = Readonly<Record<string, unknown>>

/**
 * Alter Schlüssel in `settings.json` → Schlüssel der Definition, nie einer der Art `secret`: Der Umzug schriebe den
 * Klartext. Geheimnisse ziehen mit `moveToSecretStore` um (`./secret-move.ts`).
 */
export interface SettingsMove<K extends DefinitionKey = DefinitionKey> {
  readonly version: number
  /** Der alte Wert ist ein Objekt je Ordner, und jeder Eintrag zieht ins Profil je Ordner. */
  readonly target?: 'folders'
  /** Der alte Wert, wo er sich aus mehreren Schlüsseln ergibt; `undefined` ohne einen. */
  readonly from?: Readonly<Partial<Record<SettingKey, (old: Old) => unknown>>>
  /** Was `from` außer den Schlüsseln des Schritts liest; es kommt mit in die Kopie. */
  readonly also?: readonly string[]
  readonly keys: Readonly<Partial<Record<SettingKey, K>>>
}

/**
 * `pluginSwitches` mit dem älteren `disabledPlugins`: Ein ausdrücklicher Eintrag gewinnt. Ist die alte Liste keine, lässt
 * sich nicht sagen, was aus war; dann ist jede Nutzer-Erweiterung aus, die nicht ausdrücklich an ist.
 */
function switchesOf(old: Old): unknown {
  const { pluginSwitches: explicit, disabledPlugins: legacy } = old
  if (legacy === undefined || (explicit !== undefined && !isRecord(explicit))) return explicit
  if (!Array.isArray(legacy)) return { [USER_EXTENSIONS]: 'off', ...explicit }
  // Ein ungültiger Eintrag muss ungültig bleiben; sonst zählt, was die App bisher las, mit ihrer Grenze.
  return { ...readSettings(old).values.pluginSwitches, ...explicit }
}

export const MOVES = [
  {
    version: 1,
    keys: {
      markdownSelection: 'core.markdownSelection',
      markdownLinkPreview: 'core.markdownLinkPreview',
      markdownShortCode: 'core.markdownShortCode',
      markdownDoubleClick: 'core.markdownDoubleClick',
      markdownHistory: 'core.markdownHistory',
      markdownReader: 'core.markdownReader',
      autoSave: 'core.autoSave',
      language: 'core.language',
      ribbonExpanded: 'core.ribbonExpanded',
      ribbonOrder: 'core.ribbonOrder',
      ribbonHidden: 'core.ribbonHidden',
      defaultProvider: 'core.defaultProvider',
      preferredSessionKind: 'core.preferredSessionKind',
      providerActions: 'core.providerActions',
      claudeSafeMode: 'core.claudeSafeMode',
      setupAutoOffer: 'core.setupAutoOffer',
      contextThresholds: 'core.contextThresholds',
      closeButton: 'core.closeButton',
      mcpEndpointPort: 'core.mcpEndpointPort',
      ollamaPort: 'core.ollamaPort',
      ollamaModel: 'core.ollamaModel',
      ollamaContexts: 'core.ollamaContexts'
    }
  },
  {
    version: 2,
    keys: {
      pluginSwitches: 'core.pluginSwitches',
      mcpEndpointAutoStart: 'core.mcpEndpointAutoStart',
      mcpServerExtensions: 'core.mcpServerExtensions',
      mcpServerInbox: 'core.mcpServerInbox',
      mcpServerMinimap: 'core.mcpServerMinimap'
    },
    from: { pluginSwitches: switchesOf },
    also: ['disabledPlugins']
  },
  {
    version: 3,
    target: 'folders',
    keys: { markdownImageAccess: 'core.markdownImageAccess', agentApiAccess: 'core.agentApiAccess' }
  }
] as const satisfies readonly SettingsMove<MovableKey>[]

/**
 * Einstellungen, die es in `settings.json` nie gab (agenten-zugriff/73): Name im Vertrag der Fenster → Schlüssel der
 * Definition. Ohne Schritt, denn es gibt nichts zu holen. Ein Schritt mit Rechten hielte sie außerdem für unlesbar,
 * sobald die alte Datei es ist. Was unter dem Namen doch in `settings.json` steht, zählt nicht.
 */
export const NEW_KEYS = {
  updateAutomatically: 'core.updateAutomatically',
  updatePrereleases: 'core.updatePrereleases',
  credentialFiles: 'core.credentialFiles'
} as const satisfies Partial<Record<SettingKey, keyof CoreSettings>>

type MovableKey = {
  [K in keyof CoreSettings]: CoreSettings[K] extends { kind: 'secret' } ? never : K
}[keyof CoreSettings]

const sameJson = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b)

type Movable = Exclude<SettingDefinition, { kind: 'secret' }>

/**
 * Was herüberkommt: der Wert, wie er in der Datei steht, damit nichts verloren geht. Läse ihn die Schicht anders als
 * bisher die App, kommt der Wert, der bisher galt. Mit Rechten kommt immer das Gespeicherte: Ein ungültiges muss
 * unlesbar bleiben, damit der strengste Wert gilt.
 */
function valueToMove(definition: Movable, stored: unknown, applied: unknown, wasInvalid: boolean): unknown {
  if (definition.rights || wasInvalid) return stored
  return sameJson(readSetting(definition, { value: stored }).value, applied) ? stored : applied
}

const keysOf = ({ keys }: SettingsMove) => Object.entries(keys) as [SettingKey, DefinitionKey][]

/** Der alte Wert zu `old`, wie er in der Datei steht. */
const storedAt = ({ from }: SettingsMove, stored: Old, old: SettingKey): unknown => (from?.[old] ?? ((all: Old) => all[old]))(stored) // prettier-ignore

function valuesOf(step: SettingsMove, definitions: SettingDefinitions, stored: Old) {
  const { values, invalid } = readSettings(stored)
  return Object.fromEntries(
    keysOf(step).flatMap(([old, key]) => {
      const definition = definitions[key]
      const value = storedAt(step, stored, old)
      if (value === undefined || !definition || definition.kind === 'secret') return []
      return [[key, valueToMove(definition, value, values[old], invalid.includes(old))]]
    })
  )
}

/** Steht ein Ordner in zwei Schreibweisen in der Einstellung (Windows): je Host die Sperre, je Halter die höhere Stufe. */
function mergedEntry(one: unknown, other: unknown): unknown {
  // Ein ungültiger Eintrag gewinnt: Er könnte gerade etwas verbieten.
  if (!isRecord(one) || !isRecord(other)) return isRecord(one) ? other : one
  const joined = (a: unknown, b: unknown) => {
    if (a === 'block' || b === 'block') return 'block'
    return a === b || !covers(b as AccessLevel, a as AccessLevel) ? a : b
  }
  const both = Object.keys(one).filter((name) => Object.hasOwn(other, name))
  return { ...one, ...other, ...Object.fromEntries(both.map((name) => [name, joined(one[name], other[name])])) }
}

/** Je Ordner die Werte des Schritts; was kein Ordner sein kann, bleibt in der alten Datei. */
function foldersOf(step: SettingsMove, stored: Old, paths: PathPlatform) {
  const spelling = new Map<string, AbsolutePath>()
  const folders = new Map<AbsolutePath, Record<string, unknown>>()
  for (const [old, key] of keysOf(step)) {
    const entries = stored[old]
    if (!isRecord(entries)) continue
    for (const [folder, value] of Object.entries(entries)) {
      if (folder === '' || folder.startsWith('$')) continue
      const id = folderKey(folder, paths)
      const known = spelling.get(id) ?? (folder as AbsolutePath)
      spelling.set(id, known)
      const before = folders.get(known) ?? {}
      folders.set(known, { ...before, [key]: key in before ? mergedEntry(before[key], value) : value })
    }
  }
  return folders
}

const movedBy = (step: SettingsMove, definitions: SettingDefinitions, stored: Old, paths: PathPlatform) =>
  step.target === 'folders'
    ? { version: step.version, folders: foldersOf(step, stored, paths) }
    : { version: step.version, values: valuesOf(step, definitions, stored) }

/** Die Schlüssel des Schritts mit Rechten, deren alter Wert sich nicht lesen lässt. */
function unknownIn(step: SettingsMove, definitions: SettingDefinitions, stored: Old | undefined): DefinitionKey[] {
  const isUnknown = (old: SettingKey) => {
    const value = stored && storedAt(step, stored, old)
    return step.target === 'folders' ? !isRecord(value) : value === undefined
  }
  return keysOf(step).flatMap(([old, key]) => (definitions[key]?.rights && isUnknown(old) ? [key] : []))
}

/**
 * Für die Kopie: nur, was der Schritt liest, und nie ein Geheimnis. Der Rest der Datei nennt auch Schlüssel von
 * MCP-Servern (E134).
 */
const partOf =
  (step: SettingsMove, definitions: SettingDefinitions) =>
  (stored: Old): Old => {
    const plain = keysOf(step).flatMap(([old, key]) => (definitions[key]?.kind === 'secret' ? [] : [old]))
    const read = new Set<string>([...plain, ...(step.also ?? [])])
    return Object.fromEntries(Object.entries(stored).filter(([name]) => read.has(name)))
  }

/**
 * Lässt jeden Schritt laufen, der noch nicht lief. Ohne alte Datei gibt es nichts zu tun, und es entsteht keine neue. Ist
 * die alte nicht lesbar, versucht es der nächste Start wieder; warum, protokolliert, wer sie danach liest. Was Rechte
 * trägt, gilt bis dahin streng, auch wenn eine neue Datei an die Stelle der kaputten trat.
 */
export function moveSettings({
  layer,
  source,
  definitions = coreSettings,
  steps = MOVES,
  paths = 'posix'
}: {
  layer: Pick<CoreSettingsLayer, 'hasMoved' | 'move' | 'hold' | 'withhold'>
  source: SettingsSource
  definitions?: SettingDefinitions
  steps?: readonly SettingsMove[]
  paths?: PathPlatform
}): void {
  for (const step of steps) {
    if (layer.hasMoved(step.version, step.target)) continue
    const old = source.stored()
    if ('reason' in old) {
      layer.withhold(unknownIn(step, definitions, undefined))
      continue
    }
    if (!old.values) return
    const next = movedBy(step, definitions, old.values, paths)
    const isRights = keysOf(step).some(([, key]) => definitions[key]?.rights)
    if (old.replaced && isRights) {
      layer.withhold(unknownIn(step, definitions, old.values))
      layer.hold(next)
      continue
    }
    layer.withhold(brokenFolders(step, old.values))
    const isEmpty = 'folders' in next ? next.folders.size === 0 : Object.keys(next.values).length === 0
    layer.move(next, () => (isEmpty ? undefined : source.backUp(step.version, partOf(step, definitions))))
  }
}

/**
 * Für die Kopie einer Liste von MCP-Servern: Der Klartext bleibt nur in der alten Datei, bis er im Schlüsselbund liegt
 * (E134), und eine Liste, die nicht passt, ganz.
 */
export function withoutSecrets(stored: Old): Old {
  const fitting = fittingOnly(stored)
  return withoutPlaintexts(fitting, String, () => true) ?? fitting
}

/** Werte je Ordner, die gar kein Objekt sind: Diesmal steht im Fenster, dass sie unlesbar waren. */
const brokenFolders = (step: SettingsMove, stored: Old): DefinitionKey[] =>
  step.target === 'folders'
    ? keysOf(step).flatMap(([old, key]) => (stored[old] === undefined || isRecord(stored[old]) ? [] : [key]))
    : []
