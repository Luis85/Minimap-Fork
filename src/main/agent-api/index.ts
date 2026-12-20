/** Einstieg von src/main/agent-api (agenten-zugriff/07, 14, architecture/108): nur, was andere Ordner brauchen. */
export { createAccessRegister, type AccessRegister, type PreGrantedAccess } from './access-register'
export {
  callerScope,
  createAgentApiGate,
  type AccessScope,
  type AgentApiGate,
  type CallerOf,
  type OperationHandler,
  type OperationHandlers
} from './gate'
export { agentApiHandlers } from './handlers'
export { minimapMcpServer } from './mcp-server'
