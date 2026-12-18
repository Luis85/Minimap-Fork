export { createWorkContexts, type WorkContexts } from './work-contexts'
// Versand nativer Aufträge: Grundkontext (58) und Wissensquellen (63) verkettet; Empfänger aus der Bindung.
export { chainGates, recipientOf, withoutContext, type ContextGate } from './sessions'
// Werkzeuge für Arbeitsstände (66): anbieterneutral, für qualifizierte Adapter und später MCP (69).
export { createAgentTools, type AgentTools, type ToolCaller } from './agent-tools'
