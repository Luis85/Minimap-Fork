import { defineStore } from 'pinia'
import { api } from '../app/api'
import type { NativeDraft } from '../../../shared/contract/native'
import { targets } from '../../../shared/provider-settings'

export const useNativeStartStore = defineStore('native-start', () => ({
  connect: (method: 'connection' | 'signIn' | 'cancelSignIn', provider: string) =>
    provider === targets.claudeChat.instanceId ? api.native.connection(provider) : api.native[method](provider),
  open: (folder: string, providerId: string) => api.native.open({ providerId, folder }),
  disconnect: (provider: string) => api.native.signOut(provider),
  rename: (sessionId: string, name: string) => api.native.rename({ sessionId, name }),
  start: (sessionId: string, commandId: string, prompt: string, options: NativeDraft['options']) =>
    api.native.start({
      sessionId,
      commandId,
      prompt,
      references: [],
      options
    })
}))
