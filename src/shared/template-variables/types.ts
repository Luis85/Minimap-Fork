/**
 * Die Form einer Vorlagenvariable und der Daten, aus denen ihr Wert kommt
 * (ADR 0046, Spec cli-aufrufe „Vorlagenvariablen“). Eine Variable kommt mit
 * einem Eintrag im Verzeichnis (`registry.ts`) dazu.
 */
import type { Language, Messages } from '../i18n'
import type { Feature, Ticket, WorkflowConfig } from '../workflow/model'

/**
 * Wo eine Variable gilt: je Art der Sitzungsvorlage (`ticket-session` …),
 * der Worktree-Schritt jedes Starts in einem Worktree, die Setup-Vorlagen und
 * der Minimap-Abschnitt in `AGENTS.md` (`setup-agents`). Eine Variable, die in
 * einer Vorlage nicht gilt, bleibt dort stehen wie Unbekanntes.
 */
export type TemplateUseId =
  | 'ticket-session'
  | 'feature-session'
  | 'board-session'
  | 'epic-session'
  | 'free-session'
  | 'worktree'
  | 'setup'
  | 'setup-agents'

/** Ein Ort, an dem die Variable gilt; `required`: ohne sie verliert die Vorlage ihren Zweck (Pflichtplatzhalter). */
export interface TemplateUse {
  use: TemplateUseId
  required?: true
}

export type TemplateVariableContext =
  | 'ticket'
  | 'feature'
  | 'epic'
  | 'session'
  | 'worktree'
  | 'git'
  | 'environment'
  | 'app'
  | 'provider'

/** Ein Ticket als Gegenstand; `path` als Text, weil die Vorschau im Dialog „Neues Ticket“ nur den künftigen Pfad kennt. */
export type PromptTicket = Pick<Ticket, 'type' | 'status' | 'stage' | 'references'> & { path: string }

/** Ein neues Feature, wie es „Neues Feature“ anlegt; `ticket` ist der Pfad von „Erstes Konzept“. */
export interface PromptFeature {
  title: string
  path: string
  description: string
  ticket?: string | undefined
}

/** Ein Epic als Gegenstand des Prompts (workflow-board/57): `features` sind die nicht eingestellten. */
export interface PromptEpic {
  id: string
  title: string
  description: string
  features: readonly Pick<Feature, 'title' | 'path' | 'hasSpec'>[]
}

/**
 * Die Daten, die der Aufrufer schon hat. Jede Vorlage gibt nur ihren Teil mit:
 * eine Sitzung im Ticket `ticket` und dessen `feature`, „Neue Session“ im Board
 * `feature`, „Neues Feature“ `newFeature`, ein Epic `epic`, eine freie Session
 * `file` (die Erwähnung `@pfad`), ein Worktree `worktree`, die Einrichtung `setup`.
 */
export interface TemplateContext {
  language?: Language | undefined
  config?: WorkflowConfig | undefined
  ticket?: PromptTicket | undefined
  feature?: (Pick<Feature, 'path' | 'hasSpec'> & { title?: string | undefined }) | undefined
  newFeature?: PromptFeature | undefined
  epic?: PromptEpic | undefined
  file?: string | undefined
  worktree?: { name: string; branch: string; base: string } | undefined
  setup?: { project: string; tickets: string; section?: string | undefined } | undefined
}

export interface TemplateVariable {
  /** Stabil; auch der Schlüssel der Beschreibung im Katalog. */
  id: string
  /** Beide gelten in jeder Vorlage, gleich in welcher Sprache sie steht. */
  names: { de: string; en: string }
  /** Alte Namen, die weiter gelten. */
  aliases?: readonly string[]
  description: keyof Messages['templateVariables']
  context: TemplateVariableContext
  uses: readonly TemplateUse[]
  /** Nimmt das Zeilenende nach dem Platzhalter mit (der Minimap-Abschnitt in `AGENTS.md`). */
  takesLineEnd?: true
  /** Der Wert; `undefined`: ohne Wert, die Vorlage bekommt dort einen leeren Text. */
  resolve(context: TemplateContext): string | undefined
}
