/**
 * Ein Lauf der Git-Aktionen, wie ihn jeder Aufrufer startet (git/10): was er mitgibt und wie er endet. Rückfragen und
 * Eingaben warten nie im Lauf. Braucht er eine Bestätigung, endet er mit `confirm` und der Frage als Daten; fragt Git
 * etwas, das ohne Fenster niemand beantwortet, mit `input-needed`.
 */
import type { AbsolutePath } from '../../shared/brands'
import type { GitAction, GitActionOutcome, GitActionReason } from '../../shared/git/git-actions'
import type { CheckoutLease } from '../ports/native-folders'

/** Eine Rückfrage vor einem Schritt, der sich nicht zurücknehmen lässt oder nach außen wirkt. */
export interface GitQuestion {
  title: string
  body: string
  action: string
  /**
   * Nur beim Überschreiben eines entfernten Branches: die Spitze, die dabei dort verschwindet. Dafür genügt `confirmed`
   * allein nie, denn der Aufrufer kennt sie erst aus der Frage.
   */
  overwrites?: string
}

/** Der Lauf braucht eine Bestätigung und hat bis dahin nichts geändert, außer `made`. */
export interface GitConfirmNeeded {
  ok: false
  reason: 'confirm'
  question: GitQuestion
  /** Wie es bei „Nein“ endet. */
  declined: GitActionOutcome
  /** Was bei „Nein“ trotzdem gilt: der Commit ohne das Veröffentlichen. */
  instead?: GitAction
  /** Dieser Commit steht schon, zu bestätigen bleibt nur das Veröffentlichen; der nächste Aufruf nennt ihn. */
  made?: string
}

/**
 * Git wollte eine Eingabe, etwa Anmeldedaten, und kein Fenster führt den Lauf. Der Prozess ist beendet; was vor der
 * Abfrage geschah, zeigt der Stand des Ordners.
 */
interface GitInputNeeded {
  ok: false
  reason: 'input-needed'
  commitKept?: true
}

export type GitRunEnd = GitActionOutcome | GitConfirmNeeded | GitInputNeeded

/** Wer eine Belegung prüft, erfährt, ob der Lauf noch gilt. */
interface AuthorizationCaller {
  current(): boolean
  /** Merkt sich, was der Mensch schon freigab: Nach einer Rückfrage beginnt derselbe Auftrag noch einmal. */
  approval?: { given?: string }
}

export type GitAuthorization = (
  folder: AbsolutePath,
  root: string,
  action: GitAction,
  caller: AuthorizationCaller
) => Promise<CheckoutLease | GitActionReason>

/** Das Fenster, das einen Lauf führt; ohne es beantwortet niemand eine Abfrage von Git. */
export interface GitRunWindow {
  current(): boolean
  /** Git fragt etwas: Das Terminal klappt auf. Höchstens einmal je Prozess. */
  prompt(): void
  publishing?(force: boolean): void
}

export interface GitRunOptions {
  /** Führt aus, was sonst mit `confirm` endet. Mit `answers` nur genau diese Fragen, jede andere fragt wieder. */
  confirmed?: boolean
  answers?: readonly GitQuestion[]
  /** `made` aus einem Ende mit `confirm`. */
  made?: string
  window?: GitRunWindow
  /** Prüft die Belegung des Ordners statt der Vorgabe des Dienstes. */
  authorize?: GitAuthorization
  approval?: { given?: string }
}

const same = (one: GitQuestion, other: GitQuestion) =>
  one.title === other.title &&
  one.body === other.body &&
  one.action === other.action &&
  one.overwrites === other.overwrites

/** Ist diese Frage beantwortet? */
export function isConfirmed({ confirmed, answers }: GitRunOptions, question: GitQuestion): boolean {
  if (!confirmed) return false
  return answers ? answers.some((answer) => same(answer, question)) : question.overwrites === undefined
}
