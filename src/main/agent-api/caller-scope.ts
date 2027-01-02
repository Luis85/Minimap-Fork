import type { Caller } from '../../shared/agent-api/caller'
import type { AccessScope } from './denied'
/** Das Ziel einer Operation ohne Fenster: die Umgebung des Aufrufers. */
export const callerScopeNow = <By extends Caller>({ caller }: { caller: By }): AccessScope<By['environment']> => ({
  environment: caller.environment,
  pageIncluded: true
})

/** Die asynchrone Form für Handler, die ihr Ziel erst nach der Eingabe bestimmen. */
export const callerScope = async <By extends Caller>(request: {
  caller: By
}): Promise<AccessScope<By['environment']>> => callerScopeNow(request)
