/**
 * Die Definitionen des Kerns, Namensraum `core` (app-rahmen/117). Seit app-rahmen/120 stehen hier die 22 Einstellungen
 * ohne Rechte aus `CORE_SETTINGS` (`../settings.ts`), alle mit Geltung `app`; dort bleiben Name und Schema für den
 * Vertrag der Fenster. Dass beide dasselbe annehmen und dieselbe Vorgabe haben, prüft
 * `tests/unit/shared/setting-definitions/core.test.ts`. Den alten Namen zum neuen nennt der Umzug
 * (`src/main/settings/moves.ts`).
 */
import { AGENT_PROVIDER_IDS, DEFAULT_PROVIDER_ID } from '../agent-provider'
import { HISTORY_LIMITS } from '../markdown-history-policy'
import { MCP_ENDPOINT_DEFAULT_PORT, MCP_ENDPOINT_MAX_PORT, MCP_ENDPOINT_MIN_PORT } from '../mcp/endpoint'
import { LISTED_RIBBON_AREAS, USER_AREA } from '../ribbon-areas'
import {
  OLLAMA_DEFAULT_PORT,
  OLLAMA_MAX_CONTEXT,
  OLLAMA_MAX_PORT,
  OLLAMA_MIN_CONTEXT,
  OLLAMA_MODEL_NAME_MAX
} from '../sessions/ollama'
import { MAX_USER_AREAS, readerDefaults } from '../settings'
import type { CheckedDefinition, SettingDefinitions } from './definition'
import type { CatalogText } from './texts'

/**
 * Definitionen mit genauen Typen, deren Texte im Katalog `src/shared/i18n/` stehen; auch für Kern-Erweiterungen. Prüft nur
 * im Typ und gibt sie unverändert zurück.
 */
export const defineSettings = <const D extends SettingDefinitions>(
  definitions: D & { readonly [K in keyof D]: CheckedDefinition<D[K], CatalogText> }
): D => definitions

/** Eine vorhandene Liste von Worten als Auswahl; jedes Wort steht für sich selbst da. */
type Options<V extends string> = readonly [{ readonly value: V }, ...{ readonly value: V }[]]
const optionsOf = <const V extends string>(values: readonly [V, ...V[]]) =>
  values.map((value) => ({ value })) as unknown as Options<V>

const on = { kind: 'toggle', scope: 'app', default: true } as const
const off = { kind: 'toggle', scope: 'app', default: false } as const
const wholeNumber = { kind: 'number', integer: true } as const

/** Die Bereiche des Ribbons, auch die installierter Nutzer-Erweiterungen (erweiterungen/29). */
const ribbonAreas = {
  kind: 'list',
  scope: 'app',
  default: [],
  item: {
    kind: 'choice',
    options: optionsOf(LISTED_RIBBON_AREAS as unknown as readonly [string, ...string[]]),
    other: { kind: 'text', maxLength: 200, pattern: USER_AREA.source }
  },
  maxItems: LISTED_RIBBON_AREAS.length + MAX_USER_AREAS
} as const

/** Was ein Platz im Schnellstart tut: ein Ziel starten oder eine der zwei Seiten öffnen. */
const providerAction = {
  kind: 'choice',
  optional: true,
  options: [
    { value: 'settings', title: 'sessionDialogs.newSession.native.settings' },
    { value: 'dialog', title: 'browser.marking.roles.dialog' }
  ],
  other: {
    kind: 'group',
    fields: {
      instanceId: {
        kind: 'text',
        pattern: '^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$',
        title: 'sessionDialogs.newSession.provider'
      },
      kind: {
        kind: 'choice',
        options: optionsOf(['terminal', 'native']),
        title: 'sessionDialogs.newSession.native.kind'
      }
    }
  }
} as const

export const coreSettings = defineSettings({
  'core.markdownSelection': { ...on, title: 'selectionActions.enable' },
  'core.markdownLinkPreview': { ...on, title: 'documentLinks.enable' },
  'core.markdownShortCode': { ...on, title: 'codeBlocks.shorten' },
  'core.markdownDoubleClick': { ...on, title: 'files.markdown.doubleClick' },
  'core.markdownHistory': {
    kind: 'group',
    scope: 'app',
    default: { enabled: true, days: 30, perFile: 50, mib: 250 },
    title: 'files.history.title',
    fields: {
      enabled: { kind: 'toggle', title: 'files.history.enabled' },
      days: { ...wholeNumber, min: 1, max: HISTORY_LIMITS.days, title: 'files.history.days' },
      perFile: { ...wholeNumber, min: 1, max: HISTORY_LIMITS.perFile, title: 'files.history.perFile' },
      mib: { ...wholeNumber, min: 1, max: HISTORY_LIMITS.mib, title: 'files.history.mib' }
    }
  },
  'core.markdownReader': {
    kind: 'group',
    scope: 'app',
    default: readerDefaults(),
    title: 'files.reader.title',
    fields: {
      font: {
        kind: 'choice',
        options: [
          { value: 'sans', title: 'files.reader.fonts.sans' },
          { value: 'serif', title: 'files.reader.fonts.serif' },
          { value: 'mono', title: 'files.reader.fonts.mono' }
        ],
        title: 'files.reader.font'
      },
      size: { kind: 'slider', integer: true, min: 13, max: 22, step: 1, title: 'files.reader.fontSize' },
      width: {
        kind: 'choice',
        options: [
          { value: 'narrow', title: 'files.reader.widths.narrow' },
          { value: 'normal', title: 'files.reader.widths.normal' },
          { value: 'full', title: 'files.reader.widths.full' }
        ],
        title: 'files.reader.width'
      },
      leading: {
        kind: 'choice',
        options: [
          { value: 'workspace', title: 'files.reader.spacings.workspace' },
          { value: 'compact', title: 'files.reader.spacings.compact' },
          { value: 'normal', title: 'files.reader.spacings.normal' },
          { value: 'relaxed', title: 'files.reader.spacings.relaxed' }
        ],
        title: 'files.reader.leading'
      },
      metadata: { kind: 'toggle', title: 'files.reader.metadata' },
      theme: {
        kind: 'choice',
        options: [
          { value: 'minimap', title: 'files.reader.themes.minimap' },
          { value: 'light', title: 'files.reader.themes.light' },
          { value: 'paper', title: 'files.reader.themes.paper' }
        ],
        title: 'files.reader.theme'
      }
    }
  },
  'core.autoSave': { ...off, title: 'menu.file.autoSave' },
  'core.language': {
    kind: 'choice',
    scope: 'app',
    default: 'system',
    options: [{ value: 'system', title: 'language.system' }, { value: 'de' }, { value: 'en' }],
    title: 'language.menu'
  },
  'core.ribbonExpanded': { ...off, title: 'sidebar.ribbon.expand' },
  'core.ribbonOrder': { ...ribbonAreas, title: 'settingsPage.ribbon' },
  'core.ribbonHidden': { ...ribbonAreas, title: 'settingsPage.hiddenArea' },
  'core.defaultProvider': {
    kind: 'choice',
    scope: 'app',
    default: DEFAULT_PROVIDER_ID,
    options: optionsOf(AGENT_PROVIDER_IDS),
    title: 'providerSettings.defaultProvider'
  },
  'core.preferredSessionKind': {
    kind: 'choice',
    scope: 'app',
    default: 'terminal',
    options: [
      { value: 'terminal', title: 'providerSettings.terminal' },
      { value: 'native', title: 'providerSettings.native' }
    ],
    title: 'sessionDialogs.newSession.native.preference'
  },
  'core.providerActions': {
    kind: 'group',
    scope: 'app',
    default: {},
    title: 'providerSettings.quick',
    fields: {
      'provider-first': { ...providerAction, title: 'providerSettings.quickSlots.first' },
      'provider-second': { ...providerAction, title: 'providerSettings.quickSlots.second' },
      'provider-third': { ...providerAction, title: 'providerSettings.quickSlots.third' }
    }
  },
  'core.claudeSafeMode': { ...off, title: 'providerSettings.claudeSafeMode' },
  'core.setupAutoOffer': { ...on, title: 'menu.file.setup' },
  'core.contextThresholds': {
    kind: 'list',
    scope: 'app',
    default: [70, 85, 95],
    item: { ...wholeNumber, min: 1, max: 99 },
    minItems: 3,
    maxItems: 3,
    ascending: true,
    title: 'settingsPage.contextHints'
  },
  'core.closeButton': {
    kind: 'choice',
    scope: 'app',
    default: 'tray',
    options: [
      { value: 'tray', title: 'settingsPage.closeChoices.tray' },
      { value: 'quit', title: 'settingsPage.closeChoices.quit' }
    ],
    title: 'settingsPage.closeWindow'
  },
  'core.mcpEndpointPort': {
    ...wholeNumber,
    scope: 'app',
    default: MCP_ENDPOINT_DEFAULT_PORT,
    min: MCP_ENDPOINT_MIN_PORT,
    max: MCP_ENDPOINT_MAX_PORT,
    title: 'mcpServer.endpoint.port'
  },
  'core.ollamaPort': {
    ...wholeNumber,
    scope: 'app',
    default: OLLAMA_DEFAULT_PORT,
    min: 1,
    max: OLLAMA_MAX_PORT,
    title: 'providerSettings.ollamaSettings.port'
  },
  'core.ollamaModel': {
    kind: 'text',
    scope: 'app',
    default: null,
    nullable: true,
    minLength: 1,
    maxLength: OLLAMA_MODEL_NAME_MAX,
    title: 'providerSettings.ollamaSettings.model'
  },
  'core.ollamaContexts': {
    kind: 'list',
    scope: 'app',
    default: {},
    keys: { maxLength: OLLAMA_MODEL_NAME_MAX },
    item: { ...wholeNumber, min: OLLAMA_MIN_CONTEXT, max: OLLAMA_MAX_CONTEXT },
    maxItems: 1000,
    title: 'providerSettings.ollamaSettings.contexts'
  }
})
