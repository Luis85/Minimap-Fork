/**
 * Die Unterhaltungen der Inbox, auch wenn ihr Reiter nicht offen ist: für die Zahl daran und für Meldungen. Steht die
 * Liste da, sieht das Handy öfter nach.
 */
import { reactive, computed, ref, shallowRef, watch } from 'vue'
import type { RemoteInboxList } from '../../../../shared/remote/inbox'
import type { ChatProject } from '../inbox/agent-chats'
import {
  storedAgents,
  storeAgents,
  storedAgentView,
  storeAgentView,
  storedPlaces,
  storePlaces,
  type AgentPlacement
} from '../defaults-store'
import { listInboxWithPhotos } from './use-contact-avatars'
import { needsYou } from '../inbox/inbox-list'
import { useConnection } from './use-connection'
import { useNotifications } from './use-notifications'
import { useRepeat } from './use-repeat'

const SHOWN_MS = 15_000
const HIDDEN_MS = 60_000

export function useInbox(shown: () => boolean) {
  const { send, paired, device } = useConnection()
  const { report } = useNotifications()
  /** `undefined`, bis die erste Antwort da ist. */
  const list = shallowRef<RemoteInboxList>()
  /** Der letzte Versuch schlug fehl; eine ältere Liste bleibt stehen. */
  const failed = ref(false)
  const active = (): boolean => paired.value && device.value.inbox

  async function load(): Promise<void> {
    const read = await listInboxWithPhotos(send)
    if (!active()) return
    failed.value = 'reason' in read
    if ('reason' in read) return
    const seen = [...(list.value?.rows ?? []), ...read.rows].map(({ id }) => id)
    report(
      seen,
      read.rows.filter(needsYou).map(({ id }) => id),
      'inbox'
    )
    list.value = read
  }
  const refresh = useRepeat(active, () => (shown() ? SHOWN_MS : HIDDEN_MS), load)
  const rows = computed(() => list.value?.rows)
  const seen = reactive(new Map<string, string>())
  const defaults = reactive(storedAgents())
  function preferred(project?: ChatProject) {
    return project?.contacts?.find((c) => c.address === defaults.get(project.id))
  }
  function prefer(project: string, address?: string) {
    if (address) defaults.set(project, address)
    else defaults.delete(project)
    storeAgents(defaults)
  }
  const places = reactive(storedPlaces())
  function placement(project: string, id: string) {
    return places.get(JSON.stringify([project, id]))
  }
  function arrange(project: string, id: string, value: AgentPlacement | undefined) {
    const key = JSON.stringify([project, id])
    if (value) places.set(key, value)
    else places.delete(key)
    storePlaces(places)
  }
  const byAgent = ref(storedAgentView())
  watch(byAgent, storeAgentView)
  const projects = computed(() =>
    active() ? (list.value?.projects.filter((p) => p.agentChats && p.contacts !== undefined) ?? []) : []
  )
  const showingAgents = computed(() => byAgent.value && projects.value.length > 0)
  return {
    unread: computed(
      () => (rows.value ?? []).filter((row) => !row.archived && row.latest && seen.get(row.id) !== row.latest).length
    ),
    /** Der kurze Weg aus einer lokalen Agentenansicht, auch aus Gruppe und Archiv. */
    toDirectory: shallowRef<() => void>(),
    preferred,
    prefer,
    placement,
    arrange,
    byAgent,
    projects,
    showingAgents,
    seen,
    list,
    rows,
    failed,
    refresh,
    /** So viele Unterhaltungen brauchen dich. */
    count: computed(() => (rows.value ?? []).filter(needsYou).length),
    /** Vergisst alles Gelesene. */
    reset: () => {
      list.value = undefined
      seen.clear()
      defaults.clear()
      storeAgents(defaults)
      places.clear()
      storePlaces(places)
    }
  }
}
