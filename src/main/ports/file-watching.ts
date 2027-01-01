/**
 * Port „Ordnern und Dateien einer Umgebung folgen“ (dateien/95), ohne Fenster: Wer folgt, ist ein Abonnent, gleich ob
 * dahinter ein Fenster, die CLI oder ein Agent steht. Umgesetzt in `src/main/explorer/file-watching.ts`; den Dienst gibt es
 * über `EnvironmentServices` unter `fileWatching`. Endet die Umgebung, endet jedes Abonnement.
 */
import type { EntryPath } from '../../shared/brands'
import type { ExplorerListing, FilePreview } from '../../shared/explorer'
import type { Disposable } from './disposable'

/** Der Inhalt eines Ordners; ohne `entries`, wenn er fehlt oder nicht zu lesen ist. */
export type FolderListing = Omit<ExplorerListing, 'revision'>

/** Was die Vorschau einer Datei zeigt. Die Adresse eines Bilds entsteht erst dort, wo jemand es zeigt. */
export type PreviewRead = Exclude<FilePreview, { kind: 'image' }> | { kind: 'image' }

export interface FileWatching {
  /** Der Inhalt des Ordners, ohne seine Unterordner, und danach jede Änderung. */
  folder(folder: EntryPath, on: (listing: FolderListing) => void): Disposable
  /** Was die Vorschau dieser Datei zeigt, und danach jede Änderung. */
  file(entry: EntryPath, on: (preview: PreviewRead) => void): Disposable
}
