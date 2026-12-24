/**
 * Warum eine Plattform aus einer Erweiterung nicht antwortet (ADR 0052, azure-devops/06): die Gründe der Fähigkeit
 * `pull-request-source`. `extension-missing` meint die Erweiterung von `az`; ist die von Minimap aus, gilt `switched-off`.
 */
export const prSourceReasons = [
  'program-missing',
  'extension-missing',
  'signed-out',
  'not-found-or-denied',
  'timeout',
  'cancelled',
  /** Der Ordner hat keine auf diesem Rechner bestätigte Verbindung. */
  'not-connected',
  /** `origin` gehört zu einem anderen Projekt als die Verbindung. */
  'other-project'
] as const
