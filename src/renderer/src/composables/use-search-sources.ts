import { computed, type ComputedRef } from 'vue'
import { api } from '../app/api'
import type { SearchGroup, SearchHit, SearchSource } from '../search/app-search'
import { actionSource } from '../search/sources/actions'
import { textSource } from '../search/sources/text'
import { useAppCommandsStore } from '../stores/app-commands'
import { useEnvironmentStore } from '../stores/environment'
import { useStartupStore } from '../stores/startup'
import { useViewStore } from '../stores/view'
import { useWorkspaceSwitcherStore } from '../stores/workspace-switcher'
import { useEnvironmentSearchSources } from './use-environment-search-sources'
import { useFileSource } from './use-file-source'
import { useMessages } from './use-i18n'
import { useRecentSearch } from './use-recent-search'
import { showWorkspaceSwitcher } from './use-workspace-switcher'
import { useTextSearchRun } from './use-text-search'

/** Was die Suche aus den Stores bekommt: ihre Quellen und was sie ohne Eingabe zeigt. */
export interface SearchSources {
  /** Die Quellen dieses Fensters; auf der Startseite nur die Aktionen (Q26). */
  sources: ComputedRef<readonly SearchSource[]>
  inEnvironment: ComputedRef<boolean>
  /** Die Schnellaktionen über allem, ohne Eingabe (Q4). */
  quick(): SearchHit[]
  /** Je Kategorie, was zuletzt verwendet wurde (Q24); auf der Startseite die Ordner (Q26). */
  recent(): SearchGroup[]
  /** Wer einen Treffer aus `recent` öffnet; für Treffer einer Quelle `undefined`. */
  recentOpener(hit: SearchHit): Pick<SearchSource, 'open'> | undefined
  /** Nach dem Öffnen über die Suche: zählt, wo kein Store es selbst meldet (suche/05). */
  noteOpened(hit: SearchHit): void
}

/**
 * Das Register der Quellen (Q32): Hier bekommt jede Quelle ihre Daten aus den
 * Stores, die Quelle selbst ist ein reines Modul unter `search/sources/`. Eine
 * neue Quelle ist dort eine Datei und hier eine Zeile in `sources`.
 */
export function useSearchSources(): SearchSources {
  const t = useMessages()
  const environments = useEnvironmentStore()
  const startup = useStartupStore()
  const switcher = useWorkspaceSwitcherStore()
  const commands = useAppCommandsStore()
  const view = useViewStore()
  const inEnvironment = computed(() => !!environments.environment)
  const recentSearch = useRecentSearch(inEnvironment, () => environments.environment?.path)

  const actions = computed(() =>
    actionSource({
      messages: t.value,
      state: {
        host: api.host.id,
        inEnvironment: inEnvironment.value,
        claudeReady: startup.claude?.state === 'ok',
        // Ob eine Aufzeichnung läuft, weiß nur der Hauptprozess; er prüft beim Ausführen.
        recording: false
      },
      fileOpen: view.activeFile !== undefined,
      // Die Suche ist schon zu: Der Fokus ist zurück beim Auslöser.
      ui: inEnvironment.value
        ? {
            'workspace-switcher': () => showWorkspaceSwitcher(switcher, document.activeElement)
          }
        : {},
      run: commands.run
    })
  )

  // Kein reaktiver Zustand: Der Index der Dateien gehört zu dieser Suche (suche/04).
  const files = useFileSource(inEnvironment.value)

  // Fundstellen im Ordner (suche/06): ripgrep im Hauptprozess, Tickets nach dem Board.
  const text = textSource({
    run: useTextSearchRun(),
    links: () => import('./use-text-links').then(({ textLinks }) => textLinks())
  })

  // Die Quellen einer Umgebung kommen hinter `inEnvironment` dazu (suche/03–06).
  // suche/03: Sessions, Tickets, Chats, Worktrees und Terminals.
  const environmentSources = useEnvironmentSearchSources()
  const sources = computed<readonly SearchSource[]>(() => [
    actions.value,
    ...(inEnvironment.value ? [...environmentSources, ...(files ? [files] : []), text] : [recentSearch.folders.value])
  ])

  return {
    sources,
    inEnvironment,
    quick: () => actions.value.quick(),
    recent: () => recentSearch.groups(),
    recentOpener: (hit) => recentSearch.opener(hit),
    noteOpened: (hit) => recentSearch.noteOpened(hit)
  }
}
