/**
 * Die Ziele der Sessions eines Agenten (remote-control/536). Sessions einer anderen Arbeitskopie desselben Projekts haben
 * ihre eigene Projektkennung; jede wird einzeln gelesen, eine nach der anderen: Der Rechner liest dafür Board, Pull
 * Requests und Git. Ein älterer Rechner kennt den Weg nicht: Dann bleibt es leer. Neu liest es, wenn andere Sessions da
 * sind, beim Zurückkehren zur Seite und nach dem Ende eines Laufs, dies höchstens einmal je `PAUSE_MS`.
 */
import { computed, ref, shallowRef, watch, onScopeDispose, type Ref } from 'vue'
import type { RemoteRow } from '../../../../shared/remote'
import type { RemoteAgentLink } from '../../../../shared/remote/about'
import { linkKey } from '../../../../shared/sessions/chat-links'
import { readAgentLinks } from '../api/about'
import { useConnection } from './use-connection'
import { useReturn } from './use-return'

const PAUSE_MS = 60_000

export function useAgentLinks(address: string, rows: Readonly<Ref<readonly RemoteRow[]>>) {
  const { send } = useConnection()
  const links = shallowRef<readonly RemoteAgentLink[]>([])
  const left = new AbortController()
  /** Von einem seiner Projekte ist noch nichts gelesen, und der letzte Versuch scheiterte. */
  const failed = ref(false)
  /** Die Projekte seiner Sessions und welche es sind; ändert sich diese Menge, liest es neu. */
  const places = computed(() => [...new Set(rows.value.flatMap(({ projectId, home }) => projectId ?? home ?? []))])
  const watched = computed(() => JSON.stringify([places.value.toSorted(), rows.value.map(({ id }) => id).toSorted()]))
  /** Je Projekt das zuletzt Gelesene: Lässt sich eines gerade nicht lesen, bleibt seines stehen. */
  const known = new Map<string, readonly RemoteAgentLink[]>()
  let [underway, again] = [false, false]
  let readAt = 0
  let next: ReturnType<typeof setTimeout> | undefined
  async function read(): Promise<void> {
    const asked = places.value
    let missing = false
    readAt = Date.now()
    for (const project of asked) {
      const answer = await readAgentLinks(send, project, address, left.signal)
      if (left.signal.aborted) return
      if (!('reason' in answer)) known.set(project, answer.links)
      else if (answer.reason !== 'gone' && !known.has(project)) missing = true
    }
    failed.value = missing
    const found = asked.flatMap((project) => known.get(project) ?? [])
    links.value = [...new Map(found.map((one) => [linkKey(one), one])).values()]
  }
  /** Höchstens ein Durchgang zugleich; was dazwischen kommt, holt genau einer danach. */
  async function load(): Promise<void> {
    again = true
    if (underway) return
    underway = true
    while (again && !left.signal.aborted) {
      again = false
      await read()
    }
    underway = false
  }
  const busy = computed(() =>
    rows.value.flatMap(({ id, status }) => (status === 'running' || status === 'needs-you' ? [id] : []))
  )
  watch(busy, (now, before) => {
    if (next !== undefined || before.every((id) => now.includes(id))) return
    next = setTimeout(
      () => {
        next = undefined
        void load()
      },
      Math.max(0, readAt + PAUSE_MS - Date.now())
    )
  })
  watch(watched, () => void load(), { immediate: true })
  useReturn(() => void load())
  onScopeDispose(() => {
    left.abort()
    clearTimeout(next)
  })
  return { links, failed, load }
}
