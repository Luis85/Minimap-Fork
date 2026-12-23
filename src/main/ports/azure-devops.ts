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

/** Eine Art von Work Item mit der Kategorie jedes Zustands (`Proposed`, `InProgress`, `Resolved`, `Completed`, `Removed`). */
export interface WorkItemType {
  name: string
  states: { name: string; category: string }[]
}

/** Ein mehrzeiliges Feld; ohne `format` nannte der Dienst keines. */
export interface WorkItemText {
  text: string
  format?: 'html' | 'markdown' | undefined
}

/** Ein Work Item, wie der Dienst es liefert: Alle Texte sind fremd und ungefiltert. */
export interface WorkItem {
  id: number
  revision: number
  title: string
  type: string
  state: string
  parent?: number | undefined
  /** Nur der Anzeigename; auch er kann eine Mailadresse sein. */
  assigned?: string | undefined
  iteration?: string | undefined
  area?: string | undefined
  description?: WorkItemText | undefined
  criteria?: WorkItemText | undefined
}

/** So viele Work Items liest ein Aufruf von `workItems` höchstens. */
export const WORK_ITEMS_AT_ONCE = 200

export interface AzureDevOps {
  /** Die Probe: Gibt es das Projekt, und darf der angemeldete Nutzer es lesen? */
  project(connection: AzureConnection, signal: AbortSignal): Promise<AzureAnswer<AzureProject>>
  /** Die Arten von Work Items des Projekts mit ihren Zuständen. */
  workItemTypes(connection: AzureConnection, signal: AbortSignal): Promise<AzureAnswer<WorkItemType[]>>
  /**
   * Die Nummern der Work Items, deren Zustand je Art nicht als `Completed` oder `Removed` gilt, aufsteigend und höchstens
   * `limit`; kommen `limit` zurück, kann es mehr geben.
   */
  openWorkItemIds(
    connection: AzureConnection,
    types: readonly WorkItemType[],
    limit: number,
    signal: AbortSignal
  ): Promise<AzureAnswer<number[]>>
  /** Diese Work Items (höchstens `WORK_ITEMS_AT_ONCE`); ist eines nicht lesbar, scheitert der Aufruf. */
  workItems(connection: AzureConnection, ids: readonly number[], signal: AbortSignal): Promise<AzureAnswer<WorkItem[]>>
}

/** Ob ein Work Item mit diesem Zustand erledigt ist; ein unbekannter Zustand gilt als offen. */
export const isClosedCategory = (category: string | undefined): boolean =>
  category === 'Completed' || category === 'Removed'

/** Die Adresse von `origin` im Ordner `root`; `undefined`, wenn es keine gibt. */
export type ReadOriginUrl = (root: string) => Promise<string | undefined>
