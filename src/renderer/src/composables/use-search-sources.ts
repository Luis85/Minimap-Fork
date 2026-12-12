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
import { useWorkflowNavigationStore } from '../stores/workflow-navigation'
import { useWorkflowStateStore } from '../stores/workflow-state'
import { useMessages } from './use-i18n'
import { showWorkspaceSwitcher } from './use-workspace-switcher'
import { useOpenFile } from './use-open-file'
import { useTextSearchRun } from './use-text-search'

/** Was die Suche aus den Stores bekommt: ihre Quellen und was sie ohne Eingabe zeigt. */
export interface SearchSources {
  /** Die Quellen dieses Fensters; auf der Startseite nur die Aktionen (Q26). */
  sources: ComputedRef<readonly SearchSource[]>
  inEnvironment: ComputedRef<boolean>
  /** Die Schnellaktionen über allem, ohne Eingabe (Q4). */
  quick(): SearchHit[]
  /** Je Kategorie, was zuletzt verwendet wurde (Q24); füllt suche/05. */
  recent(): SearchGroup[]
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

  // Fundstellen im Ordner (suche/06): ripgrep im Hauptprozess, Tickets nach dem Board.
  const workflow = useWorkflowStateStore()
  const navigation = useWorkflowNavigationStore()
  const openFile = useOpenFile()
  const text = textSource({
    run: useTextSearchRun(),
    ticketOf: (path) => {
      const ticket = workflow.tickets.find((one) => one.path === path)
      const feature = ticket && workflow.features.find(({ id }) => id === ticket.feature)
      return ticket && { number: ticket.number, title: ticket.title, feature: feature?.title ?? ticket.feature }
    },
    showFile: (path, target, mode) => (mode === 'beside' ? view.showFileBeside(path) : void openFile(path, target)),
    openTicket: (path) => navigation.openTicket(path)
  })

  // Die Quellen einer Umgebung kommen hinter `inEnvironment` dazu (suche/03–06).
  const sources = computed<readonly SearchSource[]>(() => [actions.value, ...(inEnvironment.value ? [text] : [])])

  return {
    sources,
    inEnvironment,
    quick: () => actions.value.quick(),
    recent: () => []
  }
}
