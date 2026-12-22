import type { AbsolutePath } from '../../shared/brands'
import type { NativePlace } from '../../shared/sessions/native-place'

/**
 * Der Ort einer nativen Session (native-agent-sessions/57): Repository ihres Ordners und Gedächtnis des Anbieters.
 * Liest nur; `openMemory` öffnet die Datei des Gedächtnisses im Standardprogramm, Minimap schreibt dort nie.
 * `false`: kein Gedächtnis oder nicht zu öffnen.
 */
export interface PlaceReader {
  facts(provider: string, cwd: AbsolutePath): Promise<NativePlace>
  openMemory(provider: string, cwd: AbsolutePath): Promise<boolean>
}
