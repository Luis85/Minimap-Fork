/**
 * Wo man zuletzt war (remote-control/131): der Chat, Pull Request oder die Unterhaltung, die zuletzt offen stand. Im
 * `localStorage`, damit es den Neustart der installierten App übersteht; mit dem Zugang verschwindet es. Es steht nur da,
 * was die Zeile am Haus nennt.
 */
import * as v from 'valibot'

const lastPlace = v.object({
  kind: v.picklist(['session', 'pull', 'inbox']),
  id: v.string(),
  title: v.string(),
  project: v.string()
})
export type LastPlace = v.InferOutput<typeof lastPlace>

const KEY = 'minimap-last'

export function storedLast(): LastPlace | undefined {
  try {
    const read = v.safeParse(lastPlace, JSON.parse(localStorage.getItem(KEY) ?? ''))
    return read.success ? read.output : undefined
  } catch {
    return undefined
  }
}

/** Ohne Stelle: Es bleibt nichts davon. */
export function storeLast(value: LastPlace | undefined): void {
  try {
    if (value) localStorage.setItem(KEY, JSON.stringify(value))
    else localStorage.removeItem(KEY)
  } catch {
    // Behält der Browser nichts, gilt sie bis zum Neuladen.
  }
}
