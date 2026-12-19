/**
 * Eine Standardvorlage des lokalen Katalogs (agent-driven-interactions/13; Q42, Q43, Q68, E2): ein vollständiges,
 * geprüftes Beispiel für create_interaction mit dem Einsatzfall, Suchwörtern und dem Rückgabewert, den der Agent
 * nach einer Antwort erhält. Die Inhalte sind Daten für den Agenten (englisch wie die Werkzeugbeschreibungen); die
 * Namen in der Oberfläche kommen aus dem Katalog der Sprache.
 *
 * - `goal` ist die Nutzeraufgabe (fuehrung.md: Entscheiden, Lernen, Prüfen) und zugleich der `purpose` der Anlage.
 * - `fields` nennt die Felder von `content`, die `data` bei create_from_template ersetzt; `type` nie.
 * - `quiz` trägt beim Quiz das Modell aus 27 (Lösung, Punkte); die Darstellung der Aufgaben legt 28 fest.
 * - Eine geänderte Vorlage bekommt eine neue `version` (keine stille Umstellung, komponenten.md).
 */
import type { EventKind } from '../events'
import type { Content } from '../interaction'
import type { Purpose, WaitMode } from '../purposes'

/** Die drei Nutzerziele des Katalogs, in der Reihenfolge der Suche. */
export const TEMPLATE_GOALS = ['decision', 'quiz', 'report'] as const satisfies readonly Purpose[]
export type TemplateGoal = (typeof TEMPLATE_GOALS)[number]

/** Woher eine Vorlage kommt; persönliche, Projekt- und Teamvorlagen bringt 23. */
export const TEMPLATE_SCOPES = ['app'] as const
export type TemplateScope = (typeof TEMPLATE_SCOPES)[number]

/** Was der Agent nach einer Antwort erhält: Ereignisart, kurze Feldliste und eine Beispiel-Nutzlast. */
export interface TemplateReturns {
  kind: Extract<EventKind, 'answer' | 'quiz_result' | 'request'>
  fields: string
  example: Readonly<Record<string, unknown>>
}

export interface InteractionTemplate {
  id: string
  version: number
  origin: TemplateScope
  goal: TemplateGoal
  /** Kurzer englischer Name für den Agenten. */
  title: string
  /** Wann die Vorlage passt, ein Satz für den Agenten (Empfehlung ohne Modellaufruf, Q68). */
  useCase: string
  /** Suchwörter in Deutsch und Englisch, normalisiert wie `normalizeSearch` (klein, ohne Umlaut), als Wortanfang verglichen. */
  keywords: readonly string[]
  mode: WaitMode
  content: Content
  fields: readonly string[]
  returns: TemplateReturns
  quiz?: Readonly<Record<string, unknown>>
}
