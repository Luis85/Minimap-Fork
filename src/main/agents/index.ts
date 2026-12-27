/** Einstieg der Agenten-Laufzeit; nur der Zusammenbau (`src/main/app/`) importiert ihn, alle anderen den Port `MinimapAgents`. */
export { createAgentRuntime, type AgentRuntime } from './runtime'
export type { AgentOperations } from './runtime-parts'
export { createAgentActivations, type AgentActivations } from './activations'
export { effectiveLevel, requestedLevel, revisionOf } from './activation'
export { projectAgents, readActivation } from './project-agents'
