/**
 * Eine einzelne Datei in den Branch eines Ordners bringen (checks/21): ein Commit nur mit ihr, dann der Push. Was jemand
 * daneben vormerkte oder änderte, bleibt unberührt. Hooks und Signaturen führt Minimap nicht aus; verlangt ein Projekt sie,
 * bleibt es beim Terminal.
 */
export interface PublishedFile {
  /** Pfad ab dem Ordner; gibt es die Datei nicht mehr, kommt ihre Löschung in den Commit. */
  path: string
  message: string
  /**
   * Gepusht wird nur, wenn der Branch gegenüber dem Git-Server nichts außerhalb dieses Ordners voraus hat: Fremde Commits
   * gehen nicht nebenbei mit hinaus.
   */
  within: string
}
export interface FilePublish {
  /** Ob ein Commit hier überhaupt geht; vor dem Schreiben der Datei zu fragen. */
  committable(folder: string): Promise<boolean>
  /** `failed`: kein Commit; `committed`: Commit ohne Push. */
  publishFile(folder: string, file: PublishedFile): Promise<'pushed' | 'committed' | 'failed'>
}
