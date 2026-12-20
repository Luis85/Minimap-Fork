import { defineStore } from 'pinia'
import { api } from '../app/api'

type ExportInput = Parameters<typeof api.interactionExport.export>[0]

/**
 * Der Export einer Interaktion (agent-driven-interactions/24): der eine schreibende Schritt, nach Wahl von Version,
 * Format und Auswahl. Die Vorschau liest der Dialog selbst (`reads: true`).
 */
export const useInteractionExportStore = defineStore('interaction-export', () => {
  const run = (input: ExportInput) => api.interactionExport.export(input)
  return { run }
})
