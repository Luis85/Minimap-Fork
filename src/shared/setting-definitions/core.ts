/** Die Definitionen des Kerns, Namensraum `core` (app-rahmen/117). Die Schlüssel aus `../settings.ts` ziehen ab app-rahmen/120 hierher. */
import type { CheckedDefinition, SettingDefinitions } from './definition'
import type { CatalogText } from './texts'

/**
 * Definitionen mit genauen Typen, deren Texte im Katalog `src/shared/i18n/` stehen; auch für Kern-Erweiterungen. Prüft nur
 * im Typ und gibt sie unverändert zurück.
 */
export const defineSettings = <const D extends SettingDefinitions>(
  definitions: D & { readonly [K in keyof D]: CheckedDefinition<D[K], CatalogText> }
): D => definitions

export const coreSettings = defineSettings({})
