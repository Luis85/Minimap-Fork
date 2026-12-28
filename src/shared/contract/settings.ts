/**
 * Vertrag für die Einstellungen der App (app-rahmen/50): alle lesen, eine setzen,
 * eine Änderung an alle Fenster. Die Schemas kommen aus der Liste `SETTINGS`; ein
 * neuer Schlüssel dort steht ohne weitere Zeile auch hier.
 */
import * as v from 'valibot'
import {
  SETTING_KEYS,
  SETTINGS,
  settingsSchema,
  type SettingChange,
  type SettingKey,
  type WindowSettingChange
} from '../settings'
import { event, message, none, request } from './define'
import { requestId } from './values'

/**
 * Schlüssel und Wert nach dem Schema des Schlüssels. Aus der Liste gebaut, darum
 * ohne `schemaOf`: Der Typ `SettingChange` entsteht aus denselben Schemas, und
 * `tests/unit/shared/contract/settings.test.ts` prüft jeden Schlüssel.
 */
const changeOf = (keys: readonly SettingKey[], fromWindow = false) =>
  v.variant(
    'key',
    keys.map((key) =>
      v.object({
        key: v.literal(key),
        value: SETTINGS[key],
        ...(fromWindow && key === 'pluginSwitches' && { round: v.exactOptional(v.pipe(requestId, v.minValue(1))) })
      })
    )
  ) as unknown

const settingChange = changeOf(SETTING_KEYS) as v.GenericSchema<SettingChange, SettingChange>
/** Nur die Wahl des Fensters trägt die Nummer der Rückfrage. Sie ist kein Teil der Einstellung. */
type WindowChoice = WindowSettingChange | (Extract<WindowSettingChange, { key: 'pluginSwitches' }> & { round: number })
/** Ohne `agentApiAccess`: Zugriff erteilt nur das Tor (agenten-zugriff/44). */
const windowChange = changeOf(
  SETTING_KEYS.filter((key) => key !== 'agentApiAccess'),
  true
) as v.GenericSchema<WindowChoice, WindowChoice>

export const settings = {
  /** Alle Einstellungen; was nicht gesetzt ist, mit Vorgabe. */
  all: request('settings.all', { in: none, out: settingsSchema, reads: true }),
  /** Der Nutzer hat eine Einstellung geändert; `agentApiAccess` nimmt der Kanal nicht an. */
  set: message('settings.set', { in: windowChange }),
  /** Eine Einstellung hat sich geändert, auch in einem anderen Fenster oder im Menü. Geht an alle Fenster. */
  changed: event('settings.changed', settingChange, { role: 'state' })
}
