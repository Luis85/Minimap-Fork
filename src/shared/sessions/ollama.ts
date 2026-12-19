/**
 * Ollama als eigener Anbieter (ADR 0029): nur nativer Chat (G1), nur der lokale Server `127.0.0.1` (G5).
 * Die Typen sehen Hauptprozess und Oberfläche; die Rohdaten des Servers bleiben im Adapter.
 */

/** Der Port, auf dem Ollama ohne eigene Einstellung hört. Die Einstellung folgt mit ollama-integration/09. */
export const OLLAMA_DEFAULT_PORT = 11434

/**
 * Ein lokales Modell, das chatten kann. `tools` und `thinking` gelten nur, wenn der Server sie ausdrücklich meldet;
 * `contextLength` ist der Kontext laut Modell, nicht der des geladenen Servers (Befund §2: dort oft 4096).
 */
export interface OllamaModel {
  name: string
  /** Größe auf der Platte in Byte. */
  size: number
  tools: boolean
  thinking: boolean
  contextLength: number | null
}

/** Die drei Zustände der Probe ohne Modellanfrage (Befund §1 und §6). */
export type OllamaAvailability = { state: 'ready'; version: string } | { state: 'not-running' | 'not-installed' }
