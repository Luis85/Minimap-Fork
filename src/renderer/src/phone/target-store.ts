/**
 * Die Session, mit der das Eingabefeld außerhalb eines Chats verknüpft ist (remote-control/269). Im `localStorage`: Sie
 * gilt für dieses Gerät, bis man sie löst; mit dem Zugang verschwindet sie.
 */
import * as v from 'valibot'

const target = v.object({
  id: v.string(),
  title: v.string(),
  project: v.string(),
  kind: v.picklist(['native', 'terminal'])
})
export type StoredTarget = v.InferOutput<typeof target>

const KEY = 'minimap-target'

export function storedTarget(): StoredTarget | undefined {
  try {
    const read = v.safeParse(target, JSON.parse(localStorage.getItem(KEY) ?? ''))
    return read.success ? read.output : undefined
  } catch {
    return undefined
  }
}

/** Ohne Angabe: Es ist nichts mehr verknüpft. */
export function storeTarget(value: StoredTarget | undefined): void {
  try {
    if (value) localStorage.setItem(KEY, JSON.stringify(value))
    else localStorage.removeItem(KEY)
  } catch {
    // Behält der Browser nichts, gilt sie bis zum Neuladen.
  }
}
