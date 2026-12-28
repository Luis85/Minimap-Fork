/** Was das Handy zeigt, während der Rechner eine Session beginnt (remote-control/296). */
import type { StartStep } from '../../remote/start-steps'

const steps: Record<StartStep, string> = {
  checking: 'Auftrag wird geprüft',
  fetching: 'Branch wird geholt',
  folder: 'Arbeitsordner wird angelegt',
  preparing: 'Arbeitsordner wird vorbereitet',
  agent: 'Agent startet'
}

export const remoteStarting = {
  /** Der Name der Liste. */
  label: 'Start der Session',
  steps,
  state: { waiting: 'wartet', running: 'läuft', done: 'fertig', failed: 'gescheitert' },
  /** Der Rechner räumt nach dem Abbruch noch auf. */
  stopping: 'Wird abgebrochen',
  slow: 'Das dauert länger als üblich. Du kannst die Ansicht verlassen.',
  /** Ein zweiter Start, solange der erste noch läuft. */
  busy: 'Ein anderer Chat beginnt gerade. Sende danach noch einmal.'
}
