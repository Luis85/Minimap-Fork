/**
 * „Weiter, wo du warst“ (remote-control/131): merkt sich, was zuletzt offen stand, und führt mit einem Tipp dorthin zurück.
 * Ob es die Stelle noch gibt, sagt die Liste vom Rechner; bis sie da ist, führt die Zeile nirgendwohin.
 */
import { computed, shallowRef, watch } from 'vue'
import type { Route } from '../route'
import { storedLast, storeLast, type LastPlace } from '../last-store'
import { useConnection } from './use-connection'
import type { useOpened } from './use-opened'
import type { provideProjects } from './use-projects'

type Listed = Parameters<typeof useOpened>[0]
interface Parts extends Pick<Listed, 'rows' | 'pulls' | 'letters'> {
  opened: Pick<ReturnType<typeof useOpened>, 'session' | 'pull' | 'inbox'>
  projects: Pick<ReturnType<typeof provideProjects>, 'known' | 'open' | 'enter'>
  go: (next: Route) => void
}

const placeOf = (kind: LastPlace['kind'], { id, title, project }: Omit<LastPlace, 'kind'>): LastPlace => ({
  ...{ kind, id, title, project }
})

export function useLastPlace({ opened, rows, pulls, letters, projects, go }: Parts) {
  const { paired, device } = useConnection()
  const kept = shallowRef(paired.value ? storedLast() : undefined)
  if (!paired.value) storeLast(undefined)

  const current = computed(() => {
    const { session, pull, inbox } = opened
    if (session.value) return placeOf('session', session.value)
    if (pull.value) return placeOf('pull', pull.value)
    return inbox.value && placeOf('inbox', inbox.value)
  })
  watch(
    () => paired.value && JSON.stringify(current.value),
    () => {
      if (!paired.value) kept.value = undefined
      else if (!current.value) return
      else kept.value = current.value
      storeLast(kept.value)
    },
    { immediate: true }
  )

  const ways: Record<LastPlace['kind'], (id: string) => Route | null | undefined> = {
    session(id) {
      if (!rows.value) return undefined
      const session = rows.value.find((row) => row.id === id)
      return session && !session.closed ? { tab: 'chats', session } : null
    },
    pull(id) {
      if (!device.value.pulls) return null
      const list = pulls()
      const pull = list?.find((row) => row.id === id)
      return list && (pull ? { tab: 'pulls', pull } : null)
    },
    inbox(id) {
      if (!device.value.inbox) return null
      const inbox = letters.value?.find((row) => row.id === id)
      return letters.value && (inbox ? { tab: 'inbox', inbox } : null)
    }
  }
  /** Der Weg zur Stelle; `undefined`, bis ihre Liste da ist, `null`, wenn es sie dort nicht mehr gibt. */
  const way = computed((): Route | null | undefined => {
    if (!kept.value) return null
    return ways[kept.value.kind](kept.value.id)
  })
  /** Die Zeile am Haus; ohne sie steht dort nichts. */
  const last = computed(() => {
    const { known, open } = projects
    if (!kept.value || way.value === null) return undefined
    const { project } = kept.value
    if (known.value && !open.value.some(({ name }) => name === project)) return undefined
    const { session, pull, inbox } = way.value ?? {}
    return { title: (session ?? pull ?? inbox ?? kept.value).title, project, ready: !!known.value && !!way.value }
  })
  /** Über die Liste hinein, damit „Zurück“ erst zu ihr und dann ins Haus führt. */
  function resume(): void {
    const to = way.value
    if (!to || !last.value?.ready) return
    projects.enter(last.value.project)
    go({ tab: to.tab })
    go(to)
  }
  /** Das Haus braucht das Backlog, um die Stelle zu prüfen. */
  const needsPulls = computed(() => kept.value?.kind === 'pull')
  return { last, resume, needsPulls }
}
