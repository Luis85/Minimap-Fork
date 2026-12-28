/**
 * Vertrag für die Einstellungen der App (app-rahmen/50): alle lesen, eine setzen,
 * eine Änderung an alle Fenster. Die Schemas kommen aus der Liste `SETTINGS`; ein
 * neuer Schlüssel dort steht ohne weitere Zeile auch hier.
 *
 * Kein Geheimnis geht durch diesen Vertrag nach außen (app-rahmen/133): Von einer Variable der MCP-Server nennt er nur den
 * Verweis, und ein neuer Wert kommt nur herein.
 */
import * as v from 'valibot'
import { mcpServerChange, storedMcpServer } from '../local-agent/mcp-servers'
import {
  isWindowKey,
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
/** Ohne die Schlüssel mit eigenem Weg. Zugriff erteilt nur das Tor (agenten-zugriff/44). */
const windowChange = changeOf(SETTING_KEYS.filter(isWindowKey), true) as v.GenericSchema<WindowChoice, WindowChoice>

const refusal = <const R extends readonly [string, ...string[]]>(reasons: R) =>
  v.object({ reason: v.picklist(reasons) })

/** Neben den Werten: was unlesbar ist und darum streng gilt, und ob Klartext in den Schlüsselbund umzog. */
const standing = v.object({
  unreadable: v.array(v.object({ key: v.picklist(SETTING_KEYS), folder: v.optional(v.string()) })),
  secrets: v.union([v.object({ moved: v.literal(true) }), refusal(['unavailable', 'failed', 'plaintext-left'])])
})

export const settings = {
  /** Alle Einstellungen; was nicht gesetzt ist, mit Vorgabe. */
  all: request('settings.all', { in: none, out: settingsSchema, reads: true }),
  /** Der Nutzer hat eine Einstellung geändert; was Rechte trägt, setzt so nur der Besitzer. */
  set: message('settings.set', { in: windowChange }),
  /**
   * Eine Änderung an den MCP-Servern von Ollama: für alle Ordner, für den Ordner des Fensters oder, wenn ein Server den Ort
   * wechselt, beides in einem Zug. Eine Variable ist ein neuer Wert oder der Verweis, der bleiben soll. `duplicate`: Ein
   * anderer Server an diesem Ort heißt schon so. `written` steht bei `failed`, wenn der gesetzte Server trotzdem schon an
   * seinem Ort steht und nur die andere Hälfte scheiterte: so, wie er dort gespeichert ist. Ohne ist nichts geschrieben.
   */
  saveServers: request('settings.save-servers', {
    in: v.object({ all: v.optional(mcpServerChange), folder: v.optional(mcpServerChange) }),
    out: v.union([
      v.object({ ok: v.literal(true) }),
      v.object({ reason: v.literal('failed'), written: v.optional(storedMcpServer) }),
      refusal(['unavailable', 'invalid', 'duplicate', 'not-allowed', 'no-folder'])
    ])
  }),
  standing: request('settings.standing', { in: none, out: standing, reads: true }),
  standingChanged: event('settings.standing-changed', standing, { role: 'state' }),
  /** Eine Einstellung hat sich geändert, auch in einem anderen Fenster oder im Menü. Geht an alle Fenster. */
  changed: event('settings.changed', settingChange, { role: 'state' })
}
