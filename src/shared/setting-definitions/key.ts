/** Der Schlüssel einer Einstellung: der Namensraum ihres Besitzers und ihr Name (`core.<name>`, `<erweiterung>.<name>`). */
import * as v from 'valibot'

/** Eigener Name neben `SettingKey` in `../settings.ts`, bis dessen Schlüssel umgezogen sind (app-rahmen/120). */
export type DefinitionKey = `${string}.${string}`

/** Der Besitzer der Schlüssel des Kerns; keine Erweiterung darf so heißen (`reserved-id`, erweiterungen/52). */
export const CORE_OWNER = 'core'

/** Der Name ist wie im Manifest einer Erweiterung (`KEY` in `extension-api/manifest.ts`): beginnt mit einem Buchstaben. */
const SETTING_KEY = /^[a-z][a-z0-9-]*\.[A-Za-z][\w.-]{0,63}$/

/** Als Kennung in der Nutzlast von `setting.changed`. */
export const settingKeySchema = v.pipe(v.string(), v.maxLength(200), v.regex(SETTING_KEY), v.brand('SettingKey'))

/** Besitzer und Name getrennt; der Name darf selbst Punkte haben. */
export function settingKeyParts(key: string): { owner: string; name: string } | undefined {
  if (!SETTING_KEY.test(key)) return undefined
  const dot = key.indexOf('.')
  return { owner: key.slice(0, dot), name: key.slice(dot + 1) }
}
