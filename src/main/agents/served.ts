/**
 * Wer eine Umgebung zuletzt bediente, auch nach dem Schließen ihres Fensters: Dort kann noch ein Gedanke laufen (G1).
 * Ist gerade nicht festzustellen, wem die Adresse des Agenten gehört, bleibt es bei ihm, solange sie zuletzt nicht
 * einem Profil des Projekts gehörte (G2).
 */
import type { AbsolutePath } from '../../shared/brands'
import type { AgentChats } from '../ports/agent-chats'
import type { createLocks } from './locks'
import type { createWindows } from './windows'

interface Served extends Pick<ReturnType<typeof createLocks>, 'belongs' | 'isOwn'> {
  root: AbsolutePath
}

export function createServed<T extends Served>({ settled }: Pick<ReturnType<typeof createWindows>, 'settled'>) {
  const served = new Map<string, T>()
  const placeOf = (environment: AbsolutePath, agentId: string) => JSON.stringify([environment, agentId])
  const at = (environment: AbsolutePath, agentId: string) => served.get(placeOf(environment, agentId))
  return {
    at,
    set: (environment: AbsolutePath, agentId: string, by: T) => void served.set(placeOf(environment, agentId), by),
    /** Wo die Chats nach dieser Antwort von `rootOf` liegen; ist es nicht zu sagen und niemand bekannt, ruft es `unsure`. */
    rootFor(
      environment: AbsolutePath,
      agentId: string,
      answer: Awaited<ReturnType<AgentChats['rootOf']>>,
      unsure?: (environment: AbsolutePath) => void
    ): AbsolutePath | undefined {
      const last = at(environment, agentId)
      if (typeof answer !== 'object') {
        settled(environment, agentId, !!answer)
        last?.belongs(answer ? 'agent' : 'other')
        return answer
      }
      if (last?.isOwn()) return last.root
      unsure?.(environment)
      return undefined
    }
  }
}
