/**
 * Was der Datenknoten im Compose-Baum (agent-driven-interactions/37) aus einer gewählten Zeile ableitet: wohin ihr
 * Beleg zeigt. Nur ein Beleg mit einer genannten Quelle, die einen Pfad im Projekt nennt, hat eine Stelle; ob die
 * Datei in der Umgebung liegt, entscheidet erst der Hauptprozess beim Öffnen (`explorer.existingFiles`).
 */
import type { EntryPath } from '../../../shared/brands'
import type { ComposeDataNode, ComposeDataRow } from '../../../shared/interactions/quick/compose-data'
import type { LineTarget } from '../preview/line-target'

/** Die Stelle des Belegs: Pfad der genannten Quelle und, falls genannt, die Zeile darin; sonst `undefined`. */
export function sourceTarget(
  node: ComposeDataNode,
  row: ComposeDataRow
): { path: EntryPath; target?: LineTarget } | undefined {
  const evidence = row.evidence
  const source = evidence && node.sources.find((item) => item.sourceId === evidence.sourceId)
  if (!evidence || !source?.path) return undefined
  return { path: source.path, ...(evidence.line !== undefined && { target: { line: evidence.line } }) }
}
