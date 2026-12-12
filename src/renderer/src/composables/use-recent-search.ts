/**
 * „Zuletzt verwendet“ für die Suche (suche/05, Q4, Q24, Q26): lädt die Liste
 * beim Öffnen der Suche, löst ihre Einträge gegen die lebenden Stores auf und
 * öffnet sie wie ein Klick auf das Element. Auf der Startseite sind es die
 * zuletzt geöffneten Ordner.
 */
import { computed, type ComputedRef } from 'vue'
import { isClosed } from '../../../shared/workflow/board'
import { api } from '../app/api'
import { reportError } from '../errors/report-error'
import type { OpenMode, SearchGroup, SearchHit, SearchSource } from '../search/app-search'
import { folderSource } from '../search/sources/folders'
import {
  openRecent,
  openedViaSearch,
  recentGroups,
  type RecentLookup,
  type RecentOpeners
} from '../search/sources/recent'
import { sessionStatusWord, statusClass, titleOf } from '../sessions/status'
import { useInboxStore } from '../stores/inbox'
import { useRecentItemsStore } from '../stores/recent-items'
import { useSessionsStore } from '../stores/sessions'
import { useTerminalsStore } from '../stores/terminals'
import { useViewStore } from '../stores/view'
import { useWorkflowNavigationStore } from '../stores/workflow-navigation'
import { useWorkflowStateStore } from '../stores/workflow-state'
import { useItemDetail } from './use-item-detail'
import { useOpenFile } from './use-open-file'

function useRecentLookup(): RecentLookup {
  const sessions = useSessionsStore()
  const state = useWorkflowStateStore()
  const inbox = useInboxStore()
  return {
    session: (id) => {
      const session = sessions.sessions?.find((one) => one.id === id)
      if (!session) return undefined
      const tone = statusClass(session.status)
      return {
        title: titleOf(session),
        dot: tone,
        word: sessionStatusWord(session.status) || undefined,
        tone,
        faded: session.archived
      }
    },
    ticket: (path) => {
      const ticket = state.tickets.find((one) => one.path === path)
      if (!ticket) return undefined
      const context = state.features.find(({ id }) => id === ticket.feature)?.title
      return { title: ticket.title, context, faded: isClosed(ticket) }
    },
    feature: (id) => state.features.find((one) => one.id === id),
    chat: (id) => {
      const thread = inbox.snapshot.threads.find((one) => one.id === id)
      return thread && { title: thread.title, faded: thread.lifecycle === 'archived' }
    }
  }
}

function useRecentOpeners(): RecentOpeners {
  const sessions = useSessionsStore()
  const terminals = useTerminalsStore()
  const view = useViewStore()
  const navigation = useWorkflowNavigationStore()
  const { openSession } = useItemDetail()
  const openFile = useOpenFile()
  return {
    session: (id, mode) => {
      const session = sessions.sessions?.find((one) => one.id === id)
      if (!session) return
      if (mode === 'beside' && view.layout) terminals.openSessionBeside(session.id)
      else void openSession(session)
    },
    ticket: (path) => navigation.openTicket(path),
    feature: (id) => navigation.showBoard(id),
    file: (path, mode) => (mode === 'beside' ? view.showFileBeside(path) : void openFile(path)),
    // Den Chat selbst wählt erst die Store-Aktion „Chat öffnen“ aus suche/03; bis dahin die Inbox.
    chat: () => void view.navigate([{ type: 'park' }, { type: 'page', kind: 'inbox' }])
  }
}

export interface RecentSearch {
  /** Die Quelle der Ordner auf der Startseite. */
  folders: ComputedRef<SearchSource>
  /** Ohne Eingabe: je Kategorie die zuletzt verwendeten, auf der Startseite die Ordner. */
  groups(): SearchGroup[]
  /** Wer einen Treffer aus `groups` öffnet; für andere Treffer `undefined`. */
  opener(hit: SearchHit): Pick<SearchSource, 'open'> | undefined
  /** Ein über die Suche geöffneter Treffer zählt, wo kein Store es selbst meldet (Aktionen, Chats). */
  noteOpened(hit: SearchHit): void
}

export function useRecentSearch(
  inEnvironment: ComputedRef<boolean>,
  environment: () => string | undefined
): RecentSearch {
  const recent = useRecentItemsStore()
  const lookup = useRecentLookup()
  const openers = useRecentOpeners()
  /** Die Treffer aus `groups`: Nur sie öffnet diese Datei selbst. */
  const own = new WeakSet<SearchHit>()
  void recent.load(environment())

  const folders = computed(() =>
    folderSource({
      folders: recent.folders,
      open: (path) => void api.environments.open(path).catch((error) => reportError('Ordner öffnen', error))
    })
  )

  return {
    folders,
    groups: () => {
      if (!inEnvironment.value) {
        const hits = folders.value.search('')
        return hits.length ? [{ id: 'recent', hits }] : []
      }
      const groups = recentGroups(recent.items, lookup)
      for (const hit of groups.flatMap(({ hits }) => hits)) own.add(hit)
      return groups
    },
    opener: (hit) =>
      own.has(hit) ? { open: (chosen: SearchHit, mode: OpenMode) => openRecent(chosen, mode, openers) } : undefined,
    noteOpened: (hit) => {
      const opened = openedViaSearch(hit)
      if (opened && inEnvironment.value) recent.note(opened.kind, opened.id)
    }
  }
}
