import type { ExtensionData } from '@src/main/azure-devops'

/** `api.data` im Speicher; `flags` lassen Lesen oder Speichern scheitern. */
export function memoryExtensionData() {
  let data: Record<string, unknown> = {}
  const flags = { fails: false, unreadable: false }
  const api: ExtensionData = {
    loadData: async () => (flags.unreadable ? { reason: 'invalid' } : { data: structuredClone(data) }),
    saveData: async (next) => {
      if (flags.fails) return { reason: 'failed' }
      data = structuredClone({ ...next })
      return { saved: true }
    }
  }
  return { api, flags, read: () => data }
}
