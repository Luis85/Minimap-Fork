/**
 * Zuletzt verwendet (suche/05, Q24): Was der Nutzer in einem Ordner geöffnet hat,
 * je Art, das Neueste zuerst. Der Hauptprozess führt die Liste je Ordner in den
 * App-Daten; die Suche zeigt sie ohne Eingabe (Q4).
 */
import * as v from 'valibot'

/**
 * Die Arten und was ihre `id` ist: Session die Session-ID, Ticket und Datei der
 * Pfad relativ zur Umgebung, Feature sein Ordnername, Chat die ID des Threads,
 * Aktion die ID des Befehls.
 */
const RECENT_KINDS = ['session', 'ticket', 'feature', 'file', 'chat', 'action'] as const
export type RecentKind = (typeof RECENT_KINDS)[number]

/** So viele merkt sich ein Ordner je Art; die Suche zeigt davon fünf. */
export const RECENT_PER_KIND = 20

/** Eine ID ist ein Pfad oder kürzer. */
const MAX_RECENT_ID = 4_096

export const recentOpenedSchema = v.object({
  kind: v.picklist(RECENT_KINDS),
  id: v.pipe(v.string(), v.nonEmpty(), v.maxLength(MAX_RECENT_ID))
})

/** Was geöffnet wurde. */
export type RecentOpened = v.InferOutput<typeof recentOpenedSchema>

export const recentItemSchema = v.object({ ...recentOpenedSchema.entries, openedAt: v.number() })

/** Ein Eintrag der Liste: was und wann. */
export type RecentItem = v.InferOutput<typeof recentItemSchema>

/** Setzt `opened` an den Anfang seiner Art; die Art behält höchstens `RECENT_PER_KIND`. */
export function withOpened(items: readonly RecentItem[], opened: RecentItem): RecentItem[] {
  const rest = items.filter(({ kind, id }) => kind !== opened.kind || id !== opened.id)
  let ofKind = 1
  return [opened, ...rest.filter(({ kind }) => kind !== opened.kind || ++ofKind <= RECENT_PER_KIND)]
}

/** Von den Arten `kinds` die zuletzt geöffneten, höchstens `limit`; was `find` nicht mehr kennt, fällt still heraus. */
export function newestOf<T>(
  items: readonly RecentItem[],
  kinds: readonly RecentKind[],
  limit: number,
  find: (item: RecentItem) => T | undefined
): T[] {
  const found: T[] = []
  for (const item of [...items].sort((a, b) => b.openedAt - a.openedAt)) {
    if (found.length >= limit) break
    const one = kinds.includes(item.kind) ? find(item) : undefined
    if (one !== undefined) found.push(one)
  }
  return found
}
