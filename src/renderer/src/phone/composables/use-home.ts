/** Womit die Handyseite beginnt (remote-control/29): der Hauptchat eines Projekts, und zwischen welchen man wechselt. */
import { computed, ref, shallowRef, watch, type Ref } from 'vue'
import type { RemoteProject, RemoteRow } from '../../../../shared/remote'
import { listProjects } from '../api/starts'
import type { Route } from '../route'
import { useConnection } from './use-connection'

/** Ein Projekt zur Wahl; `waits`: Sein Hauptchat braucht dich. */
export type HomeProject = RemoteProject & { waits: boolean }

export function useHome(rows: Readonly<Ref<RemoteRow[] | undefined>>, route: Readonly<Ref<Route>>) {
  const { send, device, online } = useConnection()
  const listed = shallowRef<RemoteProject[]>([])
  const picked = ref('')
  const chats = computed(() => rows.value?.filter(({ main }) => main !== undefined) ?? [])
  /** Die offenen Projekte; ohne das Recht zu starten nur die, in denen schon ein Hauptchat besteht. */
  const projects = computed<HomeProject[]>(() => {
    const known = chats.value.map(({ main = '', project }) => ({ id: main, name: project }))
    const waits = new Set(chats.value.filter(({ status }) => status === 'needs-you').map(({ main }) => main))
    return [...new Map([...listed.value, ...known].map((item) => [item.id, item])).values()].map((item) => ({
      ...item,
      waits: waits.has(item.id)
    }))
  })
  /** Das gewählte Projekt, sonst das des letzten Gesprächs, sonst das erste. */
  const project = computed(() => {
    if (projects.value.some(({ id }) => id === picked.value)) return picked.value
    const [last] = [...chats.value].sort((a, b) => (a.quietMs ?? 0) - (b.quietMs ?? 0))
    return last?.main ?? projects.value[0]?.id ?? ''
  })
  /** Der Hauptchat; einen eben begonnenen kennt die Liste noch nicht. */
  const chat = computed(() => {
    const begun = route.value.tab === 'chat' ? route.value.session : undefined
    const found = chats.value.find(({ main }) => main === project.value)
    return found ?? (begun?.main !== undefined && begun.main === project.value ? begun : undefined)
  })
  // Steht das Gespräch einmal da, wechselt es nicht, nur weil in einem anderen Projekt etwas geschah.
  watch([project, rows], ([id, known]) => {
    if (known) picked.value = id
  })
  watch(
    [() => device.value.start && online.value, () => route.value.tab],
    async ([allowed, tab]) => {
      if (!allowed || tab !== 'chat') return
      const read = await listProjects(send)
      if (!('reason' in read)) listed.value = read
    },
    { immediate: true }
  )
  return { projects, project, chat, choose: (id: string) => (picked.value = id) }
}
