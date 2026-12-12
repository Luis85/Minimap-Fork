import { defineStore } from 'pinia'
import { computed, shallowRef, ref } from 'vue'
import type { ProviderPreferences, SavePreferences } from '../../../shared/provider-settings'
import { targets } from '../../../shared/provider-settings'
import type { ProviderTarget } from '../../../shared/sessions/provider-offer'
import type { NativeConnection } from '../../../shared/sessions/native-provider'
import { api } from '../app/api'
import { useSettingsStore } from './settings'

export const useProviderSettingsStore = defineStore('provider-settings', () => {
  const current = shallowRef<ProviderPreferences>()
  const choices = shallowRef<ProviderTarget[]>([])
  const preferred = computed(() => current.value?.last ?? current.value?.folder ?? current.value?.primary)
  const settings = useSettingsStore()
  const connection = shallowRef<NativeConnection>()
  const version = ref('')
  const login = ref(false)
  let generation = 0
  async function load() {
    const [reply, available] = await Promise.all([api.providers.preferences(), api.providers.targets('all')])
    choices.value = available
    current.value = 'value' in reply ? reply.value : undefined
    return current.value
  }
  async function save(input: SavePreferences) {
    const reply = await api.providers.savePreferences(input)
    if ('reason' in reply) return reply.reason
    current.value = reply.value
    settings.set('preferredSessionKind', input.primary.kind)
  }
  async function remember(target: ProviderTarget) {
    if (!current.value?.remember) return
    // Ein erfolgreicher Start bleibt auch bei einem Speicherfehler erfolgreich.
    const reply = await api.providers.remember({ ...target }).catch(() => undefined)
    if (reply && 'value' in reply) current.value = reply.value
  }
  async function executable(action: 'choose' | 'test' | 'reset') {
    const reply = await api.providers.executable(action)
    if ('value' in reply && current.value && action !== 'test') current.value = { ...current.value, file: reply.value }
    return reply
  }
  async function access(method: 'connection' | 'signIn' | 'signOut' | 'cancelSignIn') {
    const request = ++generation
    login.value = method === 'signIn'
    version.value = ''
    connection.value = undefined
    try {
      const state = await api.native[method](targets.chat.instanceId)
      if (request !== generation) return
      connection.value = state
      login.value = false
      if (state.state === 'ready') {
        const data = await api.native.capabilities(targets.chat.instanceId)
        if (request === generation && 'value' in data) version.value = data.value.version
      }
    } catch {
      if (request === generation)
        connection.value = { state: 'unavailable', subscription: false, reason: 'unavailable' }
    } finally {
      if (request === generation) login.value = false
    }
  }
  return { current, choices, preferred, load, remember, save, executable, access, login, connection, version }
})
