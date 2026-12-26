/**
 * Port „Anforderungen importieren“ einer Umgebung (workflow-board/76): Der Dienst öffnet eine Quelle nach ihrem Pfad und
 * hält sie zwischen Übersicht, Vorschau und Import. Er kennt kein Fenster. Umgesetzt in
 * `src/main/workflow/import-service.ts`, geholt über `EnvironmentServices`; die Umgebung ist die des Dienstes.
 *
 * Jeder Aufruf nennt die Quelle mit vollem Pfad. Hält der Halter sie noch, rechnet der Dienst mit dem gelesenen Stand,
 * sonst liest er sie neu. Frei wird sie, sobald der Import geschrieben hat, derselbe Halter eine andere Quelle öffnet
 * oder sie freigibt oder die Umgebung endet.
 *
 * Eine Quelle darf außerhalb der Umgebung liegen. Darum öffnet der Dienst sie nur für den Besitzer; jeder andere
 * Aufrufer bekommt `owner-only`, auch für eine, die der Besitzer gerade hält (was ihm offensteht: workflow-board/84).
 */
import type { FileProblem, Refused } from '../../shared/file-problem'
import type { ImportFields, ImportMapping } from '../../shared/workflow/import/mapping'
import type { ImportPlanReason } from '../../shared/workflow/import/plan-model'
import type { ImportPreview } from '../../shared/workflow/import/preview'
import type { ImportSurvey } from '../../shared/workflow/import/survey-model'
import type { Disposable } from './disposable'
import type { MarkdownSourceRead, MarkdownSourceReason } from './markdown-source'

/** Wer eine Quelle hält, als Kennung. Zwei Fenster sind zwei Halter: Keiner gibt dem anderen etwas frei. */
export type ImportHolder = string

/** Wessen Quelle: der Halter und ihr voller Pfad. */
export interface ImportSourceRef {
  holder: ImportHolder
  source: string
}

/** Warum sich eine Quelle nicht öffnen ließ. */
export type ImportOpenReason = MarkdownSourceReason | 'overlaps' | 'no-files' | 'too-many-values' | 'owner-only'

/** Warum kein Plan zustande kam, auch weil sich die Quelle nicht noch einmal lesen ließ. */
type ImportRefusal = ImportOpenReason | ImportPlanReason | 'too-many-existing' | 'existing-unreadable'

/** Die Übersicht mit der Vorbelegung der Zuordnung. */
export interface ImportCount {
  survey: ImportSurvey
  mapping: ImportMapping
}

/** Was ein Import angelegt hat und was nicht ging. */
export interface ImportOutcome {
  epics: string[]
  created: string[]
  failed: (FileProblem | { reason: 'too-many-epics'; entry: string })[]
}

/** `done` von `total` Dateien eines Imports sind erledigt; `holder` startete ihn. */
export interface ImportProgress {
  holder: ImportHolder
  done: number
  total: number
}

export interface RequirementsImport {
  /** Liest die Quelle neu und hält sie; erst wenn das gelang, wird die vorige des Halters frei. */
  open(ref: ImportSourceRef): Promise<(ImportCount & { read: MarkdownSourceRead }) | Refused<ImportOpenReason>>
  /** Zählt mit anderen Feldern neu. */
  survey(ref: ImportSourceRef, fields: ImportFields): Promise<ImportCount | Refused<ImportOpenReason>>
  /** Rechnet den Plan, ohne zu schreiben. */
  preview(ref: ImportSourceRef, mapping: ImportMapping): Promise<ImportPreview | Refused<ImportRefusal>>
  /**
   * Prüft die Quelle noch einmal, plant neu und schreibt. `busy`: In diese Umgebung schreibt schon ein Import, gleich von
   * wem. `root` ist der Basisordner, in den er schrieb.
   */
  run(
    ref: ImportSourceRef,
    mapping: ImportMapping
  ): Promise<{ result: ImportOutcome; root: string } | Refused<ImportRefusal | 'busy'>>
  /** Gibt frei, was der Halter hält. Schreibt gerade sein Import, läuft der zu Ende. */
  release(holder: ImportHolder): void
  /** Meldet den Fortschritt jedes Imports dieser Umgebung, gleich wer ihn startete. */
  watch(listener: (progress: ImportProgress) => void): Disposable
}
