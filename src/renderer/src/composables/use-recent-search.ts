/**
 * „Zuletzt verwendet“ für die Suche (suche/05, Q4, Q24, Q26): lädt die Liste
 * beim Öffnen der Suche und löst ihre Einträge gegen die Quellen auf. Sessions,
 * Tickets und Chats öffnet die Suche über ihre Quelle; Dateien öffnet diese Datei
 * selbst. Auf der Startseite sind es die zuletzt geöffneten Ordner.
 */
import type { ComputedRef } from 'vue'
import { api } from '../app/api'
import { reportError } from '../errors/report-error'
import type { SearchGroup, SearchHit, SearchSource } from '../search/app-search'
import { folderSource } from '../search/sources/folders'
import { openedViaSearch, recentGroups, type RecentHitsOf } from '../search/sources/recent'
import { useRecentItemsStore } from '../stores/recent-items'
import { useFileOpener } from './use-file-source'

interface RecentSearch {
  /** Die Quelle der Ordner auf der Startseite. */
  folders: SearchSource
  /** Ohne Eingabe: je Kategorie die zuletzt verwendeten, auf der Startseite die Ordner. */
  groups(): SearchGroup[]
  /** Wer eine Datei aus `groups` öffnet; für andere Treffer `undefined`, sie öffnet ihre Quelle. */
  opener(hit: SearchHit): Pick<SearchSource, 'open'> | undefined
  /** Ein über die Suche geöffneter Treffer zählt, wo kein Store es selbst meldet (Aktionen). */
  noteOpened(hit: SearchHit): void
}

export function useRecentSearch(
  inEnvironment: ComputedRef<boolean>,
  environment: () => string | undefined,
  hitsOf: RecentHitsOf
): RecentSearch {
  const recent = useRecentItemsStore()
  const openFile = useFileOpener()
  /** Die Dateien aus `groups`: Nur sie öffnet diese Datei selbst. */
  const own = new WeakSet<SearchHit>()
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
      const groups = recentGroups(recent.items, hitsOf)
      for (const hit of groups.find(({ id }) => id === 'files')?.hits ?? []) own.add(hit)
      return groups
    },
    opener: (hit) => (own.has(hit) ? { open: (chosen, mode) => openFile(chosen.id, mode) } : undefined),
    noteOpened: (hit) => {
      const opened = openedViaSearch(hit)
      if (opened && inEnvironment.value) recent.note(opened.kind, opened.id)
    }
  }
}
