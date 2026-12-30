/** Ein Auftrag an einen Check (checks/14): Er gilt der gezeigten Fassung, und danach steht der neue Stand da. */
import { computed, ref } from 'vue'
import type { CheckOrder, RemoteCheck, RemoteCheckOrder } from '../../../../shared/remote/checks'
import { sendCheckOrder, type CheckOutcome } from '../api/checks'
import { useConnection } from './use-connection'
import { usePhone } from './use-phone'
import { useRemoteText } from './use-remote-text'

export function useCheckOrder(project: string) {
  const { send } = useConnection()
  const { checks } = usePhone()
  const t = useRemoteText()
  const busy = ref(false)
  const problem = ref<Exclude<CheckOutcome, 'done'>>()

  /** `seen`: der gezeigte Inhalt, wenn er freigegeben wird; `events`: wann er von selbst startet. Wer das ruft, hat schon nachgefragt, wo es nötig ist. */
  async function give(
    { name, workflow: { version } }: Pick<RemoteCheck, 'name' | 'workflow'>,
    order: CheckOrder,
    more: Pick<RemoteCheckOrder, 'seen' | 'events'> = {}
  ): Promise<boolean> {
    if (busy.value) return false
    busy.value = true
    problem.value = undefined
    const asked = order === 'switch-on' || order === 'approve'
    const outcome = await sendCheckOrder(send, {
      ...{ project, name, version, order },
      ...(asked && { confirmed: true as const }),
      ...more
    })
    await checks.refresh()
    busy.value = false
    if (outcome !== 'done') problem.value = outcome
    return outcome === 'done'
  }
  const understood = (): void => void (problem.value = undefined)
  return { busy, give, understood, notice: computed(() => problem.value && t.value.checks.problems[problem.value]) }
}
