import type { AgentApiHandlerParts } from '@src/main/agent-api'

/** Teile der Agenten-API ohne einen nativen Chat: `chat.rename` antwortet jedem `no-own-chat`. */
export const noChats: AgentApiHandlerParts['chats'] = { rename: () => ({ reason: 'missing' }) }
