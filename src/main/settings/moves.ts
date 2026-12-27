/**
 * Der Umzug alter Schlüssel aus `settings.json` in die Einstellungsschicht (app-rahmen/120, E106, A28): eine Liste von
 * Schritten, je Gruppe von Schlüsseln einer mit eigener Fassung. Jeder läuft einmal je Profil, unabhängig von den
 * übrigen; welche liefen, steht in der Datei der Schicht. Die alte Datei bleibt unverändert liegen, dazu eine Kopie der
 * Werte des Schritts von vorher. Eine ältere App liest darum weiter die Werte von vor dem Umzug; was sie danach ändert, kommt nicht
 * mehr herüber.
 *
 * Ein neuer Schritt: ans Ende von `MOVES`, mit der nächsten Fassung. Einen Schritt, der ausgeliefert ist, nie ändern
 * (`docs/howto/gespeicherte-einstellung.md`).
 */
import { coreSettings } from '../../shared/setting-definitions/core'
import type { SettingDefinition, SettingDefinitions } from '../../shared/setting-definitions/definition'
import type { DefinitionKey } from '../../shared/setting-definitions/key'
import { readSetting } from '../../shared/setting-definitions/read'
import { readSettings, type SettingKey } from '../../shared/settings'
import type { SettingsSource } from '../ports/settings-store'
import type { createSettingsLayer } from './layer'

export type CoreSettings = typeof coreSettings
/** Die Schicht mit den Definitionen des Kerns, wie der Zusammenbau sie anlegt. */
export type CoreSettingsLayer = ReturnType<typeof createSettingsLayer<CoreSettings>>

/**
 * Alter Schlüssel in `settings.json` → Schlüssel der Definition, nie einer der Art `secret`: Der Umzug schriebe den
 * Klartext. Geheimnisse ziehen mit `moveToSecretStore` um (`./secret-move.ts`).
 */
export interface SettingsMove<K extends DefinitionKey = DefinitionKey> {
  readonly version: number
  readonly keys: Readonly<Partial<Record<SettingKey, K>>>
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
  }
] as const satisfies readonly SettingsMove<MovableKey>[]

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

function valuesOf(step: SettingsMove, definitions: SettingDefinitions, stored: Readonly<Record<string, unknown>>) {
  const { values, invalid } = readSettings(stored)
  const keys = Object.entries(step.keys) as [SettingKey, DefinitionKey][]
  return Object.fromEntries(
    keys.flatMap(([old, key]) => {
      const definition = definitions[key]
      if (stored[old] === undefined || !definition || definition.kind === 'secret') return []
      return [[key, valueToMove(definition, stored[old], values[old], invalid.includes(old))]]
    })
  )
}

/** Für die Kopie: nur die Schlüssel des Schritts, denn der Rest der Datei nennt auch Schlüssel von MCP-Servern (E134). */
const partOf = (step: SettingsMove) => (stored: Readonly<Record<string, unknown>>) =>
  Object.fromEntries(Object.entries(stored).filter(([name]) => Object.hasOwn(step.keys, name)))

/**
 * Lässt jeden Schritt laufen, der noch nicht lief. Ohne alte Datei gibt es nichts zu tun, und es entsteht keine neue. Ist
 * die alte nicht lesbar, versucht es der nächste Start wieder; warum, protokolliert, wer sie danach liest.
 */
export function moveSettings({
  layer,
  source,
  definitions = coreSettings,
  steps = MOVES
}: {
  layer: Pick<CoreSettingsLayer, 'hasMoved' | 'move'>
  source: SettingsSource
  definitions?: SettingDefinitions
  steps?: readonly SettingsMove[]
}): void {
  for (const step of steps) {
    if (layer.hasMoved(step.version)) continue
    const old = source.stored()
    if ('reason' in old || !old.values) return
    const values = valuesOf(step, definitions, old.values)
    const backUp = () => (Object.keys(values).length > 0 ? source.backUp(step.version, partOf(step)) : undefined)
    layer.move({ version: step.version, values }, backUp)
  }
}
