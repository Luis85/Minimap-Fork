import type { AbsolutePath } from '../../shared/brands'
import type { Refused } from '../../shared/file-problem'
import type { NativeFolderFacts } from '../../shared/sessions/native-folder-facts'

/** Repository und Gedächtnis ließen sich nicht lesen (Git oder Dateisystem scheiterten unerwartet). */
export type FolderFactsResult = { value: NativeFolderFacts } | Refused<'unreadable'>
/** `missing`: kein Gedächtnis für diesen Anbieter und Ordner; `unopened`: das Standardprogramm öffnete es nicht. */
export type MemoryOpened = { value: true } | Refused<'missing' | 'unopened'>

/**
 * Repository und Gedächtnis des Ordners einer nativen Session (native-agent-sessions/57), das Gedächtnis vom Anbieter.
 * Liest nur; `openMemory` öffnet die Datei des Gedächtnisses im Standardprogramm, Minimap schreibt dort nie. Beide
 * geben einen Grund statt eines Wurfs zurück.
 */
export interface FolderFactsReader {
  facts(provider: string, cwd: AbsolutePath): Promise<FolderFactsResult>
  openMemory(provider: string, cwd: AbsolutePath): Promise<MemoryOpened>
}
