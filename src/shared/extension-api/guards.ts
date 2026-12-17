/**
 * Die Sicherheitsgurte der API v1 (erweiterungen/09, Q6): Sie halten ehrliche Erweiterungen von den Invarianten der
 * App fern, sie sind **kein Sicherheitsrand**. Ein Haupt-Teil mit Node oder ein Renderer-Teil mit `window.minimap`
 * kann sie umgehen; Schutz vor fremdem Code geben die Vertrauensfrage (Q7) und der abgesicherte Start (Q23).
 *
 * Geprüft wird auf beiden Seiten: im Client der API (`./client.ts`), bevor etwas hinausgeht, und in der Route des
 * Kerns (`src/main/ipc/routes/extension-api.ts`), bevor der Port schreibt.
 *
 * Gesperrt sind die Dateien, die Claude Code als Konfiguration oder Gedächtnis liest (Doku von Claude Code, Research
 * FU-02): jeder Ordner `.claude/` (Einstellungen, Agenten, Befehle, Skills, Hooks, in jeder Tiefe, weil Claude Code
 * auch verschachtelte `.claude/skills` findet), `.claude-plugin/` (Plugin-Marktplätze im Repository), `.mcp.json`
 * (MCP-Server des Projekts), `CLAUDE.md` in jeder Tiefe und `CLAUDE.local.md`. Dazu, was nur der Kern schreibt:
 * die Erweiterungen eines Ordners (`.minimap/extensions/`, ihr Inhalt trägt den Hash der Vertrauensfrage) und ihre
 * Einstellungen je Ordner (`.minimap/extension-settings/`, Q18). Der Vergleich ignoriert Groß- und Kleinschreibung,
 * weil macOS und Windows es auch tun.
 */

/** Ordnernamen, unter denen nichts geschrieben wird, in jeder Tiefe. */
const BLOCKED_FOLDERS: readonly string[] = ['.claude', '.claude-plugin']

/** Dateinamen, die nicht geschrieben werden, in jeder Tiefe. */
const BLOCKED_FILES: readonly string[] = ['claude.md', 'claude.local.md', '.mcp.json']

/** Ordner unter der Wurzel der Umgebung, in die nur der Kern schreibt. */
const CORE_FOLDERS: readonly (readonly string[])[] = [
  ['.minimap', 'extensions'],
  ['.minimap', 'extension-settings']
]

/** Die Glieder eines Eintrags, klein; `\` gilt wie `/`. */
const partsOf = (entry: string): string[] =>
  entry
    .toLowerCase()
    .split(/[/\\]/)
    .filter((part) => part !== '' && part !== '.')

/** Verweigert die API das Schreiben dieses Eintrags (relativ zur Umgebung)? */
export function blockedWrite(entry: string): boolean {
  const parts = partsOf(entry)
  const name = parts.at(-1) ?? ''
  if (BLOCKED_FILES.includes(name)) return true
  if (parts.slice(0, -1).some((part) => BLOCKED_FOLDERS.includes(part))) return true
  return CORE_FOLDERS.some((folder) => folder.every((part, index) => parts[index] === part))
}

/** Unter welcher Bedingung `files.update` schreibt: Pflicht ist der gelesene Stand oder `'absent'` (Q6). */
export type Expectation = { readonly version: string } | 'absent'

/** Warum `files.update` nicht schreibt, bevor es die Datei anfasst. */
export type UpdateGuardReason = 'expect-required' | 'blocked'

const isExpectation = (expect: unknown): expect is Expectation =>
  expect === 'absent' ||
  (typeof expect === 'object' &&
    expect !== null &&
    typeof (expect as { version?: unknown }).version === 'string' &&
    (expect as { version: string }).version !== '')

/** Der Grund, aus dem ein `update` gar nicht erst schreibt; `undefined`, wenn es schreiben darf. */
export function updateRefusal(entry: string, expect: Expectation | undefined): UpdateGuardReason | undefined {
  if (!isExpectation(expect)) return 'expect-required'
  return blockedWrite(entry) ? 'blocked' : undefined
}
