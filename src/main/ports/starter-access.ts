import type { StarterId } from '../../shared/agent-api/caller'
import type { AbsolutePath } from '../../shared/brands'
import type { SessionRecord } from '../../shared/sessions/session-record'

export type StarterOrigin = { starter: StarterId; starterRef: string }
export type StarterAccess = (
  starter: StarterId,
  operation: string,
  environment: AbsolutePath,
  target?: SessionRecord,
  confirmed?: boolean
) => 'allowed' | 'no-access' | 'unknown-operation'
