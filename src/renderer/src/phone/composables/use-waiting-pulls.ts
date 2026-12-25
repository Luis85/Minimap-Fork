/**
 * Wie viele Pull Requests auf eine Antwort warten, auch wenn das Backlog nicht offen ist: für die Zahl am Reiter und die
 * Meldung. Der Rechner meldet Pull Requests nicht über seinen Strom, darum fragt das Handy hier selbst nach.
 */
import { computed, onScopeDispose, ref, watch } from 'vue'
import type { RemotePull } from '../../../../shared/remote/pulls'
import { listWaiting } from '../api/pulls'
import { oneAtATime } from '../one-at-a-time'
import { useConnection } from './use-connection'
import { useNotifications } from './use-notifications'
import { useReturn } from './use-return'

const EVERY_MS = 60_000

/** `listed`: die Zeilen der letzten Antwort fürs Backlog; jede neue zählt, dann muss niemand fragen. */
export function useWaitingPulls(listed: () => readonly RemotePull[] | undefined) {
  const { send, paired, device } = useConnection()
  const { report } = useNotifications()
  const waiting = ref<string[]>([])
  let next: ReturnType<typeof setTimeout> | undefined
  let disposed = false
  const active = (): boolean => !disposed && paired.value && device.value.pulls

  function take(ids: string[]): void {
    report([...waiting.value, ...ids], ids)
    waiting.value = ids
  }
  const load = oneAtATime(async () => {
    const read = await listWaiting(send)
    if (active() && !('reason' in read)) take(read.pulls)
  }, active)
  async function look(): Promise<void> {
    clearTimeout(next)
    if (!active()) return
    await load()
    if (active()) next = setTimeout(() => void look(), EVERY_MS)
  }

  watch(
    active,
    (on) => {
      clearTimeout(next)
      if (on) void look()
      else waiting.value = []
    },
    { immediate: true }
  )
  watch(listed, (rows) => {
    if (rows) take(rows.filter(({ handover }) => handover === 'question').map(({ id }) => id))
  })
  useReturn(() => void look())
  onScopeDispose(() => {
    disposed = true
    clearTimeout(next)
  })
  return computed(() => waiting.value.length)
}
