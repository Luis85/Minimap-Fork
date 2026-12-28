import { defineStore } from 'pinia'
import { computed, shallowRef } from 'vue'
import { followValue } from '../../../shared/contract/follow-value'
import type { UpdateState } from '../../../shared/updates/types'
import { api } from '../app/api'
import { followOnce } from '../composables/use-followers'

export const useUpdatesStore = defineStore('updates', () => {
  const state = shallowRef<UpdateState>({ status: 'off' })
  const follow = followOnce(() => [
    followValue(api.updates.onChanged, api.updates.state, (next) => {
      state.value = next
    })
  ])
  const visible = computed(() => {
    const value = state.value
    return (
      value.status === 'ready' ||
      value.status === 'notice' ||
      value.status === 'cached' ||
      (value.status === 'failed' && value.manual)
    )
  })
  async function refresh() {
    if (state.value.status !== 'ready') return
    const before = state.value
    const current = await api.updates.state()
    if (state.value === before) state.value = current
  }
  return { state, visible, follow, refresh, check: () => api.updates.check(), restart: () => api.updates.restart() }
})
