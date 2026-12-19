/**
 * Naht „Werkzeuge der eigenen Schleife“ (ollama-integration/05, /06, ADR 0029): was die Schleife eines lokalen
 * Modells über ihre Werkzeuge weiß. Umgesetzt in `src/main/local-agent/` (`createToolRegistry`); der Adapter
 * `adapters/ollama/` ruft nur diese Typen. Nur Typen, ohne Dateisystem.
 */
import type { AbsolutePath, EntryPath } from '../../shared/brands'
import type { Refused } from '../../shared/file-problem'
import type { ToolApproval, ToolReason, ToolSource } from '../../shared/local-agent/tools'

/** Was ein Werkzeug ans Modell zurückgibt: Text, oder ein Grund. */
export type ToolResult = { text: string } | Refused<ToolReason>

/** Was die Freigabe zeigt: die Datei und ihr Diff (G14, Clickdummy: Diff offen im Chat). */
export interface ChangePreview {
  entry: EntryPath
  diff: string
}

/**
 * Ein Aufruf nach dem Prüfen:
 * - `result`: fertig, ohne Freigabe (lesende Werkzeuge, oder ein Grund vor jeder Änderung).
 * - `approval`: wartet auf die Freigabe. `preview` zeigt, was geschieht (bei MCP-Werkzeugen ohne Diff
 *   `undefined`); `apply` führt den Aufruf erst dann aus und prüft dabei, dass die Datei noch den Stand der
 *   Vorschau hat (`changed`). Abgelehnt ruft die Schleife `apply` nie.
 */
export type ToolStep =
  | { kind: 'result'; result: ToolResult }
  | { kind: 'approval'; preview: ChangePreview | undefined; apply(): Promise<ToolResult> }

/** Wogegen ein Aufruf läuft: der Arbeitsordner der Session (Umgebung oder Worktree), aufgelöst; und ein Abbruch. */
export interface ToolContext {
  folder: AbsolutePath
  signal?: AbortSignal | undefined
}

/** Was die Schleife über ein Werkzeug weiß und dem Modell anbietet. */
export interface ToolListing {
  name: string
  description: string
  /** Das Eingabe-Schema als JSON Schema, für die Werkzeugliste an das Modell. */
  inputSchema: object
  source: ToolSource
  approval: ToolApproval
}

export interface ToolRegistry {
  /** Die Werkzeuge in der Folge des Anmeldens. */
  list(): ToolListing[]
  /** Prüft Namen und Eingabe und ruft das Werkzeug; nie eine Ausnahme. */
  call(name: string, input: unknown, context: ToolContext): Promise<ToolStep>
}
