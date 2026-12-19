/**
 * Naht „Ollama-API“: die HTTP-Schnittstelle des lokalen Ollama-Servers (ADR 0029, nur `127.0.0.1`, G5).
 * Umgesetzt in `adapters/ollama/http.ts`; der Ersatz für Tests steht in `tests/fakes/ollama-api.ts`.
 * Die Antworten sind schon geprüft: Rohdaten verlassen den Adapter nicht.
 */
import type { Refused } from '../../shared/file-problem'

/**
 * Warum ein Aufruf nicht ging. `server-unreachable`: Verbindung abgelehnt (läuft nicht); `server-gone`: Verbindung
 * brach nach dem Aufbau ab (etwa Speichermangel, Befund §4); `rejected`: ein anderer HTTP-Fehler. Entschieden wird
 * nach Status und Fähigkeiten, nie nach dem frei formulierten Fehlertext des Servers.
 */
export type OllamaReason =
  | 'server-unreachable'
  | 'server-gone'
  | 'timeout'
  | 'canceled'
  | 'model-missing'
  | 'model-without-tools'
  | 'model-without-thinking'
  | 'rejected'
  | 'invalid-reply'

export type OllamaReply<T> = { value: T } | Refused<OllamaReason>

/** Nur bekannte Fähigkeiten; unbekannte Werte fallen beim Lesen weg und bleiben damit gesperrt. */
export type OllamaCapability = 'completion' | 'tools' | 'thinking'

/** Ein Eintrag aus `GET /api/tags`. Ältere Server melden dort keine Fähigkeiten. */
export interface OllamaTag {
  name: string
  size: number
  capabilities?: OllamaCapability[]
  contextLength?: number
}

/** Aus `POST /api/show`: maßgeblich für Fähigkeiten und Kontext laut Modell. */
export interface OllamaShow {
  capabilities: OllamaCapability[]
  contextLength?: number
}

/** Geplant für ollama-integration/06: eine Nachricht im Verlauf, den Minimap selbst hält (G10). */
interface OllamaMessage {
  role: 'system' | 'user' | 'assistant' | 'tool'
  content: string
  thinking?: string
  toolCalls?: { id: string; name: string; arguments: Record<string, unknown> }[]
  toolCallId?: string
  toolName?: string
}

/** Geplant für ollama-integration/06: `POST /api/chat` mit `stream: true`. */
interface OllamaChatRequest {
  model: string
  messages: OllamaMessage[]
  tools?: { name: string; description: string; parameters: Record<string, unknown> }[]
  think?: boolean
  contextLength?: number
}

/** Ein Stück des NDJSON-Streams. Ein Werkzeugaufruf kommt vollständig in einem Stück (Befund §3). */
type OllamaChatPart =
  | { kind: 'text'; text: string }
  | { kind: 'thinking'; text: string }
  | { kind: 'tool-call'; id: string; name: string; arguments: Record<string, unknown> }

interface OllamaChatDone {
  doneReason: string
  promptTokens: number
  outputTokens: number
}

export interface OllamaApi {
  /** `GET /api/version`, mit kurzem Zeitlimit. Lädt kein Modell. */
  version(signal?: AbortSignal): Promise<OllamaReply<string>>
  /** `GET /api/tags`. Lädt kein Modell; einzelne ungültige Einträge fallen weg. */
  tags(signal?: AbortSignal): Promise<OllamaReply<OllamaTag[]>>
  /** `POST /api/show`. Lädt kein Modell. */
  show(model: string, signal?: AbortSignal): Promise<OllamaReply<OllamaShow>>
  /**
   * Folgt mit ollama-integration/06, hier nur die vorgesehene Form: streamt die Antwort Stück für Stück an `part`
   * und endet mit dem Abschluss oder einem Grund. `signal` schließt die Verbindung, Ollama bricht dann ab.
   */
  chat?(
    request: OllamaChatRequest,
    signal: AbortSignal,
    part: (chunk: OllamaChatPart) => void
  ): Promise<OllamaReply<OllamaChatDone>>
}
