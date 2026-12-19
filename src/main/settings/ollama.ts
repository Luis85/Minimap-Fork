/**
 * Port und `num_ctx` je Modell für den Adapter von Ollama aus den Einstellungen (ollama-integration/09, G5, G7). Bei
 * jedem Aufruf neu gelesen: Ein neuer Port gilt ab der nächsten Anfrage, ein neuer Kontext ab dem nächsten Lauf.
 * `settings` als Funktion: Der Zusammenbau baut den Adapter, bevor es die Einstellungen gibt.
 */
import { ollamaContextOf } from '../../shared/sessions/ollama'
import type { OllamaSettings } from '../ports/ollama-api'
import type { Settings } from './settings'

export function ollamaSettings(settings: () => Pick<Settings, 'get'>): OllamaSettings {
  return {
    port: () => settings().get('ollamaPort'),
    contextLength: (model) => ollamaContextOf(settings().get('ollamaContexts'), model)
  }
}
