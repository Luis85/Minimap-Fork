import { computed } from 'vue'
import { isComplete, type Build } from '../sessions/start-steps'

/**
 * Was das Terminal einer Session aus ihrem Aufbau liest (`useTerminalsStore().builds`, technik/249).
 * Das Terminal ist erst zu sehen, wenn sein Bild steht (`shown`); bis dahin zeigt die Ansicht die
 * Schritte des Aufbaus (`StartSteps.vue`). `restartBlocked`: Der Helfer bleibt bis zum
 * ausdrücklichen „Neu verbinden“ aus (terminal/39).
 */
export function useSessionBuild(build: () => Build | undefined) {
  const shown = computed(() => {
    const current = build()
    return !current || isComplete(current)
  })
  const restartBlocked = computed(() => build()?.restartBlocked)
  return { shown, restartBlocked }
}
