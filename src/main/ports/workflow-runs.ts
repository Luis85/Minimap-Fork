/**
 * Port „Workflow-Läufe“ einer Umgebung (workflow-board/77): Läufe lesen, starten und steuern, dazu die Auslöser, die
 * Rechte und die Prüfläufe im Hintergrund. Umgesetzt in `src/main/workflow/runs/`, geholt über `EnvironmentServices`
 * unter `workflowRuns`.
 *
 * Der Dienst entsteht mit der offenen Umgebung, nicht erst beim ersten Aufruf: Sein Monitor liest dann das Laufjournal,
 * stellt unterbrochene Läufe wieder her und tickt, bis die Umgebung schließt, mit Fenster oder ohne. Ist sie nicht offen,
 * antwortet er für den laufenden Aufruf aus dem Journal; es tickt nichts, und kein Auftrag läuft.
 *
 * Für welche Umgebung und welchen Aufrufer, sagt `services.use` (`ServiceTarget`); ein Fenster nimmt keine Funktion
 * (workflow-board/78). Braucht ein Auftrag eines, sucht ihn sich der Monitor unter denen der Umgebung; ohne hält der Lauf
 * mit `window`. Welche Funktion ein Agent rufen darf, entscheiden die Operationen (workflow-board/88 bis 91). Was aus der
 * Bibliothek kommt, sieht jeder Aufrufer mit seinen Dateien, auch in den Strömen, und den Stapel anderer Ordner sieht nur der Besitzer.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { OutputOf } from '../../shared/contract/define'
import type {
  CatchUp,
  RunActivation,
  RunControl,
  RunGrant,
  ServiceTestStart,
  StartableAgent,
  VersionStart,
  workflowRuns
} from '../../shared/contract/workflow-runs'
import type { RepeatInput } from '../../shared/workflow/repeat-check'
import type { WorkflowRun } from '../../shared/workflows/journal'
import type { StackView } from '../../shared/workflows/autopilots/stack-view'
import type { RunsView, RunsViewChange, TriggersView } from '../../shared/workflows/runs-view'
import type { Disposable } from './disposable'
import type { Feed } from './feed'
import type { GrantRequests } from './grant-requests'

type Answer<Name extends keyof typeof workflowRuns> = Promise<OutputOf<(typeof workflowRuns)[Name]>>

/** Welcher Teil anders ist und seine nächste Revision; der Beobachter liest den Teil neu (architecture/135). */
export interface RunsChange {
  part: 'runs' | 'triggers' | 'requests'
  revision: number
}

interface OlderRuns {
  after?: string | undefined
  /** Nur die Läufe dieses Workflows. */
  workflow?: string | undefined
  limit: number
}

export interface WorkflowRuns {
  /** Ob die Umgebung offen ist; sonst führte einen Auftrag niemand aus. */
  isOpen(): boolean
  /** Die Läufe mit ihrem Verbrauch, der jüngste zuerst, dazu die Prüfläufe, die noch auf ihren Start warten. */
  list(): Answer<'list'>
  basis(runId: string, head: string): Answer<'basis'>
  /** Womit ein Auftrag hier gerade starten kann. */
  agents(): readonly StartableAgent[]
  preview(version: { id: string; version: string; file: string }): Answer<'preview'>
  /** Erteilt Rechte im Register dieses Geräts oder eine Zustimmung; führt nichts aus (workflow-board/89). */
  grant(input: RunGrant): Answer<'grant'>
  /** Bitten der Agenten um eine Freigabe und die Entscheidung des Menschen (checks/11). */
  requests: GrantRequests
  /** Die Worktrees der Umgebung, in denen ein Lauf arbeiten kann (checks/13). */
  worktrees(): readonly AbsolutePath[]
  /** Ohne Erteilung `denied`. */
  start(input: VersionStart): Answer<'start'>
  control(input: RunControl): Answer<'control'>
  /** Das Urteil des Menschen über einen Schritt, der nach einem fragt (checks/16), auch vom Handy; für Agenten `denied`. */
  judge(input: { runId: string; passed: boolean; evidence: string }): Answer<'control'>
  /** Wiederholt die Prüfung eines Tickets, solange es sie noch so in der Prüfspalte nennt; erteilt nie ein Recht. */
  repeat(input: RepeatInput): Answer<'repeat'>
  testService(input: ServiceTestStart): Answer<'testService'>
  revoke(file: string): Answer<'revoke'>
  saveSecret(name: string, value: string): Answer<'saveSecret'>
  triggers(): Answer<'triggers'>
  activate(input: RunActivation): Answer<'activate'>
  deactivate(file: string): Answer<'deactivate'>
  catchUp(input: CatchUp): Answer<'catchUp'>
  /** Läufe und Prüfläufe im Hintergrund als Stand mit Änderungen; mit `run` nur dieser Lauf, auch bevor es ihn gibt. */
  followRuns(run?: string): Feed<RunsView, RunsViewChange>
  /** Der Stand, mit dem `followRuns` beginnt, einmal gelesen (checks/10). */
  readRuns(run?: string): Promise<RunsView>
  /**
   * Läufe, die das Journal schon in die Tagesdateien ablegte (checks/07), der zuletzt beendete zuerst; `after`: erst nach
   * diesem. `undefined`, wenn `after` nicht abgelegt ist.
   */
  readOlder(input: OlderRuns): Promise<{ runs: WorkflowRun[]; more: boolean } | undefined>
  /** Der Stand, mit dem `followTriggers` beginnt, einmal gelesen. */
  readTriggers(): Promise<TriggersView>
  /** Die Aktivierungen der Auslöser als Stand mit Änderungen. */
  followTriggers(): Feed<TriggersView>
  /** Der Stapel der Autopiloten: für den Besitzer über alle offenen Ordner, für jeden anderen nur der dieses Ordners. */
  followStack(): Feed<StackView>
  /** Meldet ab jetzt jeden geänderten Teil. Mit der Umgebung enden die Meldungen; der Beobachter meldet sich selbst ab. */
  watch(changed: (change: RunsChange) => void): Disposable
}
