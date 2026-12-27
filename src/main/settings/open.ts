/** Die Einstellungen der App, wie jeder Einstieg sie öffnet (app-rahmen/120): erst der Umzug, dann alte und neue Ablage als eine. */
import type { Broadcast } from '../page/publish'
import type { Logger } from '../ports/logger'
import type { SettingsSource, SettingsStore } from '../ports/settings-store'
import { layeredSettings } from './layered-store'
import { moveSettings, type CoreSettingsLayer } from './moves'
import { createSettings } from './settings'

export function openSettings({
  store,
  layer,
  broadcast,
  log
}: {
  /** `settings.json`: die alte Datei, zugleich der Ort der Schlüssel, die noch nicht umgezogen sind. */
  store: SettingsStore & SettingsSource
  layer: CoreSettingsLayer
  broadcast: Broadcast
  log: Pick<Logger, 'error' | 'info'>
}) {
  moveSettings({ layer, source: store })
  return createSettings({ store: layeredSettings(store, layer), broadcast, log })
}
