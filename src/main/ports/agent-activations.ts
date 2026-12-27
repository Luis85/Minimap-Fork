/** Eine Datei je Ordner im Profil des Besitzers (agents-actors-and-personas/77). */
import type { AbsolutePath } from '../../shared/brands'
import type { StoredRead, StoredWrite } from './stored-content'

export interface AgentActivationFiles {
  /** Derselbe Schlüssel für alle Schreibweisen des Ordners. */
  key(folder: AbsolutePath): string
  /** Liest den Stand neu. Bei einem Fehler gilt keine Aktivierung aus der Datei. */
  read(folder: AbsolutePath): StoredRead
  /** Ändert nur lesbare Dateien. Bei `undefined` aus `change` bleibt die Datei unverändert. */
  update(folder: AbsolutePath, change: (current: unknown) => unknown): StoredWrite
}
