import { defineStore } from 'pinia'
import { reactive } from 'vue'
import type { ChangeRequest } from '../../../shared/sessions/native-changes'
import { api } from '../app/api'

export const useNativeReviews = defineStore('native-reviews', () => {
  const checked = reactive(new Map<string, string>())
  function apply(request: ChangeRequest) {
    return api.native.changeFile(request)
  }
  function fork(request: Parameters<typeof api.native.fork>[0]) {
    return api.native.fork(request)
  }
  return { checked, apply, fork }
})
