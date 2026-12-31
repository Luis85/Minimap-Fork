/**
 * Die Ziele der Sessions eines Agenten (remote-control/536). Sessions einer anderen Arbeitskopie desselben Projekts haben
 * ihre eigene Projektkennung; jede wird einzeln gelesen. Ein älterer Rechner kennt den Weg nicht: Dann bleibt es leer.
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
  /** Die Projekte seiner Sessions und welche es sind; nur wenn sich das ändert, liest es neu. */
  const places = computed(() => [...new Set(rows.value.flatMap(({ projectId, home }) => projectId ?? home ?? []))])
  const watched = computed(() => JSON.stringify([places.value, rows.value.map(({ id, status }) => [id, status])]))
  let asked = 0
  async function load(): Promise<void> {
    const turn = ++asked
    const read = await Promise.all(places.value.map((project) => readAgentLinks(send, project, address, left.signal)))
    if (left.signal.aborted || turn !== asked) return
    const found = read.flatMap((one) => ('reason' in one ? [] : one.links))
    // Ließ sich gerade nichts lesen, bleibt das Gelesene stehen.
    if (!found.length && read.some((one) => 'reason' in one)) return
    links.value = [...new Map(found.map((one) => [linkKey(one), one])).values()]
  }
  watch(watched, () => void load(), { immediate: true })
  onScopeDispose(() => left.abort())
  return links
}
