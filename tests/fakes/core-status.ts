import type { AgentApiHandlerParts } from '@src/main/agent-api'
import type { AccessRecord } from '@src/shared/agent-api/access'

/** Ein Kern ohne Fenster für `core.status` (agenten-zugriff/34), mit der Uhr der Tests; `records` aus deren Register. */
export const windowlessCore = (records: () => readonly AccessRecord[] = () => []): AgentApiHandlerParts['core'] => ({
  appVersion: () => '1.2.3',
  recording: { start: () => undefined, stop: () => undefined, read: () => undefined },
  windowOpen: () => false,
  openEnvironments: () => [],
  records,
  platform: 'posix',
  now: () => 1_000
})
