import type { AbsolutePath } from '../../shared/brands'
import type { NativeFolderFacts } from '../../shared/sessions/native-folder-facts'

/**
 * Repository und Gedächtnis des Ordners einer nativen Session (native-agent-sessions/57), das Gedächtnis vom Anbieter.
 * Liest nur; `openMemory` öffnet die Datei des Gedächtnisses im Standardprogramm, Minimap schreibt dort nie.
 * `false`: kein Gedächtnis oder nicht zu öffnen.
 */
export interface FolderFactsReader {
  facts(provider: string, cwd: AbsolutePath): Promise<NativeFolderFacts>
  openMemory(provider: string, cwd: AbsolutePath): Promise<boolean>
}
