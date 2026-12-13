/**
 * Zuletzt verwendet je Ordner (suche/05, Q24): eine Datei der App, je Pfad der
 * Umgebung die Liste, das Neueste zuerst, je Art begrenzt. Gelesen wird
 * tolerant: Was nicht zum Schema passt, fällt heraus.
 */
import * as v from 'valibot'
import type { AbsolutePath } from '../../shared/brands'
import { recentItemSchema, withOpened, type RecentItem, type RecentOpened } from '../../shared/recent-items'
import { asObject } from '../../shared/util/as-object'
import { APP_FILES, type AppData } from '../ports/app-data'

/** So viele Ordner behält die Datei; die am längsten unbenutzten fallen heraus. */
export const RECENT_FOLDERS = 50

function itemsOf(stored: unknown): RecentItem[] {
  if (!Array.isArray(stored)) return []
  return stored
    .flatMap((item) => {
      const parsed = v.safeParse(recentItemSchema, item)
      return parsed.success ? [parsed.output] : []
    })
    .sort((a, b) => b.openedAt - a.openedAt)
}

const newestOf = (items: readonly RecentItem[]): number => items[0]?.openedAt ?? 0

/** Die Liste des Ordners, das Neueste zuerst; leer, wenn die Datei fehlt oder nicht lesbar ist. */
export function listRecentItems(data: AppData, environment: AbsolutePath): RecentItem[] {
  try {
    return itemsOf(asObject(data.read(APP_FILES.recentItems))[environment])
  } catch {
    return []
  }
}

/** Merkt, dass im Ordner `opened` geöffnet wurde: vorn in seiner Art, ohne Doppel. */
export function rememberRecentItem(
  data: AppData,
  environment: AbsolutePath,
  opened: RecentOpened,
  now = Date.now()
): void {
  data.update(APP_FILES.recentItems, (current) => {
    const all = asObject(current)
    const items = withOpened(itemsOf(all[environment]), { kind: opened.kind, id: opened.id, openedAt: now })
    const folders = Object.entries(all)
      .filter(([path]) => path !== environment)
      .map(([path, stored]) => [path, itemsOf(stored)] as const)
      .filter(([, list]) => list.length)
      .sort(([, a], [, b]) => newestOf(b) - newestOf(a))
      .slice(0, RECENT_FOLDERS - 1)
    return Object.fromEntries([[environment, items], ...folders])
  })
}
