/** Was ein Agent über die Agenten-API für seinen eigenen Chat erbittet: ein Zweig (remote-control/211), Berichte (143), Verknüpfungen (238) und Wecken (138). */
import type { NativeSessions } from '../sessions'
import type { ContextGate } from '../work-contexts'
import { agentBranches } from './agent-branches'
import { askForPages } from './agent-pages'
import { linkedChats } from './chat-links'
import type { RemoteSources } from './sources'
import { agentWakes, type WakesOf } from './wake-subscribe'

/** Meldet die Wege dort an, wo die Agenten-API sie sucht. */
export function offerToAgents(
  sessions: NativeSessions,
  sources: RemoteSources | undefined,
  wakesOf: WakesOf,
  gate?: ContextGate
): void {
  sources?.agentBranches?.(agentBranches(sessions, sources, gate))
  sources?.askForPages?.(askForPages(sessions, sources))
  sources?.linkOwnChat?.(linkedChats(sessions, sources).own)
  sources?.agentWakes?.(agentWakes(sessions, sources, wakesOf))
}
