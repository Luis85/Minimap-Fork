/**
 * „Zuletzt verwendet“ für die Suche (suche/05, Q4, Q24, Q26): lädt die Liste
 * beim Öffnen der Suche und löst ihre Einträge gegen die Quellen auf. Jeder
 * Treffer öffnet über seine Quelle, Dateien über „Dateien“. Auf der Startseite
 * sind es die zuletzt geöffneten Ordner.
 */
import type { ComputedRef } from 'vue'
import { api } from '../app/api'
import { reportError } from '../errors/report-error'
import type { SearchGroup, SearchHit, SearchSource } from '../search/app-search'
import { folderSource } from '../search/sources/folders'
import { openedViaSearch, recentGroups, type RecentHitsOf } from '../search/sources/recent'
import { useRecentItemsStore } from '../stores/recent-items'

interface RecentSearch {
  /** Die Quelle der Ordner auf der Startseite. */
  folders: SearchSource
  /** Ohne Eingabe: je Kategorie die zuletzt verwendeten, auf der Startseite die Ordner. */
  groups(): SearchGroup[]
  /** Ein über die Suche geöffneter Treffer zählt, wo kein Store es selbst meldet (Aktionen). */
  noteOpened(hit: SearchHit): void
}

export function useRecentSearch(
  inEnvironment: ComputedRef<boolean>,
  environment: () => string | undefined,
  hitsOf: RecentHitsOf
): RecentSearch {
  const recent = useRecentItemsStore()
  void recent.load(environment())

  const folders = folderSource({
    folders: () => recent.folders,
    open: (path) => void api.environments.open(path).catch((error) => reportError('Ordner öffnen', error))
  })

  return {
    folders,
    groups: () => {
      if (!inEnvironment.value) {
        const hits = folders.search('')
        return hits.length ? [{ id: 'opened', hits }] : []
      }
      return recentGroups(recent.items, hitsOf)
    },
    noteOpened: (hit) => {
      const opened = openedViaSearch(hit)
      if (opened && inEnvironment.value) recent.note(opened.kind, opened.id)
    }
  }
}
