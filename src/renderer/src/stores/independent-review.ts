import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import type { IndependentState } from '../../../shared/workflow/independent-review'
import { api } from '../app/api'

export const useIndependentReviewStore = defineStore('independent-review', () => {
  const state = shallowRef<IndependentState>()
  const busy = ref(false)
  const failed = ref(false)
  let latest = 0
  function follow(path: string) {
    state.value = undefined
    failed.value = false
    const refresh = async () => {
      const request = ++latest
      const next = await api.workflow.independentReview(path).catch(() => undefined)
      if (latest === request) state.value = next
    }
    const stop = api.workflow.onIndependentReviewChanged((changed) => {
      if (!changed || changed === path) void refresh()
    })
    void refresh()
    return () => {
      latest++
      stop()
    }
  }
  async function toggle() {
    if (busy.value || !state.value) return
    busy.value = true
    try {
      const current = state.value
      failed.value = !(await api.workflow.setIndependentReview(!current.enabled))
      if (state.value === current)
        state.value = { ...current, enabled: failed.value ? current.enabled : !current.enabled }
    } catch {
      failed.value = true
    } finally {
      busy.value = false
    }
  }
  return { state, busy, failed, follow, toggle }
})
