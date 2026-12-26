/**
 * Port „Workflow-Läufe“ einer Umgebung (workflow-board/77): Läufe lesen, starten und steuern, dazu die Auslöser, die
 * Rechte und die Prüfläufe im Hintergrund. Umgesetzt in `src/main/workflow/runs/`, geholt über `EnvironmentServices`
 * unter `workflowRuns`.
 *
 * Der Dienst entsteht mit der offenen Umgebung, nicht erst beim ersten Aufruf: Sein Monitor liest dann das Laufjournal,
 * stellt unterbrochene Läufe wieder her und tickt, bis die Umgebung schließt, mit Fenster oder ohne. Ist sie nicht offen,
 * antwortet er für den laufenden Aufruf aus dem Journal; es tickt nichts, und kein Auftrag läuft.
 */
import type { OutputOf } from '../../shared/contract/define'
import type {
  CatchUp,
  RunActivation,
  RunControl,
  RunStart,
  ServiceTest,
  StartableAgent,
  workflowRuns
} from '../../shared/contract/workflow-runs'
import type { RepeatInput } from '../../shared/workflow/repeat-check'
import type { WindowConnection } from './connection'
import type { Disposable } from './disposable'

type Answer<Name extends keyof typeof workflowRuns> = Promise<OutputOf<(typeof workflowRuns)[Name]>>

/** Welcher Teil anders ist und seine nächste Revision; der Beobachter liest den Teil neu (architecture/135). */
export interface RunsChange {
  part: 'runs' | 'triggers'
  revision: number
}

export interface WorkflowRuns {
  /** Die Läufe mit ihrem Verbrauch, der jüngste zuerst, dazu die Prüfläufe, die noch auf ihren Start warten. */
  list(): Answer<'list'>
  basis(runId: string, head: string): Answer<'basis'>
  /** Womit ein Auftrag hier gerade starten kann. */
  agents(): readonly StartableAgent[]
  preview(version: { id: string; version: string; file: string }): Answer<'preview'>
  start(input: RunStart, page?: WindowConnection): Answer<'start'>
  control(input: RunControl, page?: WindowConnection): Answer<'control'>
  /** Wiederholt die Prüfung eines Tickets, solange es sie noch so in der Prüfspalte nennt; erteilt nie ein Recht. */
  repeat(input: RepeatInput, page?: WindowConnection): Answer<'repeat'>
  testService(input: ServiceTest, page?: WindowConnection): Answer<'testService'>
  revoke(file: string): Answer<'revoke'>
  saveSecret(name: string, value: string): Answer<'saveSecret'>
  triggers(): Answer<'triggers'>
  activate(input: RunActivation): Answer<'activate'>
  deactivate(file: string): Answer<'deactivate'>
  catchUp(input: CatchUp, page?: WindowConnection): Answer<'catchUp'>
  /** Meldet ab jetzt jeden geänderten Teil. Mit der Umgebung enden die Meldungen; der Beobachter meldet sich selbst ab. */
  watch(changed: (change: RunsChange) => void): Disposable
}
