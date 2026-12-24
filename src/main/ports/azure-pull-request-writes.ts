/**
 * Port „Schreiben an Pull Requests in Azure DevOps“ (azure-devops/10, ADR 0052): eine feste Liste benannter Vorgänge,
 * getrennt vom lesenden Port `AzureDevOps`. Es gibt keinen freien Aufruf und nichts, was ein Work Item ändert.
 *
 * Jeder Grund außer `maybe-written` heißt: Es ist sicher nichts geschrieben. `maybe-written` gilt, sobald der Aufruf
 * begonnen hat und keine verwertbare Antwort kam; der Aufrufer liest dann nach, bevor er noch einmal schreibt.
 */
import type { AzureConnection } from '../../shared/azure-devops/connection'
import type { AzureReason } from '../../shared/azure-devops/reasons'

export type AzureWritten<T> = { value: T } | { reason: AzureReason | 'maybe-written' }

/** Ein Pull Request in einem Repository des Projekts. */
export interface AzurePullRequestRef {
  connection: AzureConnection
  repository: string
  number: number
}

/** Ein Kommentar, wie der Dienst ihn nach dem Schreiben nennt; `author` ist die Kennung des Kontos. */
export interface AzureWrittenComment {
  author: string
  text: string
}

export interface AzurePullRequestWrites {
  /** Ein neuer Thread mit diesem Text. */
  comment(at: AzurePullRequestRef, text: string, signal: AbortSignal): Promise<AzureWritten<AzureWrittenComment>>
  /** Eine Antwort im Thread; `parent` ist dessen erster Kommentar. */
  reply(
    at: AzurePullRequestRef,
    to: { thread: number; parent: number },
    text: string,
    signal: AbortSignal
  ): Promise<AzureWritten<AzureWrittenComment>>
  /** Ersetzt die Beschreibung; die Antwort ist die neue. */
  describe(at: AzurePullRequestRef, description: string, signal: AbortSignal): Promise<AzureWritten<string>>
}
