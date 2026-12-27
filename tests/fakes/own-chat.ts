import type { AgentApiHandlerParts } from '@src/main/agent-api'

/** Teile der Agenten-API ohne einen nativen Chat: `chat.rename`, `chat.branch`, `chat.links` und `chat.request-pages` antworten jedem `no-own-chat`, das Wecken `unavailable`. */
export const noChats: AgentApiHandlerParts['chats'] = {
  rename: () => ({ reason: 'missing' }),
  branch: async () => ({ reason: 'no-own-chat' }),
  requestPages: async () => ({ reason: 'no-own-chat' }),
  links: async () => ({ reason: 'no-own-chat' }),
  wakes: () => undefined
}
