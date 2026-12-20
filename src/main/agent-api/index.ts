/** Einstieg von src/main/agent-api (agenten-zugriff/07, 14, architecture/108): nur, was andere Ordner brauchen. */
export { createAccessRegister, type AccessRegister, type PreGrantedAccess } from './access-register'
export {
  callerOfTokens,
  createCallerOf,
  innermostEnvironment,
  minimapAgentCaller,
  tokensFromEnvironment,
  type PresentedTokens
} from './callers'
export {
  createClientTokens,
  type ClientTokenEntry,
  type ClientTokenReason,
  type ClientTokens
} from './callers-client-tokens'
export { clientNameOf, holderNameOf } from './client-token-names'
export { createAgentDoor, type DoorCallerOf } from './door'
export { createSessionTokens, sessionVariables, type SessionTokens } from './callers-session-tokens'
export {
  callerScope,
  createAgentApiGate,
  type AccessScope,
  type AgentApiGate,
  type CallerOf,
  type OperationHandler,
  type OperationHandlers
} from './gate'
export { agentApiHandlers, type AgentApiHandlerParts } from './handlers'
export { minimapMcpServer } from './mcp-server'
export { createWindowAccess, holderId, type WindowAccessService } from './access-window'
