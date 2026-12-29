/**
 * Die Bestände der App-Daten: Welche Datei gehört wozu, wie heißt das in Messung und Protokoll, und welche Eigenschaften
 * hat sie (remote-control/381)? Ein Bestand ist eine Datei oder eine Reihe gleichartiger, etwa die Kostenbücher aller
 * Umgebungen. Wie lange seine Einträge bleiben, sagen `FOLDER_RULES` (`adapters/app-data/folder-rules.ts`) je Ordner.
 */
import { APP_FILES, type AppFile } from './app-data'

interface Store {
  /**
   * Womit er wächst. `choices`: mit dem, was jemand einstellt, also kaum. `folders`: mit den Umgebungen. `sessions`: mit
   * jeder Session. `content`: mit der Arbeit, etwa Entwürfen, Prüfungen und Läufen. `nothing`: Nur ältere Fassungen
   * schrieben ihn.
   */
  grows: 'choices' | 'folders' | 'sessions' | 'content' | 'nothing'
  /**
   * Mehrere Prozesse ändern ihn zugleich: App und Autopilot ohne Fenster. Der Adapter sperrt die Datei vom Lesen bis zum
   * Schreiben; ist sie zu lange vergeben, antwortet er mit `io`, statt den Wert des anderen zu überschreiben.
   */
  shared?: true
  /** Er wird groß, und niemand liest ihn von Hand: Einrückung wäre rund die Hälfte der Datei. */
  compact?: true
  /** Fassung 1 war eine Liste; gelesen steht sie unter diesem Schlüssel. */
  listAs?: string
}

/** Eine neue Datei in `APP_FILES` ohne Zeile ist ein Typfehler. */
const FILES: Readonly<Record<keyof typeof APP_FILES, Store>> = {
  settings: { grows: 'choices' },
  settingValues: { grows: 'choices', shared: true },
  folderSettings: { grows: 'folders', shared: true },
  secrets: { grows: 'choices', shared: true },
  windowState: { grows: 'folders' },
  environments: { grows: 'folders', listAs: 'entries' },
  openProjects: { grows: 'folders' },
  lastStand: { grows: 'choices' },
  newSession: { grows: 'folders' },
  workflow: { grows: 'folders' },
  reviewHistory: { grows: 'content' },
  reviewHistoryOff: { grows: 'folders' },
  reviewTimes: { grows: 'content' },
  assignments: { grows: 'content' },
  independentReviews: { grows: 'content' },
  reviewChatLinks: { grows: 'sessions' },
  pointEvidence: { grows: 'content' },
  reviewNotes: { grows: 'content' },
  workflowWorkspaces: { grows: 'folders' },
  workflowPolicy: { grows: 'folders' },
  workflowRuns: { grows: 'content' },
  startedFrom: { grows: 'sessions' },
  sessionRegister: { grows: 'sessions', shared: true },
  nativeSessions: { grows: 'nothing', compact: true },
  nativeSessionsTail: { grows: 'nothing', compact: true },
  nativeOwnerOptions: { grows: 'sessions' },
  nativeAllowedBy: { grows: 'sessions' },
  nativeAutomations: { grows: 'sessions' },
  automaticSessions: { grows: 'sessions' },
  agentSessions: { grows: 'sessions' },
  epicSessions: { grows: 'sessions' },
  sessionFavorites: { grows: 'sessions' },
  chatReads: { grows: 'sessions' },
  chatGroups: { grows: 'choices' },
  chatOrder: { grows: 'sessions' },
  pullOrder: { grows: 'content' },
  remoteIds: { grows: 'choices' },
  heldMessages: { grows: 'sessions' },
  chatWakes: { grows: 'sessions' },
  chatLinks: { grows: 'sessions' },
  boardSessions: { grows: 'sessions' },
  prices: { grows: 'choices' },
  machineLabel: { grows: 'choices' },
  layouts: { grows: 'folders' },
  rightSidebar: { grows: 'folders' },
  workspaceLibrary: { grows: 'folders' },
  pullRequestWatch: { grows: 'folders' },
  worktrees: { grows: 'folders', shared: true },
  worktreeSetup: { grows: 'folders' },
  extraChoices: { grows: 'folders' },
  fileReviews: { grows: 'content' },
  reviewCompletions: { grows: 'content' },
  markdownDrafts: { grows: 'content' },
  directAliases: { grows: 'sessions' },
  providerPolicy: { grows: 'folders' },
  providerSettings: { grows: 'folders' },
  workflowTriggers: { grows: 'folders' },
  workflowProposals: { grows: 'content' },
  autopilot: { grows: 'folders', shared: true },
  autopilotRuns: { grows: 'content', shared: true },
  autopilotRunCounts: { grows: 'content', shared: true },
  autopilotDecisions: { grows: 'content' },
  autopilotQuestions: { grows: 'content' },
  inboxDeferrals: { grows: 'content' },
  inboxBackground: { grows: 'choices' },
  inboxView: { grows: 'folders' },
  inboxTemplates: { grows: 'choices' },
  inboxDrafts: { grows: 'content' },
  browserTabs: { grows: 'folders' },
  studio: { grows: 'sessions' },
  personaEvidence: { grows: 'content' },
  personaDrafts: { grows: 'content' },
  interviews: { grows: 'content' },
  researchPool: { grows: 'content' },
  studioHandoffs: { grows: 'sessions' },
  studioTool: { grows: 'sessions' },
  studioRules: { grows: 'folders' },
  interactionSettings: { grows: 'folders' },
  sessionServerFiles: { grows: 'sessions' },
  interactionSessions: { grows: 'sessions' },
  recentItems: { grows: 'folders' },
  interactions: { grows: 'content', compact: true },
  interactionLinks: { grows: 'content' },
  interactionPins: { grows: 'choices' },
  interactionTemplates: { grows: 'content' },
  interactionComponents: { grows: 'content' },
  extensionTrust: { grows: 'folders' },
  extensionTools: { grows: 'sessions' },
  extensionDevelopment: { grows: 'choices' },
  prompts: { grows: 'choices' },
  cliCalls: { grows: 'choices' },
  accounts: { grows: 'choices' },
  sessionAccounts: { grows: 'sessions' },
  whiteboardsPersonal: { grows: 'choices' },
  whiteboardViews: { grows: 'folders' }
}

/** Reihen von Dateien: Was nach dem Namen kommt, ist eine Kennung und steht nirgends im Protokoll. */
const SERIES = {
  'inbox-roles': { grows: 'choices' },
  'inbox-access': { grows: 'choices' },
  'inbox-setup': { grows: 'choices' },
  'inbox-stop': { grows: 'choices' },
  'inbox-history': { grows: 'content' },
  'cost-book': { grows: 'sessions', compact: true },
  'settings-before': { grows: 'nothing' },
  'markdown-history': { grows: 'content' },
  'extension-data': { grows: 'content' }
} as const satisfies Readonly<Record<string, Store>>
type Series = keyof typeof SERIES

/** Eine neue Reihe in `AppFile`, die hier fehlt, ist an jedem Aufruf ein Typfehler. */
type StoreFile = (typeof APP_FILES)[keyof typeof APP_FILES] | `${Series}-${string}` | `${Series}/${string}`

/**
 * So groß darf ein Bestand werden, bevor er auffällt: Er wird im Ganzen gelesen und geschrieben, und Einstellungen von
 * mehreren hundert Kilobyte sind ein Fehler, auch wenn sie noch schnell genug sind.
 */
const EXPECTED_BYTES: Readonly<Record<Store['grows'], number>> = {
  choices: 250_000,
  folders: 1_000_000,
  sessions: 4_000_000,
  content: 4_000_000,
  nothing: 4_000_000
}

interface NamedStore extends Store {
  /** Nur Wörter aus dem Code, nie Pfad, Kennung oder Inhalt. */
  name: string
}
const NAMED: Readonly<Record<string, NamedStore>> = Object.fromEntries(
  (Object.keys(FILES) as (keyof typeof APP_FILES)[]).map((key) => [
    APP_FILES[key],
    { ...FILES[key], name: APP_FILES[key].slice(0, -'.json'.length) }
  ])
)
const ROWS: readonly NamedStore[] = Object.entries(SERIES).map(([name, store]) => ({ ...store, name }))
const UNKNOWN: NamedStore = { name: 'unknown', grows: 'content' }

/** Ab dieser Größe meldet der Adapter den Bestand. */
export const expectedBytes = ({ grows }: Pick<Store, 'grows'>): number => EXPECTED_BYTES[grows]

/** Der Bestand, zu dem die Datei gehört. */
export const storeOf = (file: StoreFile & AppFile): NamedStore =>
  NAMED[file] ?? ROWS.find(({ name }) => file.startsWith(`${name}-`) || file.startsWith(`${name}/`)) ?? UNKNOWN
