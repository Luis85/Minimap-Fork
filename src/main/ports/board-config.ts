import type { AbsolutePath } from '../../shared/brands'
import type { WorkflowConfig } from '../../shared/workflow/model'

type Failure = { reason: 'io' | 'unsupported-version' }

export interface BoardConfig {
  /** Die geprüfte Konfiguration und der Eintrag, aus dem sie entstand: beide aus einem einzigen Lesen. */
  read(
    root: AbsolutePath,
    defaults: WorkflowConfig
  ): { value: WorkflowConfig; entry: Record<string, unknown> | undefined } | Failure
  /**
   * Speichert in einem Zug mit der Prüfung: Nimmt `holds` den Eintrag nicht an, der dann in der Datei steht, bleibt er, wie
   * er ist (`changed`), auch wenn ihn ein anderer Prozess gerade erst schrieb.
   */
  save(
    root: AbsolutePath,
    config: WorkflowConfig,
    holds?: (entry: Record<string, unknown> | undefined) => boolean
  ): Failure | { reason: 'changed' } | undefined
}
