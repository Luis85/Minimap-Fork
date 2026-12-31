/**
 * Der Blick eines Fensters auf sich selbst (`windowGlance`, agenten-zugriff/43) durch das echte Tor, mit echtem Register
 * der Zugriffe und echten Handlern; Ansicht, Aufnahme und Fenster gibt der Test.
 */
import {
  type AgentApiHandlerParts,
  agentApiHandlers,
  createAccessRegister,
  createAgentApiGate
} from '@src/main/agent-api'
import { windowGlance, type AgentOperationParts } from '@src/main/ipc/routes/agent-operations'
import { KERNEL_OPERATIONS } from '@src/shared/agent-api/kernel-operations'
import { noServices } from '@tests/fakes/agent-board'
import { noCatalog } from '@tests/fakes/agent-catalog'
import { noProposals } from '@tests/fakes/autopilot-proposals'
import { windowlessCore } from '@tests/fakes/core-status'
import { noEcsModel } from '@tests/fakes/ecs-model'
import { recordingEvents } from '@tests/fakes/event-sink'
import { noShow } from '@tests/fakes/views'
import { noChats } from '@tests/fakes/own-chat'

/** Beide Antworten eines Fensters, das in seiner Umgebung keine private Fläche zeigt. */
export function clearShownFiles(views: AgentApiHandlerParts['views']) {
  return {
    watchShown: (windowId: string) => ({
      current: () => true,
      next: async () => ({ environment: views.snapshotOf(windowId)?.environment ?? null, entries: [], other: false })
    })
  }
}

export function glanceOver(
  parts: Pick<AgentApiHandlerParts, 'views' | 'capture' | 'shownFiles'> & Pick<AgentOperationParts, 'registry'>
) {
  const { views, capture, registry } = parts
  const access = createAccessRegister({
    now: () => 1_000,
    timer: () => ({ dispose: () => {} }),
    events: recordingEvents(),
    platform: 'posix',
    preGranted: () => ({})
  })
  const handlers = agentApiHandlers({
    ...noShow,
    services: noServices,
    views,
    shownFiles: parts.shownFiles ?? clearShownFiles(views),
    autopilots: noProposals,
    chats: noChats,
    capture,
    ecsModel: noEcsModel,
    core: windowlessCore(),
    catalog: noCatalog
  })
  const { forWindow } = createAgentApiGate({ operations: KERNEL_OPERATIONS, handlers, access })
  return { access, glance: windowGlance({ gate: forWindow, registry }) }
}
