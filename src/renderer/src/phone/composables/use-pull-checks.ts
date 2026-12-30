/** Einen eigenen Check eines Pull Requests anlegen, ändern oder löschen (checks/21): der Auftrag und was dabei herauskam. */
import { ref } from 'vue'
import type { PullCheckChange } from '../../../../shared/pr-checks'
import { changePullCheck, type NotChanged } from '../api/pulls'
import { useConnection } from './use-connection'
import { useRemoteText } from './use-remote-text'

/** `changed`: liest den Pull Request neu. */
export function usePullChecks(pull: () => string, changed: () => void) {
  const { send } = useConnection()
  const t = useRemoteText()
  const busy = ref(false)
  const problem = ref<NotChanged>()
  /** Was zuletzt gelang; bleibt stehen, bis der nächste Auftrag beginnt. */
  const said = ref('')

  /** `true`: gespeichert. */
  async function change(order: PullCheckChange, title: string): Promise<boolean> {
    if (busy.value) return false
    busy.value = true
    forget()
    const done = await changePullCheck(send, {
      ...{ pull: pull(), change: order },
      ...(order.kind === 'remove' && { confirmed: true as const })
    })
    busy.value = false
    if ('reason' in done) problem.value = done.reason
    else {
      const words = t.value.pulls.checks
      const text = order.kind === 'remove' ? words.removed(title) : words.saved(title)
      said.value = done.pushed ? text : words.notPushed
    }
    // Auch nach einem Nein: Die Liste zeigt dann, was am Rechner wirklich gilt.
    changed()
    return !('reason' in done)
  }
  function forget(): void {
    problem.value = undefined
    said.value = ''
  }
  return { busy, problem, said, change, forget }
}
