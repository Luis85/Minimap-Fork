/**
 * Endgültiges Löschen je Fenster (M15, Ticket 72; D38, D39, ADR 0028). Nur der Nutzer löscht: Diese
 * Methoden hängen am Dienst selbst, nicht am Zugang eines Empfängers. Archivieren und Wiederherstellen
 * bleiben im Lebenszyklus (57) und sind davon getrennt.
 */
import type { DeletionScope } from '../../shared/work-contexts/deletion'
import type { WorkContextAccess } from '../../shared/work-contexts/model'
import type { WorkContextStore } from '../ports/work-context-store'

type Access<T> = Promise<WorkContextAccess<T>>
type Refusal = Exclude<WorkContextAccess<never>, { value: never }>

export interface WorkContextDeletion {
  /** Was die Löschung entfernen würde; liest nur. */
  deletionScope(environment: string, id: string): Access<DeletionScope>
  /** Löscht endgültig, wenn der bestätigte Umfang noch gilt; sonst `stale`. */
  deleteContext(environment: string, id: string, scope: DeletionScope): Access<true>
}

export function deletionMethods(
  store: Pick<WorkContextStore, 'deletionScope' | 'deleteContext'>,
  projectOf: (environment: string) => Promise<{ projectId: string } | Refusal>
): WorkContextDeletion {
  return {
    async deletionScope(environment, id) {
      const project = await projectOf(environment)
      return 'reason' in project ? project : store.deletionScope(project.projectId, id)
    },
    async deleteContext(environment, id, scope) {
      const project = await projectOf(environment)
      return 'reason' in project ? project : store.deleteContext(project.projectId, id, scope)
    }
  }
}
