/**
 * Die Pull Requests der offenen Projekte, solange `wanted` gilt. Der Rechner antwortet mit seinem Stand und
 * gleicht ihn, weil jemand fragt, im Hintergrund mit Git und GitHub ab; sein Strom
 * meldet Änderungen an Sessions, nicht an Pull Requests, darum sieht die Liste hier selbst nach.
 */
import { computed, onScopeDispose, reactive, ref, shallowRef, watch } from 'vue'
import type { RemotePull, RemotePullList } from '../../../../shared/remote/pulls'
import { listPulls, syncPulls } from '../api/pulls'
import { isDone, noFilter, type PullFilter } from '../pulls/pull-list'
import {
  agedPulls,
  forgetBacklog,
  forgetPulls,
  storedFilter,
  storedPulls,
  storeFilter,
  storePulls
} from '../pulls-store'
import { useCalm } from './use-calm'
import { useConnection } from './use-connection'
import { usePastPulls } from './use-past-pulls'
import { usePullOrder } from './use-pull-order'
import { useRanking } from './use-ranking'
import { useReturn } from './use-return'

/** Der Rechner gleicht dabei höchstens alle 25 Sekunden ab: Eine Änderung auf GitHub steht so binnen einer Minute da. */
const REFRESH_MS = 15_000

type Ci = NonNullable<RemotePull['ci']>

/** Was an der Liste zu sehen ist, ohne die Zeiten: Sie laufen bei jeder Antwort weiter. */
const looksOf = ({ rows, features, epics }: RemotePullList): string =>
  JSON.stringify([rows, features, epics], (key, value: unknown) =>
    key.endsWith('Ms') && typeof value === 'number' ? 0 : value
  )

/** `wanted`: ob die Liste gebraucht wird; `seen`: ob sie zu sehen ist und ein neuer Stand darum ruhig ankommen muss. */
export function usePulls(wanted: (view: PullFilter['view']) => boolean, seen: () => boolean = () => false) {
  const { send, paired } = useConnection()
  /** Filter und Sortierung; sie bleiben auf diesem Gerät. */
  const filter = shallowRef<PullFilter>(paired.value ? storedFilter() : noFilter())
  const answer = shallowRef<{ list: RemotePullList; at: number }>()
  if (paired.value) recall()
  /** CI aus geladenen Einzelheiten, je Pull Request, mit dem Zeitpunkt. */
  const checked = reactive(new Map<string, { ci: Ci; at: number }>())
  /** Bis der Rechner antwortet, steht der letzte Stand dieses Geräts da, um die Zeit seitdem gealtert. */
  function recall(): void {
    const kept = storedPulls()
    const at = Date.now()
    if (kept) answer.value = { list: agedPulls(kept.list, at - kept.at), at }
  }
  /** `undefined`, bis die erste Liste da ist. CI aus Einzelheiten gilt, bis der Rechner danach wieder abgleicht. */
  const list = computed<RemotePullList | undefined>(() => {
    if (!answer.value) return undefined
    const { list: read, at } = answer.value
    const synced = new Map(read.projects.map(({ name, syncedMs }) => [name, at - (syncedMs ?? Infinity)]))
    const rows = read.rows.map((row) => {
      const newer = checked.get(row.id)
      return newer && newer.at > (synced.get(row.project) ?? -Infinity) ? { ...row, ci: newer.ci } : row
    })
    return ranking.withRanks({ ...read, rows: order.withPlaces(rows) })
  })
  /** Die Zeilen, wie der Rechner sie zuletzt schickte; sie ändern sich nur mit einer neuen Antwort. */
  const read = () => answer.value?.list.rows
  /** Der letzte Versuch schlug fehl; eine ältere Liste bleibt stehen. */
  const failed = ref(false)
  /** Der Rechner hat seit dem Öffnen oder der Rückkehr geantwortet; bis dahin steht der letzte Stand da. */
  const fresh = ref(false)
  /** Eine Abfrage läuft, gleich wer sie wollte. */
  const loading = ref(false)
  /** Zählt die Antworten, mit denen die Liste anders aussieht. */
  const arrived = ref(0)
  const calm = useCalm()
  let disposed = false
  let next: ReturnType<typeof setTimeout> | undefined
  let running: Promise<void> | undefined
  const active = (): boolean => !disposed && paired.value && wanted(filter.value.view)

  const past = usePastPulls(() => active() && isDone(filter.value))

  async function load(): Promise<void> {
    loading.value = true
    const byFeature = filter.value.view === 'features'
    const read = await listPulls(send, byFeature)
    const at = Date.now()
    const gone = 'reason' in read
    if (!gone && active() && seen() && answer.value) await calm()
    if (active()) {
      // Ohne Features ist die Ansicht dafür nicht gelesen, die Arbeit schon.
      failed.value = gone || (byFeature && !!read.projects.length && !read.features)
      if (!gone) take(read, at)
      next = setTimeout(() => void refresh(), REFRESH_MS)
    }
    running = undefined
    loading.value = false
  }
  function take(read: RemotePullList, at: number): void {
    // Wer eben wechselte, sieht die Features von vorhin weiter, bis neue da sind.
    const { epics, features } = answer.value?.list ?? {}
    const list = { ...(epics && { epics }), ...(features && { features }), ...read }
    if (seen() && answer.value && looksOf(answer.value.list) !== looksOf(list)) arrived.value++
    fresh.value = true
    answer.value = { list, at }
    storePulls(answer.value)
  }
  function refresh(): Promise<void> {
    clearTimeout(next)
    return (running ??= load())
  }

  const order = usePullOrder(
    send,
    read,
    () => running,
    (arranged) => {
      const now = answer.value
      if (now && arranged) answer.value = { ...now, list: { ...now.list, rows: arranged(now.list.rows) } }
      if (active()) void refresh()
    }
  )

  const ranking = useRanking(
    send,
    () => answer.value?.list,
    () => running,
    (ranked) => {
      const now = answer.value
      if (now && ranked) answer.value = { ...now, list: ranked(now.list) }
      if (active()) void refresh()
    }
  )

  /** Jemand will den neuesten Stand jetzt. */
  const syncing = ref(false)
  async function sync(): Promise<void> {
    if (syncing.value) return
    syncing.value = true
    await syncPulls(send)
    // Eine Liste, die schon unterwegs war, kennt den neuen Stand vielleicht noch nicht.
    await running
    if (active()) await Promise.all([refresh(), past.renew()])
    syncing.value = false
  }

  /** Jemand kommt zur Liste zurück: Sie ist um die Zeit seitdem gealtert und gilt, bis die neue da ist. */
  function again(): void {
    const at = Date.now()
    if (answer.value) answer.value = { list: agedPulls(answer.value.list, at - answer.value.at), at }
    fresh.value = false
    void refresh()
  }
  watch(
    active,
    (on) => {
      if (on) again()
      else clearTimeout(next)
    },
    { immediate: true }
  )
  useReturn(() => {
    if (active()) again()
  })
  onScopeDispose(() => {
    disposed = true
    clearTimeout(next)
  })
  /** Merkt sich, was die Einzelheiten eines Pull Requests eben zur CI sagten. */
  function noteCi(id: string, ci: Ci): void {
    checked.set(id, { ci, at: Date.now() })
  }
  /** Vergisst alles Gelesene; Filter und Sortierung gelten weiter. */
  function reset(): void {
    answer.value = undefined
    fresh.value = false
    checked.clear()
    order.forget()
    ranking.forget()
    past.reset()
    forgetPulls()
  }
  /** Das Gerät ist abgemeldet: Auch die Wahl des Filters ist weg. */
  function forget(): void {
    reset()
    filter.value = noFilter()
    forgetBacklog()
  }
  function choose(next: PullFilter): void {
    const more = next.view === 'features' && filter.value.view !== 'features'
    filter.value = next
    storeFilter(next)
    // Eine Liste, die schon unterwegs ist, nennt die Features vielleicht nicht.
    if (more && active()) void Promise.resolve(running).then(() => (active() ? refresh() : undefined))
  }
  return {
    list,
    past,
    filter,
    choose,
    read,
    failed,
    fresh,
    refresh,
    arrived,
    loading,
    syncing,
    sync,
    arrange: order.arrange,
    rank: ranking.rank,
    noteCi,
    reset,
    forget
  }
}
