/**
 * Port „Azure DevOps“ (azure-devops/02, ADR 0050): benannte lesende Vorgänge an einem Projekt. Es gibt keinen freien
 * Aufruf und keinen schreibenden; ein neuer Vorgang bekommt hier seinen Namen und im Adapter seine festen Argumente.
 * Aufrufer geben nur eine Verbindung weiter, die der Nutzer auf diesem Rechner bestätigt hat.
 */
import type { AzureConnection } from '../../shared/azure-devops/connection'
import type { AzureReason } from '../../shared/azure-devops/reasons'

export type AzureAnswer<T> = { value: T } | { reason: AzureReason }

/** Das Projekt, wie der Dienst es nennt. */
export interface AzureProject {
  id: string
  name: string
}

export interface AzureDevOps {
  /** Die Probe: Gibt es das Projekt, und darf der angemeldete Nutzer es lesen? */
  project(connection: AzureConnection, signal: AbortSignal): Promise<AzureAnswer<AzureProject>>
}

/** Die Adresse von `origin` im Ordner `root`; `undefined`, wenn es keine gibt. */
export type ReadOriginUrl = (root: string) => Promise<string | undefined>
