/** Einstieg der Agenten-Laufzeit; nur der Zusammenbau (`src/main/app/`) importiert ihn, alle anderen den Port `MinimapAgents`. */
export { createAgentRuntime, revisionOf, type AgentRuntime } from './runtime'
export type { AgentOperations } from './runtime-parts'
export { projectAgents } from './project-agents'
