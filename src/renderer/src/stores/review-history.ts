import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import { api } from '../app/api'
import type { ReviewHistory } from '../../../shared/workflow/review-history'

export const useReviewHistoryStore = defineStore('review-history', () => {
  const state = shallowRef<ReviewHistory | null>()
  const saving = ref(false)
  let generation = 0
  async function refresh() {
    if (saving.value) return
    const token = ++generation
    const next = await api.workflow.reviewHistory().catch(() => null)
    if (token === generation) state.value = next ?? null
  }
  async function set(enabled: boolean) {
    if (saving.value) return
    generation++
    saving.value = true
    try {
      state.value = (await api.workflow.setReviewHistory(enabled)) ?? null
    } catch {
      state.value = null
    } finally {
      saving.value = false
    }
  }
  return { state, saving, refresh, set }
})
