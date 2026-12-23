/**
 * Wo in den Dateien der App ein Ordner steht (ADR 0048), damit seine Daten mit ihm verschwinden. Jede Datei aus
 * `APP_FILES` hat hier eine Zeile: Eine neue ohne Zeile ist ein Typfehler. Nennt sie keinen Ordner, oder bleibt sie mit
 * Absicht, steht unter `kept` der Grund.
 */
import type { APP_FILES } from '../../ports/app-data'

/** Ein Behälter in der Datei, Objekt oder Liste, aus dem die Einträge des Ordners fallen. */
export interface Place {
  /** Der Weg zum Behälter; leer für die Datei selbst. */
  at: readonly string[]
  /**
   * Die Felder eines Eintrags, die seinen Ordner nennen. Bei einem Objekt zählt immer auch der Schlüssel: der Pfad
   * (auch als `folder:<Pfad>` und `last:<Pfad>`), sein SHA-256 oder eine Liste als JSON mit dem Pfad darin.
   */
  owner?: readonly string[]
  /** Der Eintrag selbst ist ein Pfad. */
  isPath?: true
  /** Der Eintrag wird `null` statt zu verschwinden. */
  empties?: true
  /** Felder in jeder Tiefe eines Eintrags, die den Ordner noch einmal nennen; beim Behalten ziehen sie mit um. */
  nested?: readonly string[]
}

export type Rule = readonly Place[] | { kept: string }

/** Die Schlüssel ganz oben in der Datei. */
const TOP: Rule = [{ at: [] }]
const listOf = (at: string, ...owner: string[]): Rule => [{ at: [at], owner }]

const GLOBAL = { kept: 'gilt für die ganze App, nennt keinen Ordner' }
const BY_SESSION = { kept: 'nur Kennungen von Sessions oder Fragen, kein Ordner' }

export const FOLDER_RULES = {
  settings: GLOBAL,
  prices: GLOBAL,
  machineLabel: GLOBAL,
  cliCalls: GLOBAL,
  prompts: GLOBAL,
  inboxTemplates: GLOBAL,
  startedFrom: BY_SESSION,
  automaticSessions: BY_SESSION,
  directAliases: BY_SESSION,
  interactionLinks: BY_SESSION,
  interactionPins: BY_SESSION,
  inboxBackground: { kept: 'nach Kennung der Inbox; `folder-data.ts` entfernt sie mit der Inbox' },
  nativeSessions: { kept: 'das Register im Speicher schreibt sie neu; es vergisst sie selbst (`inFolders.forget`)' },
  windowState: TOP,
  newSession: TOP,
  workflow: TOP,
  layouts: TOP,
  rightSidebar: TOP,
  workspaceLibrary: TOP,
  providerPolicy: TOP,
  providerSettings: TOP,
  browserTabs: TOP,
  recentItems: TOP,
  studio: TOP,
  studioHandoffs: TOP,
  studioRules: TOP,
  extensionTrust: TOP,
  inboxView: TOP,
  inboxDeferrals: TOP,
  inboxDrafts: TOP,
  reviewHistory: TOP,
  reviewHistoryOff: TOP,
  reviewTimes: TOP,
  assignments: TOP,
  independentReviews: TOP,
  reviewChatLinks: TOP,
  pointEvidence: TOP,
  reviewNotes: TOP,
  reviewCompletions: TOP,
  extraChoices: TOP,
  fileReviews: TOP,
  markdownDrafts: TOP,
  epicSessions: TOP,
  worktrees: TOP,
  worktreeSetup: TOP,
  autopilot: TOP,
  autopilotRuns: TOP,
  autopilotDecisions: TOP,
  interactionSettings: TOP,
  environments: listOf('entries', 'path'),
  workflowTriggers: listOf('entries', 'environment'),
  workflowPolicy: listOf('projects', 'environment'),
  workflowRuns: listOf('runs', 'environment'),
  workflowWorkspaces: [{ at: ['slots'], owner: ['path'], empties: true }],
  nativeAutomations: listOf('jobs', 'root', 'cwd'),
  personaEvidence: listOf('entries', 'path'),
  personaDrafts: listOf('entries', 'path'),
  interviews: listOf('folders', 'path'),
  researchPool: listOf('environments', 'path'),
  studioTool: [{ at: [], owner: ['environment', 'root'] }],
  interactionSessions: [{ at: [], owner: ['cwd'] }],
  interactions: [{ at: ['environments'], nested: ['environmentId', 'workdir'] }],
  interactionTemplates: listOf('projects'),
  interactionComponents: listOf('environments'),
  extensionTools: listOf('grants', 'environment'),
  /** Der Entwicklungsordner einer Erweiterung kann in einer Sandbox liegen. */
  extensionDevelopment: [{ at: [], isPath: true }]
} satisfies Record<keyof typeof APP_FILES, Rule>

/** Einstellungen und Daten der Erweiterungen, mit und ohne Hülle. */
export const EXTENSION_RULE: Rule = [{ at: [] }, { at: ['data'] }, { at: ['settings'] }]
