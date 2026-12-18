/**
 * Der lokale MCP-Zugang in der Rechteansicht (M15, Ticket 69): je Terminal-Session ihre jüngste
 * Bindung mit Zustand und den Aktionen, die dieser Zustand zulässt. Aktivieren lässt sich nur eine
 * Terminal-Session ohne wartende oder verbundene Bindung; native Sessions haben eigene Werkzeuge.
 */
import type { Session } from '../../../shared/session'
import type { McpBinding } from '../../../shared/work-contexts/mcp-access'

export interface McpRow {
  binding: McpBinding
  /** Die Session der Bindung, falls sie noch in der Liste steht. */
  session: Session | undefined
  /** Den Pfad der Datei für `--mcp-config` kopieren: nur, solange das Token wartet. */
  copy: string | undefined
  grant: boolean
  revoke: boolean
}

const live = (binding: McpBinding) => binding.state === 'waiting' || binding.state === 'connected'

/** Je Session die jüngste Bindung, die jüngste zuerst. */
export function mcpRows(bindings: readonly McpBinding[], sessions: readonly Session[]): McpRow[] {
  const latest = new Map<string, McpBinding>()
  for (const binding of bindings) {
    const known = latest.get(binding.session)
    if (!known || binding.created >= known.created) latest.set(binding.session, binding)
  }
  return [...latest.values()]
    .sort((a, b) => b.created - a.created)
    .map((binding) => ({
      binding,
      session: sessions.find((session) => session.id === binding.session),
      copy: binding.state === 'waiting' ? binding.config : undefined,
      grant: binding.state === 'connected',
      revoke: live(binding)
    }))
}

/** Terminal-Sessions, für die sich der Zugang aktivieren lässt. */
export function mcpCandidates(bindings: readonly McpBinding[], sessions: readonly Session[]): Session[] {
  const bound = new Set(bindings.filter(live).map((binding) => binding.session))
  return sessions.filter((session) => session.kind !== 'native' && !session.archived && !bound.has(session.id))
}
