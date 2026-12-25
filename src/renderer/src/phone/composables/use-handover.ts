/** Einen Pull Request dem Autopiloten übergeben oder zurücknehmen: der Auftrag und warum er scheiterte. */
import { ref } from 'vue'
import type { HandoverRefusal } from '../../../../shared/pull-request-handover'
import { handOver } from '../api/pulls'
import { useConnection } from './use-connection'

/** `changed`: liest den Pull Request neu; der Knopf bleibt so lange gesperrt. */
export function useHandover(changed: () => Promise<void>) {
  const { send } = useConnection()
  const running = ref(false)
  const problem = ref<HandoverRefusal>()

  async function hand(pull: string, give: boolean): Promise<void> {
    if (running.value) return
    running.value = true
    problem.value = undefined
    problem.value = await handOver(send, { pull, give })
    await changed()
    running.value = false
  }
  return { running, problem, hand }
}
