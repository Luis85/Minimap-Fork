import { CREDENTIAL_FILES } from '@src/shared/credential-files'

/**
 * Welche Einstellungen Rechte tragen (app-rahmen/119): E88 und E132, Fundstellen in
 * `.scratch/architecture/research/einordnung/d-profildateien.md`. Wer eine davon als Definition bringt (`ticket`), trägt
 * hier `name` ein, falls er noch fehlt; `rights.test.ts` prüft dann die Definition. Register von Erteilungen stehen nicht
 * hier (E136, app-rahmen/143).
 */
interface RightsEntry {
  /** Name des Schlüssels ohne Besitzer. Fehlt er, liegt der Wert noch in einer eigenen Datei und hat keinen Schlüssel. */
  readonly name?: string
  /** Heutige Fundstelle, solange es keinen Namen gibt. */
  readonly file?: string
  readonly ticket: string
  /** Der strengste Wert, wo ihn Plan oder Ticket schon nennen (E133). */
  readonly strictest?: unknown
}

export const RIGHTS: readonly RightsEntry[] = [
  // E88
  { name: 'agentApiAccess', ticket: 'app-rahmen/133', strictest: {} },
  { name: 'mcpServerExtensions', ticket: 'app-rahmen/133', strictest: false },
  { name: 'mcpServerInbox', ticket: 'app-rahmen/133', strictest: false },
  { name: 'mcpServerMinimap', ticket: 'app-rahmen/133', strictest: false },
  { name: 'ollamaMcpServers', ticket: 'app-rahmen/133', strictest: [] },
  // Unlesbar heißt: jede Nutzer-Erweiterung aus (`USER_EXTENSIONS`), eine des Kerns nach `defaultSwitch`.
  // Der Schalter des Entwicklungsmodus ist einer davon (`extension-development`).
  { name: 'pluginSwitches', ticket: 'app-rahmen/133', strictest: { '*': 'off' } },
  { file: 'interaction-settings.json', ticket: 'app-rahmen/140' },
  { file: 'extension-development.json', ticket: 'app-rahmen/140' },
  // Fernzugriff: die gekoppelten Geräte (E149).
  { file: 'remote-control/<SHA-256>.json', ticket: 'agenten-zugriff/59' },
  // E153: Ohne lesbare Grenzen und Schwärzmuster darf der Harness nichts übergeben.
  { name: 'harnessLimits', ticket: 'agent-harness/17', strictest: null },
  { name: 'harnessFolderLimits', ticket: 'agent-harness/17', strictest: null },
  { name: 'harnessPatterns', ticket: 'agent-harness/17', strictest: null },
  // E132
  { name: 'ollamaFolderMcpServers', ticket: 'app-rahmen/133', strictest: [] },
  // E331: Der strengste Wert ist die Vorgabe, denn jede kürzere Liste öffnete etwas.
  { name: 'credentialFiles', ticket: 'agenten-zugriff/73', strictest: CREDENTIAL_FILES },
  { name: 'mcpEndpointAutoStart', ticket: 'app-rahmen/133', strictest: false },
  { name: 'markdownImageAccess', ticket: 'app-rahmen/133', strictest: {} },
  { name: 'interactionsDefault', ticket: 'erweiterungen/94', strictest: false },
  { file: 'autopilot.json · config', ticket: 'app-rahmen/139' },
  { file: 'extension-data/pull-requests/settings.json', ticket: 'app-rahmen/139' },
  { file: 'independent-reviews.json · Schalter', ticket: 'app-rahmen/139' },
  { file: 'inbox-background.json', ticket: 'app-rahmen/139' },
  { file: 'extension-trust.json', ticket: 'app-rahmen/140' },
  { file: 'worktree-setup.json', ticket: 'app-rahmen/140' },
  { file: 'inbox-roles-<id>.json', ticket: 'app-rahmen/140' },
  { file: 'inbox-access-<id>.json · trust', ticket: 'app-rahmen/140' },
  { file: 'provider-policy.json', ticket: 'app-rahmen/137' },
  { file: 'provider-settings.json · accounts:<Ordner>', ticket: 'app-rahmen/137' },
  { file: 'cli-calls.json · programs', ticket: 'app-rahmen/138' },
  { file: 'cli-calls.json · paths.<weg>.entries, extra, profiles', ticket: 'app-rahmen/138' },
  { file: 'cli-calls.json · paths.<weg>.env', ticket: 'app-rahmen/138' }
]
