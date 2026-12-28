/**
 * Port „Die Workflows eines Projekts schreiben“ (workflow-board/85), ohne Fenster. Umgesetzt in
 * `src/main/workflows/writing.ts`; den Dienst gibt es über `EnvironmentServices` unter `workflowWriting`.
 *
 * Je Projekt schreibt einer nach dem anderen, gleich über welchen Zugang, in derselben Warteschlange wie Skills und
 * Einrichtung. Eine Ablehnung nennt in `entry`, was nicht ging: eine Datei aus der Frage, die einer Fassung oder den Ordner
 * der Bibliothek; `created` ist eine Kopie, die beim Umbenennen stehen blieb.
 */
import type { ImportRequest, LibraryProblem, WorkflowDocument } from '../../shared/contract/workflows'
import type { WorkflowDefinition } from '../../shared/workflows/model'

/** Welche Datei und der Stand, auf dem die Änderung aufbaut. */
type Base = Pick<WorkflowDocument, 'file' | 'revision'>
type Written = Promise<WorkflowDocument | LibraryProblem>

export interface WorkflowWriting {
  create(input: { file: string; definition: WorkflowDefinition }): Written
  save(input: Base & { definition: WorkflowDefinition }): Written
  copy(input: Base & { next: string; id: string }): Written
  rename(input: Base & { next: string }): Written
  archive(input: Base & { archived: boolean }): Written
  remove(input: Base): Promise<{ removed: true } | LibraryProblem>
  /** Legt eine neue Datei an, nie über eine bestehende. */
  publish(input: Base & { version: string }): Written
  restore(input: Base & { next: string; id: string }): Written
  /** `personal`: Ein persönliches Paket darf in dieses Projekt. */
  importDraft(input: Omit<ImportRequest, 'activateFor'> & { personal: boolean }): Written
}
