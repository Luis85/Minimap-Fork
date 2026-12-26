/**
 * Port „Anforderungen importieren“ einer Umgebung (workflow-board/76): Der Dienst öffnet eine Quelle nach ihrem Pfad und
 * hält sie zwischen Übersicht, Vorschau und Import. Er kennt kein Fenster. Umgesetzt in
 * `src/main/workflow/import-service.ts`, geholt über `EnvironmentServices`; die Umgebung ist die des Dienstes.
 *
 * Jeder Aufruf nennt die Quelle mit vollem Pfad. Hält der Aufrufer sie noch, rechnet der Dienst mit dem gelesenen Stand,
 * sonst liest er sie neu. Frei wird sie, sobald der Import geschrieben hat, derselbe Aufrufer eine andere Quelle öffnet
 * oder sie freigibt oder die Umgebung endet. Wer der Aufrufer ist, weiß der Dienst selbst: ein Fenster, ein Client, ein
 * Agent oder eine Erweiterung, jeder für sich.
 *
 * Eine Quelle außerhalb der Umgebung und ihrer Worktrees öffnet der Dienst nur für den Besitzer, denn er hat sie in
 * seinem Dialog gewählt. Jeder andere bekommt `outside-scope` (workflow-board/84), auch für eine, die der Besitzer gerade
 * hält, für eine, die es nicht gibt, und für einen Verweis nach außen.
 */
import type { FileProblem, Refused } from '../../shared/file-problem'
import type { ImportFields, ImportMapping } from '../../shared/workflow/import/mapping'
import type { ImportPlanReason } from '../../shared/workflow/import/plan-model'
import type { ImportPreview } from '../../shared/workflow/import/preview'
import type { ImportSurvey } from '../../shared/workflow/import/survey-model'
import type { Disposable } from './disposable'
import type { MarkdownSourceRead, MarkdownSourceReason } from './markdown-source'

/** Warum sich eine Quelle nicht öffnen ließ. */
type ImportOpenReason = MarkdownSourceReason | 'overlaps' | 'no-files' | 'too-many-values' | 'outside-scope'

/** Warum kein Plan zustande kam, auch weil sich die Quelle nicht noch einmal lesen ließ. */
type ImportRefusal = ImportOpenReason | ImportPlanReason | 'too-many-existing' | 'existing-unreadable'

/** Die Übersicht mit der Vorbelegung der Zuordnung. */
interface ImportCount {
  survey: ImportSurvey
  mapping: ImportMapping
}

/** Was ein Import angelegt hat und was nicht ging. */
export interface ImportWritten {
  epics: string[]
  created: string[]
  failed: (FileProblem | { reason: 'too-many-epics'; entry: string })[]
}

/** `done` von `total` Dateien eines Imports sind erledigt. */
export interface ImportProgress {
  done: number
  total: number
}

/** Wer einem Import zusieht, während er läuft. */
interface ImportWatching {
  /** Der Plan steht, geschrieben ist noch nichts: So viele Dateien sind es. */
  planned(total: number): void
  /** Nach jeder Datei. */
  progress(done: number, total: number): void
  /** Bricht ab, wenn niemand mehr zuhört: Vor dem ersten Schreiben endet der Import, danach schreibt er zu Ende. */
  signal: AbortSignal
}

export interface RequirementsImport {
  /** Liest die Quelle neu und hält sie; erst wenn das gelang, wird die vorige des Aufrufers frei. */
  open(source: string): Promise<(ImportCount & { read: MarkdownSourceRead }) | Refused<ImportOpenReason>>
  /** Zählt mit anderen Feldern neu. */
  survey(source: string, fields: ImportFields): Promise<ImportCount | Refused<ImportOpenReason>>
  /** Rechnet den Plan, ohne zu schreiben. */
  preview(source: string, mapping: ImportMapping): Promise<ImportPreview | Refused<ImportRefusal>>
  /**
   * Prüft die Quelle noch einmal, plant neu und schreibt. `busy`: In diese Umgebung schreibt schon ein Import, gleich von
   * wem. `root` ist der Basisordner, in den er schrieb.
   */
  run(
    source: string,
    mapping: ImportMapping,
    watching?: ImportWatching
  ): Promise<{ result: ImportWritten; root: string } | Refused<ImportRefusal | 'busy'>>
  /** Gibt frei, was der Aufrufer hält. Schreibt gerade sein Import, läuft der zu Ende. */
  release(): void
  /** Meldet den Fortschritt jedes Imports dieser Umgebung, gleich wer ihn startete. */
  watch(listener: (progress: ImportProgress) => void): Disposable
}
