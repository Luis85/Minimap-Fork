/**
 * Die Laufzeiten der Checks für die Seite (checks/08): die Liste aller und der gewählte mit seinem Verlauf. Gerechnet
 * wird nur hinter `checks.metrics`; hier steht, wann neu gelesen wird.
 */
import { computed, ref, shallowRef, watch } from 'vue'
import { api } from '../app/api'
import { useDomEvent } from './use-dom-event'
import { reportError } from '../errors/report-error'
import { latest } from '../util/latest'

type Answer = Awaited<ReturnType<typeof api.checks.metrics>>
export type CheckMetrics = Extract<Answer, { ok: true }>['value']['checks'][number]
export type CheckRun = NonNullable<CheckMetrics['history']>[number]

export const PERIODS = [7, 30, 90] as const

export function useCheckMetrics(hidden: () => boolean) {
  const days = ref<number>(30)
  const wanted = ref<string>()
  const list = shallowRef<CheckMetrics[]>()
  const detail = shallowRef<CheckMetrics>()
  const unread = ref(false)
  const begin = latest()

  const selected = computed(() => {
    const all = list.value ?? []
    return (all.find(({ name }) => name === wanted.value) ?? all[0])?.name
  })

  async function read(input: { days: number; name?: string }): Promise<CheckMetrics[] | undefined> {
    try {
      const answer = await api.checks.metrics(input)
      return 'reason' in answer ? undefined : answer.value.checks
    } catch (error) {
      reportError('Laufzeiten der Checks', error)
      return undefined
    }
  }

  /** Bis die neue Antwort da ist, bleibt stehen, was die Seite zeigt. */
  async function load() {
    const current = begin()
    const all = await read({ days: days.value })
    if (!current()) return
    unread.value = !all
    if (!all) return
    list.value = all
    const name = selected.value
    const [one] = name === undefined ? [] : ((await read({ days: days.value, name })) ?? [])
    if (!current()) return
    detail.value = one
    unread.value = name !== undefined && !one
  }

  watch(
    [days, wanted, hidden],
    () => {
      if (!hidden()) void load()
    },
    { immediate: true }
  )
  useDomEvent('window', 'focus', () => {
    if (!hidden()) void load()
  })
  const show = (name: string) => (wanted.value = name)
  return { days, list, detail, selected, unread, load, show }
}
