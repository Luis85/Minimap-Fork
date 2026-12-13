import { defineStore } from 'pinia'
import { api } from '../app/api'
import { targets } from '../../../shared/provider-settings'

export const useNativeStartStore = defineStore('native-start', () => ({
  connect: (method: 'connection' | 'signIn' | 'cancelSignIn', provider: string) =>
    provider === targets.claudeChat.instanceId ? api.native.connection(provider) : api.native[method](provider),
  open: (folder: string, providerId: string) => api.native.open({ providerId, folder }),
  disconnect: (provider: string) => api.native.signOut(provider),
  rename: (sessionId: string, name: string) => api.native.rename({ sessionId, name }),
  start: (sessionId: string, commandId: string, prompt: string, model: string, effort: string | null) =>
    api.native.start({
      sessionId,
      commandId,
      prompt,
      references: [],
      options: { model, profile: 'read-only', effort }
    })
}))
