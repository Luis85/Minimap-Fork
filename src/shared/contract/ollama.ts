/**
 * Vertrag für Ollama in den Einstellungen unter Anbieter (ollama-integration/09, G23): Zustand mit Version und die
 * Modelle mit Fähigkeiten und Kontext laut Modell. Port, Standardmodell und Kontext je Modell sind Einstellungen
 * (`ollamaPort`, `ollamaModel`, `ollamaFolderModels`, `ollamaContexts`) und gehen über `settings.set`.
 */
import * as v from 'valibot'
import type { OllamaStatus } from '../sessions/ollama'
import { none, request, schemaOf } from './define'

const availability = v.variant('state', [
  v.object({ state: v.literal('ready'), version: v.string() }),
  v.object({ state: v.picklist(['not-running', 'not-installed']) })
])

const model = v.object({
  name: v.string(),
  size: v.number(),
  tools: v.boolean(),
  thinking: v.boolean(),
  contextLength: v.nullable(v.number())
})

const status = schemaOf<OllamaStatus>()(v.object({ availability, models: v.array(model) }))

export const ollama = {
  /** Fragt den lokalen Server jedes Mal neu; ohne Server keine Modelle. */
  status: request('ollama.status', { in: none, out: status, reads: true })
}
