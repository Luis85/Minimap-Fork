/**
 * Chats, Backlog und Inbox zeigen immer genau ein Projekt (remote-control/150): das zuletzt benutzte, solange es am
 * Rechner offen ist und dieses Gerät es sieht. Sonst geht es ins Haus, und ein Satz bittet um die Wahl.
 */
import { computed, watch, type Ref } from 'vue'
import type { RemoteRow } from '../../../../shared/remote'
import type { Route, Tab } from '../route'
import { useConnection } from './use-connection'
import type { useInbox } from './use-inbox'
import type { useLastChat } from './use-last-chat'
import type { useOpened } from './use-opened'
import type { provideProjects } from './use-projects'

/** Die Reiter, deren Liste zu einem Projekt gehört. */
const lists: readonly Tab[] = ['chats', 'pulls', 'inbox']

interface Gate {
  route: Readonly<Ref<Route>>
  opened: Pick<ReturnType<typeof useOpened>, 'session' | 'pull' | 'inbox' | 'detail'>
  rows: Readonly<Ref<RemoteRow[] | undefined>>
  projects: Pick<ReturnType<typeof provideProjects>, 'known' | 'open' | 'name' | 'enter'>
  go: (next: Route) => void
  /** Mit Agentenansicht führt der Reiter zuerst in die Übersicht. */
  inbox: Pick<ReturnType<typeof useInbox>, 'projects' | 'showingAgents' | 'byAgent' | 'toDirectory'>
  /** Der zuletzt offene Chat und der Weg zu ihm. */
  chat: Pick<ReturnType<typeof useLastChat>, 'find' | 'keeping'>
  reopen: (chat: NonNullable<ReturnType<ReturnType<typeof useLastChat>['find']>>) => void
  /** Ins Haus, mit dem Satz; den Namen des Projekts nennt er nie. */
  refuse: () => void
}

export function useProjectGate({ route, opened, rows, projects, go, chat, inbox, reopen, refuse }: Gate) {
  const { paired } = useConnection()
  const { known, open, name, enter } = projects
  const isOpen = (project: string): boolean => open.value.some((one) => one.name === project)
  /** `undefined`: Der Rechner hat noch nicht geantwortet. */
  const usable = computed(() => {
    if (!name.value) return false
    return known.value && isOpen(name.value)
  })
  /** Das Projekt des Geöffneten. */
  const at = computed(() => (opened.session.value ?? opened.pull.value ?? opened.inbox.value)?.project)
  /** Dieses war hier schon offen: Schließt es, während man darin liest, bleibt seine Liste stehen. */
  let confirmed = ''

  function check(): void {
    if (!paired.value) return
    if (usable.value) confirmed = name.value
    if (usable.value !== false || !lists.includes(route.value.tab)) return
    // Eine Benachrichtigung oder das Neuladen führte direkt hierher: Dann ist dessen Projekt gewählt.
    if (at.value !== undefined) {
      if (at.value !== name.value && (!name.value || isOpen(at.value))) enter(at.value)
      return
    }
    if (opened.detail.value) return
    if (name.value && confirmed === name.value && rows.value?.some(({ project }) => project === name.value)) return
    refuse()
  }
  watch([paired, usable, at, rows, name, route], check, { immediate: true })

  // Die sichtbare Ebene entscheidet, kein Zeitfenster für einen Doppeltipp.
  const chatTab = computed(() => {
    if (!inbox.projects.value.length) return undefined
    const agents = inbox.showingAgents.value
    const overview = route.value.tab === 'chats' && !opened.detail.value && !inbox.toDirectory.value
    return { agents, overview }
  })
  function selectChats(): boolean {
    const state = chatTab.value
    if (!state) return false
    if (state.overview) inbox.byAgent.value = !state.agents
    else {
      inbox.toDirectory.value?.()
      go({ tab: 'chats' })
    }
    return true
  }

  /** Ein Tipp auf einen Reiter. Ohne Agentenansicht bleibt der Rücksprung zum letzten Chat erhalten. */
  function toTab(tab: Tab): void {
    if (lists.includes(tab) && usable.value === false) return refuse()
    if (tab !== 'chats') return chat.keeping(() => go({ tab }))
    if (selectChats()) return
    if (route.value.session) return go({ tab })
    const last = route.value.tab === 'chats' ? undefined : chat.find()
    if (last) reopen(last)
    // Kennt der Rechner ihn gerade nicht, steht die Liste da, und er bleibt gemerkt.
    else chat.keeping(() => go({ tab }))
  }
  return { toTab, chatTab }
}
