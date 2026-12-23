/** Der Port `AzureDevOps` und die Daten der Erweiterung für Unit-Tests. */
import { vi } from 'vitest'
import type { ExtensionData } from '@src/main/azure-devops'
import type { AzureDevOps } from '@src/main/ports/azure-devops'

/** Ohne eigene Antwort fehlt `az`. */
export function fakeAzureDevOps() {
  const missing = async () => ({ reason: 'program-missing' }) as const
  return {
    project: vi.fn<AzureDevOps['project']>(missing),
    workItemTypes: vi.fn<AzureDevOps['workItemTypes']>(missing),
    openWorkItemIds: vi.fn<AzureDevOps['openWorkItemIds']>(missing),
    workItems: vi.fn<AzureDevOps['workItems']>(missing)
  } satisfies AzureDevOps
}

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
