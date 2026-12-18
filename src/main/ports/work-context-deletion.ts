/**
 * Port „Arbeitsstände“, Teil endgültiges Löschen (M15, Ticket 72; D38, D39, ADR 0028). Nur der
 * Nutzer löscht, in jedem Zustand, nach Bestätigung des Umfangs. Das Lesen des Umfangs schreibt
 * nichts: Ein Abbruch ändert nichts. Die Löschung entfernt in einer Transaktion jede Zeile mit Bezug
 * auf den Stand und hält nur eine inhaltsfreie Kennung zurück, die verspätete Vorgänge abweist.
 */
import * as v from 'valibot'
import { deletionScopeSchema, type DeletionScope } from '../../shared/work-contexts/deletion'
import type { StoreReply } from './work-context-store'

type ContextOp<K extends string, T = object> = { op: K; projectId: string; id: string } & T
export type DeletionRequest =
  | ContextOp<'deletion-scope'>
  | ContextOp<'delete-context', { scope: DeletionScope; at: number }>

type Reply<T> = Promise<StoreReply<T>>

export interface WorkContextDeletionStore {
  /** Was die Löschung heute entfernen würde; ändert nichts. */
  deletionScope(projectId: string, id: string): Reply<DeletionScope>
  /**
   * Löscht endgültig, wenn `scope` noch der heutige Umfang ist; sonst `stale`. Ein schon gelöschter
   * oder unbekannter Stand ergibt `not-found`.
   */
  deleteContext(projectId: string, id: string, scope: DeletionScope): Reply<true>
}

type InContext = <I, T>(
  projectId: string,
  id: string,
  input: [v.GenericSchema<unknown, I>, unknown] | undefined,
  request: (input: I) => DeletionRequest,
  schema: v.GenericSchema<unknown, T>
) => Reply<T>

/** Die Methoden dieses Teils über die gemeinsame Prüfung des Hauptteils an der Portgrenze. */
export function deletionMethods(inContext: InContext, now: () => number): WorkContextDeletionStore {
  return {
    deletionScope: (projectId, id) =>
      inContext(projectId, id, undefined, () => ({ op: 'deletion-scope', projectId, id }), deletionScopeSchema),
    deleteContext: (projectId, id, scope) =>
      inContext(
        projectId,
        id,
        [deletionScopeSchema, scope],
        (input) => ({ op: 'delete-context', projectId, id, scope: input, at: now() }),
        v.literal(true)
      )
  }
}
