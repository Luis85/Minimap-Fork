/**
 * Das gewählte Projekt und die Projekte des Rechners (remote-control/83, 208). Die Wahl auf der Startseite gilt für Chats, Inbox, Backlog, Agenten
 * und neue Chats und bleibt auf diesem Gerät. Ein geschlossenes Projekt öffnet der Rechner, sobald man es wählt.
 */
import { computed, inject, provide, ref, shallowRef, watch, type ComputedRef, type InjectionKey } from 'vue'
import type { RemoteKnownProject } from '../../../../shared/remote/projects'
import { listKnownProjects, openProject, type ProjectProblem } from '../api/projects'
import { storedProject, storeProject } from '../defaults-store'
import { useConnection } from './use-connection'
import { useRepeat } from './use-repeat'

const EVERY_MS = 30_000
const key: InjectionKey<ComputedRef<string>> = Symbol('open-projects')

/** `opened`: Am Rechner ist ein Projekt aufgegangen; die Listen sind neu zu lesen. */
export function provideProjects(opened: () => void) {
  const { send, paired, device } = useConnection()
  /** `undefined`, bis die erste Antwort da ist. */
  const known = shallowRef<RemoteKnownProject[]>()
  const failed = ref(false)
  const kept = ref(storedProject())
  /** Der Name; leer sind es alle. Die Listen filtern danach, darum gilt die Wahl auch für ein anderes mit diesem Namen. */
  const name = computed({
    get: () => kept.value,
    set(value) {
      kept.value = value
      storeProject(value)
    }
  })
  /** Unter „Alle Projekte“ der Filter über den Listen, für alle derselbe; er endet mit der nächsten Wahl. */
  const filter = ref('')
  /** Die Kennung dessen, das der Rechner gerade öffnet. */
  const opening = ref<string>()
  const problem = ref<{ id: string; reason: ProjectProblem }>()
  const open = computed(() => (known.value ?? []).filter(({ closed }) => !closed))
  const closed = computed(() => (known.value ?? []).filter((project) => project.closed))

  const refresh = useRepeat(
    () => paired.value,
    () => EVERY_MS,
    async () => {
      const read = await listKnownProjects(send)
      if (!paired.value) return
      failed.value = 'reason' in read
      if (!('reason' in read)) known.value = read
    }
  )
  // Die geschlossenen erfährt nur, wer Sessions starten darf.
  watch(
    () => device.value.start,
    () => void refresh()
  )

  function settle(chosen: string): true {
    name.value = chosen
    filter.value = ''
    return true
  }
  /** Leer: alle. `false`: Das Projekt ließ sich nicht öffnen, und die Wahl bleibt, wie sie war. */
  async function choose(id: string): Promise<boolean> {
    if (opening.value) return false
    problem.value = undefined
    const project = known.value?.find((one) => one.id === id)
    if (!project?.closed) return settle(project?.name ?? '')
    opening.value = id
    const reason = await openProject(send, id)
    opening.value = undefined
    if (!paired.value) return false
    if (reason) problem.value = { id, reason }
    await refresh()
    if (reason) return false
    opened()
    return settle(project.name)
  }
  function reset(): void {
    known.value = undefined
    failed.value = false
    problem.value = undefined
    settle('')
  }
  provide(
    key,
    computed(() => open.value.map(({ id }) => id).join())
  )
  /** Was die Listen zeigen: das gewählte Projekt, sonst das des Filters. */
  const shown = computed(() => name.value || filter.value)
  return { known, failed, open, closed, name, filter, shown, opening, problem, choose, refresh, reset }
}

/** Ändert sich, sobald ein Projekt auf- oder zugeht. Ohne `PhoneApp.vue` darüber nichts. */
export const useOpenProjects = (): ComputedRef<string> | undefined => inject(key, undefined)
