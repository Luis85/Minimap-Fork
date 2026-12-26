/**
 * Das gewählte Projekt und die Projekte des Rechners (remote-control/83, 208). Die Wahl auf der Startseite gilt für Chats, Inbox, Backlog, Agenten
 * und neue Chats und bleibt auf diesem Gerät. Ein geschlossenes Projekt öffnet der Rechner, sobald man es wählt.
 */
import {
  computed,
  inject,
  onScopeDispose,
  provide,
  ref,
  shallowRef,
  watch,
  type ComputedRef,
  type InjectionKey
} from 'vue'
import type { RemoteKnownProject } from '../../../../shared/remote/projects'
import { listKnownProjects, openProject, type ProjectProblem } from '../api/projects'
import { storedProject, storeProject } from '../defaults-store'
import { useConnection } from './use-connection'
import { useRepeat } from './use-repeat'

const EVERY_MS = 30_000
interface OpenProjects {
  /** Ändert sich, sobald ein Projekt auf- oder zugeht. */
  open: ComputedRef<string>
  /** Der Name dessen, das gerade aufgeht. */
  opening: ComputedRef<string | undefined>
  /** Was mit einem aufgegangenen Projekt neu zu lesen ist, bevor es als offen gilt; solange der Aufrufer lebt. */
  follow(read: () => Promise<void>): void
}
const key: InjectionKey<OpenProjects> = Symbol('open-projects')

interface Lists {
  /** Ob Chats des Projekts noch dastehen wie bei einem geschlossenen. */
  outdated(name: string): boolean
  /** Liest die Listen neu; `true`, sobald die neuen Chats dastehen. */
  renew(): Promise<boolean>
}

export function provideProjects({ outdated, renew }: Lists) {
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
  const followers = new Set<() => Promise<void>>()
  /** Öffnet es, falls es zu ist, und liest danach seine Chats: Erst dann gilt es als offen (216). */
  async function bring({ id, closed: shut }: RemoteKnownProject): Promise<ProjectProblem | undefined> {
    const reason = shut ? await openProject(send, id) : undefined
    if (reason) return reason
    if (!(await renew())) return 'unread'
    await Promise.all([...followers].map((read) => read()))
    return undefined
  }
  /** Leer: alle. `false`: Das Projekt ließ sich nicht öffnen oder lesen, und die Wahl bleibt, wie sie war. */
  async function choose(id: string): Promise<boolean> {
    if (opening.value) return false
    problem.value = undefined
    const project = known.value?.find((one) => one.id === id)
    if (!project) return settle('')
    if (!project.closed && !outdated(project.name)) return settle(project.name)
    opening.value = id
    const reason = await bring(project)
    if (paired.value) await refresh()
    opening.value = undefined
    if (!paired.value) return false
    if (reason) problem.value = { id, reason }
    return !reason && settle(project.name)
  }
  /** Geht ohne Wahl in ein offenes Projekt, etwa zu etwas darin. */
  const enter = (project: string): void => void settle(project)
  function reset(): void {
    known.value = undefined
    failed.value = false
    problem.value = undefined
    settle('')
  }
  provide(key, {
    open: computed(() => open.value.map(({ id }) => id).join()),
    opening: computed(() => known.value?.find(({ id }) => id === opening.value)?.name),
    follow(read) {
      followers.add(read)
      onScopeDispose(() => followers.delete(read))
    }
  })
  /** Was die Listen zeigen: das gewählte Projekt, sonst das des Filters. */
  const shown = computed(() => name.value || filter.value)
  return { known, failed, open, closed, name, filter, shown, opening, problem, choose, enter, refresh, reset }
}

/** Ohne `PhoneApp.vue` darüber nichts. */
export const useOpenProjects = (): OpenProjects | undefined => inject(key, undefined)
