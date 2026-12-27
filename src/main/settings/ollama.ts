/**
 * Was der Adapter von Ollama aus den Einstellungen braucht (ollama-integration/09, 11, G5, G7, G12). Bei jedem Aufruf neu
 * gelesen: Ein neuer Port gilt ab der nächsten Anfrage, ein neuer Kontext und ein neuer Server ab dem nächsten Lauf.
 * `settings` als Funktion: Der Zusammenbau baut den Adapter, bevor es die Einstellungen gibt.
 */
import type { AbsolutePath } from '../../shared/brands'
import { mergedServers, type McpServer, type StoredMcpServer } from '../../shared/local-agent/mcp-servers'
import { containsPath, type PathPlatform } from '../../shared/path-containment'
import { ollamaContextOf } from '../../shared/sessions/ollama'
import type { OllamaSettings } from '../ports/ollama-api'
import type { WorktreeLinks } from '../ports/project-places'
import type { OllamaServerLists } from './server-lists'
import type { ServerLists } from './stored-server-lists'
import type { Settings } from './settings'

export function ollamaSettings(settings: () => Pick<Settings, 'get'>): OllamaSettings {
  return {
    port: () => settings().get('ollamaPort'),
    contextLength: (model) => ollamaContextOf(settings().get('ollamaContexts'), model)
  }
}

/**
 * Die eigenen Server eines Ordners (G23): die des nächsten Ordners mit Eintrag, vom Ordner aufwärts. In einem Worktree
 * zählt nach dessen eigenen Einträgen der Hauptordner (E324); steht die Zugehörigkeit nicht fest oder ist dessen Eintrag
 * unlesbar, auch weil ein fehlender als unlesbar zählt (`gaps`), gibt es keine.
 */
function serversOfFolder(
  { lists, unreadable, gaps }: ServerLists,
  folder: AbsolutePath,
  links: WorktreeLinks,
  paths: PathPlatform
): readonly StoredMcpServer[] {
  if (unreadable === 'all') return []
  const entries = [
    ...[...lists].map(([at, list]) => ({ at, list })),
    ...unreadable.map((at) => ({ at, list: undefined }))
  ]
  const places = entries.flatMap(({ at, list }) => (at === null ? [] : [{ at: links.realPath(at), list }]))
  const nearest = (start: string, within?: string) =>
    places
      .filter(({ at }) => containsPath(at, start, paths) && (within === undefined || containsPath(within, at, paths)))
      .sort((one, other) => other.at.length - one.at.length)[0]
  const link = links.linkOf(folder)
  if (link.kind === 'unknown') return []
  if (link.kind === 'own') return nearest(links.realPath(folder))?.list ?? []
  const main = nearest(link.counterpart)
  if (main ? !main.list : gaps) return []
  return (nearest(links.realPath(folder), link.folder) ?? main)?.list ?? []
}

/**
 * Die MCP-Server für eine Session im Ordner `folder` (ollama-integration/11, G12, G23), mit ihren Variablen aus dem
 * Schlüsselbund: nur aus Minimaps Einstellungen; die des Ordners vor denen für alle Ordner. Lässt sich eine Variable nicht
 * öffnen, fehlt der Server.
 */
export async function ollamaServersIn(
  servers: Pick<OllamaServerLists, 'listsOf' | 'open'>,
  folder: AbsolutePath,
  links: WorktreeLinks,
  paths: PathPlatform
): Promise<McpServer[]> {
  const own = serversOfFolder(servers.listsOf('folders'), folder, links, paths)
  const all = servers.listsOf('app').lists.get(null) ?? []
  const opened = await Promise.all(mergedServers(own, all).map((server) => servers.open(server)))
  return opened.filter((server) => server !== undefined)
}
