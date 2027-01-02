/**
 * Der Draft-PR aus den Änderungen eines Chats (remote-control/212): sagt, was hineinkäme, committet genau das, pusht den
 * Branch und legt einen Pull Request an.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { IdeaPlace } from '../../shared/remote/publish'
import type { WorkReason } from '../../shared/remote/work'

export type WorkReply<T> = { value: T } | { reason: WorkReason }

interface FoundWork {
  /** Alle Dateien, die der Pull Request ändern würde, ob schon committet oder nicht. */
  files: string[]
  /** Ändert sich mit Branch, Commits und Inhalt der offenen Änderungen. */
  version: string
}

interface WorkOrder extends IdeaPlace {
  /** Der Titel des Pull Requests und die Nachricht des Commits. */
  title: string
  /** Der Stand, dem der Nutzer zustimmte. */
  version: string
  /** Unmittelbar vor jedem Schritt gefragt, der etwas ändert oder hinausgibt. */
  allowed(): boolean
}

export interface WorkPublish {
  /** Liest nur den Rechner, nie das Netz. */
  look(cwd: AbsolutePath): Promise<WorkReply<FoundWork>>
  /**
   * Wie viele Dateien der Branch ändert, auch wenn daraus gerade kein Pull Request werden kann. Zweigt er nicht vom
   * Hauptbranch ab, zählt nur, was seitdem dazukam. `undefined`: Das ist nicht festzustellen.
   */
  count(cwd: AbsolutePath): Promise<number | undefined>
  /** Die Nummer des einen offenen Pull Requests zum Branch; gibt es ihn schon, geht nichts mehr hinaus. */
  publish(cwd: AbsolutePath, order: WorkOrder): Promise<WorkReply<number>>
}
