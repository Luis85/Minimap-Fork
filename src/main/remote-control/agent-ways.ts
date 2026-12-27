/** Was ein Agent über die Agenten-API für seinen eigenen Chat erbittet: ein Zweig (remote-control/211) und Berichte (143). */
import type { NativeSessions } from '../sessions'
import type { ContextGate } from '../work-contexts'
import { agentBranches } from './agent-branches'
import { askForPages } from './agent-pages'
import type { RemoteSources } from './sources'

/** Meldet die Wege dort an, wo die Agenten-API sie sucht. */
export function offerToAgents(sessions: NativeSessions, sources: RemoteSources | undefined, gate?: ContextGate): void {
  sources?.agentBranches?.(agentBranches(sessions, sources, gate))
  sources?.askForPages?.(askForPages(sessions, sources))
}
