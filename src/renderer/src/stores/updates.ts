import { defineStore } from 'pinia'
import { computed, shallowRef } from 'vue'
import { followValue } from '../../../shared/contract/follow-value'
import type { UpdateRestart, UpdateState } from '../../../shared/updates/types'
import { api } from '../app/api'
import { followOnce } from '../composables/use-followers'

export const useUpdatesStore = defineStore('updates', () => {
  const state = shallowRef<UpdateState>({ status: 'off' })
  // Eine Vorschau kann den Kanal kennen, aber keine Antwort für ihn hinterlegt haben.
  function accept(next: UpdateState | undefined) {
    state.value = next ?? { status: 'off' }
  }
  const follow = followOnce(() => [followValue(api.updates.onChanged, api.updates.state, accept)])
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
    if (state.value === before) accept(current)
  }
  // Nur eine Prozessprüfung und Rückfrage je Fenster, auch wenn die Titelzeile inzwischen neu entsteht.
  const restarting = shallowRef(false)
  async function restart(): Promise<UpdateRestart> {
    if (restarting.value) return 'pending'
    if (state.value.status !== 'ready') return 'unavailable'
    restarting.value = true
    try {
      return await api.updates.restart()
    } finally {
      restarting.value = false
    }
  }

  return { state, visible, follow, refresh, check: () => api.updates.check(), restarting, restart }
})
