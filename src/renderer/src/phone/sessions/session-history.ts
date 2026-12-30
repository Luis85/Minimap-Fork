/**
 * Der Verlauf einer Session auf dem Handy (remote-control/09): Der Rechner schickt immer nur das Ende,
 * Älteres kommt seitenweise davor. Hier wächst beides zu einem Ausschnitt zusammen.
 */
import type { RemoteHistory } from '../../../../shared/remote'
import type { HistoryEntry } from '../../../../shared/session'

/** Mehr Einträge bleiben nicht stehen, sobald man wieder dem Ende folgt. */
export const KEPT_ENTRIES = 500

export const endOf = ({ from, entries }: RemoteHistory): number => from + entries.length

const joined = <T>(before: T[] | undefined, after: T[] | undefined): T[] | undefined =>
  (before || after) && [...(before ?? []), ...(after ?? [])]

/** Wohin die Verweise beider Teile führen; das Neuere gilt. */
const linksOf = (older: RemoteHistory, newer: RemoteHistory): Pick<RemoteHistory, 'links'> =>
  older.links || newer.links ? { links: { ...older.links, ...newer.links } } : {}

/** Ob eine Frage noch offen ist, weiß nur das frische Ende. */
function settled(entry: HistoryEntry): HistoryEntry {
  return entry.kind === 'tool' && entry.questions ? { ...entry, questions: undefined } : entry
}

/**
 * Das neue Ende hinter dem, was schon dasteht. `undefined`, wenn dazwischen etwas fehlt oder der Verlauf kürzer wurde:
 * Dann gehören beide nicht zusammen.
 */
export function withLatest(held: RemoteHistory, latest: RemoteHistory): RemoteHistory | undefined {
  if (latest.from > endOf(held) || endOf(latest) < endOf(held)) return undefined
  if (latest.from <= held.from) return latest
  return {
    ...latest,
    ...linksOf(held, latest),
    from: held.from,
    entries: [...held.entries.slice(0, latest.from - held.from).map(settled), ...latest.entries],
    turns: joined(
      held.turns?.filter(({ at }) => at <= latest.from),
      latest.turns
    ),
    pictures: joined(
      held.pictures?.filter(({ at }) => at < latest.from),
      latest.pictures
    ),
    pages: joined(
      held.pages?.filter(({ at }) => at <= latest.from),
      latest.pages
    )
  }
}

/** Eine ältere Seite davor. Passt sie nicht mehr an den Anfang, bleibt alles, wie es ist. */
export function withEarlier(held: RemoteHistory, page: RemoteHistory): RemoteHistory {
  if (endOf(page) !== held.from) return held
  return {
    ...held,
    ...linksOf(page, held),
    from: page.from,
    entries: [...page.entries, ...held.entries],
    turns: joined(page.turns, held.turns),
    pictures: joined(page.pictures, held.pictures),
    pages: joined(page.pages, held.pages)
  }
}
