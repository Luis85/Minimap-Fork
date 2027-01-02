/** Werkzeuggruppen der lokalen Analyse und ihres Datensatzes. */
import { SESSION_SERVER_PREFIX } from '../agent-api/session-server'

export const TOOL_GROUPS = ['all', 'minimap', 'mcp', 'ordinary'] as const
export type ToolGroup = (typeof TOOL_GROUPS)[number]

export function toolGroup(name: string): Exclude<ToolGroup, 'all'> {
  if (name.startsWith(SESSION_SERVER_PREFIX)) return 'minimap'
  return name.startsWith('mcp__') ? 'mcp' : 'ordinary'
}

/** Gemeinsame Auswahl der Tageswerte und der Einzelaufrufe. */
export function matchesTool(
  row: { name: string; sessionId: string },
  { session, selected, group }: { session: string; selected: string; group: ToolGroup }
): boolean {
  return (
    (!session || row.sessionId === session) &&
    (!selected || row.name === selected) &&
    (group === 'all' || toolGroup(row.name) === group)
  )
}
