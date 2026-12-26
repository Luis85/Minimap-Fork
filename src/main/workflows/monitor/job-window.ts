/**
 * Der Platz eines Auftrags (workflow-board/78): die offene Umgebung und, wenn er eines braucht, ein Fenster. Kein Aufrufer
 * reicht eines herein: Sagt der Ausführer `needsWindow`, nimmt der Auftrag beim Start eines der Umgebung, gleich wer den
 * Lauf startete, und bleibt bei ihm. Ohne Fenster beginnt er nicht, und der Lauf hält mit dem Grund `window`.
 */
import type { EngineCommand } from '../../../shared/workflows/engine'
import type { WorkflowRun } from '../../../shared/workflows/journal'
import type { WindowConnection } from '../../ports/connection'
import type { WorkflowOutcome } from '../executor'

/** Die Fenster der Umgebung. */
export interface RunWindows {
  /** Ein Fenster, das die Umgebung zeigt, wenn möglich ein geladenes. */
  current(): WindowConnection | undefined
  /** Ob dieses Fenster sie noch zeigt. */
  shows(page: WindowConnection): boolean
}

export interface RunPlaces {
  /** Ob die Umgebung offen ist, mit Fenster oder ohne (workflow-board/77); ohne Angabe ja. */
  owns?: (() => boolean) | undefined
  /** Fehlt es, hängt kein Auftrag an einem Fenster. */
  windows?: RunWindows | undefined
}

export type JobPlace = ReturnType<typeof jobPlace>

export function jobPlace(
  { owns, windows }: RunPlaces,
  { unattended }: Pick<WorkflowRun, 'unattended'>,
  { kind }: Pick<EngineCommand, 'kind'>,
  needed: boolean
) {
  const page = needed ? windows?.current() : undefined
  /** Vor dem Senden wartet ein unbeaufsichtigter Schritt auf seinen Platz, statt zu scheitern (workflows/74). */
  const waits = !!unattended && kind === 'execute'
  const lost: WorkflowOutcome = waits ? { kind: 'reject', blockedBy: 'window' } : { kind: 'unknown' }
  const without = () => needed && !!windows && !(page && windows.shows(page))
  let missed = false
  /** Die Umgebung ist zu, oder das Fenster des Auftrags fehlt oder fehlte zwischendurch: Was dann abgewiesen wurde, lag daran. */
  const gone = () => (missed ||= owns?.() === false || without())
  return {
    needed,
    page,
    waits,
    gone,
    /** Womit der Auftrag endet, wenn ihm der Platz vor dem Senden verloren geht. */
    lost,
    /** Ob das Recht noch gilt und das Fenster noch da ist. */
    async permits(check: () => Promise<boolean>): Promise<boolean> {
      const permitted = await check()
      return !((needed || !permitted) && gone()) && permitted
    },
    /** Ging das Fenster mitten im Auftrag verloren, ist offen, was er bewirkte: weder erledigt noch gescheitert. */
    outcome(value: WorkflowOutcome): WorkflowOutcome {
      const settled = value.kind === 'complete' || (value.kind === 'fail' && !value.blockedBy)
      return needed && !waits && settled && gone() ? { kind: 'unknown' } : value
    }
  }
}

/** Mit welchem Grund der Lauf hält, wenn der Auftrag ohne seinen Platz nicht begann. */
export const heldBefore = ({ waits, needed }: Pick<JobPlace, 'waits' | 'needed'>) =>
  waits || needed ? ('window' as const) : ('denied' as const)
