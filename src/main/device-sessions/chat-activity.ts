/** Was ein Chat selbst getan hat, in Zahlen (remote-control/242); der geerbte Verlauf eines Zweigs zählt nicht. */
import type { RemoteActivity } from '../../shared/remote/about'
import type { NativeEvent } from '../../shared/sessions/native-session'
import type { NativeSessions } from '../sessions'
import type { NativeItem } from './sources'

type Tool = Extract<NativeEvent, { kind: 'tool' }>['tool']

/** Die Chats, die der Agent dieses Chats begonnen hat. */
function begunBy({ snapshot, entry }: NativeItem, sessions: Pick<NativeSessions, 'relations'>): number {
  const all = sessions.relations(entry.environment)
  if ('reason' in all) return 0
  return all.value.filter(({ branch }) => branch?.agent && branch.from[0]?.sessionId === snapshot.sessionId).length
}

export function activityOf(item: NativeItem, sessions: Pick<NativeSessions, 'relations'>): RemoteActivity {
  const { history } = item.entry.conversation
  const events = history.flatMap((turn) => turn.events)
  // Beginn, Ende und jede Datei eines Aufrufs sind eigene Ereignisse; der letzte Stand gilt.
  const calls = new Map<string, Tool>()
  for (const event of events) if (event.kind === 'tool') calls.set(`${event.runId} ${event.tool.actionId}`, event.tool)
  const tools = { command: 0, file: 0, read: 0, other: 0 }
  let failed = 0
  for (const { action, status } of calls.values()) {
    tools[action] += 1
    if (status === 'failed' || status === 'declined') failed += 1
  }
  const count = (is: (event: NativeEvent) => boolean): number => events.filter(is).length
  return {
    tools,
    failed,
    begun: begunBy(item, sessions),
    // Was Minimap selbst beantwortet, fragte niemanden; eine Frage bittet nicht um Erlaubnis.
    approvals: count(
      (event) => event.kind === 'requested' && !event.request.automatic && event.request.kind !== 'question'
    ),
    compactions: count((event) => event.kind === 'compacted' && event.outcome === 'completed'),
    wakes: history.filter(({ woken }) => woken).length
  }
}
