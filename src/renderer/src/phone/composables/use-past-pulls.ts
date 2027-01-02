/**
 * Übernommene und geschlossene Pull Requests, die neuesten zuerst (remote-control/321): erst eine Seite, die nächsten beim
 * Rollen. Gefragt wird nur, solange `wanted` gilt; das übrige Backlog wartet darauf nie.
 */
import { ref, shallowRef, watch } from 'vue'
import type { RemotePull, RemotePullList } from '../../../../shared/remote/pulls'
import { listPastPulls } from '../api/pulls'
import { useConnection } from './use-connection'

export function usePastPulls(wanted: () => boolean) {
  const { send } = useConnection()
  /** Ohne ist die erste Seite noch unterwegs. */
  const rows = shallowRef<RemotePull[]>()
  /** Je Projekt, ab wo es weitergeht. */
  const ends = shallowRef<RemotePullList['projects']>([])
  const loading = ref(false)
  const failed = ref(false)
  /** Zählt mit, wenn alles vergessen wird: Was dann noch ankommt, gilt nicht mehr. */
  let round = 0

  async function load(from: number): Promise<void> {
    if (loading.value) return
    const own = round
    loading.value = true
    const page = await listPastPulls(send, from)
    if (own !== round) return
    loading.value = false
    failed.value = 'reason' in page
    if ('reason' in page) return
    const held = rows.value ?? []
    const known = new Set((from ? held : page.rows).map(({ id }) => id))
    const others = (from ? page.rows : held).filter(({ id }) => !known.has(id))
    // Kam vorn etwas dazu, rückt das übrige nur nach hinten: Was schon da ist, bleibt, und das Ende gilt weiter.
    if (from || !held.length) ends.value = page.projects
    rows.value = from ? [...held, ...others] : [...page.rows, ...others]
  }

  /** Ab wo es in diesem Projekt weitergeht. */
  const nextOf = (project: string) => ends.value.find(({ name }) => name === project)?.next
  /** Die nächste Seite dieses Projekts; nach einem Fehlschlag dieselbe noch einmal. */
  function more(project: string): void {
    void load(rows.value ? (nextOf(project) ?? 0) : 0)
  }
  function reset(): void {
    round++
    rows.value = undefined
    ends.value = []
    loading.value = false
    failed.value = false
  }
  watch(wanted, (on) => on && void load(0), { immediate: true })
  return { rows, loading, failed, nextOf, more, renew: () => (wanted() ? load(0) : undefined), reset }
}
