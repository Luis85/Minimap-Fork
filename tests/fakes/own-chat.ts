import type { AgentApiHandlerParts } from '@src/main/agent-api'

/** Teile der Agenten-API ohne einen nativen Chat: `chat.rename` und `chat.branch` antworten jedem `no-own-chat`, das Wecken `unavailable`. */
export const noChats: AgentApiHandlerParts['chats'] = {
  rename: () => ({ reason: 'missing' }),
  branch: async () => ({ reason: 'no-own-chat' }),
  wakes: () => undefined
}
