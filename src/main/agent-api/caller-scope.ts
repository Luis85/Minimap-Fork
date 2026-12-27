import type { Caller } from '../../shared/agent-api/caller'
import type { AccessScope } from './denied'
/** Das Ziel einer Operation ohne Fenster: die Umgebung des Aufrufers. */
export const callerScope = async <By extends Caller>({
  caller
}: {
  caller: By
}): Promise<AccessScope<By['environment']>> => ({
  environment: caller.environment,
  pageIncluded: true
})
