import { defineStore } from 'pinia'
import { ref } from 'vue'
import { defaultImportOptions, type ImportReason, type ImportResult } from '../../../shared/outside-import'
import { api } from '../app/api'
export const useImportStore = defineStore('outside-import', () => {
  const options = ref(defaultImportOptions())
  const source = ref<{ token: string; sources: string[] }>()
  const reason = ref<ImportReason>()
  const busy = ref(false)
  async function request<T>(operation: Promise<ImportResult<T>>) {
    try {
      const result = await operation
      if ('value' in result) return result.value
      reason.value = result.reason
    } catch {
      reason.value = 'io'
    }
    return undefined
  }
  async function select(
    kind: 'files' | 'folders' | 'paths' | 'repeat',
    paths: string[] = [],
    target?: string,
    id = ''
  ) {
    if (busy.value) return
    busy.value = true
    reason.value = undefined
    const selection = await request(api.outsideImport.select({ kind, paths, id }))
    if (selection) {
      source.value = selection
      if (target !== undefined) options.value.target = target
    }
    busy.value = false
    return selection
  }
  return { options, source, reason, busy, select, request }
})
