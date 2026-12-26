import { createAgentApiGate } from '@src/main/agent-api'
import { sessionCommands } from '@src/main/agent-api/sessions/commands'
import { sessionsStart } from '@src/shared/agent-api/operations/manage-sessions'

export function terminalGate() {
  return createAgentApiGate({
    operations: [sessionsStart] as const,
    handlers: sessionCommands(),
    access: { check: () => ({ ok: true, level: 'control' }) }
  }).forWindow
}
