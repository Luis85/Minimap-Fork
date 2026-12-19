/**
 * Die reinen Teile des Eintrags „Ollama“ unter Anbieter (ollama-integration/09): Eingaben lesen und die neuen Werte
 * der Einstellungen `ollamaPort`, `ollamaFolderModels` und `ollamaContexts` bilden.
 */
import {
  OLLAMA_DEFAULT_CONTEXT,
  OLLAMA_MAX_CONTEXT,
  OLLAMA_MAX_PORT,
  OLLAMA_MIN_CONTEXT,
  type OllamaModel
} from '../../../shared/sessions/ollama'

function wholeIn(text: string, min: number, max: number): number | undefined {
  const trimmed = text.trim()
  if (!/^\d+$/.test(trimmed)) return undefined
  const value = Number(trimmed)
  return value >= min && value <= max ? value : undefined
}

/** Der Port aus dem Feld; `undefined`: keine ganze Zahl von 1 bis 65535. */
export const portInput = (text: string) => wholeIn(text, 1, OLLAMA_MAX_PORT)

/** `num_ctx` aus dem Feld; `undefined`: außerhalb der Grenzen der Einstellung. */
export const contextInput = (text: string) => wholeIn(text, OLLAMA_MIN_CONTEXT, OLLAMA_MAX_CONTEXT)

/** Der Kontext eines Modells gesetzt; die Vorgabe fällt aus der Einstellung, damit sie einer neuen Vorgabe folgt. */
export function withContext(contexts: Readonly<Record<string, number>>, model: string, value: number) {
  const next = Object.fromEntries(Object.entries(contexts).filter(([name]) => name !== model))
  return value === OLLAMA_DEFAULT_CONTEXT ? next : { ...next, [model]: value }
}

/** Das Standardmodell eines Ordners gesetzt; `null`: die Wahl für alle Ordner gilt. */
export function withFolderModel(models: Readonly<Record<string, string>>, folder: string, model: string | null) {
  const next = Object.fromEntries(Object.entries(models).filter(([name]) => name !== folder))
  return model === null ? next : { ...next, [folder]: model }
}

/** Ein Eintrag der Auswahl; `tools: null`: gewählt, aber gerade nicht installiert oder nicht gemeldet. */
export interface ModelChoice {
  name: string
  tools: boolean | null
}

/** Die installierten Modelle, dazu gewählte, die fehlen: Die Auswahl zeigt immer, was gespeichert ist. */
export function modelChoices(models: readonly OllamaModel[], chosen: readonly (string | null)[]): ModelChoice[] {
  const listed: ModelChoice[] = models.map((model) => ({ name: model.name, tools: model.tools }))
  for (const name of chosen)
    if (name !== null && !listed.some((item) => item.name === name)) listed.push({ name, tools: null })
  return listed
}
