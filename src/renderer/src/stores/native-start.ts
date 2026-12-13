import { defineStore } from 'pinia'
import { api } from '../app/api'

export type StartProvider = 'codex' | 'claude'

export const useNativeStartStore = defineStore('native-start', () => ({
  connect: (method: 'connection' | 'signIn' | 'cancelSignIn', provider: StartProvider) =>
    provider === 'claude' ? api.native.connection(provider) : api.native[method](provider),
  disconnect: () => api.native.signOut('codex'),
  open: (providerId: StartProvider, folder: string) => api.native.open({ providerId, folder }),
  rename: (sessionId: string, name: string) => api.native.rename({ sessionId, name }),
  start: (sessionId: string, commandId: string, prompt: string, model: string) =>
    api.native.start({
      sessionId,
      commandId,
      prompt,
      references: [],
      options: { model, profile: 'read-only', effort: null }
    })
}))
