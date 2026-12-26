/**
 * Die Warteschlange der Prüfung eines Tickets (workflow-board/79): Notizen, Rückgaben, Entscheidung und schnelle Abnahme
 * lesen und schreiben dieselben Dokumente im Profil. Sie gehört dem Board, damit ein Fenster und ein Dienst der Umgebung
 * nicht aneinander vorbei schreiben.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { BoardState } from './board'

/** `root`: der Ordner, unter dem die Notizen liegen (`notesRootOf`), nicht immer die Umgebung. */
export type ReviewQueue = <T>(root: AbsolutePath | undefined, ticket: string, run: () => Promise<T>) => Promise<T>

export const reviewQueue =
  (parts: { board: { readonly state: Pick<BoardState, 'serially'> } }): ReviewQueue =>
  (root, ticket, run) =>
    parts.board.state.serially(`review-documents:${JSON.stringify([root, ticket])}`, run)
