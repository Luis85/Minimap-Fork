/**
 * Ein gekoppeltes Gerät von Remote Control (agenten-zugriff/59, E148, E169): seine Kennung, seine zwei Rechte, die Frist
 * seines Tokens und was beim Abgleich mit dem Journal auffiel. Rein: kein Node, kein Electron.
 */
import * as v from 'valibot'

/** `control`: „Zusatzrechte“, Freigaben und Eingaben ins Terminal; `start`: „Sessions starten“. */
export const DEVICE_RIGHTS = ['control', 'start'] as const
export type DeviceRight = (typeof DEVICE_RIGHTS)[number]
/** Die Rechte, die ein Gerät einzeln bekommt; anfangs hat es keines. */
export type DeviceRights = Record<DeviceRight, boolean>

export const deviceIdSchema = v.pipe(v.string(), v.uuid())
/** sha256 des Gerätetokens, hex; das Token selbst steht nirgends. */
export const deviceHashSchema = v.pipe(v.string(), v.regex(/^[0-9a-f]{64}$/))

/** So lange gilt eine Kopplung höchstens, ab ihrer Zeile im Journal (E169). */
export const DEVICE_LIFETIME_MS = 90 * 86_400_000

/**
 * Warum etwas im Bestand nicht gilt, eine geschlossene Menge:
 * - `unpaired`: ein Gerät ohne Zeile seiner Kopplung, auch mit anderem Hash; `removed`: Seine letzte Zeile ist ein Widerruf.
 * - `right`: ein Recht ohne Erteilung oder nach einem Entzug; das Gerät selbst gilt.
 * - `unreadable`, `journal-unreadable`: Bestand oder Journal lässt sich nicht lesen, also gilt kein Gerät.
 * - `old-devices`: Der Bestand von vor dem Umzug liegt als Sicherung im Profil; jedes Gerät koppelt einmal neu (E187).
 */
export const deviceNoticeSchema = v.variant('kind', [
  v.strictObject({ kind: v.picklist(['unpaired', 'removed', 'right']), device: deviceIdSchema }),
  v.strictObject({ kind: v.picklist(['unreadable', 'journal-unreadable', 'old-devices']) })
])
export type DeviceNotice = v.InferOutput<typeof deviceNoticeSchema>
