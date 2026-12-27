/**
 * Der Zugang dieses Handys im Speicher seines Browsers. Der einzige Ort dafür: Die Handyseite hat keine App-Daten, und
 * ohne den Zugang müsste man bei jedem Besuch neu koppeln. Daneben steht, ob dieses Gerät meldet, wenn etwas wartet. Der Schlüssel bleibt, damit gekoppelte Geräte es bleiben.
 */
import * as v from 'valibot'

const key = (scope: string): string => 'minimap-' + scope

export function storedToken(scope: string): string {
  try {
    return localStorage.getItem(key(scope)) ?? ''
  } catch {
    return ''
  }
}

/** Ob der Browser den Zugang behält; im privaten Modus kann er ablehnen. */
export function storeToken(scope: string, token: string): boolean {
  try {
    localStorage.setItem(key(scope), token)
    return true
  } catch {
    return false
  }
}

/** Wie der Rechner dieses Gerät zuletzt nannte und was es darf: nur fürs erste Bild, was gilt, prüft der Rechner. */
const device = v.object({
  label: v.string(),
  control: v.boolean(),
  start: v.boolean(),
  pulls: v.boolean(),
  inbox: v.boolean(),
  served: v.boolean()
})
type StoredDevice = v.InferOutput<typeof device>
const deviceKey = (scope: string): string => key(scope) + '-device'

export function storedDevice(scope: string): StoredDevice | undefined {
  try {
    const read = v.safeParse(device, JSON.parse(localStorage.getItem(deviceKey(scope)) ?? ''))
    return read.success ? read.output : undefined
  } catch {
    return undefined
  }
}

/** Ohne Gerät: vergessen, zusammen mit dem Zugang. */
export function storeDevice(scope: string, value?: StoredDevice): void {
  try {
    if (value) localStorage.setItem(deviceKey(scope), JSON.stringify(v.parse(device, value)))
    else localStorage.removeItem(deviceKey(scope))
  } catch {
    // Behält der Browser nichts, sagt es der Rechner nach dem Neuladen wieder.
  }
}

const NOTIFIES = 'minimap-notifies'

export function storedNotifies(): boolean {
  try {
    return localStorage.getItem(NOTIFIES) === 'true'
  } catch {
    return false
  }
}

export function storeNotifies(on: boolean): void {
  try {
    localStorage.setItem(NOTIFIES, String(on))
  } catch {
    // Behält der Browser nichts, ist es nach dem Neuladen wieder aus.
  }
}
