/**
 * Der Start einer Session. Er lebt so lange wie die Seite, nicht wie das Formular: Wer es verlässt, während der Rechner
 * noch einen Worktree einrichtet, erfährt das Ergebnis trotzdem.
 */
import { ref, shallowRef } from 'vue'
import type { RemoteRow, RemoteStart } from '../../../../shared/remote'
import { startSession, type StartProblem } from '../api/starts'
import { useConnection } from './use-connection'

export function useNewSession(done: (row: RemoteRow) => void) {
  const { send } = useConnection()
  /** Der nicht abgeschickte Auftrag. */
  const prompt = ref('')
  const starting = ref(false)
  const problem = shallowRef<StartProblem>()
  /** Ein Aufruf mit offenem Ausgang: Dieselbe Eingabe fragt mit derselben Kennung nach, statt neu zu beginnen. */
  let open: { order: string; request: string } | undefined
  let run = 0

  async function start(order: Omit<RemoteStart, 'request'>): Promise<void> {
    if (starting.value) return
    const own = ++run
    starting.value = true
    problem.value = undefined
    const key = JSON.stringify(order)
    if (open?.order !== key) open = { order: key, request: crypto.randomUUID() }
    const result = await startSession(send, { ...order, request: open.request })
    if (own !== run) return
    starting.value = false
    if ('row' in result) {
      open = undefined
      prompt.value = ''
      done(result.row)
      return
    }
    if (result.reason !== 'unconfirmed') open = undefined
    problem.value = result
  }

  /** Vergisst alles, etwa wenn das Gerät nicht mehr gekoppelt ist. */
  function reset(): void {
    run++
    open = undefined
    starting.value = false
    problem.value = undefined
    prompt.value = ''
  }
  return { prompt, starting, problem, start, reset }
}
