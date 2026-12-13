import { defineStore } from 'pinia'
import { reactive } from 'vue'
import type { ChangeRequest } from '../../../shared/sessions/native-changes'
import type { GitPublishRequest } from '../../../shared/sessions/native-git'
import { api } from '../app/api'

export const useNativeReviews = defineStore('native-reviews', () => {
  const checked = reactive(new Map<string, string>())
  function apply(request: ChangeRequest) {
    return api.native.changeFile(request)
  }
  function fork(request: Parameters<typeof api.native.fork>[0]) {
    return api.native.fork(request)
  }
  function publish(input: GitPublishRequest) {
    return api.native.gitAction(input)
  }
  return { checked, apply, fork, publish }
})
