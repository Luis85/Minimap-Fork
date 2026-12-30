/** Ein Auftrag an einen Check (checks/14): Er gilt der gezeigten Fassung, und danach steht der neue Stand da. */
import { computed, onScopeDispose, ref } from 'vue'
import type { CheckOrder, RemoteCheck, RemoteCheckOrder } from '../../../../shared/remote/checks'
import { sendCheckOrder, type OrderOutcome } from '../api/checks'
import type { CheckPlace } from '../route'
import { useConnection } from './use-connection'
import { usePhone } from './use-phone'
import { useRemoteText } from './use-remote-text'

/** So lange braucht ein Lauf nach dem Urteil höchstens bis zu seinem Ergebnis. */
const SETTLES_MS = 1500

/** `pull`: Der Check gehört nur zu diesem Pull Request. */
export function useCheckOrder({ project, pull }: Pick<CheckPlace, 'project' | 'pull'>) {
  const { send } = useConnection()
  const { checks } = usePhone()
  const t = useRemoteText()
  const busy = ref(false)
  const problem = ref<Exclude<OrderOutcome, 'done'>>()
  let later: ReturnType<typeof setTimeout> | undefined
  onScopeDispose(() => clearTimeout(later))

  /** `seen`: der gezeigte Inhalt, wenn er freigegeben wird; `events`: wann er von selbst startet; `verdict`: das Urteil über eine Sichtprüfung; `decision`: das über ein Dokument. Wer das ruft, hat schon nachgefragt, wo es nötig ist. */
  async function give(
    { name, workflow: { version } }: { name: string; workflow: Pick<RemoteCheck['workflow'], 'version'> },
    order: CheckOrder,
    more: Pick<RemoteCheckOrder, 'seen' | 'events' | 'verdict' | 'decision'> = {}
  ): Promise<boolean> {
    if (busy.value) return false
    busy.value = true
    problem.value = undefined
    const asked = order === 'switch-on' || order === 'approve' || order === 'judge'
    const outcome = await sendCheckOrder(send, {
      ...{ project, name, version, order },
      ...(pull !== undefined && { pull }),
      ...(asked && { confirmed: true as const }),
      ...more
    })
    await checks.refresh()
    // Der Lauf endet erst kurz nach dem Urteil; sonst stünde bis zum nächsten Lesen „Läuft“ da.
    if (order === 'judge') later = setTimeout(() => void checks.refresh(), SETTLES_MS)
    busy.value = false
    if (outcome !== 'done') problem.value = outcome
    return outcome === 'done'
  }
  const understood = (): void => void (problem.value = undefined)
  return { busy, give, understood, notice: computed(() => problem.value && t.value.checks.problems[problem.value]) }
}
