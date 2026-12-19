/**
 * Modelle und Fähigkeiten aus `/api/tags` und `/api/show`, ohne Modellanfrage. `/api/show` ist maßgeblich; meldet
 * es nichts Brauchbares, gilt der Eintrag aus `/api/tags`. Was dort fehlt, bleibt gesperrt.
 */
import type { OllamaModel } from '../../../shared/sessions/ollama'
import type { OllamaApi, OllamaReason, OllamaReply, OllamaShow, OllamaTag } from '../../ports/ollama-api'

// Ohne diese Gründe ist der Server selbst weg; dann gilt die ganze Liste nicht.
const fatal: ReadonlySet<OllamaReason> = new Set(['server-unreachable', 'server-gone', 'timeout', 'canceled'])

function modelOf(tag: OllamaTag, show: OllamaShow | undefined): OllamaModel | undefined {
  const capabilities = show?.capabilities.length ? show.capabilities : (tag.capabilities ?? [])
  // Ein Modell ohne `completion` (etwa ein Embedding-Modell) kann nicht chatten.
  if (!capabilities.includes('completion')) return undefined
  return {
    name: tag.name,
    size: tag.size,
    tools: capabilities.includes('tools'),
    thinking: capabilities.includes('thinking'),
    contextLength: show?.contextLength ?? tag.contextLength ?? null
  }
}

export async function readModels(api: OllamaApi, signal?: AbortSignal): Promise<OllamaReply<OllamaModel[]>> {
  const tags = await api.tags(signal)
  if ('reason' in tags) return tags
  const models: OllamaModel[] = []
  // Nacheinander: Der lokale Server teilt sich die Maschine mit dem Modell.
  for (const tag of tags.value) {
    const show = await api.show(tag.name, signal)
    if ('reason' in show && fatal.has(show.reason)) return { reason: show.reason }
    // Inzwischen gelöscht: kein Eintrag.
    if ('reason' in show && show.reason === 'model-missing') continue
    const model = modelOf(tag, 'value' in show ? show.value : undefined)
    if (model) models.push(model)
  }
  return { value: models }
}
