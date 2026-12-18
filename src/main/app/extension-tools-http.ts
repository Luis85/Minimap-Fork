/**
 * Der Server „extensions“ am MCP-Endpunkt im Zusammenbau (mcp-server/04, Q1, Q5, Q18): hängt ihn unter
 * `/mcp/extensions` ein, solange sein Schalter (`mcpServerExtensions`) an ist. Aus hängt ihn aus: Neue Anfragen
 * bekommen `server-disabled`, offene Verbindungen dieses Servers enden (`McpEndpoint.mount`). Offen ist eine
 * Umgebung, solange ein Fenster sie zeigt (`WindowRegistry.environmentPages`). Die eine Erweiterung fragt er die
 * Werkzeuge des Kerns (`ExtensionTools.atEndpoint`). Der stdio-Weg für eigene Sessions bleibt davon unberührt (Q6).
 */
import { extensionToolsHttpServer } from '../adapters/extension-tools/http-server'
import { openFolderOf } from '../adapters/mcp-http/open-folder'
import type { ExtensionTools } from '../ipc/plugins/extension-tools'
import { mountWhileOn, type McpEndpoint } from '../mcp-endpoint'
import type { Disposable } from '../ports/disposable'
import type { WindowRegistry } from '../ports/window-registry'
import type { Settings } from '../settings'
import type { PathPlatform } from '../../shared/path-containment'

interface ExtensionToolsHttpParts {
  endpoint: Pick<McpEndpoint, 'mount'>
  settings: Pick<Settings, 'get' | 'onSet'>
  tools: Pick<ExtensionTools, 'atEndpoint'>
  registry: Pick<WindowRegistry, 'environmentPages'>
  platform: PathPlatform
  /** `packages/extension-api/template` aus dem Paket der App. */
  template: string
}

export function serveExtensionToolsOverHttp(parts: ExtensionToolsHttpParts): Disposable {
  const server = extensionToolsHttpServer({
    template: parts.template,
    openEnvironment: async (folder) => {
      const open = parts.registry.environmentPages().map(({ environment }) => environment.path)
      return (await openFolderOf(folder, open, parts.platform))?.environment
    },
    target: (environment) => parts.tools.atEndpoint(environment)
  })
  return mountWhileOn({
    endpoint: parts.endpoint,
    settings: parts.settings,
    key: 'mcpServerExtensions',
    name: 'extensions',
    server
  })
}
