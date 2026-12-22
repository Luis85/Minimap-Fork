/**
 * Die Ordner im Sandbox-Ordner (ADR 0045). Er gehört zu keiner Umgebung, darum nicht der Port `EnvironmentFiles`.
 * Gründe statt Ausnahmen; nichts überschreibt etwas Vorhandenes.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { Refused } from '../../shared/file-problem'

type FolderRefusal = Refused<'exists' | 'denied' | 'no-space' | 'failed'>

export interface SandboxFolders {
  /** Der Ordner ohne Verweise im Pfad; `undefined`, wenn es ihn nicht gibt. */
  resolve(folder: AbsolutePath): Promise<AbsolutePath | undefined>
  /** Legt den Ordner samt Eltern an, wenn er fehlt; der Pfad wie bei `resolve`. */
  ensure(folder: AbsolutePath): Promise<{ path: AbsolutePath } | FolderRefusal>
  /** Legt einen neuen Unterordner an; gibt es den Namen schon, `exists`. */
  create(parent: AbsolutePath, name: string): Promise<{ path: AbsolutePath } | FolderRefusal>
  /** Ob unter dem Namen etwas liegt. */
  has(parent: AbsolutePath, name: string): Promise<boolean>
  /** Benennt einen Ordner um; wiederholt kurz, solange ein anderes Programm ihn hält (Windows). */
  move(folder: AbsolutePath, parent: AbsolutePath, name: string): Promise<{ path: AbsolutePath } | FolderRefusal>
  /** Entfernt den Ordner samt Inhalt, ohne Verweisen zu folgen. */
  remove(folder: AbsolutePath): Promise<'removed' | FolderRefusal>
}
