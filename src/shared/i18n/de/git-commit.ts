/** Vormerken und Commit in der Git-Leiste (git-integration/05, I10, I17): Knöpfe an den Dateien, das Commit-Feld und die Rückfrage vor Amend (I22). */
export const gitCommit = {
  stage: 'Vormerken',
  unstage: 'Zurücknehmen',
  stageAll: 'Alle vormerken',
  unstageAll: 'Alle zurücknehmen',
  /** Das Commit-Feld fest am unteren Rand der Leiste. */
  field: 'Commit',
  message: 'Nachricht',
  messageLabel: 'Commit-Nachricht',
  commit: (staged: number) => (staged > 0 ? `Commit (${staged})` : 'Commit'),
  more: 'Weitere Commit-Aktionen',
  menu: {
    commit: 'Commit',
    commitPush: 'Commit & Push',
    amend: 'Letzten Commit ändern (Amend)'
  },
  /** Was nicht gelang, mit dem Grund als Wort (`gitActions.reasons`). */
  steps: {
    stage: 'Vormerken',
    unstage: 'Zurücknehmen',
    commit: 'Commit',
    amend: 'Amend',
    push: 'Push nach dem Commit'
  },
  failure: (step: string, reason: string) => `${step}: ${reason}`,
  refused: 'Stand erneut prüfen. Bei Hooks, Signaturpflicht oder laufender Integration im Terminal committen.',
  unavailable: 'Kein bestätigter Stand. Bitte im Terminal committen.',
  limits: 'Nach dem Commit separat pushen. Zum Ändern des letzten Commits das Terminal verwenden.'
}
