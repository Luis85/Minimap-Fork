/** Ein Wecker, den mehrere Zuhörer teilen: Er fasst alle Anstöße innerhalb von `ms` zu einer Meldung zusammen. */
import { createStateSource } from '../page/state-source'

export function createPulse(ms: number) {
  const changes = createStateSource<[]>()
  let timer: ReturnType<typeof setTimeout> | undefined
  return {
    on: changes.on,
    schedule() {
      if (timer !== undefined) return
      timer = setTimeout(() => {
        timer = undefined
        changes.emit()
      }, ms)
    },
    stop: () => clearTimeout(timer)
  }
}
