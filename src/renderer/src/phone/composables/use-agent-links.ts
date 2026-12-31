/**
 * Die Ziele der Sessions eines Agenten (remote-control/536). Sessions einer anderen Arbeitskopie desselben Projekts haben
 * ihre eigene Projektkennung; jede wird einzeln gelesen, eine nach der anderen: Der Rechner liest dafür Board, Pull
 * Requests und Git. Ein älterer Rechner kennt den Weg nicht: Dann bleibt es leer.
 */
import { computed, shallowRef, watch, onScopeDispose, type Ref } from 'vue'
import type { RemoteRow } from '../../../../shared/remote'
import type { RemoteAgentLink } from '../../../../shared/remote/about'
import { linkKey } from '../../../../shared/sessions/chat-links'
import { readAgentLinks } from '../api/about'
import { useConnection } from './use-connection'

export function useAgentLinks(address: string, rows: Readonly<Ref<readonly RemoteRow[]>>) {
  const { send } = useConnection()
  const links = shallowRef<readonly RemoteAgentLink[]>([])
  const left = new AbortController()
  /** Die Projekte seiner Sessions und welche es sind; nur wenn sich diese Menge ändert, liest es neu, nie bei einem Status. */
  const places = computed(() => [...new Set(rows.value.flatMap(({ projectId, home }) => projectId ?? home ?? []))])
  const watched = computed(() => JSON.stringify([places.value.toSorted(), rows.value.map(({ id }) => id).toSorted()]))
  /** Je Projekt das zuletzt Gelesene: Lässt sich eines gerade nicht lesen, bleibt seines stehen. */
  const known = new Map<string, readonly RemoteAgentLink[]>()
  let [underway, again] = [false, false]
  async function read(): Promise<void> {
    const asked = places.value
    for (const project of asked) {
      const answer = await readAgentLinks(send, project, address, left.signal)
      if (left.signal.aborted) return
      if (!('reason' in answer)) known.set(project, answer.links)
    }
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
  watch(watched, () => void load(), { immediate: true })
  onScopeDispose(() => left.abort())
  return links
}
