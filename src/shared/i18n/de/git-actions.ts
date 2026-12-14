/** Die schreibenden Aktionen der Git-Leiste (ADR 0022, git-integration/04): Gründe als Wort und die Rückfrage bei Sessions (I4). */
import type { GitActionReason } from '../../git/git-actions'

export const gitActions = {
  /** Warum eine Aktion nicht gelang, als Wort für die Leiste. */
  unknownOccupancy:
    'Git-Aktion angehalten. Die Belegung des Arbeitsordners konnte nicht geprüft werden. Bitte erneut versuchen.',
  reasons: {
    refused: 'Abgelehnt',
    busy: 'Läuft schon',
    missing: 'Kein Git',
    worktree: 'Nur im Hauptordner',
    failed: 'Fehlgeschlagen',
    rejected: 'Push abgewiesen',
    conflict: 'Konflikte',
    diverged: 'Auseinandergelaufen',
    'no-upstream': 'Kein Upstream',
    'not-merged': 'Nicht zusammengeführt',
    'local-changes': 'Änderungen im Weg',
    uncertain: 'Ergebnis ungewiss. Vor dem Wiederholen den Stand prüfen.',
    cancelled: 'Abgebrochen'
  } satisfies Record<GitActionReason, string>,
  /** Die Rückfrage vor Wechseln, Pull, Verwerfen und Stash (I4). */
  sessionsWorking: (count: number) =>
    count === 1 ? '1 Session arbeitet in diesem Ordner' : `${count} Sessions arbeiten in diesem Ordner`
}
